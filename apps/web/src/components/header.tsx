import * as React from 'react';
import { getHeaderData, getServices, getPublishedPages } from '@/lib/api';
import { HeaderView } from './header-view';

/**
 * Dynamic CMS Header (Server Component).
 * Fetches navigation tree, branding, header config, active services,
 * and published CMS pages to auto-populate the site header.
 */
export async function Header() {
  const [headerData, services, cmsPages] = await Promise.all([
    getHeaderData(),
    getServices().catch(() => []),
    getPublishedPages().catch(() => []),
  ]);

  const slimServices = (services || []).map((s) => ({
    id: s.id,
    slug: s.slug,
    title: s.title,
    tagline: s.tagline,
    shortDescription: s.shortDescription,
    iconName: s.iconName,
  })) as typeof services;

  const slimBrand = headerData.branding
    ? {
        id: headerData.branding.id,
        companyName: headerData.branding.companyName,
        logoLight: headerData.branding.logoLight,
        logoDark: headerData.branding.logoDark,
      }
    : null;

  return (
    <HeaderView
      navigation={headerData.navigation}
      brand={slimBrand as any}
      config={headerData.config}
      services={slimServices}
      cmsPages={cmsPages}
    />
  );
}
