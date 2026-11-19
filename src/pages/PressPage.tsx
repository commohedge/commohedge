import React from "react";
import { Link } from "react-router-dom";
import LandingNav from "@/components/LandingNav";
import { LandingLegalLinks } from "@/components/LandingLegalLinks";
import { BrandLogo } from "@/components/BrandLogo";
import { BRAND } from "@/constants/branding";
import {
  PRESS_BOILERPLATE,
  PRESS_DIRECTORY_BLURBS,
  PRESS_GUEST_ANGLES,
  PRESS_LINKABLE_ASSETS,
  PRESS_OUTREACH_TARGETS,
} from "@/seo/press";
import "@/styles/landing-terminal.css";

const PressPage: React.FC = () => {
  return (
    <div className="landing-terminal-root dark min-h-screen overflow-x-hidden bg-[#0c1322] font-sans text-[#dce2f7]">
      <LandingNav />

      <main id="main-content" className="pt-[3.5rem] sm:pt-[4.5rem] md:pt-[5.5rem]" tabIndex={-1}>
        <section className="relative overflow-hidden px-4 py-14 sm:px-6 sm:py-20 md:px-12 md:py-24">
          <div className="pointer-events-none absolute inset-0" aria-hidden>
            <div className="landing-grid absolute inset-0 opacity-35" />
            <div className="landing-spotlight absolute inset-0 opacity-45" />
          </div>
          <div className="relative mx-auto max-w-3xl">
            <p className="mb-4 font-headline text-[10px] font-bold uppercase tracking-[0.3em] text-[#aef833]">
              Press &amp; media
            </p>
            <h1 className="mb-6 font-headline text-3xl font-bold uppercase tracking-tighter text-white sm:text-5xl md:text-6xl">
              Media kit for {BRAND.name}
            </h1>
            <p className="mb-8 text-base font-light leading-relaxed text-[#c1caaf] sm:text-lg">
              Boilerplate, brand assets and linkable pages for journalists, associations, directories and guest
              contributors covering commodity hedging software.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <a
                href="mailto:contact@commohedge.com?subject=Press%20%26%20media%20inquiry"
                className="landing-btn-industrial landing-industrial-gradient inline-flex items-center justify-center px-8 py-4 font-headline text-sm font-bold uppercase tracking-widest text-[#213600]"
              >
                Contact press
              </a>
              <Link
                to="/commodity-hedging-software"
                className="landing-btn-industrial inline-flex items-center justify-center border border-[#424a35]/40 px-8 py-4 font-headline text-sm font-bold uppercase tracking-widest text-white"
              >
                Product overview
              </Link>
            </div>
          </div>
        </section>

        <section className="border-t border-[#424a35]/15 bg-[#070e1d] px-4 py-14 sm:px-6 md:px-12 md:py-20">
          <div className="mx-auto max-w-3xl">
            <h2 className="mb-4 font-headline text-2xl font-bold uppercase tracking-tighter text-white sm:text-3xl">
              Company boilerplate
            </h2>
            <p className="text-sm leading-relaxed text-[#c1caaf] sm:text-base">{PRESS_BOILERPLATE}</p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <BrandLogo decorative className="h-14 w-14 rounded-full" />
              <div>
                <p className="font-headline text-xs font-bold uppercase tracking-widest text-white">{BRAND.name}</p>
                <p className="mt-1 text-xs text-[#8c947b]">{BRAND.tagline}</p>
                <div className="mt-2 flex gap-3">
                  <a
                    href={BRAND.social.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-headline text-[10px] uppercase tracking-widest text-[#aef833] hover:underline"
                  >
                    LinkedIn
                  </a>
                  <a
                    href={BRAND.social.x}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-headline text-[10px] uppercase tracking-widest text-[#aef833] hover:underline"
                  >
                    X
                  </a>
                </div>
              </div>
            </div>
            <p className="mt-6 text-xs text-[#8c947b]">
              Brand marks:{" "}
              <a href={BRAND.logoSrc} className="text-[#aef833] hover:underline" download>
                dark UI logo
              </a>
              {" · "}
              <a href={BRAND.logoDarkSrc} className="text-[#aef833] hover:underline" download>
                light UI logo
              </a>
              {" · "}
              <a href="/og-share.png" className="text-[#aef833] hover:underline" download>
                OG share image
              </a>
            </p>
          </div>
        </section>

        <section className="border-t border-[#424a35]/15 px-4 py-14 sm:px-6 md:px-12 md:py-20">
          <div className="mx-auto max-w-5xl">
            <h2 className="mb-3 font-headline text-2xl font-bold uppercase tracking-tighter text-white sm:text-3xl">
              Linkable assets
            </h2>
            <p className="mb-8 max-w-2xl text-sm text-[#c1caaf]">
              Prefer these URLs when citing {BRAND.name} — they match commercial search intent and stay updated.
            </p>
            <ul className="grid gap-3 sm:grid-cols-2">
              {PRESS_LINKABLE_ASSETS.map((a) => (
                <li key={a.to}>
                  <Link
                    to={a.to}
                    className="landing-hairline group flex h-full flex-col rounded-sm border border-[#424a35]/20 bg-[#141b2b]/40 p-5 no-underline transition-colors hover:border-[#aef833]/35"
                  >
                    <span className="font-headline text-sm font-bold uppercase tracking-widest text-white group-hover:text-[#aef833]">
                      {a.label}
                    </span>
                    <span className="mt-2 text-xs leading-relaxed text-[#c1caaf]">{a.why}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="border-t border-[#424a35]/15 bg-[#070e1d] px-4 py-14 sm:px-6 md:px-12 md:py-20">
          <div className="mx-auto max-w-5xl">
            <h2 className="mb-3 font-headline text-2xl font-bold uppercase tracking-tighter text-white sm:text-3xl">
              Guest article angles
            </h2>
            <p className="mb-8 max-w-2xl text-sm text-[#c1caaf]">
              Ready pitches for media, associations and sponsored insights — each maps to a live page.
            </p>
            <div className="grid gap-4 md:grid-cols-2">
              {PRESS_GUEST_ANGLES.map((g) => (
                <article key={g.title} className="landing-glass-card rounded-sm p-5 sm:p-6">
                  <p className="mb-2 font-headline text-[10px] font-bold uppercase tracking-[0.25em] text-[#aef833]">
                    {g.outletType}
                  </p>
                  <h3 className="mb-2 font-headline text-base font-bold uppercase text-white">{g.title}</h3>
                  <p className="mb-4 text-sm leading-relaxed text-[#c1caaf]">{g.hook}</p>
                  <Link to={g.linkTo} className="font-headline text-xs font-bold uppercase tracking-widest text-[#aef833]">
                    Open source page →
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-[#424a35]/15 px-4 py-14 sm:px-6 md:px-12 md:py-20">
          <div className="mx-auto max-w-3xl">
            <h2 className="mb-3 font-headline text-2xl font-bold uppercase tracking-tighter text-white sm:text-3xl">
              Directory blurbs
            </h2>
            <p className="mb-8 text-sm text-[#c1caaf]">
              Copy-ready descriptions for CTRM / fintech software directories (G2, Capterra, CTRM Center, etc.).
            </p>
            <dl className="space-y-5">
              <div className="rounded-sm border border-[#424a35]/25 bg-[#141b2b]/40 p-5">
                <dt className="mb-2 font-headline text-[10px] font-bold uppercase tracking-widest text-[#aef833]">
                  Short (~50 chars)
                </dt>
                <dd className="text-sm text-[#dce2f7]">{PRESS_DIRECTORY_BLURBS.short}</dd>
              </div>
              <div className="rounded-sm border border-[#424a35]/25 bg-[#141b2b]/40 p-5">
                <dt className="mb-2 font-headline text-[10px] font-bold uppercase tracking-widest text-[#aef833]">
                  Medium
                </dt>
                <dd className="text-sm text-[#dce2f7]">{PRESS_DIRECTORY_BLURBS.medium}</dd>
              </div>
              <div className="rounded-sm border border-[#424a35]/25 bg-[#141b2b]/40 p-5">
                <dt className="mb-2 font-headline text-[10px] font-bold uppercase tracking-widest text-[#aef833]">
                  Long
                </dt>
                <dd className="text-sm leading-relaxed text-[#dce2f7]">{PRESS_DIRECTORY_BLURBS.long}</dd>
              </div>
            </dl>
          </div>
        </section>

        <section className="border-t border-[#424a35]/15 bg-[#070e1d] px-4 py-14 sm:px-6 md:px-12 md:py-20">
          <div className="mx-auto max-w-5xl">
            <h2 className="mb-3 font-headline text-2xl font-bold uppercase tracking-tighter text-white sm:text-3xl">
              Priority outreach categories
            </h2>
            <p className="mb-8 max-w-2xl text-sm text-[#c1caaf]">
              Where authority links typically come from for commodity hedging software — use with the angles above.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              {PRESS_OUTREACH_TARGETS.map((t) => (
                <div key={t.category} className="landing-hairline rounded-sm border border-[#424a35]/20 p-5">
                  <h3 className="mb-3 font-headline text-sm font-bold uppercase tracking-widest text-white">
                    {t.category}
                  </h3>
                  <ul className="space-y-2">
                    {t.examples.map((ex) => (
                      <li key={ex} className="flex gap-2 text-sm text-[#c1caaf]">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#aef833]" aria-hidden />
                        {ex}
                      </li>
                    ))}
                  </ul>
                </div>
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

export default PressPage;
