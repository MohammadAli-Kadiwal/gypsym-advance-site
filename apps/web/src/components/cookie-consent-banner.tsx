'use client';

import * as React from 'react';
import Link from 'next/link';
import { Cookie, X } from 'lucide-react';

export const COOKIE_CONSENT_KEY = 'gypsym_cookie_consent';
export const COOKIE_CONSENT_EVENT = 'gypsym_cookie_consent_change';

export function CookieConsentBanner() {
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    try {
      const saved = localStorage.getItem(COOKIE_CONSENT_KEY);
      if (!saved) {
        const t = setTimeout(() => setVisible(true), 1200);
        return () => clearTimeout(t);
      }
    } catch {
      // Ignore storage errors
    }
    return undefined;
  }, []);

  const saveConsent = (choice: 'accepted' | 'essential') => {
    try {
      localStorage.setItem(COOKIE_CONSENT_KEY, choice);
      document.cookie = `${COOKIE_CONSENT_KEY}=${choice}; path=/; max-age=31536000; SameSite=Lax`;
      window.dispatchEvent(new CustomEvent(COOKIE_CONSENT_EVENT, { detail: choice }));
    } catch {
      // Ignore storage errors
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <aside
      aria-label="Cookie Consent"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl rounded-2xl border border-neutral-200/90 dark:border-neutral-800 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md text-neutral-900 dark:text-neutral-100 shadow-2xl px-4 py-3.5 sm:px-5 sm:py-4 animate-in fade-in slide-in-from-bottom-4 duration-300"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="h-8 w-8 rounded-xl bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center shrink-0 text-neutral-700 dark:text-neutral-200 mt-0.5">
            <Cookie className="h-4 w-4" />
          </div>
          <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
            We use essential cookies for site functionality and optional analytics cookies to improve performance. Read our{' '}
            <Link
              href="/cookies"
              className="font-semibold text-neutral-900 dark:text-white underline underline-offset-2 hover:text-[#d9287c]"
            >
              Cookie Policy
            </Link>
            .
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
          <button
            type="button"
            onClick={() => saveConsent('essential')}
            className="px-3 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors cursor-pointer"
          >
            Essential Only
          </button>
          <button
            type="button"
            onClick={() => saveConsent('accepted')}
            className="px-3.5 py-1.5 rounded-xl bg-neutral-900 dark:bg-white text-xs font-semibold text-white dark:text-neutral-950 hover:opacity-90 transition-opacity cursor-pointer"
          >
            Accept All
          </button>
          <button
            type="button"
            onClick={() => saveConsent('essential')}
            className="p-1 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
            aria-label="Dismiss cookie banner"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
}
