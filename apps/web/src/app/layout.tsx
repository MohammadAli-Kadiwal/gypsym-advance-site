import type { Metadata, Viewport } from 'next';
import dynamic from 'next/dynamic';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/600.css';
import './globals.css';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { ThemeProvider, themeInitScript } from '@/components/theme-provider';

const SearchModal = dynamic(
  () => import('@/components/search-modal').then((mod) => mod.SearchModal),
  { ssr: false }
);

const PwaManager = dynamic(
  () => import('@/components/pwa/pwa-manager').then((mod) => mod.PwaManager),
  { ssr: false }
);

const WebVitalsReporter = dynamic(
  () => import('@/components/pwa/web-vitals-reporter').then((mod) => mod.WebVitalsReporter),
  { ssr: false }
);

const SeasonalEffectsOverlay = dynamic(
  () =>
    import('@/components/seasonal/seasonal-effects-overlay').then(
      (mod) => mod.SeasonalEffectsOverlay
    ),
  { ssr: false }
);

const FloatingActionButton = dynamic(
  () =>
    import('@/components/floating-action-button').then(
      (mod) => mod.FloatingActionButton
    ),
  { ssr: false }
);

import { DynamicBrandStyleTag } from '@/components/branding-provider';
import { SmoothScrollProvider } from '@/components/smooth-scroll-provider';
import { RouteProgressBar } from '@/components/motion';
import {
  getHeaderData,
  getScriptSettings,
  getPublicGlobalSeo,
  getSeasonalEffectSettings,
} from '@/lib/api';
import { getFloatingButtonSettings } from '@/lib/api/cms';
import { ScriptInjector } from '@/components/script-injector';
import { getSiteUrl } from '@/lib/site-url';

export const viewport: Viewport = {
  themeColor: '#0f172a',
  width: 'device-width',
  initialScale: 1,
};

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getPublicGlobalSeo().catch(() => null);

  const siteName = seo?.siteName || 'Gypsym Technology';
  const defaultTitle = seo?.defaultTitle || `${siteName} | Enterprise Architecture`;
  const description = seo?.defaultDescription || undefined;
  const keywords = seo?.defaultKeywords || [];
  const baseUrl = (seo?.canonicalBaseUrl || seo?.siteUrl || getSiteUrl()).replace(/\/+$/, '');
  const defaultOg = seo?.defaultOgImage || seo?.ogDefaultImage || `${baseUrl}/og-default.png`;
  const ogImage = [{ url: defaultOg }];
  const twitterCard = (seo?.twitterCard as any) || 'summary_large_image';

  return {
    title: {
      default: defaultTitle,
      template: '%s',
    },
    description,
    keywords: keywords.length > 0 ? keywords : undefined,
    authors: seo?.defaultAuthor ? [{ name: seo.defaultAuthor }] : [{ name: siteName }],
    metadataBase: new URL(baseUrl.startsWith('http') ? baseUrl : `https://${baseUrl}`),
    alternates: {
      canonical: baseUrl,
    },
    openGraph: {
      type: 'website',
      locale: seo?.defaultLocale || 'en_US',
      url: baseUrl,
      siteName: siteName,
      title: defaultTitle,
      description,
      images: ogImage,
    },
    twitter: {
      card: twitterCard,
      title: defaultTitle,
      description,
      images: ogImage?.[0]?.url ? [ogImage[0].url] : undefined,
      creator: seo?.twitterHandle || undefined,
    },
    icons: {
      icon: [
        {
          url: seo?.favicon || '/favicon.ico',
          type: (seo?.favicon?.includes('svg') || seo?.favicon?.startsWith('data:image/svg'))
            ? 'image/svg+xml'
            : 'image/x-icon',
        },
        {
          url: '/icons/icon-192x192.png',
          sizes: '192x192',
          type: 'image/png',
        },
      ],
      shortcut: seo?.favicon || '/favicon.ico',
      apple: '/icons/apple-touch-icon.png',
    },
    manifest: '/manifest.webmanifest',
    appleWebApp: {
      capable: true,
      statusBarStyle: 'black-translucent',
      title: siteName,
    },
    robots: seo?.robotsIndex === false ? { index: false, follow: false } : { index: true, follow: true },
    verification: {
      google: seo?.googleVerification || undefined,
      other: {
        ...(seo?.bingVerification ? { 'msvalidate.01': seo.bingVerification } : {}),
        ...(seo?.yandexVerification ? { yandex: seo.yandexVerification } : {}),
      },
    },
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [headerData, scriptSettings, globalSeo, seasonalEffects, floatingButton] = await Promise.all([
    getHeaderData(),
    getScriptSettings().catch(() => null),
    getPublicGlobalSeo().catch(() => null),
    getSeasonalEffectSettings().catch(() => null),
    getFloatingButtonSettings().catch(() => null),
  ]);

  const companyName = globalSeo?.organizationName || headerData.branding?.companyName || 'Gypsym Technology';
  const siteUrl = globalSeo?.siteUrl || getSiteUrl();
  const logoUrl = globalSeo?.organizationLogo || headerData.branding?.logoLight || `${siteUrl}/logo.svg`;
  const socialProfiles = (globalSeo?.socialProfiles || []).map((s) => s.url).filter(Boolean);

  // Dynamic Organization & WebSite JSON-LD Schema
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: companyName,
      url: siteUrl,
      logo: logoUrl,
      description: globalSeo?.organizationDescription || undefined,
      email: globalSeo?.email || undefined,
      telephone: globalSeo?.phone || undefined,
      address: globalSeo?.address
        ? {
            '@type': 'PostalAddress',
            streetAddress: globalSeo.address,
            addressCountry: globalSeo.country || undefined,
          }
        : undefined,
      sameAs: socialProfiles.length > 0 ? socialProfiles : undefined,
      contactPoint: globalSeo?.phone
        ? {
            '@type': 'ContactPoint',
            telephone: globalSeo.phone,
            contactType: 'Customer Service & Architecture Advisory',
            areaServed: 'Worldwide',
          }
        : undefined,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: companyName,
      url: siteUrl,
      description: globalSeo?.siteDescription || undefined,
    },
  ];

  const rawFavicon =
    globalSeo?.favicon && (globalSeo.favicon.startsWith('data:') || globalSeo.favicon.startsWith('http') || globalSeo.favicon.startsWith('/'))
      ? globalSeo.favicon
      : headerData.branding?.favicon || '/favicon.ico';
  const isSvg = rawFavicon.includes('svg') || rawFavicon.startsWith('data:image/svg');

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="referrer" content="strict-origin-when-cross-origin" />
        <link rel="icon" type={isSvg ? 'image/svg+xml' : 'image/x-icon'} href={rawFavicon} />
        <link rel="shortcut icon" href={rawFavicon} />
        <link rel="apple-touch-icon" href={rawFavicon} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <script
          id="gypsym-theme-init"
          dangerouslySetInnerHTML={{ __html: themeInitScript }}
        />
        <DynamicBrandStyleTag tokens={{ faviconUrl: rawFavicon }} />
        <ScriptInjector settings={scriptSettings} />
      </head>
      <body
        className={`min-h-screen flex flex-col justify-between bg-[#f4f3ef] font-sans text-neutral-900 antialiased selection:bg-lime-200`}
        suppressHydrationWarning
      >
        <ThemeProvider defaultTheme="light">
          <SmoothScrollProvider>
            <RouteProgressBar />
            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
            <SearchModal />
            <SeasonalEffectsOverlay config={seasonalEffects} />
            <FloatingActionButton config={floatingButton} />
            <PwaManager />
            <WebVitalsReporter />
          </SmoothScrollProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
