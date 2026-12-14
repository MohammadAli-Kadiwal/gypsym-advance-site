import { NextResponse } from 'next/server';
import { getSiteUrl } from '@/lib/site-url';

export async function GET() {
  const siteUrl = getSiteUrl().replace(/\/+$/, '');

  const content = `# Gypsym Technology

> Enterprise Commerce & Digital Architecture Studio — Shopify Plus, Headless Storefronts, CRO, and Sovereign AI Infrastructure.

## Core Pages

- [Home](${siteUrl}/): Main studio overview, verified client results, capabilities, and portfolio highlights.
- [Services](${siteUrl}/services): Shopify Plus engineering, conversion rate optimization, custom headless architecture, and advisory services.
- [Portfolio](${siteUrl}/portfolio): Case studies and production storefronts built for global D2C and enterprise brands.
- [About](${siteUrl}/about): Leadership, engineering philosophy, and delivery methodology.
- [Blog](${siteUrl}/blog): Technical architecture guides, CRO playbooks, and commerce benchmarks.
- [ROI Calculator](${siteUrl}/roi-calculator): Estimate conversion rate and revenue uplift.
- [Contact](${siteUrl}/contact): Direct inquiry and architecture advisory.
- [Book a Call](${siteUrl}/book): Schedule an architectural briefing.
`;

  return new NextResponse(content, {
    status: 200,
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
    },
  });
}
