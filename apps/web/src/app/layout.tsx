import type { Metadata, Viewport } from 'next';
import dynamic from 'next/dynamic';
import localFont from 'next/font/local';
import './globals.css';

const inter = localFont({
  src: [
    { path: './fonts/inter-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './fonts/inter-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: './fonts/inter-latin-600-normal.woff2', weight: '600', style: 'normal' },
    { path: './fonts/inter-latin-700-normal.woff2', weight: '700', style: 'normal' },
  ],
  display: 'swap',
  variable: '--font-inter',
});

const instrumentSerif = localFont({
  src: [
    { path: './fonts/instrument-serif-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './fonts/instrument-serif-latin-400-italic.woff2', weight: '400', style: 'italic' },
  ],
  display: 'swap',
  variable: '--font-instrument-serif',
});

const jetbrainsMono = localFont({
  src: [
    { path: './fonts/jetbrains-mono-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './fonts/jetbrains-mono-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: './fonts/jetbrains-mono-latin-600-normal.woff2', weight: '600', style: 'normal' },
  ],
  display: 'swap',
  variable: '--font-jetbrains-mono',
});
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { ThemeProvider } from '@/components/theme-provider';
import { getThemeInitScript } from '@/lib/theme-script';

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

const SiteChatbot = dynamic(
  () =>
    import('@/components/chatbot/site-chatbot').then((mod) => mod.SiteChatbot),
  { ssr: false }
);

const CookieConsentBanner = dynamic(
  () =>
    import('@/components/cookie-consent-banner').then((mod) => mod.CookieConsentBanner),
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
import { getFloatingButtonSettings, getChatbotSettings } from '@/lib/api/cms';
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
  const safeFavicon =
    seo?.favicon && !(seo.favicon.startsWith('data:') && seo.favicon.length > 4096)
      ? seo.favicon
      : '/favicon.ico';
  const safeOg =
    (seo?.defaultOgImage && !(seo.defaultOgImage.startsWith('data:') && seo.defaultOgImage.length > 4096) ? seo.defaultOgImage : null) ||
    (seo?.ogDefaultImage && !(seo.ogDefaultImage.startsWith('data:') && seo.ogDefaultImage.length > 4096) ? seo.ogDefaultImage : null) ||
    `${baseUrl}/og-default.png`;
  const defaultOg = safeOg;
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
          url: safeFavicon,
          type: (safeFavicon.includes('svg') || safeFavicon.startsWith('data:image/svg'))
            ? 'image/svg+xml'
            : 'image/x-icon',
        },
        {
          url: '/icons/icon-192x192.png',
          sizes: '192x192',
          type: 'image/png',
        },
      ],
      shortcut: safeFavicon,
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
  const [headerData, scriptSettings, globalSeo, seasonalEffects, floatingButton, chatbotConfig] = await Promise.all([
    getHeaderData(),
    getScriptSettings().catch(() => null),
    getPublicGlobalSeo().catch(() => null),
    getSeasonalEffectSettings().catch(() => null),
    getFloatingButtonSettings().catch(() => null),
    getChatbotSettings().catch(() => null),
  ]);

  const companyName = globalSeo?.organizationName || headerData.branding?.companyName || 'Gypsym Technology';
  const siteUrl = globalSeo?.siteUrl || getSiteUrl();
  const rawLogo = globalSeo?.organizationLogo || headerData.branding?.logoLight || `${siteUrl}/logo.svg`;
  const logoUrl = rawLogo.startsWith('data:') && rawLogo.length > 4096 ? `${siteUrl}/logo.svg` : rawLogo;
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

  const candidateFavicon =
    globalSeo?.favicon && (globalSeo.favicon.startsWith('data:') || globalSeo.favicon.startsWith('http') || globalSeo.favicon.startsWith('/'))
      ? globalSeo.favicon
      : headerData.branding?.favicon || '/favicon.ico';
  const rawFavicon =
    candidateFavicon.startsWith('data:') && candidateFavicon.length > 4096
      ? '/favicon.ico'
      : candidateFavicon;
  const isSvg = rawFavicon.includes('svg') || rawFavicon.startsWith('data:image/svg');

  const serverDefaultTheme: 'dark' | 'light' | 'system' =
    headerData.branding?.defaultTheme === 'dark' ||
    headerData.branding?.defaultTheme === 'light' ||
    headerData.branding?.defaultTheme === 'system'
      ? headerData.branding.defaultTheme
      : 'light';

  return (
    <html lang="en" className={`${inter.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable}`} suppressHydrationWarning>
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
          dangerouslySetInnerHTML={{ __html: getThemeInitScript(serverDefaultTheme) }}
        />
        <DynamicBrandStyleTag tokens={{ faviconUrl: rawFavicon }} />
        <ScriptInjector settings={scriptSettings} />
      </head>
      <body
        className="min-h-screen flex flex-col justify-between bg-[#f4f3ef] dark:bg-[#09090b] font-sans text-neutral-900 dark:text-neutral-100 antialiased selection:bg-lime-200 dark:selection:bg-lime-900/50"
        suppressHydrationWarning
      >
        <ThemeProvider defaultTheme={serverDefaultTheme}>
          <SmoothScrollProvider>
            <RouteProgressBar />
            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
            <SearchModal />
            <SeasonalEffectsOverlay config={seasonalEffects} />
            <FloatingActionButton config={floatingButton} />
            <SiteChatbot
              config={chatbotConfig}
              hasFloatingButton={Boolean(floatingButton?.enabled && floatingButton?.url)}
              floatingButtonPosition={floatingButton?.position}
            />
            <CookieConsentBanner />
            <PwaManager faviconUrl={rawFavicon} appName={companyName} />
            <WebVitalsReporter />
          </SmoothScrollProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
