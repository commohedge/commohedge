/** Legal entity / site constants used to fill General Legal templates. */
export const LEGAL = {
  companyName: "CommoHedge",
  /** Update when a formal registered entity name differs from the product brand. */
  legalName: "CommoHedge",
  siteUrl: "https://www.commohedge.com",
  siteHost: "www.commohedge.com",
  contactEmail: "contact@commohedge.com",
  disputesEmail: "contact@commohedge.com",
  accessibilityEmail: "contact@commohedge.com",
  /** Postal address for formal notices — confirm with counsel before relying on it. */
  noticeAddress: "CommoHedge — Paris, France (legal notices via contact@commohedge.com)",
  /** Governing law / venue — confirm with counsel for your incorporation. */
  governingLaw: "France",
  venue: "Paris, France",
  lastUpdated: "19 November 2026",
  lastUpdatedIso: "2026-11-19",
  businessDescription:
    "commodity and FX hedging terminal for pricing, exposures, strategy building, risk workflows and market data for treasury, trading and risk desks",
  privacyPath: "/privacy",
  cookiesPath: "/cookies",
  termsPath: "/terms",
  disclosurePath: "/disclosure",
  credit:
    'Adapted from attorney-drafted templates by General Legal, PC (https://general.legal), released under CC0 1.0. Provided for general reference only — not legal advice; have counsel review before relying on these documents.',
} as const;

export type LegalDocId = "terms" | "privacy" | "cookies" | "disclosure";

export const LEGAL_DOCS: Record<
  LegalDocId,
  { path: string; title: string; description: string; eyebrow: string }
> = {
  terms: {
    path: "/terms",
    title: `Terms of Use | ${LEGAL.companyName}`,
    description: `Terms of Use for ${LEGAL.siteHost} — access rules, IP, disclaimers, liability limits and dispute resolution for the ${LEGAL.companyName} website and related services.`,
    eyebrow: "Legal",
  },
  privacy: {
    path: "/privacy",
    title: `Privacy Policy | ${LEGAL.companyName}`,
    description: `How ${LEGAL.companyName} collects, uses and protects personal information on the public website and product (GDPR-enhanced notice).`,
    eyebrow: "Legal",
  },
  cookies: {
    path: "/cookies",
    title: `Cookie Notice | ${LEGAL.companyName}`,
    description: `Cookie and similar technology notice for ${LEGAL.companyName} — essential storage, optional analytics, and how to manage preferences.`,
    eyebrow: "Legal",
  },
  disclosure: {
    path: "/disclosure",
    title: `Risk & Market Data Disclosure | ${LEGAL.companyName}`,
    description: `Important disclosures about market data, hedging analytics, illustrative scenarios and limitations of the ${LEGAL.companyName} terminal.`,
    eyebrow: "Legal",
  },
};
