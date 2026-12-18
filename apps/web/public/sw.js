/* eslint-disable no-restricted-globals */
/**
 * Gypsym Technology — Production Service Worker
 * Intelligent multi-tier caching, offline fallback, and safe lifecycle updates.
 */

const APP_VERSION = '2026.12.18.1';
const SW_VERSION = 'sw-v2026.12.18.1';

const STATIC_CACHE = `gypsym-static-${SW_VERSION}`;
const PAGES_CACHE = `gypsym-pages-${SW_VERSION}`;
const IMAGE_CACHE = `gypsym-images-${SW_VERSION}`;
const API_CACHE = `gypsym-api-${SW_VERSION}`;

const VALID_CACHES = [STATIC_CACHE, PAGES_CACHE, IMAGE_CACHE, API_CACHE];

const MAX_IMAGE_ENTRIES = 80;
const MAX_PAGE_ENTRIES = 30;
const MAX_API_ENTRIES = 40;

const PRECACHE_ASSETS = [
  '/offline',
  '/manifest.webmanifest',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  '/favicon.ico',
];

const PUBLIC_SAFE_API_PREFIXES = [
  '/api/v1/pages',
  '/api/v1/header',
  '/api/v1/footer',
  '/api/v1/branding',
  '/api/v1/services',
  '/api/v1/portfolio',
  '/api/v1/seo/public',
  '/api/v1/blog',
];

async function trimCache(cacheName, maxItems) {
  try {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    if (keys.length > maxItems) {
      const deleteCount = keys.length - maxItems;
      for (let i = 0; i < deleteCount; i++) {
        await cache.delete(keys[i]);
      }
    }
  } catch {
    // Ignore cache trim errors
  }
}

function isSafeToCacheResponse(response) {
  if (!response || !response.ok) return false;
  if (response.type === 'opaque') return false;
  const cacheControl = response.headers.get('Cache-Control') || '';
  if (cacheControl.includes('no-store') || cacheControl.includes('private')) {
    return false;
  }
  return true;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(STATIC_CACHE);
      // Pre-cache core shell & offline fallback without failing install if one optional asset misses
      await Promise.allSettled(
        PRECACHE_ASSETS.map(async (url) => {
          try {
            const res = await fetch(url, { cache: 'reload' });
            if (res.ok) {
              await cache.put(url, res);
            }
          } catch {
            // Skip unreachable precache asset
          }
        })
      );

      // On first-ever install (no existing controller), activate immediately
      if (!self.registration.active) {
        await self.skipWaiting();
      }
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // Claim clients first so controllerchange fires immediately on user update
      await self.clients.claim();
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames.map((name) => {
          if (!VALID_CACHES.includes(name)) {
            return caches.delete(name);
          }
          return Promise.resolve();
        })
      );
    })()
  );
});

self.addEventListener('message', (event) => {
  if (!event.data) return;
  if (event.data.type === 'SKIP_WAITING') {
    event.waitUntil(Promise.resolve(self.skipWaiting()));
  } else if (event.data.type === 'GET_VERSION' && event.ports?.[0]) {
    event.ports[0].postMessage({
      swVersion: SW_VERSION,
      appVersion: APP_VERSION,
    });
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // 1. Only handle GET requests over HTTP/HTTPS
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // 2. Never intercept admin, auth, private APIs, or authenticated requests
  if (
    url.pathname.startsWith('/admin') ||
    url.pathname.startsWith('/_next/webpack-hmr') ||
    request.headers.has('Authorization')
  ) {
    return;
  }

  const isSameOrigin = url.origin === self.location.origin;

  // 3. API requests: Network First ONLY for whitelisted public GET endpoints
  if (url.pathname.startsWith('/api/')) {
    const isPublicSafeApi = PUBLIC_SAFE_API_PREFIXES.some((prefix) =>
      url.pathname.startsWith(prefix)
    );
    if (!isPublicSafeApi) return;

    event.respondWith(
      (async () => {
        try {
          const networkResponse = await fetch(request);
          if (isSafeToCacheResponse(networkResponse)) {
            const cache = await caches.open(API_CACHE);
            cache.put(request, networkResponse.clone());
            trimCache(API_CACHE, MAX_API_ENTRIES);
          }
          return networkResponse;
        } catch {
          const cached = await caches.match(request);
          if (cached) return cached;
          return new Response(
            JSON.stringify({ success: false, message: 'Offline', offline: true }),
            {
              status: 503,
              headers: { 'Content-Type': 'application/json' },
            }
          );
        }
      })()
    );
    return;
  }

  // 4. Versioned Next.js Static Assets & Fonts: Cache First
  if (
    isSameOrigin &&
    (url.pathname.startsWith('/_next/static/') ||
      url.pathname.startsWith('/icons/') ||
      url.pathname === '/manifest.webmanifest' ||
      url.pathname === '/favicon.ico' ||
      /\.(?:woff2?|ttf|eot)$/i.test(url.pathname))
  ) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        const networkResponse = await fetch(request);
        if (isSafeToCacheResponse(networkResponse)) {
          const cache = await caches.open(STATIC_CACHE);
          cache.put(request, networkResponse.clone());
        }
        return networkResponse;
      })()
    );
    return;
  }

  // 5. Images: Stale-While-Revalidate with entry limit
  if (
    (isSameOrigin &&
      (url.pathname.startsWith('/images/') ||
        url.pathname.startsWith('/uploads/') ||
        url.pathname.startsWith('/cms-media/') ||
        url.pathname.startsWith('/_next/image'))) ||
    /\.(?:webp|avif|png|jpe?g|gif|svg|ico)$/i.test(url.pathname)
  ) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(IMAGE_CACHE);
        const cached = await cache.match(request);
        const fetchPromise = fetch(request)
          .then((networkResponse) => {
            if (isSafeToCacheResponse(networkResponse)) {
              cache.put(request, networkResponse.clone());
              trimCache(IMAGE_CACHE, MAX_IMAGE_ENTRIES);
            }
            return networkResponse;
          })
          .catch(() => null);

        if (cached) {
          event.waitUntil(fetchPromise);
          return cached;
        }
        const fresh = await fetchPromise;
        return fresh || new Response('', { status: 404 });
      })()
    );
    return;
  }

  // 6. HTML Navigation Requests: Network First with Offline Fallback
  if (
    request.mode === 'navigate' &&
    isSameOrigin &&
    !request.headers.get('RSC') &&
    !url.searchParams.has('_rsc')
  ) {
    event.respondWith(
      (async () => {
        try {
          const networkResponse = await fetch(request);
          const contentType = networkResponse.headers.get('Content-Type') || '';
          if (isSafeToCacheResponse(networkResponse) && contentType.includes('text/html')) {
            const cache = await caches.open(PAGES_CACHE);
            cache.put(request, networkResponse.clone());
            trimCache(PAGES_CACHE, MAX_PAGE_ENTRIES);
          }
          return networkResponse;
        } catch {
          const cachedPage = await caches.match(request);
          if (cachedPage) return cachedPage;
          const offlineFallback = await caches.match('/offline');
          if (offlineFallback) return offlineFallback;
          return new Response(
            '<!doctype html><html><body style="font-family:sans-serif;padding:2rem;text-align:center"><h1>Offline</h1><p>Please check your internet connection and try again.</p></body></html>',
            { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
          );
        }
      })()
    );
  }
});
