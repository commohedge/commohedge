import React, { useEffect, useRef, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import LandingNav from "@/components/LandingNav";
import { LandingLegalLinks } from "@/components/LandingLegalLinks";
import { ChevronDown, Linkedin, Pause, Play, Star } from "lucide-react";
import { BRAND } from "@/constants/branding";
import { BrandLogo } from "@/components/BrandLogo";
import { LANDING_FAQS, buildFaqJsonLd } from "@/seo/site-seo";
import { BLOG_ARTICLES } from "@/seo/blog-articles";
import "@/styles/landing-terminal.css";
import type { Commodity, CommodityCategory } from "@/services/commodityApi";
import { readAllCommodityMarketFromDb } from "@/services/commodityMarketDbCache";

/** Hero & vertical imagery - self-hosted WebP for LCP / crawl reliability */
const TERMINAL_MEDIA = {
  heroShip: "/landing-media/hero-ship.webp",
  oilEnergy: "/landing-media/oil-energy.webp",
  metals: "/landing-media/metals.webp",
  agriculture: "/landing-media/agriculture.webp",
} as const;

const LANDING_SCREENSHOTS = {
  pricers: "/landing-page/pricers.webp",
  exposures: "/landing-page/exposures.webp",
  strategyBuilder: "/landing-page/strategy-builder.webp",
  hedgingInstruments: "/landing-page/hedging-instruments.webp",
  dataTerminalFutures: "/landing-page/data-terminal-futures.webp",
  dataTerminalVolSurface: "/landing-page/data-terminal-vol-surface.webp",
} as const;

type LandingTickerItem = { label: string; value: string; change: string; up: boolean };

const XIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden className={className} fill="currentColor">
    <path d="M18.901 2H21.86l-6.46 7.388L23 22h-6.172l-4.83-6.284L6.5 22H1.5l6.91-7.913L1 2h6.33l4.37 5.72L18.901 2Zm-1.08 18.16h1.64L7.21 3.74H5.45l12.37 16.42Z" />
  </svg>
);

const FALLBACK_TICKER_ITEMS: LandingTickerItem[] = [
  { label: "WTI", value: "-", change: "-", up: true },
  { label: "Brent", value: "-", change: "-", up: true },
  { label: "Baltic (freight)", value: "-", change: "-", up: true },
  { label: "VLSFO Singapore", value: "-", change: "-", up: true },
  { label: "Iron ore", value: "-", change: "-", up: true },
];

/** Last painted ticker — sync read so revisit paints before any network. */
const LANDING_TICKER_CACHE_KEY = "commohedge_landing_ticker_v1";

function readCachedLandingTicker(): LandingTickerItem[] | null {
  try {
    const raw = localStorage.getItem(LANDING_TICKER_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { items?: LandingTickerItem[]; savedAt?: number };
    if (!Array.isArray(parsed?.items) || parsed.items.length === 0) return null;
    // Keep for 7 days — prices refresh from DB on mount anyway
    if (parsed.savedAt && Date.now() - parsed.savedAt > 7 * 24 * 60 * 60 * 1000) return null;
    const ok = parsed.items.every(
      (it) => it && typeof it.label === "string" && typeof it.value === "string" && it.value !== "-",
    );
    return ok ? parsed.items : null;
  } catch {
    return null;
  }
}

function writeCachedLandingTicker(items: LandingTickerItem[]) {
  try {
    if (!items.some((it) => it.value && it.value !== "-")) return;
    localStorage.setItem(
      LANDING_TICKER_CACHE_KEY,
      JSON.stringify({ items, savedAt: Date.now() }),
    );
  } catch {
    /* quota / private mode */
  }
}

function buildLandingTickerItems(
  energy: Commodity[],
  freight: Commodity[],
  bunker: Commodity[],
  metals: Commodity[],
): LandingTickerItem[] {
  // Prefer exact front-month symbols when present (faster + more accurate than fuzzy "cl")
  const wti =
    pickBestCommodity(energy, "energy", ["wbs1", "wti1", "cl1!", "mcl1"]) ||
    pickBestCommodity(energy, "energy", ["wti", "nymex"]);

  const brent =
    pickBestCommodityExcluding(energy, "energy", ["brn1", "bz1", "brent"], wti) ||
    pickBestCommodityExcluding(energy, "energy", ["br1!"], wti);

  const baltic =
    pickBestCommodity(freight, "freight", ["baltic", "bdiy", "dry"]) ||
    pickBestCommodity(freight, "freight", ["freight", "route", "container"]);

  const vlsfoSingapore =
    pickBestCommodity(bunker, "bunker", ["vlsfo", "singapore"]) ||
    pickBestCommodity(bunker, "bunker", ["vlsfo", "sg"]);

  const ironOre =
    pickBestCommodity(metals, "metals", ["tio1", "fef1", "iron ore"]) ||
    pickBestCommodity(metals, "metals", ["iron", "ore"]);

  return [
    wti
      ? (() => {
          const chg = formatLandingChange(wti);
          return { label: "WTI", value: formatLandingValue(wti), change: chg.text, up: chg.up };
        })()
      : FALLBACK_TICKER_ITEMS[0],
    brent
      ? (() => {
          const chg = formatLandingChange(brent);
          return { label: "Brent", value: formatLandingValue(brent), change: chg.text, up: chg.up };
        })()
      : FALLBACK_TICKER_ITEMS[1],
    baltic
      ? (() => {
          const chg = formatLandingChange(baltic);
          return { label: "Baltic dry", value: formatLandingValue(baltic), change: chg.text, up: chg.up };
        })()
      : FALLBACK_TICKER_ITEMS[2],
    vlsfoSingapore
      ? (() => {
          const chg = formatLandingChange(vlsfoSingapore);
          return { label: "VLSFO Singapore", value: formatLandingValue(vlsfoSingapore), change: chg.text, up: chg.up };
        })()
      : FALLBACK_TICKER_ITEMS[3],
    ironOre
      ? (() => {
          const chg = formatLandingChange(ironOre);
          return { label: "Iron ore 62%", value: formatLandingValue(ironOre), change: chg.text, up: chg.up };
        })()
      : FALLBACK_TICKER_ITEMS[4],
  ];
}

function formatLandingValue(c: Commodity): string {
  const price = Number.isFinite(c.price) ? c.price : NaN;
  if (!Number.isFinite(price)) return "-";

  const ccy = (c.currency || "").toUpperCase();
  const n = price.toLocaleString("en-US", { maximumFractionDigits: 2, minimumFractionDigits: 2 });
  if (!ccy || ccy === "USD") return `$${n}`;
  return `${n} ${ccy}`;
}

function formatLandingChange(c: Commodity): { text: string; up: boolean } {
  const pct = Number.isFinite(c.percentChange) ? c.percentChange : NaN;
  if (!Number.isFinite(pct)) return { text: "-", up: true };
  const up = pct >= 0;
  const abs = Math.abs(pct).toFixed(2);
  return { text: `${up ? "+" : "-"}${abs}%`, up };
}

function norm(s: string) {
  return (s || "").toLowerCase();
}

function isRenderableCommodity(c: Commodity, category: CommodityCategory): boolean {
  const price = Number.isFinite(c.price) ? c.price : NaN;
  if (!Number.isFinite(price)) return false;
  if (category === "freight") return price >= 0;
  return price > 0;
}

function scoreCommodityMatch(c: Commodity, tokens: string[]): number {
  const hay = `${norm(c.symbol)} ${norm(c.name)}`;
  let score = 0;
  for (const t of tokens) {
    if (!t) continue;
    if (hay.includes(t)) score += 2;
  }
  // small boost for obvious symbol prefixes
  const sym = (c.symbol || "").toUpperCase();
  if (tokens.some((t) => sym.includes(t.toUpperCase()))) score += 1;
  return score;
}

function pickBestCommodity(rows: Commodity[], category: CommodityCategory, tokens: string[]): Commodity | null {
  const usable = rows.filter((r) => isRenderableCommodity(r, category));
  if (usable.length === 0) return null;

  let best: Commodity | null = null;
  let bestScore = -1;
  for (const r of usable) {
    const sc = scoreCommodityMatch(r, tokens);
    if (sc > bestScore) {
      bestScore = sc;
      best = r;
    }
  }

  // If we couldn't match tokens, fall back to first usable row (still real data from Commodity Market feed).
  return bestScore > 0 ? best : usable[0];
}

function pickBestCommodityExcluding(
  rows: Commodity[],
  category: CommodityCategory,
  tokens: string[],
  exclude: Commodity | null
): Commodity | null {
  if (!exclude) return pickBestCommodity(rows, category, tokens);
  const filtered = rows.filter((r) => r.symbol !== exclude.symbol || r.name !== exclude.name);
  return pickBestCommodity(filtered, category, tokens);
}

function TickerRow({ runId, items }: { runId: string; items: LandingTickerItem[] }) {
  return (
    <>
      {items.map((item) => (
        <div key={`${runId}-${item.label}`} className="flex items-center space-x-2">
          <span className="text-[10px] font-bold uppercase text-[#c1caaf]">{item.label}</span>
          <span className="font-headline text-sm font-medium text-white">{item.value}</span>
          <span className={`text-[10px] ${item.up ? "text-[#aef833]" : "text-red-400"}`}>{item.change}</span>
        </div>
      ))}
    </>
  );
}

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** MWG: require animation-range:entry in the supports() check (filters partial implementations). */
function supportsScrollDrivenAnimations(): boolean {
  return (
    typeof CSS !== "undefined" &&
    typeof CSS.supports === "function" &&
    CSS.supports("(animation-timeline: view()) and (animation-range: entry)")
  );
}

function useLandingReveal() {
  useEffect(() => {
    const root = document.querySelector(".landing-terminal-root");
    if (!root) return;
    const els = root.querySelectorAll(".landing-reveal");

    if (prefersReducedMotion()) {
      els.forEach((el) => el.classList.add("landing-reveal-active"));
      return;
    }

    // Native CSS scroll-driven path — skip IO (MWG: always prefer CSS when supported).
    if (supportsScrollDrivenAnimations()) return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("landing-reveal-active");
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

function useHeroParallax(heroImgRef: React.RefObject<HTMLImageElement | null>) {
  useEffect(() => {
    // CSS path owns the effect when supported; CSS reduced-motion doesn't clear inline styles.
    if (prefersReducedMotion()) return;
    if (supportsScrollDrivenAnimations()) return;

    const hero = document.querySelector(".hero-glow-container");
    const img = heroImgRef.current;
    if (!hero || !img) return;

    const onScroll = () => {
      const scrolled = window.scrollY;
      img.style.transform = `scale(1.12) translateY(${scrolled * 0.18}px)`;
    };

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            window.addEventListener("scroll", onScroll, { passive: true });
            onScroll();
          } else {
            window.removeEventListener("scroll", onScroll);
          }
        });
      },
      { threshold: 0 }
    );
    io.observe(hero);

    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      img.style.transform = "";
    };
  }, [heroImgRef]);
}

