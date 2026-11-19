import React, { useMemo, useRef, useState, useEffect, useId } from "react";
import { ChevronDown, Menu, X } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { BRAND } from "@/constants/branding";
import { BrandLogo } from "@/components/BrandLogo";

/** Primary desktop links — keep the bar compact. */
const primaryLinks: { name: string; href: string }[] = [
  { name: "Hedging software", href: "/commodity-hedging-software" },
  { name: "Commodity Prices", href: "/commodity-prices" },
  { name: "Insights", href: "/blog" },
];

/** Secondary links grouped under More. */
const moreLinks: { name: string; href: string }[] = [
  { name: "Overview", href: "/#top" },
  { name: "Sectors", href: "/#verticals" },
  { name: "Risk management software", href: "/commodity-risk-management-software" },
  { name: "Pricing software", href: "/commodity-pricing-software" },
  { name: "Oil hedging software", href: "/oil-hedging-software" },
  { name: "Metals hedging", href: "/metals-hedging" },
  { name: "Agricultural hedging", href: "/agricultural-hedging" },
  { name: "Oil & energy desk", href: "/solutions/oil-energy" },
  { name: "Metals & mining desk", href: "/solutions/metals-mining" },
  { name: "Agriculture desk", href: "/solutions/agriculture" },
  { name: "Press kit", href: "/press" },
  { name: "FAQ", href: "/#faq" },
  { name: "Contact", href: "/#contact" },
];

const scrollToHash = (hash: string) => {
  if (!hash.startsWith("#")) return;
  const el = document.querySelector(hash);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
};

