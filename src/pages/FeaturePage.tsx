import React, { useEffect, useMemo } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import LandingNav from "@/components/LandingNav";
import { LandingLegalLinks } from "@/components/LandingLegalLinks";
import { BrandLogo } from "@/components/BrandLogo";
import { BRAND } from "@/constants/branding";
import { FEATURE_PAGES, FEATURE_LIST, type FeatureSlug } from "@/seo/features";
import { buildFaqJsonLd } from "@/seo/site-seo";
import "@/styles/landing-terminal.css";

const isSlug = (v: string | undefined): v is FeatureSlug =>
  !!v && Object.prototype.hasOwnProperty.call(FEATURE_PAGES, v);

const FeatureFlowDiagram: React.FC<{ title: string; steps: string[] }> = ({ title, steps }) => (
  <figure className="landing-glass-card overflow-hidden rounded-sm p-5 sm:p-6">
    <figcaption className="mb-5 font-headline text-xs font-bold uppercase tracking-widest text-[#aef833]">
      {title}
    </figcaption>
    <svg
      viewBox={`0 0 ${Math.max(steps.length * 140, 280)} 72`}
      className="h-auto w-full max-w-full"
      role="img"
      aria-label={`${title}: ${steps.join(" → ")}`}
    >
      {steps.map((step, i) => {
        const x = i * 140 + 8;
        return (
          <g key={step}>
            <rect x={x} y={12} width={112} height={40} rx={2} fill="#141b2b" stroke="#424a35" strokeOpacity={0.5} />
            <text
              x={x + 56}
              y={36}
              textAnchor="middle"
              fill="#dce2f7"
              style={{ fontSize: 11, fontFamily: "ui-sans-serif, system-ui, sans-serif" }}
            >
              {step}
            </text>
            {i < steps.length - 1 && (
              <path
                d={`M ${x + 116} 32 H ${x + 136}`}
                stroke="#aef833"
                strokeWidth={1.5}
                markerEnd="url(#feature-arrow)"
              />
            )}
          </g>
        );
      })}
      <defs>
        <marker id="feature-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill="#aef833" />
        </marker>
      </defs>
    </svg>
  </figure>
);

