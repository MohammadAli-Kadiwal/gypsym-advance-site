'use client';

import * as React from 'react';
import { RefreshCw, WifiOff, Wifi, X } from 'lucide-react';

export const APP_VERSION = '2026.12.11.2';
export const SW_VERSION = 'sw-v2026.12.11.2';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt(): Promise<void>;
}

export function PwaManager() {
  const [waitingWorker, setWaitingWorker] = React.useState<ServiceWorker | null>(null);
  const [showUpdateBanner, setShowUpdateBanner] = React.useState(false);
  const [isUpdating, setIsUpdating] = React.useState(false);

  const [isOffline, setIsOffline] = React.useState(false);
  const [showRestoredBanner, setShowRestoredBanner] = React.useState(false);

  const [installPrompt, setInstallPrompt] = React.useState<BeforeInstallPromptEvent | null>(null);
  const [showInstallBanner, setShowInstallBanner] = React.useState(false);

  const refreshingRef = React.useRef(false);
  const userRequestedUpdateRef = React.useRef(false);
  const laterTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  // 1. Register Service Worker & Listen for Updates
  React.useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    let registrationRef: ServiceWorkerRegistration | null = null;
    let lastUpdateCheck = Date.now();
    const hadControllerOnLoad = Boolean(navigator.serviceWorker.controller);

    const handleControllerChange = () => {
      // Only reload when an existing controller is replaced by a user-triggered update
      if (!hadControllerOnLoad || !userRequestedUpdateRef.current || refreshingRef.current) {
        return;
      }
      refreshingRef.current = true;
      window.location.reload();
    };

    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);

    const registerSw = async () => {
      try {
        const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
        registrationRef = reg;

        // If an updated worker is already waiting
        if (reg.waiting && navigator.serviceWorker.controller) {
          setWaitingWorker(reg.waiting);
          setShowUpdateBanner(true);
        }

        // Detect new installing worker
        reg.addEventListener('updatefound', () => {
          const newWorker = reg.installing;
          if (!newWorker) return;

          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              setWaitingWorker(newWorker);
              setShowUpdateBanner(true);
            }
          });
        });
      } catch {
        // Service worker registration failed silently
      }
    };

    if (document.readyState === 'complete') {
      registerSw();
    } else {
      window.addEventListener('load', registerSw, { once: true });
    }

    // Check for updates when returning to tab (throttled to every 5 mins)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && registrationRef) {
        const now = Date.now();
        if (now - lastUpdateCheck > 5 * 60 * 1000) {
          lastUpdateCheck = now;
          registrationRef.update().catch(() => {});
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('load', registerSw);
      if (laterTimerRef.current) clearTimeout(laterTimerRef.current);
    };
  }, []);

  // 2. Offline / Online Connectivity Detection
  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    setIsOffline(!navigator.onLine);

    let restoredTimer: ReturnType<typeof setTimeout> | null = null;

    const handleOffline = () => {
      setIsOffline(true);
      setShowRestoredBanner(false);
    };

    const handleOnline = () => {
      setIsOffline(false);
      setShowRestoredBanner(true);
      if (restoredTimer) clearTimeout(restoredTimer);
      restoredTimer = setTimeout(() => setShowRestoredBanner(false), 3500);
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      if (restoredTimer) clearTimeout(restoredTimer);
    };
  }, []);

  // 3. PWA Install Prompt (Add to Home Screen)
  React.useEffect(() => {
    if (typeof window === 'undefined') return;

    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true;

    if (isStandalone) {
      try {
        localStorage.setItem('gypsym_pwa_installed', 'true');
      } catch {}
      return;
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      const promptEvent = e as BeforeInstallPromptEvent;
      setInstallPrompt(promptEvent);

      try {
        const dismissedAt = Number(localStorage.getItem('gypsym_pwa_install_dismissed') || '0');
        // Do not re-prompt within 7 days of dismissal
        if (Date.now() - dismissedAt > 7 * 24 * 60 * 60 * 1000) {
          setShowInstallBanner(true);
        }
      } catch {
        setShowInstallBanner(true);
      }
    };

    const handleAppInstalled = () => {
      setInstallPrompt(null);
      setShowInstallBanner(false);
      try {
        localStorage.setItem('gypsym_pwa_installed', 'true');
      } catch {}
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleUpdateNow = () => {
    if (!waitingWorker) return;
    setIsUpdating(true);
    userRequestedUpdateRef.current = true;
    waitingWorker.postMessage({ type: 'SKIP_WAITING' });
  };

  const handleUpdateLater = () => {
    setShowUpdateBanner(false);
    if (laterTimerRef.current) clearTimeout(laterTimerRef.current);
    // Remind again in 10 minutes if the user hasn't updated
    laterTimerRef.current = setTimeout(() => {
      if (waitingWorker) {
        setShowUpdateBanner(true);
      }
    }, 10 * 60 * 1000);
  };

  const handleInstallClick = async () => {
    if (!installPrompt) return;
    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        try {
          localStorage.setItem('gypsym_pwa_installed', 'true');
        } catch {}
      }
    } finally {
      setInstallPrompt(null);
      setShowInstallBanner(false);
    }
  };

  const handleDismissInstall = () => {
    setShowInstallBanner(false);
    try {
      localStorage.setItem('gypsym_pwa_install_dismissed', String(Date.now()));
    } catch {}
  };

  return (
    <>
      {/* Offline / Connection Restored Banner */}
      {isOffline && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-4 z-[9990] flex items-center gap-2.5 rounded-xl border border-amber-500/30 bg-neutral-950/95 px-4 py-2.5 text-xs font-medium text-amber-200 shadow-xl backdrop-blur-md"
        >
          <WifiOff className="h-4 w-4 text-amber-400 shrink-0" />
          <span>You&apos;re offline — cached pages remain available.</span>
        </div>
      )}

      {!isOffline && showRestoredBanner && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-4 z-[9990] flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-neutral-950/95 px-4 py-2.5 text-xs font-medium text-emerald-300 shadow-xl backdrop-blur-md"
        >
          <Wifi className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>Connection restored — back online.</span>
        </div>
      )}

      {/* Automatic Cache Update Notification */}
      {showUpdateBanner && (
        <div
          role="alertdialog"
          aria-label="Website update available"
          className="fixed bottom-4 right-4 z-[9995] max-w-sm rounded-2xl border border-neutral-800 bg-neutral-950/95 p-4 text-white shadow-2xl backdrop-blur-md"
        >
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#98c22a]/15 text-[#98c22a]">
              <RefreshCw className={`h-4 w-4 ${isUpdating ? 'animate-spin' : ''}`} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white">
                🚀 A new version of the website is available.
              </p>
              <p className="mt-1 text-xs text-neutral-400">
                Refresh to load the latest improvements and assets.
              </p>
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={handleUpdateNow}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#98c22a] px-3 py-1.5 text-xs font-semibold text-neutral-950 hover:bg-[#a9d435] disabled:opacity-60 transition-colors"
                >
                  {isUpdating ? 'Updating...' : 'Update Now'}
                </button>
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={handleUpdateLater}
                  className="inline-flex items-center rounded-lg border border-neutral-800 px-3 py-1.5 text-xs font-medium text-neutral-300 hover:bg-neutral-900 transition-colors"
                >
                  Later
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Subtle Add-to-Home-Screen Install Prompt */}
      {!showUpdateBanner && showInstallBanner && installPrompt && (
        <div
          role="region"
          aria-label="Install Gypsym App"
          className="fixed bottom-4 right-4 z-[9992] max-w-xs rounded-2xl border border-neutral-200 bg-white/95 p-3.5 shadow-xl backdrop-blur-md"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-neutral-900 p-1 shadow-xs overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/icon-192x192.png"
                alt="Gypsym"
                width={36}
                height={36}
                className="h-full w-full rounded-lg object-contain"
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-neutral-900">
                Install Gypsym App
              </p>
              <p className="mt-0.5 text-[11px] text-neutral-600">
                Fast access &amp; offline support from your home screen.
              </p>
              <div className="mt-2.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleInstallClick}
                  className="rounded-lg bg-neutral-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-neutral-800 transition-colors"
                >
                  Install
                </button>
                <button
                  type="button"
                  onClick={handleDismissInstall}
                  className="rounded-lg px-2 py-1 text-[11px] font-medium text-neutral-500 hover:text-neutral-800 transition-colors"
                >
                  Not now
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDismissInstall}
              aria-label="Dismiss install prompt"
              className="text-neutral-400 hover:text-neutral-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
