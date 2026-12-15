import * as React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { 
  ArrowUpRight, 
  Check, 
  ArrowRight, 
  Workflow, 
  CheckCircle2 
} from 'lucide-react';
import { getServiceBySlug, getServices, getPageBySlug } from '@/lib/api';
import { ServicePricingSection } from '@/components/services/service-pricing';
import { ServiceFaqAccordion } from '@/components/services/service-faq';
import { CtaSection } from '@/components/cms/cta-section';
import { PageSectionDto } from '@/lib/cms-types';
import { SubpageHero } from '@/components/ui/subpage-hero';
import { ScrollReveal, AnimatedCounter } from '@/components/motion';
import { JsonLd, buildBreadcrumbsSchema, buildServiceSchema, buildFaqSchema } from '@/components/seo/json-ld';
import { getSiteUrl, resolveSiteUrl } from '@/lib/site-url';

export const revalidate = 60;

interface ServicePageProps {
  params: {
    slug: string;
  };
}

export async function generateStaticParams() {
  const services = await getServices();
  return services.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: ServicePageProps): Promise<Metadata> {
  const [service, siteUrl] = await Promise.all([
    getServiceBySlug(params.slug),
    resolveSiteUrl(),
  ]);
  if (!service) {
    return {
      title: 'Service Not Found | Gypsym Technology',
    };
  }

  const canonicalUrl = (service as any).seoMetadata?.canonicalUrl || `${siteUrl}/services/${service.slug}`;

  const seo = (service as any).seoMetadata;
  const customTitle = seo?.metaTitle;
  const resolvedTitle = customTitle || `${service.title} | Shopify Plus Services | Gypsym Technology`;

  return {
    title: { absolute: resolvedTitle },
    description: seo?.metaDescription || service.tagline || service.shortDescription,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: seo?.ogTitle || resolvedTitle,
      description: seo?.ogDescription || seo?.metaDescription || service.tagline || service.shortDescription,
      images: [
        {
          url:
            seo?.ogImageUrl ||
            (service as any).ogImageUrl ||
            (service as any).heroBackgroundImage ||
            (service as any).imageUrl ||
            (service as any).backgroundImage ||
            '/og-default.png',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: seo?.ogTitle || resolvedTitle,
      description: seo?.ogDescription || seo?.metaDescription || service.tagline || service.shortDescription,
    },
  };
}

export default async function ServiceDetailPage({ params }: ServicePageProps) {
  const [service, allServices, homePage, servicesPage] = await Promise.all([
    getServiceBySlug(params.slug),
    getServices(),
    getPageBySlug('home'),
    getPageBySlug('services').catch(() => null),
  ]);

  if (!service) {
    notFound();
  }

  const servicesHero = servicesPage?.sections?.find(
    (s: any) =>
      s.sectionIdentifier === 'services-hero' ||
      s.componentType === 'HERO' ||
      s.componentType === 'SERVICES' ||
      s.sectionIdentifier === 'services'
  );
  const servicesHeroPayload = (servicesHero?.contentPayload as any) || {};

  const heroBackgroundImage =
    (service as any).heroBackgroundImage ||
    (service as any).imageUrl ||
    (service as any).backgroundImage ||
    (service as any).backgroundImageUrl ||
    servicesHeroPayload.innerHeroBackgroundImage ||
    '/assets/editorial/agency-hero-editorial.png';

  // Filter out current service for "Other Services" section
  const otherServices = allServices.filter((s) => s.slug !== service.slug);

  const rawCtaSection = homePage?.sections?.find(
    (s: any) => s.componentType === 'CTA' || s.sectionIdentifier === 'homepage-cta'
  );

  const ctaSectionToRender: PageSectionDto = rawCtaSection || {
    id: `service-cta-${service.slug}`,
    pageId: `service-${service.slug}`,
    sectionIdentifier: 'service-cta',
    componentType: 'CTA',
    displayOrder: 99,
    isActive: true,
    contentPayload: {
      eyebrow: 'GET IN TOUCH',
      title: `Ready to Elevate Your Store with ${service.title}?`,
      titleHighlight: 'Elevate',
      description:
        'Schedule a 30-minute discovery call with our senior e-commerce engineering leads to review your requirements, technical timeline, and receive a fixed-scope proposal.',
      primaryButton: {
        label: 'Schedule Strategy Call',
        url: `/book?service=${encodeURIComponent(service.title)}`,
        variant: 'primary',
      },
    },
  };

  const breadcrumbSchema = buildBreadcrumbsSchema([
    { name: 'Home', item: '/' },
    { name: 'Services', item: '/services' },
    { name: service.title, item: `/services/${service.slug}` },
  ]);

  const serviceSchema = buildServiceSchema({
    name: service.title,
    description: service.tagline || service.shortDescription || service.detailedContent || service.title,
    url: `${getSiteUrl()}/services/${service.slug}`,
    image: heroBackgroundImage,
    offers: service.pricing?.map((t) => ({
      name: t.name,
      price: t.prices?.[0]?.amount ? t.prices[0].amount.replace(/[^0-9.]/g, '') : undefined,
      priceCurrency: t.prices?.[0]?.currency || 'USD',
    })),
  });

  const faqSchema = service.faqs?.length
    ? buildFaqSchema(
        service.faqs.map((f: any) => ({
          question: f.question,
          answer: f.answer,
        }))
      )
    : null;

  let customStructuredData = null;
  if ((service as any).seoMetadata?.structuredData) {
    try {
      customStructuredData =
        typeof (service as any).seoMetadata.structuredData === 'string'
          ? JSON.parse((service as any).seoMetadata.structuredData)
          : (service as any).seoMetadata.structuredData;
    } catch {
      customStructuredData = null;
    }
  }

  return (
    <div className="w-full bg-[#f4f3ef] dark:bg-[#09090b] min-h-screen">
      <JsonLd data={breadcrumbSchema} />
      <JsonLd data={customStructuredData || serviceSchema} />
      {faqSchema && !customStructuredData && <JsonLd data={faqSchema} />}
      {/* ── 1. Editorial Hero Section using Standard SubpageHero ── */}
      <SubpageHero
        ariaLabel={`${service.title} Hero`}
        backgroundImageUrl={heroBackgroundImage}
        imageAlt={service.title}
        eyebrow={service.category || 'Specialized Capability'}
        titlePrefix={service.title}
        description={service.tagline || service.shortDescription}
        actions={
          <>
            <Link
              href={`/book?service=${encodeURIComponent(service.title)}`}
              className="inline-flex items-center justify-center px-6 sm:px-8 py-3.5 sm:py-4 rounded-full bg-white text-neutral-900 font-semibold text-xs sm:text-sm transition-all duration-300 shadow-md hover:shadow-lg hover:scale-105 active:scale-95 group"
            >
              <span>Schedule Consultation</span>
              <ArrowUpRight className="ml-2 w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
            <Link
              href={`/contact?service=${encodeURIComponent(service.title)}`}
              className="inline-flex items-center justify-center px-6 sm:px-8 py-3.5 sm:py-4 rounded-full bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/25 text-white font-semibold text-xs sm:text-sm transition-all"
            >
              <span>Inquire Now</span>
            </Link>
          </>
        }
        credentials={[
          { label: 'Cost Savings', value: '40–60%', sub: 'vs traditional agencies' },
          { label: 'Page Load Target', value: '< 0.8s', sub: 'Core Web Vitals 90+' },
          { label: 'Code Ownership', value: '100%', sub: 'Direct GitHub access' },
          { label: 'Emergency SLA', value: '< 60 Min', sub: 'Direct Slack channel' },
        ]}
      />

      {/* ── 2. Our Strategic Approach Narrative ── */}
      <section className="w-full py-8 sm:py-10 md:py-12 relative overflow-x-clip">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 md:px-8">
          <ScrollReveal direction="up" intensity="subtle">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-12 items-start">
              <div className="lg:col-span-5 space-y-4">
                <div className="inline-flex items-center gap-2 text-xs font-bold tracking-widest text-[#d9287c] uppercase">
                  <span className="inline-block w-2 h-2 rounded-full bg-[#d9287c]" />
                  <span>OUR STRATEGIC APPROACH</span>
                </div>
                <h2 className="text-3xl sm:text-5xl lg:text-[54px] font-bold tracking-tight text-neutral-900 dark:text-white leading-[1.15] sm:leading-[1.12]">
                  Engineered for Speed, Scalability, and{' '}
                  <span className="font-serif italic font-normal text-neutral-900 dark:text-white">Commercial Lift</span>
                </h2>
                <p className="text-base sm:text-lg text-neutral-700 dark:text-neutral-300 leading-relaxed max-w-2xl">
                  {service.shortDescription}
                </p>

                {/* Technologies Pill Tags */}
                {service.technologies && service.technologies.length > 0 && (
                  <div className="pt-4">
                    <p className="text-xs font-semibold tracking-wider uppercase text-neutral-500 dark:text-neutral-400 mb-2.5">
                      Core Tech Stack & Tooling
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {service.technologies.map((tech, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center px-3 py-1 rounded-lg text-xs font-medium bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 border border-neutral-200/80 dark:border-neutral-800 shadow-xs"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="lg:col-span-7 bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200/80 dark:border-neutral-800 p-6 sm:p-8 space-y-5 shadow-xs">
                <h3 className="text-lg sm:text-xl font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                  <Workflow className="w-5 h-5 text-[#d9287c]" />
                  <span>Deep Technical Implementation</span>
                </h3>
                <p className="text-sm sm:text-[15px] leading-relaxed text-neutral-700 dark:text-neutral-300">
                  {service.detailedContent}
                </p>

                {service.deliverables && service.deliverables.length > 0 && (
                  <div className="pt-3 border-t border-neutral-200/60 dark:border-neutral-800">
                    <p className="text-xs font-semibold tracking-wider uppercase text-neutral-500 dark:text-neutral-400 mb-3">
                      Guaranteed Project Deliverables
                    </p>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {service.deliverables.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-xs sm:text-sm text-neutral-700 dark:text-neutral-300">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* ── 3. Engineering Process (4 Steps) ── */}
      {service.process && service.process.length > 0 && (
        <section className="w-full py-8 sm:py-10 md:py-12 relative overflow-x-clip">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 md:px-8">
            <ScrollReveal direction="up" intensity="subtle">
              <div className="text-center max-w-3xl mx-auto space-y-4 mb-8 sm:mb-10">
                <div className="inline-flex items-center gap-2 text-xs font-bold tracking-widest text-[#d9287c] uppercase">
                  <span className="inline-block w-2 h-2 rounded-full bg-[#d9287c]" />
                  <span>HOW WE EXECUTE</span>
                </div>
                <h2 className="text-3xl sm:text-5xl lg:text-[54px] font-bold tracking-tight text-neutral-900 dark:text-white leading-[1.15] sm:leading-[1.12] whitespace-pre-line">
                  Our 4-Step Engineering{' '}
                  <span className="font-serif italic font-normal text-neutral-900 dark:text-white">Playbook</span>
                </h2>
                <p className="text-base sm:text-lg text-neutral-700 dark:text-neutral-300 leading-relaxed max-w-2xl mx-auto pt-1">
                  A predictable, transparent workflow designed for zero surprises and rapid delivery.
                </p>
              </div>
            </ScrollReveal>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {service.process.map((step, idx) => (
                <ScrollReveal key={idx} direction="up" delay={idx * 80} intensity="subtle">
                  <div className="h-full rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 p-6 flex flex-col justify-between shadow-xs relative overflow-hidden group hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors">
                    <div>
                      <span className="text-3xl sm:text-4xl font-black text-neutral-200 dark:text-neutral-700 group-hover:text-neutral-900 dark:group-hover:text-white transition-colors font-mono">
                        <AnimatedCounter
                          value={step.step}
                          duration={1.2}
                          delay={idx * 150}
                          threshold={0.15}
                          once={false}
                        />
                      </span>
                      <h3 className="mt-3 text-base sm:text-lg font-bold text-neutral-900 dark:text-white">
                        {step.title}
                      </h3>
                      <p className="mt-2 text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                        {step.description}
                      </p>
                    </div>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── 4. Key Benefits Grid (6 Cards) ── */}
      {service.benefits && service.benefits.length > 0 && (
        <section className="w-full py-8 sm:py-10 md:py-12 relative overflow-x-clip">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 md:px-8">
            <ScrollReveal direction="up" intensity="subtle">
              <div className="text-center max-w-3xl mx-auto space-y-4 mb-8 sm:mb-10">
                <div className="inline-flex items-center gap-2 text-xs font-bold tracking-widest text-[#d9287c] uppercase">
                  <span className="inline-block w-2 h-2 rounded-full bg-[#d9287c]" />
                  <span>MEASURABLE IMPACT</span>
                </div>
                <h2 className="text-3xl sm:text-5xl lg:text-[54px] font-bold tracking-tight text-neutral-900 dark:text-white leading-[1.15] sm:leading-[1.12] whitespace-pre-line">
                  Key Benefits for Your{' '}
                  <span className="font-serif italic font-normal text-neutral-900 dark:text-white">Bottom Line</span>
                </h2>
              </div>
            </ScrollReveal>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
              {service.benefits.map((benefit, idx) => (
                <ScrollReveal key={idx} direction="up" delay={idx * 60} intensity="subtle">
                  <div className="h-full rounded-2xl border border-neutral-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 sm:p-7 shadow-xs hover:shadow-md transition-shadow">
                    <div className="w-10 h-10 rounded-xl bg-[#f4f3ef] dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 flex items-center justify-center text-neutral-900 dark:text-white mb-4">
                      <Check className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <h3 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white">
                      {benefit.title}
                    </h3>
                    <p className="mt-2 text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                      {benefit.description}
                    </p>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── 5. Interactive Pricing Tiers ── */}
      <ServicePricingSection pricing={service.pricing} serviceTitle={service.title} />

      {/* ── 6. FAQ Accordion ── */}
      <ServiceFaqAccordion faqs={service.faqs} serviceTitle={service.title} />

      {/* ── 7. Related / Other Services Strip ── */}
      {otherServices.length > 0 && (
        <section className="w-full py-8 sm:py-10 md:py-12 relative overflow-x-clip">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 md:px-8">
            <ScrollReveal direction="up" intensity="subtle">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
                <div>
                  <div className="inline-flex items-center gap-2 text-xs font-bold tracking-widest text-[#d9287c] uppercase mb-2">
                    <span className="inline-block w-2 h-2 rounded-full bg-[#d9287c]" />
                    <span>COMPLEMENTARY SERVICES</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-neutral-900 dark:text-white">
                    Other Ways We Can{' '}
                    <span className="font-serif italic font-normal text-neutral-900 dark:text-white">Help You Scale</span>
                  </h2>
                </div>
                <Link
                  href="/services"
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-neutral-900 dark:text-neutral-200 hover:text-[#d9287c] transition-colors"
                >
                  <span>View All Services</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </ScrollReveal>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
              {otherServices.slice(0, 3).map((other, idx) => (
                <ScrollReveal key={other.slug} direction="up" delay={idx * 80} intensity="subtle">
                  <Link
                    href={`/services/${other.slug}`}
                    className="h-full group rounded-2xl border border-neutral-200/80 dark:border-neutral-800 p-5 sm:p-6 hover:border-neutral-400 dark:hover:border-neutral-700 hover:shadow-md transition-all flex flex-col justify-between bg-white dark:bg-neutral-900 shadow-xs"
                  >
                    <div>
                      {other.category && (
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500 block mb-2">
                          {other.category}
                        </span>
                      )}
                      <h3 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white group-hover:text-neutral-950 dark:group-hover:text-white transition-colors">
                        {other.title}
                      </h3>
                      <p className="mt-2 text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 line-clamp-2">
                        {other.tagline || other.shortDescription}
                      </p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between text-xs font-semibold text-neutral-900 dark:text-neutral-200">
                      <span>Learn more</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </Link>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── 8. Global Conversion CTA Section ── */}
      <section id="service-cta" className="w-full relative overflow-x-clip">
        <ScrollReveal direction="up" intensity="subtle" className="w-full">
          <CtaSection section={ctaSectionToRender} />
        </ScrollReveal>
      </section>
    </div>
  );
}
