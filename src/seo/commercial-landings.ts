import { BRAND } from "@/constants/branding";
import type { PageSeo } from "@/seo/site-seo";

/** P1 — platform-level commercial intents */
export const COMMERCIAL_P1_KEYWORDS = [
  "Commodity hedging software",
  "Commodity risk management software",
  "Commodity hedging platform",
  "Commodity pricing software",
] as const;

/** P2 — vertical / job-to-be-done intents (distinct pages, not clones) */
export const COMMERCIAL_P2_KEYWORDS = [
  "Commodity risk management software",
  "Commodity pricing software",
  "Oil hedging software",
  "Metals hedging",
  "Agricultural hedging",
] as const;

export type CommercialLandingSlug =
  | "commodity-hedging-software"
  | "commodity-risk-management-software"
  | "commodity-pricing-software"
  | "oil-hedging-software"
  | "metals-hedging"
  | "agricultural-hedging";

export type CommercialLandingContent = {
  slug: CommercialLandingSlug;
  path: `/${string}`;
  navLabel: string;
  eyebrow: string;
  h1: string;
  lead: string;
  seo: PageSeo;
  /** Job intent — keeps pages from becoming keyword clones */
  intent: string;
  valuePropsHeading: string;
  valuePropsLead: string;
  valueProps: { title: string; text: string }[];
  featuresHeading: string;
  featuresLead: string;
  features: { title: string; text: string; icon: string; to: string }[];
  instrumentsHeading: string;
  instrumentsLead: string;
  instruments: string[];
  screenshotsHeading: string;
  screenshotsLead: string;
  screenshots: { title: string; desc: string; src: string; alt: string; to: string }[];
  whoForHeading: string;
  whoFor: string[];
  faqHeading: string;
  faqs: { q: string; a: string }[];
  ctaHeading: string;
  ctaLead: string;
  secondaryCta: { label: string; to: string };
  related: { label: string; to: string }[];
};

const FEATURE_SHOTS = {
  pricers: {
    title: "Commodity pricers",
    desc: "Price structures with MTM, Greeks and payoff context in one view.",
    src: "/landing-page/pricers.webp",
    alt: "CommoHedge commodity pricing software — pricer screen",
    to: "/features/commodity-pricers",
  },
  exposures: {
    title: "Exposures",
    desc: "See net exposure, maturity buckets and top drivers before you size the hedge.",
    src: "/landing-page/exposures.webp",
    alt: "CommoHedge commodity risk management software — exposures dashboard",
    to: "/features/exposures-dashboard",
  },
  strategy: {
    title: "Strategy builder",
    desc: "Configure hedge windows and model settings on the same spine as pricers.",
    src: "/landing-page/strategy-builder.webp",
    alt: "CommoHedge commodity hedging platform — strategy builder",
    to: "/features/strategy-builder",
  },
  hedges: {
    title: "Hedging instruments",
    desc: "Blotter-style hedge book with filters and export columns for reporting.",
    src: "/landing-page/hedging-instruments.webp",
    alt: "CommoHedge hedging instruments table",
    to: "/features/hedging-instruments",
  },
  futures: {
    title: "Futures curve",
    desc: "Browse contracts and refresh snapshots used to build the forward curve.",
    src: "/landing-page/data-terminal-futures.webp",
    alt: "CommoHedge data terminal futures curve",
    to: "/features/futures-curve",
  },
  vol: {
    title: "Vol surface",
    desc: "Explore implied volatility for quick reads before option hedges.",
    src: "/landing-page/data-terminal-vol-surface.webp",
    alt: "CommoHedge implied volatility surface",
    to: "/features/vol-surface",
  },
} as const;

