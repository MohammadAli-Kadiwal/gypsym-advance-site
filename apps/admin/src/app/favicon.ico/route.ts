import { NextResponse } from 'next/server';
import { API_CONFIG } from '@/lib/api/config';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  const noCacheHeaders = {
    'Cache-Control': 'no-cache, no-store, must-revalidate',
    Pragma: 'no-cache',
    Expires: '0',
  };

  try {
    const res = await fetch(`${API_CONFIG.baseURL}/branding`, {
      cache: 'no-store',
    });
    let favicon: string | undefined;

    if (res.ok) {
      const json = await res.json();
      favicon = json?.data?.favicon || json?.favicon;
    }

    if (!favicon || favicon === '/favicon.ico') {
      const seoRes = await fetch(`${API_CONFIG.baseURL}/seo/public/global`, {
        cache: 'no-store',
      });
      if (seoRes.ok) {
        const seoJson = await seoRes.json();
        const seoFavicon = seoJson?.data?.favicon || seoJson?.favicon;
        if (seoFavicon && seoFavicon !== '/favicon.ico') {
          favicon = seoFavicon;
        }
      }
    }

    if (favicon && favicon.startsWith('data:')) {
      const match = favicon.match(/^data:([^;]+);base64,(.+)$/);
      if (match && match[1] && match[2]) {
        const mimeType = match[1];
        const base64Data = match[2];
        const buffer = Buffer.from(base64Data, 'base64');
        return new NextResponse(new Uint8Array(buffer), {
          status: 200,
          headers: {
            'Content-Type': mimeType,
            ...noCacheHeaders,
          },
        });
      }
    }

    if (favicon && favicon !== '/favicon.ico') {
      const backendOrigin = API_CONFIG.baseURL.replace(/\/api\/v1\/?$/, '');
      const targetUrl =
        favicon.startsWith('http://') || favicon.startsWith('https://')
          ? favicon
          : `${backendOrigin}${favicon.startsWith('/') ? '' : '/'}${favicon}`;

      const assetRes = await fetch(targetUrl, { cache: 'no-store' });
      if (assetRes.ok) {
        const contentType = assetRes.headers.get('content-type') || 'image/x-icon';
        const arrayBuf = await assetRes.arrayBuffer();
        return new NextResponse(new Uint8Array(arrayBuf), {
          status: 200,
          headers: {
            'Content-Type': contentType,
            ...noCacheHeaders,
          },
        });
      }
    }
  } catch (err) {
    console.error('Error serving admin dynamic favicon:', err);
  }

  // Fallback default SVG favicon
  const defaultSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32"><rect width="32" height="32" rx="6" fill="#0f172a"/><path d="M9 16L16 8L23 16L16 24L9 16Z" fill="#98c22a"/></svg>`;
  return new NextResponse(defaultSvg, {
    status: 200,
    headers: {
      'Content-Type': 'image/svg+xml',
      ...noCacheHeaders,
    },
  });
}
