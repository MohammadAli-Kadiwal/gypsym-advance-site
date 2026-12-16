'use client';

import * as React from 'react';
import Link from 'next/link';
import { WifiOff, RefreshCw, Home, ArrowRight } from 'lucide-react';

export default function OfflinePage() {
  const [isOnline, setIsOnline] = React.useState(false);

  React.useEffect(() => {
    setIsOnline(navigator.onLine);
    const handleOnline = () => {
      setIsOnline(true);
      window.location.reload();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-16 bg-[#f4f3ef] dark:bg-[#09090b]">
      <div className="max-w-lg w-full rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-8 sm:p-10 shadow-sm text-center">
        <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-neutral-900 dark:bg-neutral-800 text-[#98c22a]">
          <WifiOff className="h-7 w-7" />
        </div>

        <p className="text-xs font-mono uppercase tracking-[0.2em] text-neutral-500 dark:text-neutral-400 mb-2">
          Offline Mode
        </p>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-neutral-900 dark:text-white mb-3">
          You&apos;re currently offline
        </h1>
        <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-400 mb-8 leading-relaxed">
          {isOnline
            ? 'Connection restored! Reloading the latest version...'
            : 'This page has not been cached yet. You can retry your connection or open any previously visited page.'}
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-8">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-neutral-900 dark:bg-white px-5 py-2.5 text-sm font-medium text-white dark:text-neutral-950 hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors"
          >
            <RefreshCw className="h-4 w-4" />
            Try Again
          </button>
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 px-5 py-2.5 text-sm font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors"
          >
            <Home className="h-4 w-4" />
            Go to Homepage
          </Link>
        </div>

        <div className="border-t border-neutral-100 dark:border-neutral-800 pt-5 text-left">
          <p className="text-xs font-mono uppercase tracking-wider text-neutral-400 mb-3">
            Quick Navigation
          </p>
          <div className="grid grid-cols-2 gap-2 text-sm">
            {[
              { label: 'Services', href: '/services' },
              { label: 'Portfolio', href: '/portfolio' },
              { label: 'About', href: '/about' },
              { label: 'Contact', href: '/contact' },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center justify-between rounded-lg border border-neutral-100 dark:border-neutral-800 px-3 py-2 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
              >
                <span>{item.label}</span>
                <ArrowRight className="h-3.5 w-3.5 text-neutral-400" />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
