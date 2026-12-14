'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import type Lenis from 'lenis';

interface SmoothScrollContextType {
  lenis: Lenis | null;
  scrollTo: (target: string | number | HTMLElement, options?: Record<string, any>) => void;
}

const SmoothScrollContext = React.createContext<SmoothScrollContextType>({
  lenis: null,
  scrollTo: () => {},
});

export const useSmoothScroll = () => React.useContext(SmoothScrollContext);

export function SmoothScrollProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const lenisRef = React.useRef<Lenis | null>(null);

  React.useEffect(() => {
    // Respect reduced-motion preferences and use native hardware scrolling on mobile/touch devices
    if (typeof window === 'undefined') return;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
    if (mediaQuery.matches || isCoarsePointer || window.innerWidth < 1024) return;

    let isDisposed = false;
    let rafId = 0;
    let idleHandle: number | null = null;
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;
    let handleResize: (() => void) | null = null;
    let handleAnchorClick: ((e: MouseEvent) => void) | null = null;

    const initLenis = () => {
      if (isDisposed) return;
      // Dynamically import Lenis only on desktop viewports after idle so mobile & initial TBT stay clean
      import('lenis').then(({ default: LenisCtor }) => {
        if (isDisposed) return;

        const lenis = new LenisCtor({
          duration: 1.2,
          easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          orientation: 'vertical',
          gestureOrientation: 'vertical',
          smoothWheel: true,
          wheelMultiplier: 1,
          touchMultiplier: 1.6,
          autoResize: true,
        });

        lenisRef.current = lenis;
        (window as any).lenis = lenis;

        function raf(time: number) {
          if (isDisposed) return;
          lenis.raf(time);
          rafId = requestAnimationFrame(raf);
        }
        rafId = requestAnimationFrame(raf);

        handleResize = () => {
          lenis.resize();
        };
        window.addEventListener('resize', handleResize, { passive: true });

        handleAnchorClick = (e: MouseEvent) => {
          const target = (e.target as HTMLElement)?.closest('a');
          if (!target) return;
          const href = target.getAttribute('href');
          if (href && href.startsWith('#') && href.length > 1) {
            const id = href.slice(1);
            const element = document.getElementById(id) || document.querySelector(href);
            if (element) {
              e.preventDefault();
              lenis.scrollTo(element as HTMLElement, { offset: -20, duration: 1.2 });
            }
          }
        };
        document.addEventListener('click', handleAnchorClick);
      });
    };

    const w = window as any;
    if (typeof w.requestIdleCallback === 'function') {
      idleHandle = w.requestIdleCallback(initLenis, { timeout: 2000 });
    } else {
      fallbackTimer = setTimeout(initLenis, 1000);
    }

    return () => {
      isDisposed = true;
      if (idleHandle !== null && typeof w.cancelIdleCallback === 'function') {
        w.cancelIdleCallback(idleHandle);
      }
      if (fallbackTimer !== null) clearTimeout(fallbackTimer);
      if (rafId) cancelAnimationFrame(rafId);
      if (handleResize) window.removeEventListener('resize', handleResize);
      if (handleAnchorClick) document.removeEventListener('click', handleAnchorClick);
      lenisRef.current?.destroy();
      lenisRef.current = null;
      delete (window as any).lenis;
    };
  }, []);

  // On route change across any page, recalculate scroll dimensions and reset to top
  React.useEffect(() => {
    if (typeof window !== 'undefined' && !window.location.hash) {
      window.scrollTo(0, 0);
      lenisRef.current?.scrollTo(0, { immediate: true });
    }
    const timer = setTimeout(() => {
      lenisRef.current?.resize();
    }, 50);
    return () => clearTimeout(timer);
  }, [pathname]);

  const scrollTo = React.useCallback(
    (target: string | number | HTMLElement, options?: Record<string, any>) => {
      if (lenisRef.current) {
        lenisRef.current.scrollTo(target as any, options);
      } else if (typeof window !== 'undefined') {
        if (typeof target === 'number') {
          window.scrollTo({ top: target, behavior: 'smooth' });
        } else if (typeof target === 'string') {
          const el = document.querySelector(target);
          el?.scrollIntoView({ behavior: 'smooth' });
        } else if (target instanceof HTMLElement) {
          target.scrollIntoView({ behavior: 'smooth' });
        }
      }
    },
    []
  );

  return (
    <SmoothScrollContext.Provider value={{ lenis: lenisRef.current, scrollTo }}>
      {children}
    </SmoothScrollContext.Provider>
  );
}
