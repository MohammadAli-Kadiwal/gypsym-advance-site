import crypto from 'crypto';
import type { PageSectionDto } from './cms-types';

const INLINE_DATA_IMAGE_THRESHOLD = 4096;
const DATA_IMAGE_PREFIX = /^data:image\/(png|jpe?g|webp|gif|avif|svg\+xml);base64,/i;

function shortHash(value: string): string {
  return crypto.createHash('sha1').update(value).digest('hex').slice(0, 10);
}

function rewritePayloadNode(
  node: unknown,
  pageSlug: string,
  sectionId: string,
  pathParts: string[]
): unknown {
  if (typeof node === 'string') {
    if (node.length > INLINE_DATA_IMAGE_THRESHOLD && DATA_IMAGE_PREFIX.test(node)) {
      const encodedSlug = pageSlug
        .split('/')
        .map((s) => encodeURIComponent(s))
        .join('/');
      const pathParam = encodeURIComponent(pathParts.join('.'));
      return `/cms-media/${encodedSlug}/${encodeURIComponent(sectionId)}?path=${pathParam}&v=${shortHash(node)}`;
    }
    return node;
  }

  if (Array.isArray(node)) {
    let changed = false;
    const nextArr = node.map((item, idx) => {
      const rewritten = rewritePayloadNode(item, pageSlug, sectionId, [...pathParts, String(idx)]);
      if (rewritten !== item) changed = true;
      return rewritten;
    });
    return changed ? nextArr : node;
  }

  if (node && typeof node === 'object') {
    let changed = false;
    const nextObj: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(node as Record<string, unknown>)) {
      const rewritten = rewritePayloadNode(val, pageSlug, sectionId, [...pathParts, key]);
      if (rewritten !== val) changed = true;
      nextObj[key] = rewritten;
    }
    return changed ? nextObj : node;
  }

  return node;
}

/**
 * Replaces large inline base64 data:image URIs in CMS section payloads with
 * cacheable `/cms-media/...` URLs so multi-megabyte images are not serialized
 * repeatedly into SSR HTML and RSC payloads.
 */
export function stripInlineMediaFromSections(
  sections: PageSectionDto[] | undefined,
  pageSlug: string
): PageSectionDto[] | undefined {
  if (!sections || sections.length === 0) return sections;
  const slug = pageSlug || 'home';

  return sections.map((section) => {
    if (!section.contentPayload) return section;
    const rewrittenPayload = rewritePayloadNode(
      section.contentPayload,
      slug,
      section.id,
      []
    ) as Record<string, any>;

    if (rewrittenPayload === section.contentPayload) {
      return section;
    }

    return {
      ...section,
      contentPayload: rewrittenPayload,
    };
  });
}
