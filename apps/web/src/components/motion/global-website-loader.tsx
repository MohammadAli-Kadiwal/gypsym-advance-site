'use client';

import { BrandSettingsDto } from '@/lib/cms-types';

interface GlobalWebsiteLoaderProps {
  brand?: BrandSettingsDto | null;
}

/**
 * Non-blocking loader stub: initial SSR HTML/Hero renders immediately
 * so First Contentful Paint (FCP) and Largest Contentful Paint (LCP)
 * are never delayed by an opaque full-screen overlay.
 */
export function GlobalWebsiteLoader(_props: GlobalWebsiteLoaderProps) {
  return null;
}
