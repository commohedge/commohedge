import { BRAND } from "@/constants/branding";
import type { PageSeo } from "@/seo/site-seo";

export type FeatureSlug =
  | "commodity-pricers"
  | "strategy-builder"
  | "exposures-dashboard"
  | "hedging-instruments"
  | "futures-curve"
  | "vol-surface";

export type FeaturePageContent = {
  slug: FeatureSlug;
  path: `/features/${FeatureSlug}`;
  navLabel: string;
  eyebrow: string;
  h1: string;
  lead: string;
  seo: PageSeo;
  screenshot: { src: string; alt: string; caption: string; width: number; height: number };
  highlights: string[];
  howItWorks: { title: string; text: string }[];
  /** Short flow for an inline explanatory diagram (optional). */
  diagram?: { title: string; steps: string[] };
  faqs: { q: string; a: string }[];
  ctaLabel: string;
};

export const FEATURE_PAGES: Record<FeatureSlug, FeaturePageContent> = {
  "commodity-pricers": {
    slug: "commodity-pricers",
    path: "/features/commodity-pricers",
    navLabel: "Commodity pricers",
    eyebrow: "Commodity pricing software",
    h1: "Commodity pricers for vanillas and exotics",
    lead: `${BRAND.name} commodity pricing software prices forwards, swaps, vanillas and exotics on one spine — compact scenario summary, instrument details, Greeks and payoff chart so the desk and treasury read the same number.`,
    seo: {
      title: `Commodity Pricers Software | Vanillas, Exotics & Greeks | ${BRAND.name}`,
      description:
        "Commodity pricing software for vanillas and exotics — scenario summary, payoff chart and Greeks on the same spine as exposures and hedges. Part of CommoHedge commodity hedging software.",
      path: "/features/commodity-pricers",
      robots: "index, follow",
    },
    screenshot: {
      src: "/landing-page/pricers.webp",
      alt: "CommoHedge commodity pricers — scenario summary, instrument details and payoff chart",
      caption: "Pricer workspace: scenario summary, instrument inputs and payoff chart in one view.",
      width: 1669,
      height: 858,
    },
    highlights: [
      "Vanillas and exotics with a compact scenario summary",
      "Payoff chart for desk walkthroughs and committee packs",
      "Greeks and MTM aligned with strategy builder and hedge book",
      "Same market inputs as the rest of the commodity hedging platform",
    ],
    howItWorks: [
      {
        title: "Set the structure",
        text: "Choose instrument type, strikes, barriers or averaging windows — inputs stay consistent with the hedge book.",
      },
      {
        title: "Read the summary",
        text: "MTM, premium and key risk metrics sit next to the payoff so traders and treasury share one screen.",
      },
      {
        title: "Carry into the book",
        text: "Structures priced here feed strategy and hedging instruments without re-keying in a second model.",
      },
    ],
    diagram: {
      title: "Pricing spine",
      steps: ["Market inputs", "Structure", "MTM & Greeks", "Hedge book"],
    },
    faqs: [
      {
        q: "What does commodity pricing software cover in CommoHedge?",
        a: "Forwards, swaps, vanilla options and exotic structures (barriers, Asians, touch-style) with summary, payoff and Greeks — wired to the same spine as exposures and hedges.",
      },
      {
        q: "Do pricers agree with the hedge blotter?",
        a: "Yes. Commodity pricing software and hedging modules share inputs so MTM does not diverge after a curve update.",
      },
    ],
    ctaLabel: "Request access",
  },
  "strategy-builder": {
    slug: "strategy-builder",
    path: "/features/strategy-builder",
    navLabel: "Strategy builder",
    eyebrow: "Hedge strategy configuration",
    h1: "Strategy builder for hedge windows and model settings",
    lead: `Configure hedging windows, position type and model settings on the same commodity hedging platform as pricers — optional Data Terminal spot and IV sourcing so strategies stay tied to live market reads.`,
    seo: {
      title: `Commodity Hedge Strategy Builder | Windows & Models | ${BRAND.name}`,
      description:
        "Strategy builder for commodity hedging software — define hedge windows, position type and model settings with optional Data Terminal spot & IV. One spine with pricers and exposures.",
      path: "/features/strategy-builder",
      robots: "index, follow",
    },
    screenshot: {
      src: "/landing-page/strategy-builder.webp",
      alt: "CommoHedge strategy builder — hedge windows, position type and model settings",
      caption: "Strategy parameters: windows, long/short posture and market risk / IV inputs.",
      width: 1599,
      height: 897,
    },
    highlights: [
      "Hedging windows that match crop, cargo or fiscal calendars",
      "Position type and layered coverage without leaving the terminal",
      "Optional Data Terminal spot & IV for model inputs",
      "Exportable legs into hedging instruments for monitoring",
    ],
    howItWorks: [
      {
        title: "Define the window",
        text: "Set coverage periods and posture so the hedge matches how the desk actually books risk.",
      },
      {
        title: "Tune the model",
        text: "Adjust market risk and IV settings — optionally pull spot and IV from the Data Terminal.",
      },
      {
        title: "Push to the book",
        text: "Send strategy components into Hedging Instruments for MTM-aligned monitoring.",
      },
    ],
    diagram: {
      title: "Strategy flow",
      steps: ["Window", "Model inputs", "Structure", "Monitor"],
    },
    faqs: [
      {
        q: "Is the strategy builder part of commodity risk management software?",
        a: "Yes. It sits between pricing and the hedge blotter so risk and treasury can agree on windows before execution.",
      },
      {
        q: "Can I use live market data?",
        a: "Optional Data Terminal sourcing for spot and IV keeps strategy inputs aligned with futures and vol views.",
      },
    ],
    ctaLabel: "Request access",
  },
  "exposures-dashboard": {
    slug: "exposures-dashboard",
    path: "/features/exposures-dashboard",
    navLabel: "Exposures",
    eyebrow: "Commodity risk management software",
    h1: "Exposures dashboard for subsidiary roll-up and hedge ratios",
    lead: `See long, short and net exposure, maturity buckets and top drivers before you size the hedge — commodity risk management software views built for treasury, trading and risk on one commodity hedging platform.`,
    seo: {
      title: `Commodity Exposures Dashboard | Roll-up & Hedge Ratios | ${BRAND.name}`,
      description:
        "Exposures dashboard for commodity risk management software — subsidiary roll-up, maturity buckets and hedge ratios. Part of CommoHedge commodity hedging software.",
      path: "/features/exposures-dashboard",
      robots: "index, follow",
    },
    screenshot: {
      src: "/landing-page/exposures.webp",
      alt: "CommoHedge exposures dashboard — long, short and net exposure with maturity table",
      caption: "Exposure roll-up: long / short / net metrics with entity and maturity detail.",
      width: 1654,
      height: 844,
    },
    highlights: [
      "Long, short and net exposure at a glance",
      "Roll-up by subsidiary, currency and maturity",
      "Hedge-ratio context before you size protection",
      "Same spine as pricers and the hedge book",
    ],
    howItWorks: [
      {
        title: "Load entities",
        text: "Bring subsidiary exposures into one view instead of reconciling workbook tabs.",
      },
      {
        title: "Bucket by tenor",
        text: "See maturity profiles so hedge windows match when risk actually lands.",
      },
      {
        title: "Size with context",
        text: "Move to strategy builder or pricers with net exposure and drivers already clear.",
      },
    ],
    diagram: {
      title: "Exposure → hedge",
      steps: ["Entities", "Net exposure", "Hedge ratio", "Strategy"],
    },
    faqs: [
      {
        q: "Who uses the exposures dashboard?",
        a: "Treasury, trading and risk teams that need commodity risk management software for group roll-up — not only a single desk blotter.",
      },
      {
        q: "Does exposure stay consistent after pricing updates?",
        a: "Exposures, pricers and hedges share one spine so committee packs stop disagreeing with the desk after a curve move.",
      },
    ],
    ctaLabel: "Request access",
  },
  "hedging-instruments": {
    slug: "hedging-instruments",
    path: "/features/hedging-instruments",
    navLabel: "Hedging instruments",
    eyebrow: "Hedge book & monitoring",
    h1: "Hedging instruments blotter for forwards, options and swaps",
    lead: `Manage forwards, options and swaps in one table — filters, status, market value and export-ready columns. The operational core of ${BRAND.name} commodity hedging software once strategies leave the builder.`,
    seo: {
      title: `Commodity Hedging Instruments Blotter | Forwards & Options | ${BRAND.name}`,
      description:
        "Hedging instruments table for commodity hedging software — forwards, options and swaps with filters, status, MTM and export columns for reporting.",
      path: "/features/hedging-instruments",
      robots: "index, follow",
    },
    screenshot: {
      src: "/landing-page/hedging-instruments.webp",
      alt: "CommoHedge hedging instruments table — filters, status, price, vol and P&L columns",
      caption: "Hedge blotter with portfolio filters, status and export-ready market value columns.",
      width: 1636,
      height: 795,
    },
    highlights: [
      "Forwards, options and swaps in one inventory",
      "Filters by product and trading portfolio",
      "Status, price, vol and P&L columns for desk reviews",
      "Exports that match how risk packs are built",
    ],
    howItWorks: [
      {
        title: "Book the legs",
        text: "Land structures from strategy builder or enter hedge lines directly into the inventory.",
      },
      {
        title: "Filter the book",
        text: "Slice by product and portfolio so each desk sees its own slice of the commodity hedging platform.",
      },
      {
        title: "Monitor and export",
        text: "Track MTM and remaining hedges, then export columns for treasury and committee packs.",
      },
    ],
    diagram: {
      title: "Book lifecycle",
      steps: ["Price", "Book", "Monitor MTM", "Report"],
    },
    faqs: [
      {
        q: "Is this an execution venue?",
        a: "No. Hedging instruments is the analytics and inventory layer of the commodity hedging platform — execution can stay on your EMS/OMS.",
      },
      {
        q: "Can I export for risk committees?",
        a: "Yes. Columns are built for reporting packs, not only on-screen trading.",
      },
    ],
    ctaLabel: "Request access",
  },
  "futures-curve": {
    slug: "futures-curve",
    path: "/features/futures-curve",
    navLabel: "Futures curve",
    eyebrow: "Data Terminal — futures",
    h1: "Futures curve terminal for contracts and forward construction",
    lead: `Browse futures by maturity, refresh snapshots and build the forward curve that feeds commodity pricing software — so pricers and hedges stop living on a stale spreadsheet strip.`,
    seo: {
      title: `Commodity Futures Curve Terminal | Forward Construction | ${BRAND.name}`,
      description:
        "Data Terminal futures curve for commodity hedging software — browse contracts, refresh snapshots and feed forward curves into pricing and risk workflows.",
      path: "/features/futures-curve",
      robots: "index, follow",
    },
    screenshot: {
      src: "/landing-page/data-terminal-futures.webp",
      alt: "CommoHedge Data Terminal futures curve — contracts with last, change, bid, ask and volume",
      caption: "Futures strip view: maturities with last, change, bid/ask and volume for curve building.",
      width: 1483,
      height: 800,
    },
    highlights: [
      "Contract strip by maturity for curve construction",
      "Last, change, bid/ask and volume in one terminal view",
      "Refresh snapshots used by pricing workflows",
      "Feeds the same spine as pricers and strategy builder",
    ],
    howItWorks: [
      {
        title: "Browse the strip",
        text: "Search contracts by maturity instead of pasting quotes into a workbook.",
      },
      {
        title: "Refresh the snapshot",
        text: "Update market reads that feed forward construction for the session.",
      },
      {
        title: "Price from the curve",
        text: "Carry forward inputs into commodity pricing software and hedge sizing without a second source of truth.",
      },
    ],
    diagram: {
      title: "Curve → price",
      steps: ["Contracts", "Snapshot", "Forward curve", "Pricers"],
    },
    faqs: [
      {
        q: "How does the futures curve relate to hedging?",
        a: "Forward curves drive MTM and hedge cost. Keeping them inside the commodity hedging platform reduces spreadsheet drift before risk reviews.",
      },
      {
        q: "Is this a full market data terminal?",
        a: "It is the futures view that supports pricing and hedging workflows — not a replacement for every vendor feed your firm already licenses.",
      },
    ],
    ctaLabel: "Request access",
  },
  "vol-surface": {
    slug: "vol-surface",
    path: "/features/vol-surface",
    navLabel: "Vol surface",
    eyebrow: "Data Terminal — vol surface",
    h1: "Implied volatility surface for option hedge reads",
    lead: `Explore implied vol by strike and tenor in 3D — quick volatility context before option hedges, collars and barriers on the same commodity hedging platform as pricers.`,
    seo: {
      title: `Commodity Volatility Surface | IV by Strike & Tenor | ${BRAND.name}`,
      description:
        "Implied vol surface in the Data Terminal — strike/DTE reads for option hedges inside CommoHedge commodity hedging software and pricing workflows.",
      path: "/features/vol-surface",
      robots: "index, follow",
    },
    screenshot: {
      src: "/landing-page/data-terminal-vol-surface.webp",
      alt: "CommoHedge Data Terminal 3D implied volatility surface by strike and DTE",
      caption: "3D vol surface: implied volatility across strike and time-to-expiry for quick desk reads.",
      width: 1506,
      height: 788,
    },
    highlights: [
      "3D implied vol surface by strike and DTE",
      "Fast reads before vanillas, barriers and collars",
      "Context for strategy builder IV inputs",
      "Aligned with commodity pricing software on one spine",
    ],
    howItWorks: [
      {
        title: "Open the surface",
        text: "Inspect implied vol shape instead of a single flat IV guess in a sheet.",
      },
      {
        title: "Read strike & tenor",
        text: "See where protection sits on the surface before you lock strikes.",
      },
      {
        title: "Feed the hedge",
        text: "Use the read alongside pricers and strategy builder so option cost stays explainable.",
      },
    ],
    diagram: {
      title: "Vol → option hedge",
      steps: ["Vol surface", "Strike pick", "Price", "Book"],
    },
    faqs: [
      {
        q: "Why show a vol surface in commodity hedging software?",
        a: "Option hedges need IV context by strike and tenor. A surface read keeps commodity risk management software conversations grounded before execution.",
      },
      {
        q: "Does the surface replace a full quant library?",
        a: "No. It supports desk reads and consistent inputs into pricing — specialized quant stacks can still sit beside the terminal.",
      },
    ],
    ctaLabel: "Request access",
  },
};

export const FEATURE_LIST = Object.values(FEATURE_PAGES);
