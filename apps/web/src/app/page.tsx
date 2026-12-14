import * as React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPageBySlug, getContactSettings } from '@/lib/api';
import { SectionRenderer } from '@/components/cms/section-renderer';
import { stripInlineMediaFromSections } from '@/lib/strip-inline-media';
import { JsonLd, buildOrganizationSchema } from '@/components/seo/json-ld';
import { getSiteUrl, resolveSiteUrl } from '@/lib/site-url';

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const [page, siteUrl] = await Promise.all([
    getPageBySlug('home'),
    resolveSiteUrl(),
  ]);
  if (!page) {
    return {
      title: 'Home',
    };
  }

  const seo = page.seoMetadata;
  const canonicalUrl = seo?.canonicalUrl || siteUrl;
  const resolvedTitle = seo?.metaTitle || page.title || 'Gypsym Technology | Enterprise Architecture';

  return {
    title: { absolute: resolvedTitle },
    description: seo?.metaDescription || page.description || undefined,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: seo?.ogTitle || resolvedTitle,
      description: seo?.ogDescription || seo?.metaDescription || page.description || undefined,
      images: [{ url: seo?.ogImageUrl || `${canonicalUrl.replace(/\/+$/, '')}/og-default.png` }],
    },
    twitter: {
      card: 'summary_large_image',
      title: seo?.ogTitle || resolvedTitle,
      description: seo?.ogDescription || seo?.metaDescription || page.description || undefined,
      images: [seo?.ogImageUrl || `${canonicalUrl.replace(/\/+$/, '')}/og-default.png`],
    },
    robots: seo?.noIndex ? { index: false, follow: false } : undefined,
  };
}

export default async function HomePage() {
  const [page, contactSettings] = await Promise.all([
    getPageBySlug('home'),
    getContactSettings(),
  ]);

  if (!page) {
    notFound();
  }

  const siteUrl = getSiteUrl();

  const homePageSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: page.title || 'Gypsym Technology',
    description: page.description || page.seoMetadata?.metaDescription,
    url: siteUrl,
    isPartOf: {
      '@type': 'WebSite',
      name: 'Gypsym Technology',
      url: siteUrl,
    },
  };

  let customStructuredData = null;
  if (page.seoMetadata?.structuredData) {
    try {
      customStructuredData =
        typeof page.seoMetadata.structuredData === 'string'
          ? JSON.parse(page.seoMetadata.structuredData)
          : page.seoMetadata.structuredData;
    } catch {
      customStructuredData = null;
    }
  }

  const orgSchema = buildOrganizationSchema({
    name: contactSettings.companyName || 'Gypsym Technology',
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'sales and engineering support',
      email: contactSettings.primaryEmail,
      telephone: contactSettings.primaryPhone,
      availableLanguage: ['English'],
    },
  });

  const optimizedSections = stripInlineMediaFromSections(page.sections, 'home');

  return (
    <div className="w-full">
      <JsonLd data={orgSchema} />
      <JsonLd data={customStructuredData || homePageSchema} />
      <SectionRenderer sections={optimizedSections} />
    </div>
  );
}
