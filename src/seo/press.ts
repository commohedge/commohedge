import { BRAND } from "@/constants/branding";
import type { PageSeo } from "@/seo/site-seo";

/** Press / media kit — supports P3 authority & backlink outreach. */
export const PRESS_SEO: PageSeo = {
  title: `Press & Media Kit | ${BRAND.name}`,
  description: `Official ${BRAND.name} press kit — company boilerplate, brand assets, linkable product pages, guest-article angles and directory-ready descriptions for commodity hedging software.`,
  path: "/press",
  robots: "index, follow",
};

export const PRESS_BOILERPLATE = `${BRAND.name} is a commodity hedging and intelligence terminal for treasury, trading and risk teams. The platform connects commodity pricing software, exposures, strategy builder and hedge monitoring on one spine — so desks stop reconciling conflicting spreadsheets after a curve move. ${BRAND.name} supports oil, metals and agriculture workflows without replacing a full enterprise CTRM logistics stack.`;

export const PRESS_DIRECTORY_BLURBS = {
  short: "Commodity hedging software for treasury & trading desks.",
  medium:
    "CommoHedge is commodity hedging software for pricing, exposures and risk packs — oil, metals and agriculture on one spine.",
  long: "CommoHedge helps mid-market treasury and trading teams price commodity hedges, roll up exposures and monitor forwards, swaps and options without stitching Excel to a terminal seat. Focused on pricing, risk clarity and board-ready reporting — not full CTRM logistics.",
} as const;

export const PRESS_LINKABLE_ASSETS: { label: string; to: string; why: string }[] = [
  {
    label: "Commodity hedging software",
    to: "/commodity-hedging-software",
    why: "Primary commercial hub for product mentions and reviews.",
  },
  {
    label: "Commodity risk management software",
    to: "/commodity-risk-management-software",
    why: "Best link target for treasury / risk editorial.",
  },
  {
    label: "Commodity pricing software",
    to: "/commodity-pricing-software",
    why: "Best link target for pricing-engine comparisons.",
  },
  {
    label: "Monthly commodity prices (World Bank)",
    to: "/commodity-prices",
    why: "Free public data page — strong for citations and directories.",
  },
  {
    label: "Buyer’s checklist",
    to: "/blog/choose-commodity-hedging-software",
    why: "Educational link for roundups and guest posts.",
  },
  {
    label: "Wheat buyer case study",
    to: "/blog/case-study-wheat-buyer-hedge-h1-2026",
    why: "Story-ready case study for energy/agri media.",
  },
  {
    label: "Bloomberg / Refinitiv alternative (pricing)",
    to: "/blog/bloomberg-refinitiv-alternative-commodity-pricing",
    why: "High-interest comparison piece for financial tech press.",
  },
];

export const PRESS_GUEST_ANGLES: { title: string; outletType: string; hook: string; linkTo: string }[] = [
  {
    title: "When Excel stops being a hedge book",
    outletType: "Treasury / risk publications",
    hook: "Practical checklist for mid-market commodity desks migrating exposure packs off spreadsheets.",
    linkTo: "/blog/excel-to-hedging-terminal",
  },
  {
    title: "Do you need a full CTRM to hedge commodities?",
    outletType: "CTRM / energy tech media",
    hook: "Clear line between logistics-heavy CTRM and desk pricing / risk software.",
    linkTo: "/commodity-risk-management-software",
  },
  {
    title: "Oil hedges that respect crack and curve shape",
    outletType: "Energy / commodities press",
    hook: "Why spot-only tools fail refiners and crude books.",
    linkTo: "/oil-hedging-software",
  },
  {
    title: "Agricultural hedges that follow the crop calendar",
    outletType: "Agribusiness media",
    hook: "Seasonal windows and basis — not a single blunt strike.",
    linkTo: "/agricultural-hedging",
  },
  {
    title: "What a mid-size desk can replace in a terminal seat",
    outletType: "Fintech / markets media",
    hook: "Data vs hedge-pricing jobs — with public World Bank history as the starting point.",
    linkTo: "/blog/bloomberg-refinitiv-alternative-commodity-pricing",
  },
];

export const PRESS_OUTREACH_TARGETS: { category: string; examples: string[] }[] = [
  {
    category: "Financial & energy media",
    examples: ["CTRM Center", "Energy Risk / Risk.net", "S&P Global Commodity Insights editorial", "Oil & gas / power trade press"],
  },
  {
    category: "Commodity industry associations",
    examples: ["Sector associations in energy, metals and agribusiness", "Treasury association chapters with commodity working groups"],
  },
  {
    category: "Treasury & risk management publications",
    examples: ["AFP / treasury magazines", "NeuGroup-style treasury research summaries", "Risk & hedge accounting newsletters"],
  },
  {
    category: "CTRM & financial software directories",
    examples: ["CTRM Center vendor directories", "Gartner Peer Insights (ETRM/CTRM)", "SourceForge / Capterra / G2 (commodity / treasury software)"],
  },
];
