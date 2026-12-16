'use client';

import * as React from 'react';
import {
  Activity,
  Gauge,
  Smartphone,
  Monitor,
  HardDrive,
  Download,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
} from 'lucide-react';
import { fetchApi } from '@/lib/api-client';
import { Badge } from '@/components/ui/badge';
import { AdminContentContainer } from '@/components/layout/admin-page';
import { useRealtimeEvent } from '@/lib/realtime-context';

type CwvStatus = 'good' | 'needs-improvement' | 'poor' | 'no-data';
type MetricKey = 'LCP' | 'INP' | 'CLS' | 'FCP' | 'TTFB' | 'LOAD_TIME';

interface MetricStat {
  p75: number | null;
  avg: number | null;
  count: number;
  status: CwvStatus;
  goodPct: number;
}

interface PagePerfRow {
  pageUrl: string;
  samples: number;
  lcp: MetricStat;
  inp: MetricStat;
  cls: MetricStat;
  fcp: MetricStat;
  ttfb: MetricStat;
  loadTime: MetricStat;
}

interface PerformanceSummary {
  periodDays: number;
  totalSamples: number;
  overall: Record<string, MetricStat>;
  byDevice: {
    mobile: { samples: number; metrics: Record<string, MetricStat> };
    desktop: { samples: number; metrics: Record<string, MetricStat> };
  };
  pages: PagePerfRow[];
  pwa: {
    installedSamples: number;
    installedSharePct: number;
    swVersions: string[];
    appVersions: string[];
    cacheHitRatePct: number | null;
    cacheSamples: number;
  };
}

const METRIC_META: Record<
  MetricKey,
  { label: string; fullName: string; target: string; unit: 'ms' | 's' | 'score' }
> = {
  LCP: { label: 'LCP', fullName: 'Largest Contentful Paint', target: '≤ 2.5s', unit: 's' },
  INP: { label: 'INP', fullName: 'Interaction to Next Paint', target: '≤ 200ms', unit: 'ms' },
  CLS: { label: 'CLS', fullName: 'Cumulative Layout Shift', target: '≤ 0.1', unit: 'score' },
  FCP: { label: 'FCP', fullName: 'First Contentful Paint', target: '≤ 1.8s', unit: 's' },
  TTFB: { label: 'TTFB', fullName: 'Time to First Byte', target: '≤ 800ms', unit: 'ms' },
  LOAD_TIME: { label: 'Load Time', fullName: 'Average Page Load', target: '≤ 3.0s', unit: 's' },
};

function formatMetricValue(key: MetricKey, val: number | null | undefined): string {
  if (val === null || val === undefined) return '—';
  const unit = METRIC_META[key].unit;
  if (unit === 's') return `${(val / 1000).toFixed(2)}s`;
  if (unit === 'score') return val.toFixed(3);
  return `${Math.round(val)}ms`;
}

