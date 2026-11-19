import React, { useEffect } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import LandingNav from "@/components/LandingNav";
import { LandingLegalLinks } from "@/components/LandingLegalLinks";
import { BrandLogo } from "@/components/BrandLogo";
import { BRAND } from "@/constants/branding";
import { getCommercialLandingByPath } from "@/seo/commercial-landings";
import { buildFaqJsonLd } from "@/seo/site-seo";
import "@/styles/landing-terminal.css";

const CommercialLandingPage: React.FC = () => {
  const { pathname } = useLocation();
  const page = getCommercialLandingByPath(pathname);

  useEffect(() => {
    if (!page) return;
    const scriptId = "commohedge-commercial-faq-jsonld";
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.id = scriptId;
      script.type = "application/ld+json";
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(buildFaqJsonLd(page.faqs));

    const softId = "commohedge-commercial-software-jsonld";
    let soft = document.getElementById(softId) as HTMLScriptElement | null;
    if (!soft) {
      soft = document.createElement("script");
      soft.id = softId;
      soft.type = "application/ld+json";
      document.head.appendChild(soft);
    }
    soft.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: `${BRAND.name} — ${page.eyebrow}`,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      url: `https://www.commohedge.com${page.path}`,
      description: page.seo.description,
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
        description: "Request access for a guided desk trial",
      },
      featureList: page.features.map((f) => f.title),
    });

    return () => {
      document.getElementById(scriptId)?.remove();
      document.getElementById(softId)?.remove();
    };
  }, [page]);

  if (!page) return <Navigate to="/commodity-hedging-software" replace />;

  return (
    <div className="landing-terminal-root dark min-h-screen overflow-x-hidden bg-[#0c1322] font-sans text-[#dce2f7]">
      <LandingNav />

      <main id="main-content" className="pt-[3.5rem] sm:pt-[4.5rem] md:pt-[5.5rem]" tabIndex={-1}>
        <section className="relative overflow-hidden px-4 py-14 sm:px-6 sm:py-20 md:px-12 md:py-28">
          <div className="pointer-events-none absolute inset-0" aria-hidden>
            <div className="landing-grid absolute inset-0 opacity-35" />
            <div className="landing-spotlight absolute inset-0 opacity-45" />
          </div>
          <div className="relative mx-auto max-w-5xl">
            <p className="mb-4 font-headline text-[10px] font-bold uppercase tracking-[0.3em] text-[#aef833]">
              {page.eyebrow}
            </p>
            <h1 className="mb-6 max-w-4xl font-headline text-3xl font-bold uppercase tracking-tighter text-white sm:text-5xl md:text-6xl lg:text-7xl">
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
                Request access
              </Link>
              <Link
                to={page.secondaryCta.to}
                className="landing-btn-industrial inline-flex items-center justify-center border border-[#424a35]/40 px-8 py-4 font-headline text-sm font-bold uppercase tracking-widest text-white"
              >
                {page.secondaryCta.label}
              </Link>
            </div>
          </div>
        </section>

        <section className="border-t border-[#424a35]/15 bg-[#070e1d] px-4 py-14 sm:px-6 md:px-12 md:py-20">
          <div className="mx-auto max-w-5xl">
            <h2 className="mb-3 font-headline text-2xl font-bold uppercase tracking-tighter text-white sm:text-3xl md:text-4xl">
              {page.valuePropsHeading}
            </h2>
            <p className="mb-10 max-w-2xl text-sm text-[#c1caaf] sm:text-base">{page.valuePropsLead}</p>
            <div className="grid gap-4 md:grid-cols-3">
              {page.valueProps.map((v) => (
                <div key={v.title} className="landing-glass-card rounded-sm p-5 sm:p-6">
                  <h3 className="mb-3 font-headline text-lg font-bold uppercase text-white">{v.title}</h3>
                  <p className="text-sm leading-relaxed text-[#c1caaf]">{v.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-[#424a35]/15 px-4 py-14 sm:px-6 md:px-12 md:py-20" id="features">
          <div className="mx-auto max-w-5xl">
            <h2 className="mb-3 font-headline text-2xl font-bold uppercase tracking-tighter text-white sm:text-3xl md:text-4xl">
              {page.featuresHeading}
            </h2>
            <p className="mb-10 max-w-2xl text-sm text-[#c1caaf] sm:text-base">{page.featuresLead}</p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {page.features.map((f) => (
                <Link
                  key={f.title}
                  to={f.to}
                  className="landing-hairline group rounded-sm border border-[#424a35]/20 bg-[#141b2b]/40 p-5 transition-colors hover:border-[#aef833]/35"
                >
                  <span className="material-symbols-outlined mb-3 text-[#aef833]" aria-hidden>
                    {f.icon}
                  </span>
                  <h3 className="mb-2 flex items-center justify-between gap-2 font-headline text-base font-bold uppercase text-white">
                    {f.title}
                    <span
                      className="material-symbols-outlined text-sm text-[#aef833] opacity-70 transition-transform group-hover:translate-x-0.5"
                      aria-hidden
                    >
                      arrow_forward
                    </span>
                  </h3>
                  <p className="text-sm leading-relaxed text-[#c1caaf]">{f.text}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-[#424a35]/15 bg-[#070e1d] px-4 py-14 sm:px-6 md:px-12 md:py-20" id="screenshots">
          <div className="mx-auto max-w-5xl">
            <h2 className="mb-3 font-headline text-2xl font-bold uppercase tracking-tighter text-white sm:text-3xl md:text-4xl">
              {page.screenshotsHeading}
            </h2>
            <p className="mb-10 max-w-2xl text-sm text-[#c1caaf] sm:text-base">{page.screenshotsLead}</p>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {page.screenshots.map((s) => (
                <Link
                  key={s.title}
                  to={s.to}
                  className="group overflow-hidden rounded-sm border border-[#424a35]/25 bg-[#141b2b]/50 transition-colors hover:border-[#aef833]/35"
                >
                  <figure>
                    <img
                      src={s.src}
                      alt={s.alt}
                      width={960}
                      height={600}
                      loading="lazy"
                      decoding="async"
                      className="aspect-[16/9] w-full bg-[#070e1d] object-contain object-top transition-transform duration-500 group-hover:scale-[1.02]"
                    />
                    <figcaption className="border-t border-[#424a35]/20 px-4 py-4">
                      <p className="flex items-center justify-between gap-2 font-headline text-xs font-bold uppercase tracking-widest text-white">
                        {s.title}
                        <span
                          className="material-symbols-outlined text-sm text-[#aef833] transition-transform group-hover:translate-x-0.5"
                          aria-hidden
                        >
                          arrow_forward
                        </span>
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#c1caaf]">{s.desc}</p>
                    </figcaption>
                  </figure>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-[#424a35]/15 px-4 py-14 sm:px-6 md:px-12 md:py-20" id="instruments">
          <div className="mx-auto grid max-w-5xl gap-12 md:grid-cols-2">
            <div>
              <h2 className="mb-5 font-headline text-2xl font-bold uppercase tracking-tighter text-white sm:text-3xl">
                {page.instrumentsHeading}
              </h2>
              <p className="mb-5 text-sm text-[#c1caaf]">{page.instrumentsLead}</p>
              <div className="flex flex-wrap gap-2">
                {page.instruments.map((i) => (
                  <span
                    key={i}
                    className="border border-[#424a35]/30 bg-[#141b2b]/60 px-3 py-2 font-headline text-[11px] font-bold uppercase tracking-widest text-[#dce2f7]"
                  >
                    {i}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <h2 className="mb-5 font-headline text-2xl font-bold uppercase tracking-tighter text-white sm:text-3xl">
                {page.whoForHeading}
              </h2>
              <ul className="space-y-3">
                {page.whoFor.map((w) => (
                  <li key={w} className="flex gap-3 text-sm leading-relaxed text-[#c1caaf] sm:text-base">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#aef833]" />
                    {w}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section
          className="border-t border-[#424a35]/15 bg-[#070e1d] px-4 py-14 sm:px-6 md:px-12 md:py-20"
          id="faq"
          aria-labelledby="commercial-faq-heading"
        >
          <div className="mx-auto max-w-3xl">
            <h2
              id="commercial-faq-heading"
              className="mb-8 text-center font-headline text-2xl font-bold uppercase tracking-tighter text-white sm:text-3xl"
            >
              {page.faqHeading}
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

        <section className="px-4 py-14 sm:px-6 md:px-12 md:py-20">
          <div className="mx-auto max-w-5xl">
            <div className="landing-hairline mb-12 overflow-hidden rounded-sm border border-[#aef833]/15 bg-gradient-to-br from-[#141b2b]/80 to-[#070e1d]/80 px-6 py-10 sm:px-10 sm:py-12">
              <h2 className="mb-4 font-headline text-2xl font-bold uppercase tracking-tighter text-white sm:text-3xl md:text-4xl">
                {page.ctaHeading}
              </h2>
              <p className="mb-6 max-w-xl text-sm text-[#c1caaf] sm:text-base">{page.ctaLead}</p>
              <Link
                to="/request-access"
                className="landing-btn-industrial landing-industrial-gradient inline-flex px-8 py-4 font-headline text-sm font-bold uppercase tracking-widest text-[#213600]"
              >
                Request access
              </Link>
            </div>

            <h2 className="mb-5 font-headline text-xl font-bold uppercase tracking-tighter text-white sm:text-2xl">
              Explore related
            </h2>
            <div className="flex flex-wrap gap-3">
              {page.related.map((r) => (
                <Link
                  key={r.to}
                  to={r.to}
                  className="border border-[#424a35]/30 px-4 py-3 font-headline text-xs font-bold uppercase tracking-widest text-[#aeb5c5] transition-colors hover:border-[#aef833]/40 hover:text-white"
                >
                  {r.label}
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#424a35]/15 px-4 py-10 sm:px-6 md:px-12">
        <div className="mx-auto flex max-w-5xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Link to="/" className="inline-flex items-center gap-3">
            <BrandLogo decorative className="h-11 w-11 rounded-full" />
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

export default CommercialLandingPage;