const LandingPage = () => {
  const heroImgRef = useRef<HTMLImageElement>(null);
  // Instant paint from last visit; then one DB round-trip (never scrape on landing).
  const [tickerItems, setTickerItems] = useState<LandingTickerItem[]>(
    () => readCachedLandingTicker() || FALLBACK_TICKER_ITEMS,
  );
  const [tickerPaused, setTickerPaused] = useState(false);
  const allowTiltRef = useRef(false);

  useLandingReveal();
  useHeroParallax(heroImgRef);

  useEffect(() => {
    allowTiltRef.current = !prefersReducedMotion();
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadTickerFromDb = async () => {
      try {
        // Single Supabase query only — no TradingView / puppeteer on the landing path.
        const dbMap = await readAllCommodityMarketFromDb({
          allowStale: true,
          categories: ["energy", "freight", "bunker", "metals"],
        });
        if (cancelled) return;

        const next = buildLandingTickerItems(
          (dbMap.energy?.data || []) as Commodity[],
          (dbMap.freight?.data || []) as Commodity[],
          (dbMap.bunker?.data || []) as Commodity[],
          (dbMap.metals?.data || []) as Commodity[],
        );

        if (!next.some((it) => it.value !== "-")) return;

        setTickerItems(next);
        writeCachedLandingTicker(next);
      } catch {
        // Keep cached / fallback ticker — never block on scrape here.
      }
    };

    void loadTickerFromDb();
    const interval = window.setInterval(loadTickerFromDb, 60 * 60 * 1000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, []);

  const handleTiltMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!allowTiltRef.current) return;
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rotateX = (y - centerY) / 10;
    const rotateY = (centerX - x) / 10;
    card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`;
  }, []);

  const handleTiltLeave = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!allowTiltRef.current) return;
    e.currentTarget.style.transform = "perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)";
  }, []);

  useEffect(() => {
    const scriptId = "commohedge-faq-jsonld";
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.id = scriptId;
      script.type = "application/ld+json";
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(buildFaqJsonLd());
    return () => {
      document.getElementById(scriptId)?.remove();
    };
  }, []);

  const faqs = LANDING_FAQS;

  const testimonials = [
    {
      name: "Sarah Chen",
      role: "Treasury Director",
      text: `${BRAND.name}'s pricing stack and hedge export cut our prep time before the risk committee by more than half.`,
    },
    {
      name: "Marcus Rodriguez",
      role: "CFO, Manufacturing",
      text: "Stress scenarios in the strategy builder finally match how we describe basis and volatility shocks.",
    },
    {
      name: "Emma Thompson",
      role: "Risk Manager",
      text: "The Pricers view with Greeks and the transaction summary is exactly what our desk asked for.",
    },
  ];

  return (
    <div className="landing-terminal-root dark min-h-screen overflow-x-hidden bg-[#0c1322] font-sans text-[#dce2f7] selection:bg-[#aef833] selection:text-[#213600]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-sm focus:bg-[#aef833] focus:px-4 focus:py-2 focus:font-headline focus:text-sm focus:font-bold focus:uppercase focus:tracking-widest focus:text-[#213600]"
      >
        Skip to content
      </a>
      <LandingNav />

      <main id="main-content" className="pt-[3.5rem] sm:pt-[4.5rem] md:pt-[5.5rem]" tabIndex={-1}>
        {/* Hero */}
        <section
          className="hero-glow-container relative flex min-h-[calc(100svh-3.5rem)] w-full items-center overflow-hidden px-4 py-12 sm:min-h-[calc(100svh-4.5rem)] sm:px-6 md:min-h-[calc(100vh-5.5rem)] md:px-12 md:py-0"
          id="top"
        >
          <div className="absolute inset-0 z-0 overflow-hidden">
            <img
              ref={heroImgRef}
              id="landing-hero-img"
              alt="CommoHedge - container ship at sea, global commodity trade lanes"
              className="landing-hero-img h-full w-full scale-110 object-cover opacity-95 md:opacity-100"
              src={TERMINAL_MEDIA.heroShip}
              width={1920}
              height={1080}
              fetchPriority="high"
              decoding="async"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#0c1322]/35 via-[#0c1322]/18 to-[#0c1322]/85" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0c1322]/85 via-[#0c1322]/35 to-transparent" />
            <div className="landing-grid absolute inset-0 opacity-18" />
            <div className="landing-spotlight absolute inset-0 opacity-45" />
          </div>

          <div className="relative z-10 mx-auto grid w-full max-w-[1920px] grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="landing-reveal landing-reveal-active lg:col-span-7 xl:col-span-7">
              <h1 className="mb-4 font-headline text-[2.5rem] font-bold uppercase leading-[0.95] tracking-tighter text-white sm:mb-5 sm:text-7xl sm:leading-[0.88] md:text-8xl lg:text-[7.5rem] xl:text-[9rem]">
                <span className="sr-only">
                  CommoHedge — Commodity and FX hedging terminal
                </span>
                <span aria-hidden="true">
                  {BRAND.heroLine1} <br />{" "}
                  <span className="bg-gradient-to-br from-[#aef833] to-[#93db04] bg-clip-text text-transparent">
                    {BRAND.heroLine2}
                  </span>
                </span>
              </h1>
              <p className="mb-4 max-w-2xl font-headline text-base font-medium leading-snug text-[#dce2f7] sm:mb-5 sm:text-lg md:text-xl">
                Commodity &amp; FX hedging terminal for pricing, exposures and risk management
              </p>
              <p className="mb-8 max-w-2xl text-base font-light leading-relaxed text-[#c1caaf] sm:mb-10 sm:text-lg md:text-xl">
                <span className="font-medium text-[#dce2f7]">{BRAND.name}</span> unifies commodity pricing, exposures and hedging into one institutional-grade terminal - from daily desk monitoring to board-ready risk reviews, with a single consistent pricing spine. Teams use it to map commodity risk, size hedges and export board-ready packs without reconciling conflicting spreadsheets.
              </p>
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-4">
                <Link
                  to="/request-access"
                  className="group landing-btn-industrial landing-industrial-gradient flex w-full items-center justify-center px-6 py-3.5 font-headline text-sm font-bold uppercase tracking-widest text-[#213600] shadow-[0_10px_40px_-10px_rgba(174,248,51,0.5)] transition-all hover:brightness-110 sm:w-auto sm:px-8 sm:py-4 sm:text-base md:px-10"
                >
                  Request access
                  <span className="material-symbols-outlined ml-2 transition-transform group-hover:translate-x-1">arrow_forward</span>
                </Link>
                <Link
                  to="/login"
                  className="landing-btn-industrial w-full border border-[#424a35]/40 bg-[#141b2b]/40 px-6 py-3.5 text-center font-headline text-sm font-bold uppercase tracking-widest text-white backdrop-blur transition-all hover:bg-[#1b2333]/60 sm:w-auto sm:px-8 sm:py-4 sm:text-base md:px-10"
                >
                  Sign in
                </Link>
              </div>

              <div className="mt-10 flex flex-wrap gap-x-8 gap-y-4 border-t border-[#424a35]/20 pt-6 sm:mt-12 sm:gap-x-10 sm:pt-8">
                {[
                  { v: "12+", l: "Instruments priced" },
                  { v: "6+", l: "Modules live" },
                  { v: "<150ms", l: "Pricer latency" },
                  { v: "99.98%", l: "Coverage" },
                ].map((s) => (
                  <div key={s.l}>
                    <p className="font-headline text-2xl font-bold text-white sm:text-3xl">{s.v}</p>
                    <p className="mt-0.5 font-headline text-[10px] font-bold uppercase tracking-[0.18em] text-[#aef833]">{s.l}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Floating live terminal preview */}
            <aside
              className="landing-reveal landing-reveal-active hidden lg:col-span-5 lg:block xl:col-span-5"
              style={{ transitionDelay: "300ms" }}
            >
              <div className="landing-preview relative ml-auto w-full max-w-[420px] overflow-hidden rounded-sm">
                <div className="flex items-center justify-between border-b border-[#424a35]/25 bg-[#070e1d]/70 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-[#aef833]" />
                    <span className="font-headline text-[10px] font-bold uppercase tracking-[0.2em] text-[#dce2f7]">
                      Live terminal
                    </span>
                  </div>
                  <span className="font-headline text-[10px] uppercase tracking-widest text-[#8c947b]">
                    Real-time
                  </span>
                </div>

                <div className="border-b border-[#424a35]/15 bg-gradient-to-br from-[#0c1322]/80 to-[#070e1d]/40 px-5 py-5">
                  <div className="flex items-end justify-between gap-4">
                    <div className="min-w-0">
                      <p className="mb-1 text-[10px] uppercase tracking-widest text-[#8c947b]">Total exposure (illustrative)</p>
                      <p className="truncate font-headline text-3xl font-bold text-white">$2.45B</p>
                      <div className="mt-1 flex items-center gap-2 text-xs">
                        <span className="font-mono text-[#aef833]">↗ +0.83% MTD</span>
                        <span className="text-[#8c947b]">· 78% hedged</span>
                      </div>
                    </div>
                    <svg
                      viewBox="0 0 120 40"
                      preserveAspectRatio="none"
                      className="h-12 w-28 shrink-0"
                      aria-hidden
                    >
                      <polyline
                        className="landing-spark"
                        points="0,30 12,28 24,22 36,25 48,18 60,20 72,12 84,15 96,8 108,10 120,4"
                      />
                    </svg>
                  </div>
                </div>

                <div className="px-5 py-4">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-[9px] font-bold uppercase tracking-widest text-[#8c947b]">Live prices</p>
                    <p className="text-[9px] uppercase tracking-widest text-[#8c947b]">Δ 24h</p>
                  </div>
                  <div className="space-y-2.5">
                    {(tickerItems.length ? tickerItems : FALLBACK_TICKER_ITEMS).slice(0, 4).map((it) => (
                      <div key={it.label} className="flex items-center justify-between text-xs">
                        <span className="font-headline text-[10px] font-bold uppercase tracking-wider text-[#dce2f7]">{it.label}</span>
                        <div className="flex items-center gap-3 font-mono tabular-nums">
                          <span className="text-white">{it.value}</span>
                          <span className={`min-w-[3.5rem] text-right ${it.up ? "text-[#aef833]" : "text-red-400"}`}>{it.change}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 border-t border-[#424a35]/15 bg-[#070e1d]/60">
                  <div className="border-r border-[#424a35]/15 px-5 py-3">
                    <p className="text-[9px] uppercase tracking-widest text-[#8c947b]">VaR 95</p>
                    <p className="font-headline text-base font-bold text-white">$3.2M</p>
                  </div>
                  <div className="px-5 py-3">
                    <p className="text-[9px] uppercase tracking-widest text-[#8c947b]">Open hedges</p>
                    <p className="font-headline text-base font-bold text-white">42</p>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </section>

        {/* Ticker — pause control required for auto-moving content (WCAG 2.2.2 / MWG motion) */}
        <div className="relative z-20 border-y border-[#424a35]/10 bg-[#070e1d] py-3">
          <div className="mx-auto flex max-w-[1920px] items-center gap-3 px-4 sm:px-6 md:px-12">
            <button
              type="button"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-[#424a35]/30 bg-[#141b2b]/60 text-[#dce2f7] transition-colors hover:border-[#aef833]/40 hover:text-[#aef833]"
              aria-label={tickerPaused ? "Play market ticker" : "Pause market ticker"}
              onClick={() => setTickerPaused((v) => !v)}
            >
              {tickerPaused ? <Play className="h-3.5 w-3.5" aria-hidden /> : <Pause className="h-3.5 w-3.5" aria-hidden />}
            </button>
            <div className="landing-ticker-wrap min-w-0 flex-1">
              <div className={`landing-ticker-content${tickerPaused ? " landing-ticker-paused" : ""}`}>
                <TickerRow runId="a" items={tickerItems} />
                <TickerRow runId="b" items={tickerItems} />
              </div>
            </div>
          </div>
        </div>

        {/* Trusted by - proof band */}
        <section className="border-b border-[#424a35]/10 bg-[#070e1d] px-4 py-12 sm:px-6 md:px-12 md:py-14">
          <div className="mx-auto max-w-[1920px]">
            <p className="landing-reveal mb-8 text-center font-headline text-[10px] font-bold uppercase tracking-[0.3em] text-[#8c947b] sm:mb-10">
              Built for treasurers, traders and risk teams
            </p>
            <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 md:grid-cols-6">
              {[
                "Treasury desks",
                "Trading floors",
                "Risk committees",
                "CFO offices",
                "Mining groups",
                "Energy majors",
              ].map((label, i) => (
                <div
                  key={label}
                  className="landing-reveal group flex items-center justify-center"
                  style={{ transitionDelay: `${i * 60}ms` }}
                >
                  <span className="font-headline text-[11px] font-bold uppercase tracking-[0.25em] text-[#424a35] transition-colors group-hover:text-[#aef833] sm:text-xs">
                    {label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Verticals */}
        <section className="landing-cv-auto bg-[#0c1322] px-4 py-16 sm:px-6 sm:py-20 md:px-12 md:py-32" id="verticals">
          <div className="mx-auto max-w-[1920px]">
            <div className="landing-reveal mb-12 max-w-3xl sm:mb-16 md:mb-20">
              <p className="mb-4 font-headline text-[10px] font-bold uppercase tracking-[0.3em] text-[#aef833]">
                Sector coverage
              </p>
              <h2 className="mb-5 font-headline text-3xl font-bold uppercase tracking-tighter text-white sm:mb-6 sm:text-4xl md:text-6xl lg:text-7xl">
                One terminal,<br /> three core desks.
              </h2>
              <p className="max-w-xl text-sm text-[#c1caaf] md:text-base">
                Oil, metals and agriculture - each module loads the right pricers, curves and strategy templates so your desk gets to work in seconds.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {[
                {
                  title: "Oil & energy",
                  desc: "Crude, distillates and refined hedges. Black-76, barriers and Asians wired to your forward curves.",
                  img: TERMINAL_MEDIA.oilEnergy,
                  path: "/solutions/oil-energy",
                  icon: "oil_barrel",
                },
                {
                  title: "Metals & mining",
                  desc: "Base and precious metals - vol surfaces, forwards and group-wide exposure roll-up across subsidiaries.",
                  img: TERMINAL_MEDIA.metals,
                  path: "/solutions/metals-mining",
                  delay: "150ms",
                  icon: "diamond",
                },
                {
                  title: "Agriculture",
                  desc: "Grains and softs - strategy builder, stress paths and hedge-ratio views before you press the trade.",
                  img: TERMINAL_MEDIA.agriculture,
                  path: "/solutions/agriculture",
                  delay: "300ms",
                  icon: "eco",
                },
              ].map((v) => (
                <div
                  key={v.title}
                  className="landing-reveal landing-tilt-card group relative aspect-[4/5] overflow-hidden rounded-sm border border-[#424a35]/20 bg-[#141b2b]"
                  style={{ transitionDelay: v.delay }}
                  onMouseMove={handleTiltMove}
                  onMouseLeave={handleTiltLeave}
                >
                  <img
                    alt={v.title}
                    className="h-full w-full object-cover grayscale transition-all duration-700 group-hover:scale-110 group-hover:grayscale-0"
                    src={v.img}
                    width={800}
                    height={1000}
                    loading="lazy"
                    decoding="async"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0c1322] via-[#0c1322]/40 to-[#0c1322]/10 transition-opacity group-hover:from-[#0c1322] group-hover:via-[#0c1322]/30 group-hover:to-transparent" />

                  <div className="absolute right-5 top-5 flex h-11 w-11 items-center justify-center rounded-sm border border-[#aef833]/25 bg-[#070e1d]/70 backdrop-blur transition-transform group-hover:-translate-y-1">
                    <span className="material-symbols-outlined text-[#aef833]">{v.icon}</span>
                  </div>

                  <div className="pointer-events-none absolute bottom-0 left-0 w-full p-5 sm:p-8 md:p-10">
                    <h3 className="mb-3 font-headline text-2xl font-bold uppercase text-white sm:mb-4 sm:text-3xl md:text-4xl">{v.title}</h3>
                    <p className="mb-5 max-w-xs text-sm leading-relaxed text-[#c1caaf]">{v.desc}</p>
                    <Link
                      to={v.path}
                      className="pointer-events-auto inline-flex items-center font-headline text-xs font-bold uppercase tracking-widest text-white group/link"
                    >
                      Explore desk
                      <span className="material-symbols-outlined ml-2 text-[#aef833] transition-transform group-hover/link:translate-x-2">trending_flat</span>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="landing-cv-auto relative overflow-hidden bg-[#0c1322] px-4 py-16 sm:px-6 sm:py-20 md:px-12 md:py-28" id="how-it-works">
          <div className="landing-spotlight absolute inset-0 opacity-50" />
          <div className="relative mx-auto max-w-[1920px]">
            <div className="landing-reveal mx-auto mb-12 max-w-2xl text-center sm:mb-16">
              <p className="mb-3 font-headline text-[10px] font-bold uppercase tracking-[0.3em] text-[#aef833]">
                How it works
              </p>
              <h2 className="font-headline text-3xl font-bold uppercase tracking-tighter text-white sm:text-4xl md:text-5xl lg:text-6xl">
                From price feed <br className="hidden sm:block" /> to board pack.
              </h2>
              <p className="mx-auto mt-5 max-w-xl text-sm text-[#c1caaf] md:text-base">
                A single workflow your team can run end-to-end - without spreadsheets falling out of sync.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-3 md:gap-6">
              {[
                {
                  n: "01",
                  t: "Connect data",
                  d: "Plug in commodity feeds, subsidiary exposures, and reference curves. Manual overrides where you need them, audit trail by default.",
                  icon: "input",
                },
                {
                  n: "02",
                  t: "Price & build",
                  d: "Forwards, vanillas, barriers, swaps, Asians. Strategy builder and scenarios share the same pricing spine - every module agrees.",
                  icon: "construction",
                },
                {
                  n: "03",
                  t: "Monitor & report",
                  d: "MTM, hedge ratios, exposure roll-up, and board-ready exports - kept consistent across desk, treasury and committee.",
                  icon: "monitoring",
                },
              ].map((step, i) => (
                <div
                  key={step.n}
                  className="landing-reveal landing-glass-card landing-hairline relative overflow-hidden rounded-sm p-6 sm:p-8"
                  style={{ transitionDelay: `${i * 120}ms` }}
                >
                  <div className="mb-6 flex items-center justify-between">
                    <span className="landing-step-num font-headline text-6xl font-black leading-none sm:text-7xl">{step.n}</span>
                    <div className="flex h-11 w-11 items-center justify-center rounded-sm border border-[#aef833]/30 bg-[#070e1d]/60">
                      <span className="material-symbols-outlined text-[#aef833]">{step.icon}</span>
                    </div>
                  </div>
                  <h3 className="mb-3 font-headline text-xl font-bold uppercase text-white sm:text-2xl">{step.t}</h3>
                  <p className="text-sm leading-relaxed text-[#c1caaf]">{step.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Bento — core modules */}
        <section className="landing-cv-auto bg-[#070e1d] px-4 py-16 sm:px-6 sm:py-20 md:px-12 md:py-32" id="risk-architect">
          <div className="mx-auto max-w-[1920px]">
            <div className="landing-reveal mb-10 flex flex-col items-start justify-between gap-6 sm:mb-12 md:mb-16 md:flex-row md:items-end md:gap-8">
              <div className="max-w-2xl">
                <p className="mb-3 font-headline text-[10px] font-bold uppercase tracking-[0.3em] text-[#aef833]">
                  Commodity hedging platform
                </p>
                <h2 className="mb-4 font-headline text-3xl font-bold uppercase tracking-tighter text-white sm:mb-6 sm:text-4xl md:text-5xl lg:text-6xl">
                  Pricing, exposures &amp; hedges on one spine
                </h2>
                <p className="text-base text-[#c1caaf] sm:text-lg">
                  Commodity hedging software that keeps pricing, market data and the hedge book aligned — so treasury and trading answer the same question after a curve move.
                </p>
              </div>
              <Link
                to="/commodity-hedging-software"
                className="landing-btn-industrial w-full whitespace-nowrap border border-[#424a35]/30 bg-[#2e3545] px-6 py-3 text-center font-headline text-sm font-bold uppercase tracking-widest text-white transition-all hover:bg-[#323949] sm:w-auto sm:px-8"
              >
                Explore the platform
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-4 md:grid-rows-2">
              <Link
                to="/features/commodity-pricers"
                className="landing-reveal landing-glass-card group relative flex flex-col justify-between overflow-hidden p-5 no-underline transition-[border-color,background-color] hover:border-[#aef833]/35 sm:p-6 md:col-span-2 md:row-span-2 md:min-h-[520px] md:p-8"
              >
                <article className="relative z-10 flex h-full flex-col">
                  <div className="landing-floating-ui mb-4 flex h-10 w-10 items-center justify-center rounded-sm landing-industrial-gradient sm:mb-5 sm:h-11 sm:w-11">
                    <span className="material-symbols-outlined text-[#213600]" aria-hidden>
                      calculate
                    </span>
                  </div>
                  <h3 className="mb-3 font-headline text-xl font-bold uppercase text-white sm:mb-4 sm:text-2xl md:text-4xl">
                    Commodity pricing software
                  </h3>
                  <p className="mb-5 max-w-lg text-sm text-[#c1caaf] sm:text-base">
                    Price vanillas and exotics with MTM, Greeks and a payoff chart — the same inputs as exposures and the hedge book.
                  </p>
                  <ul className="mb-8 grid max-w-lg grid-cols-1 gap-2 text-sm text-[#dce2f7]/90 md:grid-cols-2">
                    <li className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#aef833]" aria-hidden />
                      Clear price, MTM and Greeks
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#aef833]" aria-hidden />
                      Payoff chart for desk walkthroughs
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#aef833]" aria-hidden />
                      Barriers, Asians and vanillas
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#aef833]" aria-hidden />
                      Feeds strategy and hedge inventory
                    </li>
                  </ul>
                  <div className="mt-auto overflow-hidden rounded-sm border border-[#424a35]/20 bg-[#070e1d]">
                    <img
                      src={LANDING_SCREENSHOTS.pricers}
                      alt="CommoHedge commodity pricers — scenario summary and payoff chart"
                      width={1669}
                      height={858}
                      loading="lazy"
                      decoding="async"
                      className="aspect-[16/9] w-full object-contain object-top"
                    />
                  </div>
                  <p className="mt-4 inline-flex items-center gap-2 font-headline text-xs font-bold uppercase tracking-widest text-[#aef833]">
                    Open pricers
                    <span className="material-symbols-outlined text-sm transition-transform group-hover:translate-x-0.5" aria-hidden>
                      arrow_forward
                    </span>
                  </p>
                </article>
              </Link>

              <Link
                to="/features/futures-curve"
                className="landing-reveal landing-glass-card group relative overflow-hidden p-5 no-underline transition-[border-color] hover:border-[#aef833]/35 sm:p-6 md:col-span-2 md:min-h-[260px]"
                style={{ transitionDelay: "100ms" }}
              >
                <article>
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="mb-2 font-headline text-lg font-bold uppercase text-white sm:text-xl md:text-2xl">
                        Futures curve &amp; market data
                      </h3>
                      <p className="text-sm text-[#c1caaf]">
                        Contract strips and snapshots that feed forward curves into pricing — without a second spreadsheet.
                      </p>
                    </div>
                    <span className="material-symbols-outlined shrink-0 text-[#aef833]" aria-hidden>
                      query_stats
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <ul className="space-y-2 rounded-sm border border-[#424a35]/15 bg-[#070e1d]/40 p-4 text-sm text-[#dce2f7]/90">
                      <li className="flex items-center justify-between gap-3">
                        <span>Futures strip</span>
                        <span className="font-headline text-[10px] font-bold uppercase tracking-widest text-[#aef833]">Curve</span>
                      </li>
                      <li className="flex items-center justify-between gap-3">
                        <span>Vol surface</span>
                        <span className="font-headline text-[10px] font-bold uppercase tracking-widest text-[#aef833]">IV reads</span>
                      </li>
                      <li className="flex items-center justify-between gap-3">
                        <span>Aligned inputs</span>
                        <span className="font-headline text-[10px] font-bold uppercase tracking-widest text-[#aef833]">One spine</span>
                      </li>
                    </ul>
                    <div className="overflow-hidden rounded-sm border border-[#424a35]/15 bg-[#070e1d]">
                      <img
                        src={LANDING_SCREENSHOTS.dataTerminalFutures}
                        alt="CommoHedge Data Terminal futures curve strip"
                        width={1483}
                        height={800}
                        loading="lazy"
                        decoding="async"
                        className="aspect-[16/10] h-full w-full object-contain object-top"
                      />
                    </div>
                  </div>
                  <p className="mt-4 inline-flex items-center gap-2 font-headline text-xs font-bold uppercase tracking-widest text-[#aef833]">
                    Open futures curve
                    <span className="material-symbols-outlined text-sm transition-transform group-hover:translate-x-0.5" aria-hidden>
                      arrow_forward
                    </span>
                  </p>
                </article>
              </Link>

              <Link
                to="/features/exposures-dashboard"
                className="landing-reveal landing-glass-card group flex flex-col justify-between p-5 no-underline transition-[border-color] hover:border-[#aef833]/35 sm:p-6 md:min-h-[260px]"
                style={{ transitionDelay: "200ms" }}
              >
                <article className="flex h-full flex-col">
                  <span className="material-symbols-outlined mb-3 text-[#aef833] sm:mb-4" aria-hidden>
                    dashboard
                  </span>
                  <h3 className="mb-1 font-headline text-[10px] font-bold uppercase tracking-widest text-[#c1caaf]">
                    Commodity risk management
                  </h3>
                  <p className="font-headline text-2xl font-bold uppercase text-white sm:text-3xl">Exposures</p>
                  <p className="mt-2 flex-1 text-sm text-[#c1caaf]">
                    Net exposure, maturity buckets and hedge ratios before you size protection.
                  </p>
                  <p className="mt-4 inline-flex items-center gap-2 font-headline text-xs font-bold uppercase tracking-widest text-[#aef833]">
                    Open exposures
                    <span className="material-symbols-outlined text-sm transition-transform group-hover:translate-x-0.5" aria-hidden>
                      arrow_forward
                    </span>
                  </p>
                </article>
              </Link>

              <Link
                to="/features/hedging-instruments"
                className="landing-reveal landing-glass-card group flex flex-col justify-between border-l-4 border-[#aef833] p-5 no-underline transition-[border-color] hover:border-[#aef833]/60 sm:p-6 md:min-h-[260px]"
                style={{ transitionDelay: "300ms" }}
              >
                <article className="flex h-full flex-col">
                  <span className="material-symbols-outlined mb-3 text-[#aef833] sm:mb-4" aria-hidden>
                    shield
                  </span>
                  <h3 className="mb-1 font-headline text-[10px] font-bold uppercase tracking-widest text-[#c1caaf]">
                    Hedge book
                  </h3>
                  <p className="font-headline text-2xl font-bold uppercase text-white sm:text-3xl">Instruments</p>
                  <p className="mt-2 flex-1 text-sm text-[#c1caaf]">
                    Forwards, options and swaps in one blotter — filters, status and export-ready MTM.
                  </p>
                  <p className="mt-4 inline-flex items-center gap-2 font-headline text-xs font-bold uppercase tracking-widest text-[#aef833]">
                    Open hedge book
                    <span className="material-symbols-outlined text-sm transition-transform group-hover:translate-x-0.5" aria-hidden>
                      arrow_forward
                    </span>
                  </p>
                </article>
              </Link>
            </div>
          </div>
        </section>

        {/* In-app screenshots */}
        <section className="landing-cv-auto bg-[#0c1322] px-4 py-16 sm:px-6 sm:py-20 md:px-12">
          <div className="mx-auto max-w-[1920px]">
            <div className="landing-reveal mb-10 max-w-3xl sm:mb-14">
              <p className="mb-3 font-headline text-[10px] font-bold uppercase tracking-[0.3em] text-[#aef833]">
                Inside the terminal
              </p>
              <h2 className="font-headline text-3xl font-bold uppercase tracking-tighter text-white sm:text-4xl md:text-5xl lg:text-6xl">
                Real screens. <br className="hidden sm:block" /> Real workflows.
              </h2>
              <p className="mt-4 max-w-xl text-sm text-[#c1caaf] md:text-base">
                Actual workspace views - pricing, exposures and strategy configuration. No mock-ups.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-5 sm:gap-6 md:grid-cols-3">
              {[
                {
                  title: "Commodity pricers",
                  desc: "Price vanillas and exotics with a compact summary and payoff chart - consistent inputs across the app.",
                  src: LANDING_SCREENSHOTS.pricers,
                  path: "/features/commodity-pricers",
                  icon: "calculate",
                },
                {
                  title: "Strategy builder",
                  desc: "Define hedging windows, position type, and model settings - with optional Data Terminal spot & IV sourcing.",
                  src: LANDING_SCREENSHOTS.strategyBuilder,
                  path: "/features/strategy-builder",
                  icon: "construction",
                },
                {
                  title: "Exposures dashboard",
                  desc: "Roll up subsidiary exposures, hedge ratios, and maturity buckets - with views by currency and maturity.",
                  src: LANDING_SCREENSHOTS.exposures,
                  path: "/features/exposures-dashboard",
                  icon: "dashboard",
                },
                {
                  title: "Hedging instruments",
                  desc: "Manage forwards, options and swaps in one table - filters, status, and export-ready columns for reporting.",
                  src: LANDING_SCREENSHOTS.hedgingInstruments,
                  path: "/features/hedging-instruments",
                  icon: "shield",
                },
                {
                  title: "Data Terminal - futures curve",
                  desc: "Browse futures contracts, search by maturity and refresh market snapshots - used to build the forward curve.",
                  src: LANDING_SCREENSHOTS.dataTerminalFutures,
                  path: "/features/futures-curve",
                  icon: "query_stats",
                },
                {
                  title: "Data Terminal - vol surface 3D",
                  desc: "Explore the implied vol surface in 3D with strike/DTE interpolation - built for quick volatility reads.",
                  src: LANDING_SCREENSHOTS.dataTerminalVolSurface,
                  path: "/features/vol-surface",
                  icon: "surface",
                },
              ].map((s, i) => (
                <Link
                  key={s.title}
                  to={s.path}
                  className="landing-reveal group landing-hairline relative overflow-hidden rounded-sm border border-[#424a35]/20 bg-[#141b2b]/40 text-left"
                  style={{ transitionDelay: `${i * 100}ms` }}
                >
                  <div className="relative overflow-hidden">
                    <img
                      src={s.src}
                      alt={s.title}
                      className="aspect-[16/9] w-full object-contain object-top bg-[#070e1d] transition-transform duration-700 group-hover:scale-[1.02]"
                      width={960}
                      height={600}
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#070e1d] via-[#070e1d]/40 to-transparent opacity-90" />
                    <div className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-sm border border-[#aef833]/25 bg-[#070e1d]/70 backdrop-blur">
                      <span className="material-symbols-outlined text-[#aef833]">{s.icon}</span>
                    </div>
                  </div>
                  <div className="px-5 py-5 sm:px-6 sm:py-6">
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-headline text-sm font-bold uppercase tracking-widest text-white sm:text-base">{s.title}</p>
                      <span className="material-symbols-outlined text-[#aef833] transition-transform group-hover:translate-x-1">arrow_forward</span>
                    </div>
                    <p className="mt-2 text-xs text-[#c1caaf] sm:text-sm">{s.desc}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Testimonials */}
        <section className="landing-cv-auto relative overflow-hidden bg-[#070e1d] px-4 py-16 sm:px-6 sm:py-20 md:px-12 md:py-28" id="testimonials">
          <div className="landing-spotlight absolute inset-0 opacity-40" />
          <div className="relative mx-auto max-w-[1920px]">
            <div className="landing-reveal mb-10 max-w-2xl sm:mb-14">
              <p className="mb-3 font-headline text-[10px] font-bold uppercase tracking-[0.3em] text-[#aef833]">
                What desks say
              </p>
              <h2 className="font-headline text-3xl font-bold uppercase tracking-tighter text-white sm:text-4xl md:text-5xl">
                Built around the people <br className="hidden sm:block" /> who run the book.
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-3">
              {testimonials.map((t, i) => {
                const initials = t.name
                  .split(" ")
                  .map((s) => s[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase();
                return (
                  <div
                    key={i}
                    className="landing-reveal landing-glass-card landing-hairline relative overflow-hidden rounded-sm p-6 sm:p-8"
                    style={{ transitionDelay: `${i * 100}ms` }}
                  >
                    <span className="pointer-events-none absolute right-5 top-2 font-headline text-7xl font-black leading-none text-[#aef833]/10">&ldquo;</span>
                    <div className="relative mb-4 flex">
                      {[1, 2, 3, 4, 5].map((j) => (
                        <Star key={j} className="h-4 w-4 fill-[#aef833] text-[#aef833]" />
                      ))}
                    </div>
                    <p className="relative mb-6 text-sm font-light leading-relaxed text-[#dce2f7] sm:text-base">&ldquo;{t.text}&rdquo;</p>
                    <div className="relative flex items-center gap-3 border-t border-[#424a35]/15 pt-4">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#aef833] to-[#93db04] font-headline text-xs font-black text-[#213600]">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-headline text-sm font-bold text-white">{t.name}</p>
                        <p className="truncate text-[11px] text-[#c1caaf]">{t.role}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Insights teaser */}
        <section className="landing-cv-auto border-y border-[#424a35]/15 bg-[#070e1d] px-4 py-16 sm:px-6 sm:py-20 md:px-12 md:py-24" id="insights">
          <div className="mx-auto max-w-[1920px]">
            <div className="landing-reveal mb-10 flex flex-col items-start justify-between gap-6 sm:mb-12 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <p className="mb-3 font-headline text-[10px] font-bold uppercase tracking-[0.3em] text-[#aef833]">
                  Insights
                </p>
                <h2 className="font-headline text-3xl font-bold uppercase tracking-tighter text-white sm:text-4xl md:text-5xl">
                  Commodity &amp; FX hedging insights
                </h2>
                <p className="mt-4 max-w-xl text-sm text-[#c1caaf] sm:text-base">
                  Guides for treasury and trading desks - FX hedging, oil, metals, agriculture and hedging software.
                </p>
              </div>
              <Link
                to="/blog"
                className="landing-btn-industrial border border-[#424a35]/30 bg-[#2e3545] px-6 py-3 font-headline text-sm font-bold uppercase tracking-widest text-white hover:bg-[#323949]"
              >
                All insights
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {BLOG_ARTICLES.slice(0, 3).map((article, i) => (
                <Link
                  key={article.slug}
                  to={article.path}
                  className="landing-reveal landing-glass-card block rounded-sm p-5 transition-colors hover:border-[#aef833]/30 sm:p-6"
                  style={{ transitionDelay: `${i * 80}ms` }}
                >
                  <p className="mb-3 font-headline text-[10px] uppercase tracking-widest text-[#8c947b]">
                    {article.tags[0]} · {article.readMinutes} min
                  </p>
                  <h3 className="mb-3 font-headline text-lg font-bold uppercase tracking-tight text-white sm:text-xl">
                    {article.h1}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#c1caaf] line-clamp-3">{article.description}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ — native details (MWG accordion); non-exclusive so multiple answers can stay open */}
        <section className="landing-cv-auto bg-[#0c1322] px-4 py-16 sm:px-6 sm:py-20 md:px-12 md:py-28" id="faq" aria-labelledby="faq-heading">
          <div className="mx-auto max-w-3xl">
            <div className="landing-reveal mb-10 text-center sm:mb-14">
              <p className="mb-3 font-headline text-[10px] font-bold uppercase tracking-[0.3em] text-[#aef833]">
                FAQ
              </p>
              <h2 id="faq-heading" className="font-headline text-3xl font-bold uppercase tracking-tighter text-white sm:text-4xl md:text-5xl">
                Quick answers <br className="hidden sm:block" /> for the desk.
              </h2>
            </div>
            <div className="space-y-3">
              {faqs.map((faq, i) => (
                <details key={i} className="landing-reveal landing-faq-item landing-glass-card group overflow-hidden rounded-sm">
                  <summary className="flex cursor-pointer list-none items-center justify-between p-5 text-left font-headline text-sm font-bold text-white marker:content-none md:text-base [&::-webkit-details-marker]:hidden">
                    <span className="pr-4">{faq.q}</span>
                    <ChevronDown className="h-5 w-5 shrink-0 text-[#c1caaf] transition-transform group-open:rotate-180 group-open:text-[#aef833]" aria-hidden />
                  </summary>
                  <p className="border-t border-[#424a35]/10 px-5 pb-5 pt-4 text-sm leading-relaxed text-[#c1caaf]">
                    {faq.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="landing-cv-auto relative overflow-hidden bg-[#0c1322] px-4 py-20 sm:px-6 sm:py-24 md:px-12 md:py-32">
          <div className="pointer-events-none absolute inset-0">
            <div className="landing-grid absolute inset-0 opacity-40" />
            <div className="absolute left-1/2 top-1/2 h-[600px] w-[800px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,#aef833_0%,transparent_60%)] opacity-15" />
          </div>
          <div className="landing-reveal landing-hairline relative z-10 mx-auto max-w-6xl overflow-hidden rounded-sm border border-[#aef833]/10 bg-gradient-to-br from-[#141b2b]/80 via-[#0c1322]/60 to-[#070e1d]/80 px-6 py-12 backdrop-blur-xl sm:px-10 sm:py-16 md:px-16 md:py-20">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-7">
                <p className="mb-3 font-headline text-[10px] font-bold uppercase tracking-[0.3em] text-[#aef833]">
                  Get started
                </p>
                <h2 className="mb-6 font-headline text-3xl font-bold uppercase leading-[0.95] tracking-tighter text-white sm:text-5xl md:text-6xl lg:text-7xl">
                  Architect <br /> your <span className="bg-gradient-to-br from-[#aef833] to-[#93db04] bg-clip-text text-transparent">edge.</span>
                </h2>
                <p className="max-w-xl text-sm font-light text-[#c1caaf] sm:text-base md:text-lg">
                  {BRAND.name} ties pricing, hedging and scenarios into one terminal - from desk trial to production risk reviews.
                </p>
              </div>
              <div className="flex flex-col gap-3 lg:col-span-5 lg:items-end">
                <Link
                  to="/request-access"
                  className="landing-btn-industrial landing-industrial-gradient w-full px-6 py-4 text-center font-headline text-sm font-bold uppercase tracking-widest text-[#213600] shadow-[0_15px_50px_-15px_rgba(174,248,51,0.6)] transition-transform hover:scale-[1.02] sm:px-10 sm:py-5 sm:text-base lg:w-auto"
                >
                  Request access
                </Link>
                <Link
                  to="/login"
                  className="landing-btn-industrial w-full border border-[#424a35]/40 bg-[#141b2b]/40 px-6 py-4 text-center font-headline text-sm font-bold uppercase tracking-widest text-white backdrop-blur transition-all hover:bg-[#1b2333]/60 sm:px-10 sm:py-5 sm:text-base lg:w-auto"
                >
                  Sign in
                </Link>
                <p className="mt-2 text-[11px] uppercase tracking-widest text-[#8c947b]">
                  No card. No drama. Just access.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative mt-auto overflow-hidden bg-[#070e1d] px-4 py-14 sm:px-6 sm:py-16 md:px-12 md:py-20" id="contact">
        <div className="absolute inset-x-0 top-0 h-px landing-divider" />
        <div className="mx-auto grid w-full max-w-[1920px] grid-cols-2 gap-x-8 gap-y-12 sm:grid-cols-4 lg:grid-cols-12">
          <div className="col-span-2 sm:col-span-4 lg:col-span-5">
            <div className="mb-3 flex items-center gap-3">
              <BrandLogo
                decorative
                className="h-11 w-11 rounded-full sm:h-12 sm:w-12"
              />
              <span className="font-headline text-base font-bold uppercase tracking-widest text-white">{BRAND.name}</span>
            </div>
            <p className="mb-6 max-w-md text-sm leading-relaxed text-[#aeb5c5] sm:mb-8">
              {BRAND.tagline}. Commodity pricers, hedge books and strategy analytics built for clarity under volatility.
            </p>
            <a
              href="mailto:contact@commohedge.com"
              className="inline-flex items-center gap-2 font-headline text-xs font-bold uppercase tracking-widest text-[#aef833] hover:text-white"
            >
              <span className="material-symbols-outlined text-base">mail</span>
              contact@commohedge.com
            </a>
            <div className="mt-6 flex items-center gap-3">
              <a
                href={BRAND.social.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="CommoHedge on LinkedIn"
                className="flex h-9 w-9 items-center justify-center rounded-sm border border-[#424a35]/30 text-[#8c947b] transition-colors hover:border-[#aef833]/40 hover:text-[#aef833]"
              >
                <Linkedin className="h-4 w-4" />
              </a>
              <a
                href={BRAND.social.x}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="CommoHedge on X"
                className="flex h-9 w-9 items-center justify-center rounded-sm border border-[#424a35]/30 text-[#8c947b] transition-colors hover:border-[#aef833]/40 hover:text-[#aef833]"
              >
                <XIcon className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div className="col-span-1 sm:col-span-1 lg:col-span-2 lg:col-start-7">
            <p className="mb-5 font-headline text-[10px] font-bold uppercase tracking-[0.25em] text-[#aef833]">Solutions</p>
            <ul className="space-y-3">
              <li>
                <Link to="/solutions/oil-energy" className="font-headline text-[11px] uppercase tracking-widest text-[#aeb5c5] transition-colors hover:text-white">
                  Oil &amp; energy
                </Link>
              </li>
              <li>
                <Link to="/solutions/metals-mining" className="font-headline text-[11px] uppercase tracking-widest text-[#aeb5c5] transition-colors hover:text-white">
                  Metals &amp; mining
                </Link>
              </li>
              <li>
                <Link to="/solutions/agriculture" className="font-headline text-[11px] uppercase tracking-widest text-[#aeb5c5] transition-colors hover:text-white">
                  Agriculture
                </Link>
              </li>
              <li>
                <Link to="/request-access" className="font-headline text-[11px] uppercase tracking-widest text-[#aeb5c5] transition-colors hover:text-white">
                  Request access
                </Link>
              </li>
            </ul>
          </div>

          <div className="col-span-1 sm:col-span-1 lg:col-span-2">
            <p className="mb-5 font-headline text-[10px] font-bold uppercase tracking-[0.25em] text-[#aef833]">Explore</p>
            <ul className="space-y-3">
              <li>
                <Link to="/blog" className="font-headline text-[11px] uppercase tracking-widest text-[#aeb5c5] transition-colors hover:text-white">
                  Insights
                </Link>
              </li>
              <li>
                <Link to="/commodity-hedging-software" className="font-headline text-[11px] uppercase tracking-widest text-[#aeb5c5] transition-colors hover:text-white">
                  Commodity hedging software
                </Link>
              </li>
              <li>
                <Link to="/commodity-risk-management-software" className="font-headline text-[11px] uppercase tracking-widest text-[#aeb5c5] transition-colors hover:text-white">
                  Risk management software
                </Link>
              </li>
              <li>
                <Link to="/commodity-pricing-software" className="font-headline text-[11px] uppercase tracking-widest text-[#aeb5c5] transition-colors hover:text-white">
                  Pricing software
                </Link>
              </li>
              <li>
                <Link to="/oil-hedging-software" className="font-headline text-[11px] uppercase tracking-widest text-[#aeb5c5] transition-colors hover:text-white">
                  Oil hedging software
                </Link>
              </li>
              <li>
                <Link to="/metals-hedging" className="font-headline text-[11px] uppercase tracking-widest text-[#aeb5c5] transition-colors hover:text-white">
                  Metals hedging
                </Link>
              </li>
              <li>
                <Link to="/agricultural-hedging" className="font-headline text-[11px] uppercase tracking-widest text-[#aeb5c5] transition-colors hover:text-white">
                  Agricultural hedging
                </Link>
              </li>
              <li>
                <Link to="/commodity-prices" className="font-headline text-[11px] uppercase tracking-widest text-[#aeb5c5] transition-colors hover:text-white">
                  Commodity Prices
                </Link>
              </li>
              <li>
                <Link to="/press" className="font-headline text-[11px] uppercase tracking-widest text-[#aeb5c5] transition-colors hover:text-white">
                  Press kit
                </Link>
              </li>
              <li>
                <Link to="/blog/why-commodity-hedging-matters-treasury-2026" className="font-headline text-[11px] uppercase tracking-widest text-[#aeb5c5] transition-colors hover:text-white">
                  Why hedge commodities
                </Link>
              </li>
              <li>
                <Link to="/blog/choose-commodity-hedging-software" className="font-headline text-[11px] uppercase tracking-widest text-[#aeb5c5] transition-colors hover:text-white">
                  Buyer&apos;s guide
                </Link>
              </li>
              <li>
                <Link to="/blog/incoterms-commodity-trading-fob-cif-cfr" className="font-headline text-[11px] uppercase tracking-widest text-[#aeb5c5] transition-colors hover:text-white">
                  Incoterms FOB CIF CFR
                </Link>
              </li>
              <li>
                <Link to="/blog/bloomberg-refinitiv-alternative-commodity-data-price-history" className="font-headline text-[11px] uppercase tracking-widest text-[#aeb5c5] transition-colors hover:text-white">
                  Commodity data alternative
                </Link>
              </li>
              <li>
                <Link to="/blog/bloomberg-refinitiv-alternative-commodity-pricing" className="font-headline text-[11px] uppercase tracking-widest text-[#aeb5c5] transition-colors hover:text-white">
                  Bloomberg alternative
                </Link>
              </li>
              <li>
                <a href="/#faq" className="font-headline text-[11px] uppercase tracking-widest text-[#aeb5c5] transition-colors hover:text-white">
                  FAQ
                </a>
              </li>
            </ul>
          </div>

          <div className="col-span-2 sm:col-span-2 lg:col-span-3">
            <p className="mb-5 font-headline text-[10px] font-bold uppercase tracking-[0.25em] text-[#aef833]">Get started</p>
            <p className="mb-4 text-sm text-[#aeb5c5]">
              Two minutes is enough to see the terminal in action.
            </p>
            <Link
              to="/request-access"
              className="landing-btn-industrial landing-industrial-gradient block w-full px-5 py-3 text-center font-headline text-xs font-bold uppercase tracking-widest text-[#213600] transition-transform hover:scale-[1.02]"
            >
              Request access
            </Link>
            <Link
              to="/login"
              className="landing-btn-industrial mt-2 block w-full border border-[#424a35]/40 bg-transparent px-5 py-3 text-center font-headline text-xs font-bold uppercase tracking-widest text-white transition-all hover:bg-white/5"
            >
              Sign in
            </Link>
          </div>
        </div>

        <div className="pointer-events-none absolute -bottom-4 left-0 right-0 select-none overflow-hidden">
          <p className="break-all text-center font-headline text-[14vw] font-black uppercase leading-none tracking-tighter text-white opacity-[0.04] sm:text-[12vw]">
            {BRAND.nameWatermark}
          </p>
        </div>

        <div className="relative mx-auto mt-12 flex max-w-[1920px] flex-col items-start justify-between gap-3 border-t border-[#424a35]/15 pt-6 sm:mt-16 sm:gap-4 sm:pt-8 md:flex-row md:items-center">
          <p className="font-headline text-[10px] uppercase tracking-widest text-[#8c947b]">{BRAND.copyrightLine}</p>
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-6">
            <LandingLegalLinks />
            <p className="font-headline text-[10px] uppercase tracking-widest text-[#8c947b]">Commodity · Risk · Strategy</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