const LandingNav = () => {
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const moreWrapRef = useRef<HTMLDivElement | null>(null);
  const moreTriggerRef = useRef<HTMLButtonElement | null>(null);
  const mobileMenuId = useId();
  const morePanelId = useId();

  const products = useMemo(
    () => [
      { name: "Supply Chain", href: "https://supply-chain-management.commohedge.com/" },
      { name: "World Watcher", href: "https://world-watcher.vercel.app/" },
      { name: "FX Terminal", href: "https://fx.commohedge.com/" },
    ],
    [],
  );

  const mobileLinks = useMemo(() => [...primaryLinks, ...moreLinks], []);

  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsMoreOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (location.pathname !== "/") return;
    if (!location.hash) return;
    const id = window.setTimeout(() => scrollToHash(location.hash), 0);
    return () => window.clearTimeout(id);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!isMoreOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      const wrap = moreWrapRef.current;
      if (!wrap) return;
      if (e.target instanceof Node && !wrap.contains(e.target)) setIsMoreOpen(false);
    };
    window.addEventListener("pointerdown", onPointerDown);
    return () => window.removeEventListener("pointerdown", onPointerDown);
  }, [isMoreOpen]);

  useEffect(() => {
    if (!isMobileMenuOpen && !isMoreOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setIsMobileMenuOpen(false);
      if (isMoreOpen) {
        setIsMoreOpen(false);
        moreTriggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isMobileMenuOpen, isMoreOpen]);

  const onHashNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    const hash = href.includes("#") ? `#${href.split("#")[1]}` : "";
    if (!hash) return;
    if (location.pathname === "/") {
      e.preventDefault();
      scrollToHash(hash);
      window.history.replaceState(null, "", hash);
    }
    setIsMobileMenuOpen(false);
    setIsMoreOpen(false);
  };

  const linkClass =
    "font-headline text-sm font-bold uppercase tracking-tight text-[#dce2f7] transition-colors hover:text-white";

  return (
    <header className="fixed left-1/2 top-0 z-50 w-full max-w-[1920px] -translate-x-1/2">
      <nav
        aria-label="Primary"
        className="flex w-full items-center justify-between border-b border-[#424a35]/20 bg-[#0c1322]/80 px-4 py-3 backdrop-blur-xl sm:px-6 sm:py-4 md:px-12 md:py-5"
      >
        <Link to="/" className="flex min-w-0 items-center gap-2 text-left sm:gap-3">
          <BrandLogo
            decorative
            className="h-11 w-11 shrink-0 rounded-full sm:h-12 sm:w-12"
          />
          <span className="truncate font-headline text-lg font-black tracking-tight text-white sm:text-xl md:text-2xl">
            {BRAND.name}
          </span>
        </Link>

        <div className="hidden items-center gap-8 lg:flex">
          {primaryLinks.map((link) => (
            <a key={link.name} href={link.href} onClick={(e) => onHashNavClick(e, link.href)} className={linkClass}>
              {link.name}
            </a>
          ))}

          <div className="relative" ref={moreWrapRef}>
            <button
              ref={moreTriggerRef}
              type="button"
              onClick={() => setIsMoreOpen((v) => !v)}
              className={`${linkClass} inline-flex items-center gap-1`}
              aria-expanded={isMoreOpen}
              aria-controls={morePanelId}
            >
              More
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${isMoreOpen ? "rotate-180" : ""}`}
                aria-hidden
              />
            </button>
            {isMoreOpen && (
              <ul
                id={morePanelId}
                className="absolute right-0 top-full z-50 mt-3 w-[240px] list-none overflow-hidden rounded-sm border border-[#424a35]/30 bg-[#0c1322]/95 p-0 shadow-xl shadow-black/30 backdrop-blur-xl"
              >
                {moreLinks.map((link) => (
                  <li key={link.name}>
                    <a
                      href={link.href}
                      onClick={(e) => onHashNavClick(e, link.href)}
                      className="block px-4 py-3 font-headline text-xs font-bold uppercase tracking-tight text-[#dce2f7] transition-colors hover:bg-white/5 hover:text-white"
                    >
                      {link.name}
                    </a>
                  </li>
                ))}
                <li className="border-t border-[#424a35]/25">
                  <p className="px-4 pb-1 pt-3 font-headline text-[10px] font-bold uppercase tracking-[0.25em] text-[#aef833]">
                    Our products
                  </p>
                </li>
                {products.map((p) => (
                  <li key={p.href}>
                    <a
                      href={p.href}
                      target="_blank"
                      rel="noreferrer"
                      className="block px-4 py-3 font-headline text-xs font-bold uppercase tracking-tight text-[#dce2f7] transition-colors hover:bg-white/5 hover:text-white"
                      onClick={() => setIsMoreOpen(false)}
                    >
                      {p.name}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="hidden items-center space-x-6 md:flex">
          <Link to="/login" className={linkClass}>
            Client login
          </Link>
          <Link
            to="/login?mode=signup"
            className="landing-btn-industrial bg-[#aef833] px-6 py-2 font-headline text-sm font-bold uppercase tracking-tight text-[#213600] transition-all duration-200 hover:scale-95"
          >
            Launch terminal
          </Link>
        </div>

        <button
          type="button"
          className="-mr-1 inline-flex h-10 w-10 items-center justify-center rounded-sm border border-[#424a35]/30 bg-[#141b2b]/60 text-white lg:hidden"
          aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={isMobileMenuOpen}
          aria-controls={mobileMenuId}
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        >
          {isMobileMenuOpen ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
        </button>
      </nav>

      {isMobileMenuOpen && (
        <div
          id={mobileMenuId}
          className="max-h-[calc(100svh-3.5rem)] overflow-y-auto border-b border-[#424a35]/30 bg-[#0c1322] px-4 py-5 shadow-2xl shadow-black/40 backdrop-blur-xl sm:px-6 lg:hidden"
        >
          <ul className="flex list-none flex-col gap-2 p-0">
            {mobileLinks.map((link) => (
              <li key={link.name}>
                <a
                  href={link.href}
                  onClick={(e) => onHashNavClick(e, link.href)}
                  className="block rounded-sm border border-transparent px-3 py-3 text-left font-headline text-[13px] font-bold uppercase tracking-[0.18em] text-white hover:border-[#424a35]/30 hover:bg-white/5"
                >
                  {link.name}
                </a>
              </li>
            ))}
          </ul>

          <div className="mt-2 rounded-sm border border-[#424a35]/20 bg-[#070e1d]/40 p-3">
            <div className="mb-2 flex items-center justify-between px-1">
              <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#aef833]">Our Products</p>
              <span className="text-[10px] uppercase tracking-widest text-[#8c947b]">External</span>
            </div>
            <ul className="flex list-none flex-col gap-1 p-0">
              {products.map((p) => (
                <li key={p.href}>
                  <a
                    href={p.href}
                    target="_blank"
                    rel="noreferrer"
                    className="block rounded-sm border border-transparent px-3 py-3 text-left font-headline text-[13px] font-bold uppercase tracking-[0.18em] text-white hover:border-[#424a35]/30 hover:bg-white/5"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    {p.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-3 flex flex-col gap-2 md:hidden">
            <Link
              to="/login"
              onClick={() => setIsMobileMenuOpen(false)}
              className="rounded-sm border border-[#424a35]/35 bg-[#141b2b]/60 px-3 py-3 text-center font-headline text-[13px] font-bold uppercase tracking-[0.18em] text-white"
            >
              Client login
            </Link>
            <Link
              to="/login?mode=signup"
              onClick={() => setIsMobileMenuOpen(false)}
              className="landing-btn-industrial bg-[#aef833] py-3 text-center font-headline text-[13px] font-black uppercase tracking-[0.18em] text-[#213600]"
            >
              Launch terminal
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};

export default LandingNav;