function StatusBadge({ status }: { status?: CwvStatus }) {
  if (status === 'good') {
    return (
      <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 gap-1">
        <CheckCircle2 className="h-3 w-3" /> Good
      </Badge>
    );
  }
  if (status === 'needs-improvement') {
    return (
      <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30 gap-1">
        <AlertTriangle className="h-3 w-3" /> Needs Improvement
      </Badge>
    );
  }
  if (status === 'poor') {
    return (
      <Badge className="bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30 gap-1">
        <XCircle className="h-3 w-3" /> Poor
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="text-muted-foreground">
      No Data
    </Badge>
  );
}

export default function PerformanceMonitoringPage() {
  const [days, setDays] = React.useState<number>(30);
  const [data, setData] = React.useState<PerformanceSummary | null>(null);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadData = React.useCallback(async (selectedDays: number, silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await fetchApi<{ data?: PerformanceSummary } & PerformanceSummary>(
        `/analytics/performance?days=${selectedDays}&_t=${Date.now()}`
      );
      setData((res as any)?.data || res);
    } catch (err: any) {
      if (!silent) {
        setError(err?.message || 'Unable to load performance telemetry');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadData(days, false);

    // Real-time background polling every 10s when tab is active
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadData(days, true);
      }
    }, 10000);

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        loadData(days, true);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [days, loadData]);

  useRealtimeEvent(['analytics', 'performance'], () => {
    loadData(days, true);
  });

  const metricKeys: MetricKey[] = ['LCP', 'INP', 'CLS', 'FCP', 'TTFB', 'LOAD_TIME'];

  return (
    <AdminContentContainer>
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <Activity className="h-5 w-5 text-primary" />
            <h1 className="text-2xl font-bold tracking-tight">
              Performance &amp; Core Web Vitals
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              {loading ? 'Syncing...' : 'Live'}
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Real-user Google Core Web Vitals (75th percentile), PWA adoption, and Service Worker cache telemetry.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-border bg-card p-1">
            {[
              { value: 1, label: '24h' },
              { value: 7, label: '7d' },
              { value: 30, label: '30d' },
              { value: 90, label: '90d' },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setDays(opt.value)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  days === opt.value
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-500">
          {error}
        </div>
      )}

      {/* Core Web Vitals Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {metricKeys.map((key) => {
          const meta = METRIC_META[key];
          const stat = data?.overall?.[key];
          return (
            <div
              key={key}
              className="rounded-xl border border-border bg-card p-5 shadow-xs flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                    {meta.label} · Target {meta.target}
                  </span>
                  <h2 className="text-sm font-semibold mt-0.5">{meta.fullName}</h2>
                </div>
                <StatusBadge status={stat?.status} />
              </div>

              <div className="flex items-baseline justify-between pt-2">
                <div>
                  <div className="text-3xl font-bold tracking-tight font-mono">
                    {formatMetricValue(key, key === 'LOAD_TIME' ? stat?.avg : stat?.p75)}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {key === 'LOAD_TIME' ? 'Average' : '75th Percentile'} · Avg{' '}
                    {formatMetricValue(key, stat?.avg)}
                  </div>
                </div>
                <div className="text-right text-xs text-muted-foreground">
                  <div>{stat?.count ?? 0} samples</div>
                  {stat && stat.count > 0 && (
                    <div className="text-emerald-600 dark:text-emerald-400 font-medium">
                      {stat.goodPct}% Good
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* PWA & Cache Architecture Status */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2 text-xs font-mono uppercase text-muted-foreground">
            <HardDrive className="h-4 w-4 text-primary" />
            Cache Hit Rate
          </div>
          <div className="text-2xl font-bold mt-2 font-mono">
            {data?.pwa?.cacheHitRatePct !== null && data?.pwa?.cacheHitRatePct !== undefined
              ? `${data.pwa.cacheHitRatePct}%`
              : '—'}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Across {data?.pwa?.cacheSamples ?? 0} measured navigations
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2 text-xs font-mono uppercase text-muted-foreground">
            <Download className="h-4 w-4 text-primary" />
            PWA Installations
          </div>
          <div className="text-2xl font-bold mt-2 font-mono">
            {data?.pwa?.installedSamples ?? 0}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {data?.pwa?.installedSharePct ?? 0}% standalone app sessions
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2 text-xs font-mono uppercase text-muted-foreground">
            <Gauge className="h-4 w-4 text-primary" />
            Service Worker
          </div>
          <div className="text-lg font-bold mt-2 font-mono truncate">
            {data?.pwa?.swVersions?.[0] || 'sw-v2026.12.11.1'}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Active cache lifecycle version
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2 text-xs font-mono uppercase text-muted-foreground">
            <Clock className="h-4 w-4 text-primary" />
            App Version
          </div>
          <div className="text-lg font-bold mt-2 font-mono truncate">
            {data?.pwa?.appVersions?.[0] || '2026.12.11.1'}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Total samples: {data?.totalSamples ?? 0}
          </p>
        </div>
      </div>

      {/* Mobile vs Desktop Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {[
          {
            title: 'Mobile Performance',
            icon: Smartphone,
            device: data?.byDevice?.mobile,
          },
          {
            title: 'Desktop Performance',
            icon: Monitor,
            device: data?.byDevice?.desktop,
          },
        ].map(({ title, icon: Icon, device }) => (
          <div key={title} className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Icon className="h-4 w-4 text-primary" />
                <h2 className="font-semibold text-sm">{title}</h2>
              </div>
              <span className="text-xs text-muted-foreground">
                {device?.samples ?? 0} samples
              </span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {metricKeys.map((key) => {
                const stat = device?.metrics?.[key];
                return (
                  <div key={key} className="rounded-lg bg-muted/40 p-3">
                    <div className="text-[11px] font-mono text-muted-foreground">
                      {METRIC_META[key].label}
                    </div>
                    <div className="text-base font-bold font-mono mt-0.5">
                      {formatMetricValue(key, key === 'LOAD_TIME' ? stat?.avg : stat?.p75)}
                    </div>
                    <div className="mt-1.5">
                      <StatusBadge status={stat?.status} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Page-Wise Performance Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-sm">Page-Wise Performance</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              75th percentile metrics grouped by sanitized route path
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-xs font-mono uppercase text-muted-foreground">
              <tr>
                <th className="text-left px-4 py-3">Page URL</th>
                <th className="text-right px-4 py-3">Samples</th>
                <th className="text-right px-4 py-3">LCP</th>
                <th className="text-right px-4 py-3">INP</th>
                <th className="text-right px-4 py-3">CLS</th>
                <th className="text-right px-4 py-3">FCP</th>
                <th className="text-right px-4 py-3">TTFB</th>
                <th className="text-right px-4 py-3">Avg Load</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {!data?.pages || data.pages.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-muted-foreground text-xs">
                    No real-user Web Vitals recorded yet for the last {days} days. Visit the public site to start collecting telemetry.
                  </td>
                </tr>
              ) : (
                data.pages.map((row) => (
                  <tr key={row.pageUrl} className="hover:bg-muted/20">
                    <td className="px-4 py-3 font-mono text-xs font-medium">{row.pageUrl}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs">{row.samples}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs">
                      {formatMetricValue('LCP', row.lcp?.p75)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs">
                      {formatMetricValue('INP', row.inp?.p75)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs">
                      {formatMetricValue('CLS', row.cls?.p75)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs">
                      {formatMetricValue('FCP', row.fcp?.p75)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs">
                      {formatMetricValue('TTFB', row.ttfb?.p75)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs">
                      {formatMetricValue('LOAD_TIME', row.loadTime?.avg)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminContentContainer>
  );
}
