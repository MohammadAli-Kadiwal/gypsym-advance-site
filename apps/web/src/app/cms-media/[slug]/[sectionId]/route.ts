import { NextRequest, NextResponse } from 'next/server';
import sharp from 'sharp';
import { getPageBySlug } from '@/lib/api';

const DATA_IMAGE_REGEX = /^data:(image\/(?:png|jpe?g|webp|gif|avif|svg\+xml));base64,(.+)$/i;

function resolveDotPath(obj: unknown, dotPath: string): unknown {
  if (!dotPath) return undefined;
  const parts = dotPath.split('.').filter(Boolean);
  let cur: unknown = obj;
  for (const part of parts) {
    if (cur === null || cur === undefined) return undefined;
    if (Array.isArray(cur)) {
      const idx = Number(part);
      if (!Number.isInteger(idx) || idx < 0 || idx >= cur.length) return undefined;
      cur = cur[idx];
    } else if (typeof cur === 'object') {
      cur = (cur as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return cur;
}

export async function GET(
  request: NextRequest,
  context: { params: { slug: string; sectionId: string } }
) {
  const { slug, sectionId } = context.params;
  const path = request.nextUrl.searchParams.get('path') || '';

  if (!slug || !sectionId || !path) {
    return NextResponse.json({ error: 'Missing media parameters' }, { status: 400 });
  }

  const page = await getPageBySlug(decodeURIComponent(slug));
  if (!page || !Array.isArray(page.sections)) {
    return new NextResponse('Not found', { status: 404 });
  }

  const section = page.sections.find((s) => s.id === sectionId);
  if (!section || !section.contentPayload) {
    return new NextResponse('Not found', { status: 404 });
  }

  const rawValue = resolveDotPath(section.contentPayload, path);
  if (typeof rawValue !== 'string') {
    return new NextResponse('Not found', { status: 404 });
  }

  const match = rawValue.match(DATA_IMAGE_REGEX);
  if (!match || !match[1] || !match[2]) {
    return new NextResponse('Invalid media format', { status: 400 });
  }

  const mimeType = match[1].toLowerCase();
  const base64Data = match[2];
  const rawBuffer = Buffer.from(base64Data, 'base64');

  // Serve SVG directly without rasterization
  if (mimeType === 'image/svg+xml') {
    return new NextResponse(new Uint8Array(rawBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  }

  try {
    // Convert large raster images (e.g. multi-MB PNGs) to compressed WebP
    const optimized = await sharp(rawBuffer)
      .rotate()
      .resize({ width: 1920, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();

    return new NextResponse(new Uint8Array(optimized), {
      status: 200,
      headers: {
        'Content-Type': 'image/webp',
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch {
    return new NextResponse(new Uint8Array(rawBuffer), {
      status: 200,
      headers: {
        'Content-Type': mimeType,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  }
}
