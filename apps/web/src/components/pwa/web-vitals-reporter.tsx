'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import { onLCP, onINP, onCLS, onFCP, onTTFB, type Metric } from 'web-vitals';
import { API_CONFIG } from '@/lib/api/config';
import { APP_VERSION, SW_VERSION } from './pwa-manager';

interface QueuedMetric {
  metricName: 'LCP' | 'INP' | 'CLS' | 'FCP' | 'TTFB' | 'LOAD_TIME';
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
  delta?: number;
  metricId?: string;
  pageUrl: string;
  navigationType?: string;
  deviceType: 'mobile' | 'desktop' | 'tablet';
  connectionType?: string;
  cacheStatus?: string;
  swVersion: string;
  appVersion: string;
  pwaInstalled: boolean;
}

function getDeviceType(): 'mobile' | 'desktop' | 'tablet' {
  if (typeof window === 'undefined') return 'desktop';
  const w = window.innerWidth;
  if (w < 768) return 'mobile';
  if (w < 1024) return 'tablet';
  return 'desktop';
}

function isPwaInstalled(): boolean {
  if (typeof window === 'undefined') return false;
  if (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as any).standalone === true
  ) {
    return true;
  }
  try {
    return localStorage.getItem('gypsym_pwa_installed') === 'true';
  } catch {
    return false;
  }
}

function getConnectionType(): string | undefined {
  if (typeof navigator === 'undefined') return undefined;
  const conn = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection;
  return conn?.effectiveType || undefined;
}

function getCacheStatus(): string {
  if (typeof window === 'undefined') return 'network';
  try {
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    if (nav && nav.transferSize === 0 && nav.decodedBodySize > 0) {
      return 'sw-hit';
    }
    if (typeof navigator !== 'undefined' && navigator.serviceWorker?.controller) {
      return 'sw-active';
    }
  } catch {}
  return 'network';
}

export function WebVitalsReporter() {
  const pathname = usePathname();
  const queueRef = React.useRef<QueuedMetric[]>([]);
  const flushTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentPathRef = React.useRef<string>('/');
  const routeStartRef = React.useRef<number>(0);
  const isFirstMountRef = React.useRef<boolean>(true);

  const flushMetrics = React.useCallback(() => {
    if (queueRef.current.length === 0) return;
    const batch = queueRef.current.splice(0, 25);
    const endpoint = `${API_CONFIG.baseURL}/analytics/web-vitals`;
    const payload = JSON.stringify({ metrics: batch });

    try {
      if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
        const blob = new Blob([payload], { type: 'application/json' });
        const sent = navigator.sendBeacon(endpoint, blob);
        if (sent) return;
      }
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    } catch {
      // Never throw telemetry errors to the user
    }
  }, []);

  const enqueueMetric = React.useCallback(
    (item: QueuedMetric) => {
      queueRef.current.push(item);
      if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
      if (queueRef.current.length >= 5) {
        flushMetrics();
      } else {
        flushTimerRef.current = setTimeout(flushMetrics, 3000);
      }
    },
    [flushMetrics]
  );

  // Track pathname cleanly without query strings
  React.useEffect(() => {
    currentPathRef.current = pathname || '/';

    if (isFirstMountRef.current) {
      isFirstMountRef.current = false;
      return;
    }

    // Measure SPA route transition render time
    routeStartRef.current = performance.now();
    const rafId = requestAnimationFrame(() => {
      const duration = Math.max(1, Math.round(performance.now() - routeStartRef.current));
      enqueueMetric({
        metricName: 'LOAD_TIME',
        value: duration,
        rating: duration <= 3000 ? 'good' : duration <= 5000 ? 'needs-improvement' : 'poor',
        pageUrl: currentPathRef.current,
        navigationType: 'spa-route',
        deviceType: getDeviceType(),
        connectionType: getConnectionType(),
        cacheStatus: getCacheStatus(),
        swVersion: SW_VERSION,
        appVersion: APP_VERSION,
        pwaInstalled: isPwaInstalled(),
      });
    });

    return () => cancelAnimationFrame(rafId);
  }, [pathname, enqueueMetric]);

  // Register Google Core Web Vitals listeners once
  React.useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleMetric = (metric: Metric) => {
      const name = metric.name as QueuedMetric['metricName'];
      enqueueMetric({
        metricName: name,
        value: Number(metric.value.toFixed(name === 'CLS' ? 4 : 2)),
        rating: metric.rating,
        delta: Number(metric.delta.toFixed(name === 'CLS' ? 4 : 2)),
        metricId: metric.id,
        pageUrl: currentPathRef.current || window.location.pathname || '/',
        navigationType: metric.navigationType || 'navigate',
        deviceType: getDeviceType(),
        connectionType: getConnectionType(),
        cacheStatus: getCacheStatus(),
        swVersion: SW_VERSION,
        appVersion: APP_VERSION,
        pwaInstalled: isPwaInstalled(),
      });
    };

    onLCP(handleMetric);
    onINP(handleMetric);
    onCLS(handleMetric);
    onFCP(handleMetric);
    onTTFB(handleMetric);

    // Record full initial page load time after load event completes
    const recordInitialLoad = () => {
      setTimeout(() => {
        try {
          const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
          if (nav && nav.loadEventEnd > 0) {
            const loadMs = Math.round(nav.loadEventEnd - nav.startTime);
            if (loadMs > 0 && loadMs < 600000) {
              enqueueMetric({
                metricName: 'LOAD_TIME',
                value: loadMs,
                rating: loadMs <= 3000 ? 'good' : loadMs <= 5000 ? 'needs-improvement' : 'poor',
                pageUrl: currentPathRef.current || window.location.pathname || '/',
                navigationType: nav.type || 'navigate',
                deviceType: getDeviceType(),
                connectionType: getConnectionType(),
                cacheStatus: getCacheStatus(),
                swVersion: SW_VERSION,
                appVersion: APP_VERSION,
                pwaInstalled: isPwaInstalled(),
              });
            }
          }
        } catch {}
      }, 200);
    };

    if (document.readyState === 'complete') {
      recordInitialLoad();
    } else {
      window.addEventListener('load', recordInitialLoad, { once: true });
    }

    const handleVisibilityHidden = () => {
      if (document.visibilityState === 'hidden') {
        flushMetrics();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityHidden);
    window.addEventListener('pagehide', flushMetrics);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityHidden);
      window.removeEventListener('pagehide', flushMetrics);
      window.removeEventListener('load', recordInitialLoad);
      if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
      flushMetrics();
    };
  }, [enqueueMetric, flushMetrics]);

  return null;
}
