import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { WebVitalItemDto } from './dto/record-web-vital.dto';

export type CwvStatus = 'good' | 'needs-improvement' | 'poor' | 'no-data';

const CWV_THRESHOLDS: Record<string, { good: number; poor: number }> = {
  LCP: { good: 2500, poor: 4000 },
  INP: { good: 200, poor: 500 },
  CLS: { good: 0.1, poor: 0.25 },
  FCP: { good: 1800, poor: 3000 },
  TTFB: { good: 800, poor: 1800 },
  LOAD_TIME: { good: 3000, poor: 5000 },
};

function rateMetric(metricName: string, value: number | null): CwvStatus {
  if (value === null || Number.isNaN(value)) return 'no-data';
  const t = CWV_THRESHOLDS[metricName];
  if (!t) return 'no-data';
  if (value <= t.good) return 'good';
  if (value <= t.poor) return 'needs-improvement';
  return 'poor';
}

function percentile75(values: number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.ceil(0.75 * sorted.length) - 1;
  const val = sorted[Math.max(0, idx)] ?? 0;
  return Number(val.toFixed(3));
}

function average(values: number[]): number | null {
  if (!values.length) return null;
  const sum = values.reduce((acc, v) => acc + v, 0);
  return Number((sum / values.length).toFixed(3));
}

/**
 * Strip query strings, fragments, and any potential tokens/PII from URLs.
 */
function sanitizePagePath(rawUrl: string): string {
  try {
    const clean = (rawUrl.split('?')[0] || '').split('#')[0]?.trim() || '';
    if (clean.startsWith('http://') || clean.startsWith('https://')) {
      const parsed = new URL(clean);
      return parsed.pathname.slice(0, 500) || '/';
    }
    return (clean.startsWith('/') ? clean : `/${clean}`).slice(0, 500);
  } catch {
    return '/';
  }
}

@Injectable()
export class AnalyticsService {
  private readonly logger = new Logger(AnalyticsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async recordMetrics(items: WebVitalItemDto[]): Promise<{ accepted: number }> {
    if (!items || items.length === 0) return { accepted: 0 };

    // Limit batch size per beacon to protect DB
    const capped = items.slice(0, 25);

    try {
      const data = capped.map((item) => ({
        metricName: item.metricName,
        value: item.value,
        rating: item.rating,
        delta: item.delta ?? null,
        metricId: item.metricId ? item.metricId.slice(0, 100) : null,
        pageUrl: sanitizePagePath(item.pageUrl),
        navigationType: item.navigationType?.slice(0, 40) ?? null,
        deviceType: item.deviceType || 'desktop',
        connectionType: item.connectionType?.slice(0, 30) ?? null,
        cacheStatus: item.cacheStatus?.slice(0, 30) ?? null,
        swVersion: item.swVersion?.slice(0, 40) ?? null,
        appVersion: item.appVersion?.slice(0, 40) ?? null,
        pwaInstalled: Boolean(item.pwaInstalled),
      }));

      await this.prisma.webVitalMetric.createMany({ data });
      return { accepted: data.length };
    } catch (err: any) {
      this.logger.warn(`Failed to store web-vitals batch: ${err?.message}`);
      return { accepted: 0 };
    }
  }

  async getPerformanceSummary(days = 30) {
    const safeDays = Math.min(Math.max(Number(days) || 30, 1), 90);
    const since = new Date(Date.now() - safeDays * 24 * 60 * 60 * 1000);

    try {
      const rows = await this.prisma.webVitalMetric.findMany({
        where: { createdAt: { gte: since } },
        select: {
          metricName: true,
          value: true,
          rating: true,
          pageUrl: true,
          deviceType: true,
          cacheStatus: true,
          swVersion: true,
          appVersion: true,
          pwaInstalled: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
        take: 10000,
      });

      const buildMetricStats = (subset: typeof rows) => {
        const result: Record<
          string,
          { p75: number | null; avg: number | null; count: number; status: CwvStatus; goodPct: number }
        > = {};

        for (const metric of ['LCP', 'INP', 'CLS', 'FCP', 'TTFB', 'LOAD_TIME']) {
          const matching = subset.filter((r) => r.metricName === metric);
          const vals = matching.map((r) => r.value);
          const p75 = percentile75(vals);
          const avg = average(vals);
          const goodCount = matching.filter((r) => r.rating === 'good').length;
          result[metric] = {
            p75,
            avg,
            count: matching.length,
            status: rateMetric(metric, p75),
            goodPct: matching.length > 0 ? Math.round((goodCount / matching.length) * 100) : 0,
          };
        }
        return result;
      };

      const overall = buildMetricStats(rows);
      const mobileRows = rows.filter((r) => r.deviceType === 'mobile');
      const desktopRows = rows.filter((r) => r.deviceType === 'desktop');

      // Page-wise breakdown
      const pageMap = new Map<string, typeof rows>();
      for (const row of rows) {
        const arr = pageMap.get(row.pageUrl) || [];
        arr.push(row);
        pageMap.set(row.pageUrl, arr);
      }

      const pages = Array.from(pageMap.entries())
        .map(([pageUrl, pageRows]) => {
          const metrics = buildMetricStats(pageRows);
          return {
            pageUrl,
            samples: pageRows.length,
            lcp: metrics.LCP,
            inp: metrics.INP,
            cls: metrics.CLS,
            fcp: metrics.FCP,
            ttfb: metrics.TTFB,
            loadTime: metrics.LOAD_TIME,
          };
        })
        .sort((a, b) => b.samples - a.samples)
        .slice(0, 25);

      // Cache & PWA stats
      const cacheTracked = rows.filter((r) => r.cacheStatus);
      const cacheHits = cacheTracked.filter((r) => r.cacheStatus === 'sw-hit').length;
      const cacheHitRate =
        cacheTracked.length > 0 ? Math.round((cacheHits / cacheTracked.length) * 100) : null;

      const pwaInstalledSamples = rows.filter((r) => r.pwaInstalled).length;
      const swVersions = Array.from(new Set(rows.map((r) => r.swVersion).filter(Boolean))) as string[];
      const appVersions = Array.from(new Set(rows.map((r) => r.appVersion).filter(Boolean))) as string[];

      return {
        periodDays: safeDays,
        totalSamples: rows.length,
        overall,
        byDevice: {
          mobile: {
            samples: mobileRows.length,
            metrics: buildMetricStats(mobileRows),
          },
          desktop: {
            samples: desktopRows.length,
            metrics: buildMetricStats(desktopRows),
          },
        },
        pages,
        pwa: {
          installedSamples: pwaInstalledSamples,
          installedSharePct: rows.length > 0 ? Math.round((pwaInstalledSamples / rows.length) * 100) : 0,
          swVersions,
          appVersions,
          cacheHitRatePct: cacheHitRate,
          cacheSamples: cacheTracked.length,
        },
        thresholds: CWV_THRESHOLDS,
      };
    } catch (err: any) {
      this.logger.warn(`Failed to query performance summary: ${err?.message}`);
      return {
        periodDays: safeDays,
        totalSamples: 0,
        overall: {},
        byDevice: { mobile: { samples: 0, metrics: {} }, desktop: { samples: 0, metrics: {} } },
        pages: [],
        pwa: {
          installedSamples: 0,
          installedSharePct: 0,
          swVersions: [],
          appVersions: [],
          cacheHitRatePct: null,
          cacheSamples: 0,
        },
        thresholds: CWV_THRESHOLDS,
      };
    }
  }
}
