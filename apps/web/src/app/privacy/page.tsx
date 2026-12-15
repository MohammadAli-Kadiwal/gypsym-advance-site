import * as React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { JsonLd, buildBreadcrumbsSchema, buildWebPageSchema } from '@/components/seo/json-ld';
import { ScrollReveal } from '@/components/motion';
import { getSiteUrl } from '@/lib/site-url';
import { getContactSettings } from '@/lib/api';

export const metadata: Metadata = {
  title: 'Privacy Policy | Gypsym Technology',
  description: 'Enterprise Data Protection, GDPR Compliance, and Global Sovereignty Governance for Gypsym Technology clients.',
};

export default async function PrivacyPolicyPage() {
  const contact = await getContactSettings();
  const lastUpdated = 'September 22, 2026';

  const breadcrumbs = buildBreadcrumbsSchema([
    { name: 'Home', item: '/' },
    { name: 'Privacy Policy', item: '/privacy' },
  ]);

  const webPageSchema = buildWebPageSchema({
    name: 'Privacy Policy & Data Sovereignty | Gypsym Technology',
    description: 'Enterprise Data Protection, GDPR Compliance, and Global Sovereignty Governance for Gypsym Technology clients.',
    url: `${getSiteUrl()}/privacy`,
  });

  return (
    <main className="min-h-screen bg-[#fcfcfb] dark:bg-[#09090b] text-neutral-900 dark:text-neutral-100 pt-28 sm:pt-32 lg:pt-36 pb-20 relative overflow-x-clip">
      <JsonLd data={breadcrumbs} />
      <JsonLd data={webPageSchema} />
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Navigation Breadcrumb */}
        <ScrollReveal direction="down" delay={40}>
          <div className="mb-8">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-xs font-mono text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Gypsym Home</span>
            </Link>
          </div>
        </ScrollReveal>

        {/* Header */}
        <ScrollReveal direction="up" intensity="subtle">
          <header className="border-b border-neutral-200 dark:border-neutral-800 pb-10 mb-12">
            <div className="flex flex-wrap items-center gap-2.5 mb-4">
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60 text-xs font-mono font-semibold flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>GDPR & CCPA Compliant</span>
              </span>
              <span className="text-xs font-mono text-neutral-400">
                Last Revised: {lastUpdated}
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-neutral-900 dark:text-white">
              Privacy Policy & Data Sovereignty
            </h1>
            <p className="mt-4 text-base sm:text-lg text-neutral-600 dark:text-neutral-400 max-w-3xl leading-relaxed">
              Gypsym Technology Inc. is dedicated to protecting client confidential data, high-frequency commerce telemetry, and operational intelligence through zero-trust architectures and strict compliance standards.
            </p>
          </header>
        </ScrollReveal>

        {/* Content Body */}
        <ScrollReveal direction="up" delay={80} intensity="subtle">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Quick Nav / Table of Contents */}
          <aside className="lg:col-span-4 order-2 lg:order-1">
            <div className="sticky top-28 p-6 rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 space-y-4">
              <h3 className="text-xs font-mono font-bold tracking-wider text-neutral-400 uppercase">
                Table of Contents
              </h3>
              <nav className="space-y-2 text-xs font-medium text-neutral-600 dark:text-neutral-400">
                <a href="#section-1" className="block hover:text-neutral-900 dark:hover:text-white transition-colors">
                  1. Corporate Commitment & Scope
                </a>
                <a href="#section-2" className="block hover:text-neutral-900 dark:hover:text-white transition-colors">
                  2. Information We Collect & Process
                </a>
                <a href="#section-3" className="block hover:text-neutral-900 dark:hover:text-white transition-colors">
                  3. Legal Basis for Processing (GDPR/CCPA)
                </a>
                <a href="#section-4" className="block hover:text-neutral-900 dark:hover:text-white transition-colors">
                  4. Cryptographic Standards & Storage
                </a>
                <a href="#section-5" className="block hover:text-neutral-900 dark:hover:text-white transition-colors">
                  5. Subprocessors & Cloud Infrastructure
                </a>
                <a href="#section-6" className="block hover:text-neutral-900 dark:hover:text-white transition-colors">
                  6. Client Data Rights & Portability
                </a>
                <a href="#section-7" className="block hover:text-neutral-900 dark:hover:text-white transition-colors">
                  7. Data Protection Officer (DPO) Contact
                </a>
              </nav>

              <div className="pt-4 border-t border-neutral-200/60 dark:border-neutral-800 text-[11px] text-neutral-500 dark:text-neutral-400 space-y-1">
                <p>Enterprise Legal Entity:</p>
                <p className="font-mono text-neutral-800 dark:text-neutral-200 font-semibold">Gypsym Technology Inc.</p>
                <p>Registration: Delaware, US</p>
              </div>
            </div>
          </aside>

          {/* Legal Text */}
          <article className="lg:col-span-8 order-1 lg:order-2 space-y-10 text-sm sm:text-base text-neutral-700 dark:text-neutral-300 leading-relaxed font-sans">
            <section id="section-1" className="space-y-3">
              <h2 className="text-lg sm:text-xl font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                <span>1. Corporate Commitment & Scope</span>
              </h2>
              <p>
                This Privacy Policy establishes how Gypsym Technology Inc. (&quot;Gypsym&quot;, &quot;we&quot;, &quot;our&quot;, or &quot;us&quot;) handles proprietary source code, e-commerce transactions, operational telemetry, and personal information collected when you access our platforms, engage our senior engineering services, or interact with our digital infrastructure.
              </p>
              <p>
                Our core operational principle is data minimization: we never monetize, sell, or disclose proprietary client architectural code or customer behavioral data to unverified third parties.
              </p>
            </section>

            <section id="section-2" className="space-y-3">
              <h2 className="text-lg sm:text-xl font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                <span>2. Information We Collect & Process</span>
              </h2>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong className="text-neutral-900 dark:text-white">Technical Credentials & API Tokens:</strong> Scoped OAuth tokens, webhook secrets, and encrypted repository access keys necessary to perform storefront deployment and cloud orchestration.
                </li>
                <li>
                  <strong className="text-neutral-900 dark:text-white">Engagement & Advisory Communications:</strong> Direct architectural requirements, SLA preferences, discovery schedules, and enterprise inquiries submitted through our verified portal.
                </li>
                <li>
                  <strong className="text-neutral-900 dark:text-white">Telemetry & Performance Logs:</strong> Server response timings, edge CDN cache hit ratios, and anonymous error traces required to guarantee 99.99% system availability.
                </li>
              </ul>
            </section>

            <section id="section-3" className="space-y-3">
              <h2 className="text-lg sm:text-xl font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                <span>3. Legal Basis for Processing (GDPR & CCPA)</span>
              </h2>
              <p>
                We process personal information under the following statutory grounds:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
                  <div className="font-semibold text-neutral-900 dark:text-white text-xs font-mono uppercase mb-1">
                    Contractual Necessity
                  </div>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400">
                    Executing Master Service Agreements (MSAs), delivering engineering milestones, and fulfilling client SLAs.
                  </p>
                </div>
                <div className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
                  <div className="font-semibold text-neutral-900 dark:text-white text-xs font-mono uppercase mb-1">
                    Legitimate Interest
                  </div>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400">
                    Maintaining zero-trust perimeter defense, mitigating DDoS vectors, and auditing infrastructural integrity.
                  </p>
                </div>
              </div>
            </section>

            <section id="section-4" className="space-y-3">
              <h2 className="text-lg sm:text-xl font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                <span>4. Cryptographic Standards & Storage</span>
              </h2>
              <p>
                All data at rest is secured via AES-256-GCM encryption with automated KMS key rotation. All communications in-transit require mandatory TLS 1.3 encryption with strict HSTS preloading.
              </p>
              <p>
                Access to client repositories and cloud environments is enforced via continuous cryptographic session attestation and hardware security key (FIDO2/WebAuthn) multi-factor authentication.
              </p>
            </section>

            <section id="section-5" className="space-y-3">
              <h2 className="text-lg sm:text-xl font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                <span>5. Subprocessors & Cloud Infrastructure</span>
              </h2>
              <p>
                Gypsym partners exclusively with ISO 27001 and SOC 2 Type II certified cloud providers located in the United States and the European Economic Area:
              </p>
              <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
                <li>Amazon Web Services (AWS) — Core Cloud Infrastructure & Encrypted Compute</li>
                <li>Cloudflare Enterprise — Global Edge Anycast Network & WAF Protection</li>
                <li>GitHub Enterprise — Secure Source Code Versioning & Audit Logging</li>
              </ul>
            </section>

            <section id="section-6" className="space-y-3">
              <h2 className="text-lg sm:text-xl font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                <span>6. Client Data Rights & Portability</span>
              </h2>
              <p>
                Under applicable regional statutes (including GDPR Chapter III and CCPA §1798.100), you have the right to inspect, export, correct, or permanently delete personal records retained in our active databases.
              </p>
              <p>
                Data export requests are fulfilled in standard machine-readable formats (JSON/CSV) within 30 calendar days upon identity verification.
              </p>
            </section>

            <section id="section-7" className="space-y-3 pt-4 border-t border-neutral-200 dark:border-neutral-800">
              <h2 className="text-lg sm:text-xl font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                <span>7. Data Protection Officer (DPO) Contact</span>
              </h2>
              <p>
                For questions concerning our data sovereignty frameworks or to exercise statutory privacy rights, contact our Data Protection Officer directly:
              </p>
              <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs font-mono space-y-1">
                <div>Email: <a href={`mailto:${contact.securityEmail || 'security@gypsym.com'}`} className="text-blue-600 dark:text-blue-400 underline">{contact.securityEmail || 'security@gypsym.com'}</a></div>
                <div>Alternative: <a href={`mailto:${contact.primaryEmail || 'hello@gypsym.com'}`} className="text-blue-600 dark:text-blue-400 underline">{contact.primaryEmail || 'hello@gypsym.com'}</a></div>
                <div>Postal Address: {contact.legalName || 'Gypsym Technology'}, {contact.headquartersAddress}</div>
              </div>
            </section>
          </article>
        </div>
      </ScrollReveal>
      </div>
    </main>
  );
}