export const COMMERCIAL_LANDINGS: Record<CommercialLandingSlug, CommercialLandingContent> = {
  "commodity-hedging-software": {
    slug: "commodity-hedging-software",
    path: "/commodity-hedging-software",
    navLabel: "Hedging software",
    eyebrow: "Commodity hedging software",
    h1: "Commodity Hedging Software for Treasury and Trading Teams",
    lead: `${BRAND.name} is commodity hedging software and a commodity hedging platform built for desks that need one spine for commodity pricing software, exposures and commodity risk management software workflows — from daily MTM to board packs.`,
    intent: "Hub page for buyers comparing hedging platforms end-to-end.",
    seo: {
      title: "Commodity Hedging Software | Pricing, Exposure & Risk Management",
      description:
        "Commodity hedging software for treasury and trading teams — pricing, exposures, strategy builder and risk management on one platform. Forwards, swaps, options and board-ready reporting.",
      path: "/commodity-hedging-software",
      robots: "index, follow",
    },
    valuePropsHeading: "Why teams choose a commodity hedging platform",
    valuePropsLead: "Commodity hedging software should connect pricing, exposure and risk — not add another silo.",
    valueProps: [
      {
        title: "One pricing spine",
        text: "Commodity pricing software and hedge structures share the same inputs — so pricers, strategy builder and exposure views stop disagreeing after a curve update.",
      },
      {
        title: "Desk-to-committee clarity",
        text: "Commodity risk management software that treasury, trading and risk can run together: MTM, hedge ratios, scenarios and export-ready packs.",
      },
      {
        title: "Built for real books",
        text: "Oil, metals and agriculture modules load the right curves and templates so your commodity hedging platform matches how the desk actually works.",
      },
    ],
    featuresHeading: "Modules on the hedging spine",
    featuresLead: `What makes ${BRAND.name} usable day to day — not a brochure feature list.`,
    features: [
      { title: "Commodity pricers", text: "Vanillas and exotics with summary, payoff and Greeks.", icon: "calculate", to: "/features/commodity-pricers" },
      { title: "Exposures dashboard", text: "Subsidiary roll-up, maturity buckets and hedge ratios.", icon: "dashboard", to: "/features/exposures-dashboard" },
      { title: "Strategy builder", text: "Hedge windows and model settings with optional Data Terminal inputs.", icon: "construction", to: "/features/strategy-builder" },
      { title: "Hedging instruments", text: "Forwards, options and swaps with export-ready columns.", icon: "shield", to: "/features/hedging-instruments" },
      { title: "Futures curve", text: "Contract strips that feed forward construction.", icon: "query_stats", to: "/features/futures-curve" },
      { title: "Vol surface", text: "IV by strike and tenor before option hedges.", icon: "surface", to: "/features/vol-surface" },
    ],
    instrumentsHeading: "Instruments available",
    instrumentsLead: "Price and monitor the structures commodity desks actually book.",
    instruments: ["Forwards", "Swaps", "Vanilla options", "Barriers", "Asians", "Touch structures", "Collars / layered hedges", "FX overlays (where booked)"],
    screenshotsHeading: "Inside the commodity hedging software",
    screenshotsLead: "Real workspace views — not mock marketing art.",
    screenshots: [FEATURE_SHOTS.pricers, FEATURE_SHOTS.exposures, FEATURE_SHOTS.strategy, FEATURE_SHOTS.hedges, FEATURE_SHOTS.futures, FEATURE_SHOTS.vol],
    whoForHeading: "Built for",
    whoFor: [
      "Treasury teams sizing commodity and FX overlays",
      "Trading desks pricing protection and monitoring MTM",
      "Risk committees that need one consistent pack",
      "Energy, metals and agriculture groups with multi-entity books",
    ],
    faqHeading: "FAQ — commodity hedging software",
    faqs: [
      {
        q: "What is commodity hedging software?",
        a: `Commodity hedging software helps companies measure commodity price exposure and price, book and monitor hedges (forwards, swaps, options) in one place. ${BRAND.name} combines commodity pricing software, exposures and strategy workflows so desks and treasury share one view.`,
      },
      {
        q: "How is a commodity hedging platform different from a spreadsheet?",
        a: "A commodity hedging platform keeps pricing, exposures and hedge legs on one spine. When curves move, MTM and scenarios update together — instead of reconciling multiple workbooks before the risk committee.",
      },
      {
        q: "Does CommoHedge replace a full CTRM?",
        a: "No. Enterprise CTRMs (ION, Allegro, Eka-class systems) often own logistics, settlements and trade capture. CommoHedge focuses on pricing, exposures, hedge monitoring and board-ready clarity for treasury and trading teams.",
      },
      {
        q: "Which instruments can I price and track?",
        a: "Forwards, swaps, vanilla options, barriers, Asians and related structures, plus layered hedge strategies. Oil, metals and agriculture modules load the right curves and templates.",
      },
    ],
    ctaHeading: "Put commodity hedging software on one spine",
    ctaLead: `See ${BRAND.name} as commodity risk management software your treasury and trading teams can share — pricing, exposures and hedges without spreadsheet drift.`,
    secondaryCta: { label: "Buyer’s checklist", to: "/blog/choose-commodity-hedging-software" },
    related: [
      { label: "Risk management software", to: "/commodity-risk-management-software" },
      { label: "Pricing software", to: "/commodity-pricing-software" },
      { label: "Oil hedging software", to: "/oil-hedging-software" },
      { label: "Metals hedging", to: "/metals-hedging" },
      { label: "Agricultural hedging", to: "/agricultural-hedging" },
      { label: "Commodity Prices", to: "/commodity-prices" },
    ],
  },

  "commodity-risk-management-software": {
    slug: "commodity-risk-management-software",
    path: "/commodity-risk-management-software",
    navLabel: "Risk management",
    eyebrow: "Commodity risk management software",
    h1: "Commodity Risk Management Software for Exposure & Hedge Oversight",
    lead: `${BRAND.name} commodity risk management software helps treasury and risk see net exposure, hedge ratios and scenario outcomes on the same spine as the hedge book — so committee packs match what the desk is running.`,
    intent: "Risk / treasury buyers searching for exposure, MTM and oversight — not a full pricing deep-dive.",
    seo: {
      title: "Commodity Risk Management Software | Exposures & Hedge Ratios",
      description:
        "Commodity risk management software for exposure roll-up, hedge ratios, scenarios and board-ready packs. Built for treasury and risk teams — not another spreadsheet stack.",
      path: "/commodity-risk-management-software",
      robots: "index, follow",
    },
    valuePropsHeading: "What risk teams actually need",
    valuePropsLead: "Competitors pitch full CTRM stacks. Buyers comparing commodity risk management software often need clearer exposure and hedge oversight first.",
    valueProps: [
      {
        title: "Exposure before instrument choice",
        text: "Long, short and net views by entity and tenor — so you size protection against the real book, not a gut feel.",
      },
      {
        title: "Hedge ratio honesty",
        text: "Monitor coverage against physical or commercial exposure as markets and commitments move.",
      },
      {
        title: "One pack for the committee",
        text: "Exports and scenarios that stay consistent with pricers and the blotter after a curve update.",
      },
    ],
    featuresHeading: "Risk workflows on the platform",
    featuresLead: "Focused on oversight modules — with pricing available when the desk needs it.",
    features: [
      { title: "Exposures dashboard", text: "Roll-up, maturity buckets and drivers before you hedge.", icon: "dashboard", to: "/features/exposures-dashboard" },
      { title: "Hedging instruments", text: "Inventory of forwards, options and swaps with MTM columns.", icon: "shield", to: "/features/hedging-instruments" },
      { title: "Strategy builder", text: "Windows and layered coverage aligned to policy bands.", icon: "construction", to: "/features/strategy-builder" },
      { title: "Commodity pricers", text: "Price structures when risk asks what protection costs.", icon: "calculate", to: "/features/commodity-pricers" },
    ],
    instrumentsHeading: "What you can monitor",
    instrumentsLead: "Risk oversight across the instruments that usually show up in commodity hedge programs.",
    instruments: ["Net & gross exposure", "Hedge ratios", "Forwards & swaps", "Options & layered hedges", "Scenario packs", "Entity roll-up"],
    screenshotsHeading: "Risk views inside CommoHedge",
    screenshotsLead: "Exposures and hedge inventory first — pricing when you need cost of protection.",
    screenshots: [FEATURE_SHOTS.exposures, FEATURE_SHOTS.hedges, FEATURE_SHOTS.strategy, FEATURE_SHOTS.pricers],
    whoForHeading: "Who this page is for",
    whoFor: [
      "Risk managers preparing commodity exposure packs",
      "Treasury teams that own hedge policy bands",
      "CFOs who need one number set after a market move",
      "Desks migrating off spreadsheet risk packs",
    ],
    faqHeading: "FAQ — commodity risk management software",
    faqs: [
      {
        q: "Is commodity risk management software the same as a CTRM?",
        a: "Not always. Full CTRMs often include logistics, settlements and trade capture. Commodity risk management software in CommoHedge focuses on exposures, hedge monitoring, scenarios and reporting that treasury and risk can share.",
      },
      {
        q: "How does this differ from commodity hedging software?",
        a: "Hedging software emphasizes pricing and booking protection. Risk management software emphasizes seeing exposure, ratios and residual risk after hedges are on. CommoHedge connects both on one spine.",
      },
      {
        q: "Can we roll up subsidiaries?",
        a: "Yes. Exposure views are built for entity and tenor roll-up so group risk is visible before local desks size hedges independently.",
      },
    ],
    ctaHeading: "Clarify commodity risk before the next move",
    ctaLead: `Request access to run exposures, hedge ratios and scenarios in ${BRAND.name} — then keep pricing on the same spine.`,
    secondaryCta: { label: "Hedging software overview", to: "/commodity-hedging-software" },
    related: [
      { label: "Commodity hedging software", to: "/commodity-hedging-software" },
      { label: "Commodity pricing software", to: "/commodity-pricing-software" },
      { label: "Exposures feature", to: "/features/exposures-dashboard" },
      { label: "Buyer’s checklist", to: "/blog/choose-commodity-hedging-software" },
    ],
  },

  "commodity-pricing-software": {
    slug: "commodity-pricing-software",
    path: "/commodity-pricing-software",
    navLabel: "Pricing software",
    eyebrow: "Commodity pricing software",
    h1: "Commodity Pricing Software for Vanillas, Exotics & Greeks",
    lead: `${BRAND.name} commodity pricing software prices forwards, swaps, vanillas and exotics with a compact summary, payoff chart and Greeks — on the same market inputs as exposures and the hedge book.`,
    intent: "Pricing / desk buyers who search for pricing engines — not full risk-platform messaging.",
    seo: {
      title: "Commodity Pricing Software | Vanillas, Exotics & Greeks",
      description:
        "Commodity pricing software for vanillas and exotics — MTM, Greeks and payoff charts on one spine with exposures and hedges. Part of the CommoHedge hedging platform.",
      path: "/commodity-pricing-software",
      robots: "index, follow",
    },
    valuePropsHeading: "Why pricing belongs on the hedge spine",
    valuePropsLead: "Standalone calculators drift. Commodity pricing software that shares curves with the book keeps MTM honest.",
    valueProps: [
      {
        title: "Structure → summary → payoff",
        text: "See premium, MTM and payoff in one workspace so desk and treasury can walk the same screen.",
      },
      {
        title: "Greeks that travel",
        text: "Risk metrics stay aligned when you move from pricer into strategy and hedge inventory.",
      },
      {
        title: "Curves, not guesswork",
        text: "Futures and vol views feed pricing so you are not pasting a second strip into Excel.",
      },
    ],
    featuresHeading: "Pricing stack",
    featuresLead: "Pricers first — market data and hedge booking when you are ready to act.",
    features: [
      { title: "Commodity pricers", text: "Vanillas, barriers, Asians and related structures.", icon: "calculate", to: "/features/commodity-pricers" },
      { title: "Futures curve", text: "Contract strips for forward construction.", icon: "query_stats", to: "/features/futures-curve" },
      { title: "Vol surface", text: "IV context by strike and tenor.", icon: "surface", to: "/features/vol-surface" },
      { title: "Strategy builder", text: "Turn priced ideas into hedge windows.", icon: "construction", to: "/features/strategy-builder" },
    ],
    instrumentsHeading: "Structures you can price",
    instrumentsLead: "The same family of instruments commodity desks bring to a pricing conversation.",
    instruments: ["Forwards", "Swaps", "Vanilla options", "Barriers", "Asians", "Touch structures", "Collars"],
    screenshotsHeading: "Inside commodity pricing software",
    screenshotsLead: "Pricer workspace plus the market data that feeds it.",
    screenshots: [FEATURE_SHOTS.pricers, FEATURE_SHOTS.futures, FEATURE_SHOTS.vol, FEATURE_SHOTS.strategy],
    whoForHeading: "Built for",
    whoFor: [
      "Traders pricing protection before booking hedges",
      "Quant-minded analysts validating structure cost",
      "Treasury asking what a collar or barrier costs today",
      "Teams replacing one-off pricing spreadsheets",
    ],
    faqHeading: "FAQ — commodity pricing software",
    faqs: [
      {
        q: "Is this only a calculator?",
        a: "No. Commodity pricing software in CommoHedge sits on the same spine as exposures and hedging instruments, so priced structures can move into monitoring without re-keying.",
      },
      {
        q: "How is this different from free World Bank commodity prices?",
        a: "Public Commodity Prices pages show monthly reference history. Commodity pricing software prices derivatives and hedge structures against your desk inputs and curves.",
      },
      {
        q: "Do you support exotics?",
        a: "Barriers, Asians and related structures sit alongside vanillas — with payoff and Greeks in the same view.",
      },
    ],
    ctaHeading: "Price on the same spine as the book",
    ctaLead: `Request access to run ${BRAND.name} commodity pricing software on your structures — then connect exposures and hedges.`,
    secondaryCta: { label: "Open pricers feature", to: "/features/commodity-pricers" },
    related: [
      { label: "Commodity hedging software", to: "/commodity-hedging-software" },
      { label: "Risk management software", to: "/commodity-risk-management-software" },
      { label: "Monthly commodity prices", to: "/commodity-prices" },
      { label: "Pricers feature", to: "/features/commodity-pricers" },
    ],
  },

  "oil-hedging-software": {
    slug: "oil-hedging-software",
    path: "/oil-hedging-software",
    navLabel: "Oil hedging",
    eyebrow: "Oil hedging software",
    h1: "Oil Hedging Software for Crude, Distillates & Refined Books",
    lead: `${BRAND.name} oil hedging software helps energy desks price and monitor crude and refined hedges when flat price, crack and basis all move — with Black-76, barriers and Asians on the same forward curves as exposures.`,
    intent: "Commercial intent for oil hedging software — distinct from the broader /solutions/oil-energy terminal page.",
    seo: {
      title: "Oil Hedging Software | Crude, Distillates & Crack Risk",
      description:
        "Oil hedging software for crude and refined books — forwards, swaps, barriers and Asians wired to energy curves, exposures and hedge monitoring.",
      path: "/oil-hedging-software",
      robots: "index, follow",
    },
    valuePropsHeading: "Oil-specific hedging problems",
    valuePropsLead: "Oil books fail when tools only bump spot. Oil hedging software has to respect curve shape, cracks and tenor.",
    valueProps: [
      {
        title: "Curve shape, not only flat price",
        text: "Steepeners, seasonal storage and crack views change hedge cost — pricing must follow the strip you actually trade.",
      },
      {
        title: "Crude and refined together",
        text: "Keep distillate and crude hedges on one spine so residual crack risk is visible after the trade.",
      },
      {
        title: "From price to blotter",
        text: "Structures move into hedging instruments for MTM without a second energy model.",
      },
    ],
    featuresHeading: "Oil desk modules",
    featuresLead: "Energy-aware pricing and monitoring — linked to the oil & energy solution page for full desk context.",
    features: [
      { title: "Commodity pricers", text: "Black-76, barriers and Asians on energy curves.", icon: "calculate", to: "/features/commodity-pricers" },
      { title: "Futures curve", text: "Energy contract strips for forward construction.", icon: "query_stats", to: "/features/futures-curve" },
      { title: "Exposures", text: "Barrel and tenor roll-up before you size the hedge.", icon: "dashboard", to: "/features/exposures-dashboard" },
      { title: "Oil & energy desk", text: "Full sector terminal overview for energy teams.", icon: "oil_barrel", to: "/solutions/oil-energy" },
    ],
    instrumentsHeading: "Oil-relevant structures",
    instrumentsLead: "Instruments energy desks commonly use for flat-price and crack protection.",
    instruments: ["Crude forwards", "Refined swaps", "Crack structures", "Vanilla options", "Barriers", "Asians"],
    screenshotsHeading: "Oil hedging workflows",
    screenshotsLead: "Pricing and exposure views used on energy books.",
    screenshots: [FEATURE_SHOTS.pricers, FEATURE_SHOTS.futures, FEATURE_SHOTS.exposures, FEATURE_SHOTS.hedges],
    whoForHeading: "Built for",
    whoFor: [
      "Oil trading desks hedging flat price and cracks",
      "Refiners managing crude vs product exposure",
      "Energy treasury teams preparing risk packs",
      "Teams replacing energy-only spreadsheet hedges",
    ],
    faqHeading: "FAQ — oil hedging software",
    faqs: [
      {
        q: "How is this different from the oil & energy solutions page?",
        a: "The solutions page is the energy desk overview. This oil hedging software page targets buyers searching specifically for oil hedging tools — with oil-focused problems, FAQs and CTAs — then links into the full energy terminal.",
      },
      {
        q: "Do you cover refined products?",
        a: "Yes. Crude and refined workflows share the pricing spine so crack and basis conversations stay consistent.",
      },
      {
        q: "Is this an execution venue for oil futures?",
        a: "No. It prices and monitors hedges. Execution can remain on your broker or EMS.",
      },
    ],
    ctaHeading: "Run oil hedges on one spine",
    ctaLead: `Request access to price and monitor oil structures in ${BRAND.name} — then open the full oil & energy desk view.`,
    secondaryCta: { label: "Oil & energy desk", to: "/solutions/oil-energy" },
    related: [
      { label: "Oil & energy solution", to: "/solutions/oil-energy" },
      { label: "Commodity hedging software", to: "/commodity-hedging-software" },
      { label: "Pricing software", to: "/commodity-pricing-software" },
      { label: "Metals hedging", to: "/metals-hedging" },
    ],
  },

  "metals-hedging": {
    slug: "metals-hedging",
    path: "/metals-hedging",
    navLabel: "Metals hedging",
    eyebrow: "Metals hedging",
    h1: "Metals Hedging for Producers, Consumers & Group Treasuries",
    lead: `${BRAND.name} supports metals hedging with forwards, options and exposure roll-up across entities — so copper, aluminium and precious programs share one pricing spine from mine or mill to treasury.`,
    intent: "Metals hedging commercial intent — producer/consumer language, not a clone of the metals solution page.",
    seo: {
      title: "Metals Hedging Software | Copper, Aluminium & Group Roll-up",
      description:
        "Metals hedging for producers and consumers — forwards, options, vol context and subsidiary exposure roll-up on one commodity hedging platform.",
      path: "/metals-hedging",
      robots: "index, follow",
    },
    valuePropsHeading: "How metals hedging usually breaks",
    valuePropsLead: "Local hedges hide group risk. Metals hedging needs entity roll-up and vol context — not only a futures blotter.",
    valueProps: [
      {
        title: "Producer vs consumer framing",
        text: "Offset planned sales or purchases inside policy bands with the same exposure language treasury already uses.",
      },
      {
        title: "Group roll-up",
        text: "Copper and aluminium hedges booked locally still need net metal and FX visibility at group level.",
      },
      {
        title: "Vol before strike choice",
        text: "Surface reads help explain collar and option cost in committee — not only on a trader screen.",
      },
    ],
    featuresHeading: "Metals hedging modules",
    featuresLead: "Exposure and pricing for metals books — with a path into the metals & mining desk page.",
    features: [
      { title: "Exposures", text: "Entity and tenor roll-up for metal books.", icon: "dashboard", to: "/features/exposures-dashboard" },
      { title: "Vol surface", text: "IV context before option and collar hedges.", icon: "surface", to: "/features/vol-surface" },
      { title: "Commodity pricers", text: "Forwards and options on the metals spine.", icon: "calculate", to: "/features/commodity-pricers" },
      { title: "Metals & mining desk", text: "Full sector terminal for metals teams.", icon: "hardware", to: "/solutions/metals-mining" },
    ],
    instrumentsHeading: "Common metals hedges",
    instrumentsLead: "Structures metals desks typically evaluate inside policy bands.",
    instruments: ["Forwards", "Collars", "Vanilla options", "Barriers", "Swaps", "FX overlays"],
    screenshotsHeading: "Metals hedging views",
    screenshotsLead: "Roll-up, vol and pricing used on metals programs.",
    screenshots: [FEATURE_SHOTS.exposures, FEATURE_SHOTS.vol, FEATURE_SHOTS.pricers, FEATURE_SHOTS.hedges],
    whoForHeading: "Built for",
    whoFor: [
      "Mining treasuries rolling metal risk across entities",
      "Fabricators and consumers hedging purchase programs",
      "Trading desks managing copper and aluminium books",
      "Risk teams explaining option cost with vol context",
    ],
    faqHeading: "FAQ — metals hedging",
    faqs: [
      {
        q: "How is this different from the metals & mining solutions page?",
        a: "Solutions describe the metals desk terminal. This metals hedging page targets commercial search intent with producer/consumer problems and FAQs — then links into the full metals solution.",
      },
      {
        q: "Can we hedge base and precious metals?",
        a: "Workflows support forwards and options with vol context; templates and curves follow how your metals book is configured.",
      },
      {
        q: "Do you replace LME trading systems?",
        a: "No. CommoHedge focuses on pricing, exposure and hedge monitoring. Exchange execution stays with your brokers and venues.",
      },
    ],
    ctaHeading: "Bring metals hedges into one view",
    ctaLead: `Request access to roll up metals exposure and price protection in ${BRAND.name}.`,
    secondaryCta: { label: "Metals & mining desk", to: "/solutions/metals-mining" },
    related: [
      { label: "Metals & mining solution", to: "/solutions/metals-mining" },
      { label: "Commodity hedging software", to: "/commodity-hedging-software" },
      { label: "Risk management software", to: "/commodity-risk-management-software" },
      { label: "Agricultural hedging", to: "/agricultural-hedging" },
    ],
  },

  "agricultural-hedging": {
    slug: "agricultural-hedging",
    path: "/agricultural-hedging",
    navLabel: "Agricultural hedging",
    eyebrow: "Agricultural hedging",
    h1: "Agricultural Hedging for Seasonal Windows & Basis Risk",
    lead: `${BRAND.name} supports agricultural hedging with strategy windows, stress paths and hedge-ratio monitoring — so grains and softs programs match crop calendars instead of a single blunt strike.`,
    intent: "Agri commercial intent — seasonal/basis language distinct from /solutions/agriculture.",
    seo: {
      title: "Agricultural Hedging Software | Seasonal Windows & Basis",
      description:
        "Agricultural hedging for grains and softs — seasonal hedge windows, basis stress, hedge ratios and pricing on one commodity hedging platform.",
      path: "/agricultural-hedging",
      robots: "index, follow",
    },
    valuePropsHeading: "Why agri hedges fail",
    valuePropsLead: "Agricultural hedging is a calendar and basis problem as much as a flat-price problem.",
    valueProps: [
      {
        title: "Windows that match the crop",
        text: "Coverage periods should follow planting, harvest and delivery — strategy builder is built for layered windows.",
      },
      {
        title: "Basis and logistics matter",
        text: "Stress paths help procurement and treasury agree before execution when basis dominates flat price.",
      },
      {
        title: "Ratios that stay honest",
        text: "As crop estimates and sales commitments change, hedge ratios should update with the book.",
      },
    ],
    featuresHeading: "Agricultural hedging modules",
    featuresLead: "Seasonal strategy and monitoring — with the agriculture solution for full desk context.",
    features: [
      { title: "Strategy builder", text: "Seasonal windows and layered coverage.", icon: "construction", to: "/features/strategy-builder" },
      { title: "Exposures", text: "Hedge-ratio views against physical exposure.", icon: "dashboard", to: "/features/exposures-dashboard" },
      { title: "Commodity pricers", text: "Price protection cost before you commit.", icon: "calculate", to: "/features/commodity-pricers" },
      { title: "Agriculture desk", text: "Full sector terminal for agri teams.", icon: "agriculture", to: "/solutions/agriculture" },
    ],
    instrumentsHeading: "Typical agri structures",
    instrumentsLead: "Instruments procurement and agri desks commonly layer through the season.",
    instruments: ["Forwards", "Options", "Swaps", "Layered windows", "Collars", "Scenario strategies"],
    screenshotsHeading: "Agricultural hedging views",
    screenshotsLead: "Windows, exposures and pricing used on grains and softs programs.",
    screenshots: [FEATURE_SHOTS.strategy, FEATURE_SHOTS.exposures, FEATURE_SHOTS.pricers, FEATURE_SHOTS.hedges],
    whoForHeading: "Built for",
    whoFor: [
      "Agri trading and merchandising desks",
      "Procurement teams locking seasonal coverage",
      "Food manufacturers managing input price risk",
      "Treasury aligning hedge policy with crop calendars",
    ],
    faqHeading: "FAQ — agricultural hedging",
    faqs: [
      {
        q: "How is this different from the agriculture solutions page?",
        a: "Solutions describe the agri desk terminal. This agricultural hedging page targets seasonal/basis search intent with distinct FAQs — then links into the full agriculture solution.",
      },
      {
        q: "Can we model basis risk?",
        a: "Scenario and stress views help surface basis and vol shocks so procurement and treasury share assumptions before execution.",
      },
      {
        q: "Does agricultural hedging require a full CTRM?",
        a: "Not always. Many mid-market agri teams need windows, ratios and pricing clarity first. Logistics-heavy CTRMs can sit beside CommoHedge when needed.",
      },
    ],
    ctaHeading: "Align hedges with the crop calendar",
    ctaLead: `Request access to build agricultural hedging windows and monitor ratios in ${BRAND.name}.`,
    secondaryCta: { label: "Agriculture desk", to: "/solutions/agriculture" },
    related: [
      { label: "Agriculture solution", to: "/solutions/agriculture" },
      { label: "Commodity hedging software", to: "/commodity-hedging-software" },
      { label: "Oil hedging software", to: "/oil-hedging-software" },
      { label: "Metals hedging", to: "/metals-hedging" },
    ],
  },
};

export const COMMERCIAL_LANDING_LIST = Object.values(COMMERCIAL_LANDINGS);

export function getCommercialLandingByPath(pathname: string): CommercialLandingContent | null {
  return COMMERCIAL_LANDING_LIST.find((p) => p.path === pathname) ?? null;
}