const FeaturePage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const valid = isSlug(slug);
  const page = valid ? FEATURE_PAGES[slug] : null;

  const others = useMemo(
    () => (page ? FEATURE_LIST.filter((f) => f.slug !== page.slug) : []),
    [page],
  );

  useEffect(() => {
    if (!page) return;
    const scriptId = "commohedge-feature-faq-jsonld";
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.id = scriptId;
      script.type = "application/ld+json";
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(buildFaqJsonLd(page.faqs));
    return () => {
      document.getElementById(scriptId)?.remove();
    };
  }, [page]);

  if (!page) return <Navigate to="/commodity-hedging-software" replace />;

  return (
    <div className="landing-terminal-root dark min-h-screen overflow-x-hidden bg-[#0c1322] font-sans text-[#dce2f7]">
      <LandingNav />

      <main id="main-content" className="pt-[3.5rem] sm:pt-[4.5rem] md:pt-[5.5rem]" tabIndex={-1}>
        <section className="relative overflow-hidden px-4 py-14 sm:px-6 sm:py-20 md:px-12 md:py-24">
          <div className="pointer-events-none absolute inset-0" aria-hidden>
            <div className="landing-grid absolute inset-0 opacity-35" />
            <div className="landing-spotlight absolute inset-0 opacity-45" />
          </div>
          <div className="relative mx-auto max-w-5xl">
            <p className="mb-4 font-headline text-[10px] font-bold uppercase tracking-[0.3em] text-[#aef833]">
              {page.eyebrow}
            </p>
            <h1 className="mb-6 max-w-4xl font-headline text-3xl font-bold uppercase tracking-tighter text-white sm:text-5xl md:text-6xl">
              {page.h1}
            </h1>
            <p className="mb-10 max-w-3xl text-base font-light leading-relaxed text-[#c1caaf] sm:text-lg">
              {page.lead}
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link
                to="/request-access"
                className="landing-btn-industrial landing-industrial-gradient inline-flex items-center justify-center px-8 py-4 font-headline text-sm font-bold uppercase tracking-widest text-[#213600]"
              >
                {page.ctaLabel}
              </Link>
              <Link
                to="/commodity-hedging-software"
                className="landing-btn-industrial inline-flex items-center justify-center border border-[#424a35]/40 px-8 py-4 font-headline text-sm font-bold uppercase tracking-widest text-white"
              >
                Commodity hedging software
              </Link>
            </div>
          </div>
        </section>

        {/* Hero screenshot — LCP candidate */}
        <section className="border-t border-[#424a35]/15 bg-[#070e1d] px-4 py-10 sm:px-6 md:px-12 md:py-14">
          <div className="mx-auto max-w-5xl">
            <figure className="overflow-hidden rounded-sm border border-[#424a35]/25 bg-[#070e1d]">
              <img
                src={page.screenshot.src}
                alt={page.screenshot.alt}
                width={page.screenshot.width}
                height={page.screenshot.height}
                fetchPriority="high"
                decoding="async"
                className="block h-auto w-full bg-[#070e1d]"
              />
              <figcaption className="border-t border-[#424a35]/20 px-4 py-4 text-sm text-[#c1caaf] sm:px-5">
                {page.screenshot.caption}
              </figcaption>
            </figure>
          </div>
        </section>

        <section className="border-t border-[#424a35]/15 px-4 py-14 sm:px-6 md:px-12 md:py-20">
          <div className="mx-auto grid max-w-5xl gap-10 md:grid-cols-2">
            <div>
              <h2 className="mb-5 font-headline text-2xl font-bold uppercase tracking-tighter text-white sm:text-3xl">
                What you get
              </h2>
              <ul className="space-y-3">
                {page.highlights.map((h) => (
                  <li key={h} className="flex gap-3 text-sm leading-relaxed text-[#c1caaf] sm:text-base">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#aef833]" />
                    {h}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="mb-5 font-headline text-2xl font-bold uppercase tracking-tighter text-white sm:text-3xl">
                How it works
              </h2>
              <ol className="space-y-4">
                {page.howItWorks.map((step, idx) => (
                  <li key={step.title} className="landing-hairline rounded-sm border border-[#424a35]/20 bg-[#141b2b]/40 p-4">
                    <p className="mb-2 font-headline text-[10px] font-bold uppercase tracking-[0.25em] text-[#aef833]">
                      {String(idx + 1).padStart(2, "0")} — {step.title}
                    </p>
                    <p className="text-sm leading-relaxed text-[#c1caaf]">{step.text}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {page.diagram && (
          <section className="border-t border-[#424a35]/15 bg-[#070e1d] px-4 py-14 sm:px-6 md:px-12 md:py-16">
            <div className="mx-auto max-w-5xl">
              <h2 className="mb-6 font-headline text-2xl font-bold uppercase tracking-tighter text-white sm:text-3xl">
                At a glance
              </h2>
              <FeatureFlowDiagram title={page.diagram.title} steps={page.diagram.steps} />
            </div>
          </section>
        )}

        <section
          className="border-t border-[#424a35]/15 px-4 py-14 sm:px-6 md:px-12 md:py-20"
          id="faq"
          aria-labelledby="feature-faq-heading"
        >
          <div className="mx-auto max-w-3xl">
            <h2
              id="feature-faq-heading"
              className="mb-8 text-center font-headline text-2xl font-bold uppercase tracking-tighter text-white sm:text-3xl"
            >
              FAQ
            </h2>
            <div className="space-y-3">
              {page.faqs.map((f) => (
                <details key={f.q} className="landing-faq-item landing-glass-card group overflow-hidden rounded-sm">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 font-headline text-sm font-bold text-white marker:content-none md:text-base [&::-webkit-details-marker]:hidden">
                    <span className="pr-2">{f.q}</span>
                    <span
                      className="material-symbols-outlined shrink-0 text-[#c1caaf] transition-transform group-open:rotate-180 group-open:text-[#aef833]"
                      aria-hidden
                    >
                      expand_more
                    </span>
                  </summary>
                  <p className="border-t border-[#424a35]/10 px-5 pb-5 pt-4 text-sm leading-relaxed text-[#c1caaf]">
                    {f.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-[#424a35]/15 bg-[#070e1d] px-4 py-14 sm:px-6 md:px-12 md:py-20">
          <div className="mx-auto max-w-5xl">
            <div className="landing-hairline mb-12 overflow-hidden rounded-sm border border-[#aef833]/15 bg-gradient-to-br from-[#141b2b]/80 to-[#070e1d]/80 px-6 py-10 sm:px-10 sm:py-12">
              <h2 className="mb-4 font-headline text-2xl font-bold uppercase tracking-tighter text-white sm:text-3xl">
                See this module on your book
              </h2>
              <p className="mb-6 max-w-xl text-sm text-[#c1caaf] sm:text-base">
                Request access to run {page.navLabel.toLowerCase()} inside {BRAND.name} commodity hedging software —
                with pricing, exposures and hedges on one spine.
              </p>
              <Link
                to="/request-access"
                className="landing-btn-industrial landing-industrial-gradient inline-flex px-8 py-4 font-headline text-sm font-bold uppercase tracking-widest text-[#213600]"
              >
                {page.ctaLabel}
              </Link>
            </div>

            <h2 className="mb-5 font-headline text-xl font-bold uppercase tracking-tighter text-white sm:text-2xl">
              Other features
            </h2>
            <div className="flex flex-wrap gap-3">
              {others.map((f) => (
                <Link
                  key={f.path}
                  to={f.path}
                  className="border border-[#424a35]/30 px-4 py-3 font-headline text-xs font-bold uppercase tracking-widest text-[#aeb5c5] transition-colors hover:border-[#aef833]/40 hover:text-white"
                >
                  {f.navLabel}
                </Link>
              ))}
              <Link
                to="/commodity-hedging-software"
                className="landing-industrial-gradient px-4 py-3 font-headline text-xs font-bold uppercase tracking-widest text-[#213600]"
              >
                All modules
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#424a35]/15 px-4 py-10 sm:px-6 md:px-12">
        <div className="mx-auto flex max-w-5xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Link to="/" className="inline-flex items-center gap-3">
            <BrandLogo
              decorative
              className="h-11 w-11 rounded-full"
            />
            <span className="font-headline text-sm font-bold uppercase tracking-widest text-white">{BRAND.name}</span>
          </Link>
          <div className="flex flex-col items-start gap-3 sm:items-end">
            <LandingLegalLinks />
            <p className="font-headline text-[10px] uppercase tracking-widest text-[#8c947b]">{BRAND.copyrightLine}</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default FeaturePage;
