import { LEGAL } from "./meta";

export type LegalBlock =
  | { type: "p"; text: string }
  | { type: "note"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "table"; headers: string[]; rows: string[][] };

export type LegalSection = {
  id?: string;
  heading: string;
  blocks: LegalBlock[];
};

export type LegalDocument = {
  h1: string;
  intro?: string[];
  sections: LegalSection[];
};

const mail = (email: string) => email;
const link = (label: string, href: string) => `[${label}](${href})`;

/** Terms of Use — adapted from General Legal terms-of-use template (CC0). */
export const TERMS_DOC: LegalDocument = {
  h1: "Website Terms of Use",
  intro: [
    `Version 1.0 — Last revised: ${LEGAL.lastUpdated}.`,
    `The website located at ${LEGAL.siteUrl} (the “Site”) is owned and operated by ${LEGAL.legalName} (“Company,” “us,” “our,” or “we”). Certain features of the Site may be subject to additional guidelines or rules posted on the Site, which are incorporated by reference into these Terms.`,
    `These Terms of Use (“Terms”) govern your use of the Site and related public pages (including insights, solutions, request-access and legal pages). By accessing or using the Site, or by clicking “I agree” (or a similar button or checkbox) when that option is presented to you, you agree to these Terms on behalf of yourself or the entity you represent, and you confirm that you have the authority to do so. You must be at least 18 years old to use the Site. If you do not agree to these Terms, please do not use the Site.`,
    `IMPORTANT — PLEASE READ THE DISPUTE RESOLUTION SECTION CAREFULLY. It explains how disputes are handled. You may have consumer rights that cannot be waived under applicable law.`,
  ],
  sections: [
    {
      id: "accounts",
      heading: "1. Accounts",
      blocks: [
        {
          type: "p",
          text: "Creating an Account. Some features of the Site (including the authenticated terminal) may require you to register for an account or request access. When you register or submit a request, you agree to provide accurate and complete information and to keep that information current. We may suspend or terminate your account as described below.",
        },
        {
          type: "p",
          text: "Account Security. You are responsible for keeping your login credentials confidential and for all activity that occurs under your account. If you believe your account has been accessed without authorization, notify us immediately at " +
            mail(LEGAL.contactEmail) +
            ". We are not liable for losses resulting from your failure to keep credentials secure.",
        },
      ],
    },
    {
      id: "access",
      heading: "2. Access to the Site",
      blocks: [
        {
          type: "p",
          text: "License. Subject to these Terms, we grant you a limited, non-exclusive, non-transferable, revocable license to access and use the Site for your internal business evaluation and, if authorized, production use of the CommoHedge terminal under a separate commercial arrangement.",
        },
        {
          type: "p",
          text: "Restrictions. You may not: (i) license, sell, rent, lease, transfer, assign, distribute, or commercially exploit the Site or its content except as expressly permitted; (ii) modify, create derivative works from, disassemble, reverse-compile, or reverse-engineer any part of the Site; (iii) access the Site in order to build a similar or competing product or service; or (iv) copy, reproduce, distribute, republish, download, display, post, or transmit any part of the Site except as expressly permitted. All copyright and proprietary notices must remain intact.",
        },
        {
          type: "p",
          text: "Changes to the Site. We may modify, suspend, or discontinue the Site (or any part of it) at any time, with or without notice. We are not liable to you or any third party for any such modification, suspension, or discontinuation.",
        },
        {
          type: "p",
          text: "No Support Obligation. Except as agreed in a separate written order or subscription agreement, we have no obligation to provide support or maintenance for the Site.",
        },
        {
          type: "p",
          text: "Ownership. All intellectual property rights in the Site and its content — including copyrights, patents, trademarks, and trade secrets — belong to Company or its suppliers. These Terms do not transfer ownership rights except for the limited access rights above.",
        },
        {
          type: "p",
          text: "Feedback. If you share feedback or suggestions about the Site with us, you grant us a perpetual, irrevocable, worldwide, non-exclusive, royalty-free license to use that feedback freely, without attribution. Do not submit feedback you consider proprietary or confidential unless covered by a separate NDA.",
        },
      ],
    },
    {
      id: "privacy",
      heading: "3. Privacy & cookies",
      blocks: [
        {
          type: "p",
          text: `Your use of the Site is also governed by our ${link("Privacy Policy", LEGAL.privacyPath)} and ${link("Cookie Notice", LEGAL.cookiesPath)}, which are incorporated into these Terms by reference. If there is a conflict between these Terms and the Privacy Policy regarding personal data, the Privacy Policy controls.`,
        },
        {
          type: "p",
          text: "The Site may use cookies, web beacons, pixels, and similar tracking technologies. Details and preference controls are described in the Cookie Notice.",
        },
      ],
    },
    {
      id: "disclosure",
      heading: "4. Market data & product disclosures",
      blocks: [
        {
          type: "p",
          text: `Hedging analytics, market data, scenarios and illustrations on the Site are subject to our ${link("Risk & Market Data Disclosure", LEGAL.disclosurePath)}. The Site does not provide investment, tax or legal advice.`,
        },
      ],
    },
    {
      id: "indemnification",
      heading: "5. Indemnification",
      blocks: [
        {
          type: "p",
          text: "You agree to defend, indemnify, and hold harmless Company and its officers, employees, and agents from claims and reasonable costs arising out of (i) your use of the Site, (ii) your violation of these Terms, or (iii) your violation of applicable law. We may assume control of the defense at your expense, and you agree to cooperate. You may not settle any such claim without our prior written consent.",
        },
      ],
    },
    {
      id: "third-parties",
      heading: "6. Third-party services & other users",
      blocks: [
        {
          type: "p",
          text: "The Site may include links to or integrations with third-party websites or services (including analytics, hosting, authentication, fonts, market-data providers and external product properties). We do not control, endorse, or take responsibility for Third-Party Services. You use them at your own risk under the third party’s terms.",
        },
        {
          type: "p",
          text: "Your interactions with other users are solely between you and those users. We are not responsible for loss or harm from those interactions.",
        },
      ],
    },
    {
      id: "disclaimers",
      heading: "7. Disclaimers",
      blocks: [
        {
          type: "note",
          text: `THE SITE IS PROVIDED “AS IS” AND “AS AVAILABLE.” TO THE FULLEST EXTENT PERMITTED BY LAW, ${LEGAL.companyName.toUpperCase()} AND ITS SUPPLIERS DISCLAIM ALL WARRANTIES, EXPRESS OR IMPLIED, INCLUDING MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, TITLE, AND NON-INFRINGEMENT. WE DO NOT WARRANT THAT THE SITE WILL BE UNINTERRUPTED, ERROR-FREE, SECURE, OR FREE OF VIRUSES OR HARMFUL CODE. WHERE APPLICABLE LAW REQUIRES WARRANTIES, THEY ARE LIMITED TO 90 DAYS FROM YOUR FIRST USE.`,
        },
      ],
    },
    {
      id: "liability",
      heading: "8. Limitation of liability",
      blocks: [
        {
          type: "note",
          text: "TO THE MAXIMUM EXTENT PERMITTED BY LAW: (A) COMPANY AND ITS SUPPLIERS WILL NOT BE LIABLE FOR ANY LOST PROFITS, LOST DATA, COSTS OF SUBSTITUTE PRODUCTS, OR ANY INDIRECT, CONSEQUENTIAL, INCIDENTAL, SPECIAL, EXEMPLARY, OR PUNITIVE DAMAGES ARISING FROM THESE TERMS OR YOUR USE OF (OR INABILITY TO USE) THE SITE; AND (B) OUR TOTAL LIABILITY TO YOU FOR ANY CLAIM ARISING UNDER THESE TERMS IS CAPPED AT THE GREATER OF (i) USD 50 AND (ii) THE AMOUNT PAID TO COMPANY BY YOU UNDER THESE TERMS IN THE SIX MONTHS PRIOR TO THE INCIDENT. MULTIPLE CLAIMS DO NOT INCREASE THIS CAP.",
        },
      ],
    },
    {
      id: "termination",
      heading: "9. Term and termination",
      blocks: [
        {
          type: "p",
          text: "These Terms remain in effect while you use the Site. We may suspend or terminate your access (including suspending or deleting your account) at any time for any reason, including if we believe you have violated these Terms. Upon termination, surviving sections (including ownership, privacy references, disclaimers, liability limits, indemnity and dispute resolution) continue to apply.",
        },
      ],
    },
    {
      id: "general",
      heading: "10. General",
      blocks: [
        {
          type: "p",
          text: "Changes to Terms. We may update these Terms from time to time. If we make material changes, we may notify you by email (if on file) or by a prominent notice on the Site. Continued use after notice means you accept the updated Terms.",
        },
        {
          type: "p",
          text: `Governing Law. These Terms and any dispute arising out of or related to these Terms or the Site will be governed by the laws of ${LEGAL.governingLaw}, without regard to conflict-of-law principles. For claims not subject to a mandatory consumer forum, the courts of ${LEGAL.venue} shall have jurisdiction, without prejudice to mandatory consumer protections that apply to you.`,
        },
        {
          type: "p",
          text: "Export. You agree not to export, re-export, or transfer any technical data or products acquired from the Site in violation of applicable export control laws.",
        },
        {
          type: "p",
          text: "Electronic Communications. By using the Site, you consent to receiving communications from us electronically (email or notices on the Site).",
        },
        {
          type: "p",
          text: `Accessibility. We endeavor to make the Site usable in line with WCAG 2.1 Level AA where reasonably practicable. Accessibility feedback: ${mail(LEGAL.accessibilityEmail)}.`,
        },
        {
          type: "p",
          text: "Entire Agreement. These Terms (together with the Privacy Policy, Cookie Notice, Risk & Market Data Disclosure and any other policies referenced) are the entire agreement regarding your use of the Site, unless a separate signed commercial agreement applies to paid terminal access (in which case that agreement controls for the paid service).",
        },
        {
          type: "p",
          text: `Contact: ${mail(LEGAL.contactEmail)}. ${LEGAL.noticeAddress}.`,
        },
      ],
    },
    {
      id: "disputes",
      heading: "11. Dispute resolution",
      blocks: [
        {
          type: "p",
          text: `Before filing a claim, the parties agree to try to resolve the dispute informally. Send written notice to ${mail(LEGAL.disputesEmail)}. Within 45 days of receipt, the parties will meet by phone or video in good faith. If unresolved within 60 days, either party may pursue available remedies in the courts described above, or such other forum as mandatory law requires.`,
        },
        {
          type: "p",
          text: "Nothing in these Terms limits non-waivable consumer rights, regulatory complaints, or the right to seek interim injunctive relief to protect intellectual property.",
        },
      ],
    },
  ],
};

/** Privacy Policy — adapted from General Legal privacy-policy-gdpr template (CC0), tailored to CommoHedge. */
export const PRIVACY_DOC: LegalDocument = {
  h1: "Privacy Policy",
  intro: [
    `Effective as of ${LEGAL.lastUpdated}.`,
    `${LEGAL.legalName} (“${LEGAL.companyName},” “we,” “us” or “our”) provides a ${LEGAL.businessDescription}. This Privacy Policy describes how we process personal information collected through our digital properties that link to this Privacy Policy (including our website, authenticated terminal, marketing pages and related communications) (collectively, the “Service”).`,
    "NOTICE TO EUROPEAN USERS: see the “Notice to European users” section for additional information for individuals in the EEA or United Kingdom.",
  ],
  sections: [
    {
      id: "collect",
      heading: "Personal information we collect",
      blocks: [
        {
          type: "p",
          text: "Information you provide to us may include:",
        },
        {
          type: "ul",
          items: [
            "Contact data — name, email, company, role, phone and similar fields (e.g. request-access forms).",
            "Account / profile data — credentials and profile details for authenticated users.",
            "Communications data — messages you send us (support, sales, email).",
            "Transactional / subscription data — if you purchase or trial paid access.",
            "User content — files, exposures, strategies, comments or other content you upload into the terminal.",
            "Marketing preferences — opt-in/opt-out choices.",
          ],
        },
        {
          type: "p",
          text: "Automatic data collection. We and our providers may log device and online activity data such as browser type, approximate location (city/region from IP), pages viewed, referrers, timestamps and similar diagnostics needed to operate and secure the Service.",
        },
        {
          type: "p",
          text: "Third-party sources. We may receive information from service providers (hosting, auth, email), public sources you link to us, or partners involved in an access request or business transaction.",
        },
      ],
    },
    {
      id: "tracking",
      heading: "Tracking & other technologies",
      blocks: [
        {
          type: "p",
          text: `Some automatic collection uses cookies and similar technologies. See our ${link("Cookie Notice", LEGAL.cookiesPath)} for categories, providers and controls. We store your analytics consent preference when you use the cookie banner.`,
        },
      ],
    },
    {
      id: "use",
      heading: "How we use personal information",
      blocks: [
        {
          type: "ul",
          items: [
            "Provide, secure and operate the Service (including authentication, abuse prevention and troubleshooting).",
            "Evaluate and respond to access requests and support inquiries.",
            "Personalize and improve the Service using aggregated analytics (optional analytics only with consent where required).",
            "Send service-related notices; send marketing only where permitted and with an unsubscribe option.",
            "Comply with law, enforce terms, and protect rights, safety and security.",
          ],
        },
      ],
    },
    {
      id: "share",
      heading: "How we share personal information",
      blocks: [
        {
          type: "p",
          text: "We may share personal information with:",
        },
        {
          type: "ul",
          items: [
            "Service providers / processors that host or operate the Service under our instructions (e.g. Vercel for hosting and optional Web Analytics; Supabase for backend/auth/data; email delivery providers such as Brevo).",
            "Professional advisors (legal, accounting) under confidentiality.",
            "Authorities when required by law or to protect rights and safety.",
            "Parties to a corporate transaction (merger, acquisition, financing) subject to appropriate safeguards.",
          ],
        },
        {
          type: "p",
          text: "We do not sell personal information for money. We do not use advertising cookies or interest-based ad networks on the public marketing site today.",
        },
      ],
    },
    {
      id: "retention",
      heading: "Retention",
      blocks: [
        {
          type: "p",
          text: "We retain personal information as long as needed for the purposes above: access requests until evaluated and followed up (then deleted or archived per internal rules); account data for the life of the account plus a reasonable wind-down; consent records up to 12 months or until changed; analytics per provider settings; and longer where required for legal claims or compliance.",
        },
      ],
    },
    {
      id: "security",
      heading: "Security",
      blocks: [
        {
          type: "p",
          text: "We use administrative, technical and organizational measures designed to protect personal information. No method of transmission or storage is fully secure; we cannot guarantee absolute security.",
        },
      ],
    },
    {
      id: "children",
      heading: "Children",
      blocks: [
        {
          type: "p",
          text: "The Service is directed to business users and is not intended for children under 16 (or the equivalent minimum age in your jurisdiction). We do not knowingly collect personal information from children.",
        },
      ],
    },
    {
      id: "choices",
      heading: "Your choices",
      blocks: [
        {
          type: "ul",
          items: [
            `Cookie / analytics preferences — use the cookie banner or ${link("Cookie Notice", LEGAL.cookiesPath)} / Manage preferences control.`,
            `Access, correction, deletion — email ${mail(LEGAL.contactEmail)}.`,
            "Marketing opt-out — use unsubscribe links in emails or contact us.",
            "Account closure — request via the product settings or contact email where available.",
          ],
        },
      ],
    },
    {
      id: "state-rights",
      heading: "U.S. state privacy rights notice",
      blocks: [
        {
          type: "p",
          text: "Depending on your state of residence (including California, Colorado, Connecticut, Virginia, Nevada and others with comprehensive privacy laws), you may have rights to know/access, correct, delete, obtain a copy of personal information, and opt out of sale/sharing or certain targeted advertising/profiling. We do not sell personal information as commonly defined under those laws, and we do not run interest-based advertising on the public Site today.",
        },
        {
          type: "p",
          text: `To exercise rights, email ${mail(LEGAL.contactEmail)} with “Privacy Request” in the subject line and enough detail to verify your identity. Authorized agents may submit requests where permitted by law. You may appeal a denied request by replying to our decision email.`,
        },
      ],
    },
    {
      id: "europe",
      heading: "Notice to European users",
      blocks: [
        {
          type: "p",
          text: "If you are in the EEA or UK, we process personal data under GDPR / UK GDPR. Controllers: the CommoHedge entity operating the Service (contact via the email below).",
        },
        {
          type: "p",
          text: "Lawful bases may include: contract (to provide requested access or an account); legitimate interests (secure and improve the Service, respond to inquiries, B2B outreach where allowed); consent (optional analytics and non-essential cookies); and legal obligation.",
        },
        {
          type: "p",
          text: "Your rights may include access, rectification, erasure, restriction, portability, objection (including to direct marketing), and withdrawal of consent. You may lodge a complaint with your local supervisory authority.",
        },
        {
          type: "p",
          text: "International transfers. We may process data in countries outside your own (including where our processors host infrastructure). Where required, we rely on appropriate safeguards such as Standard Contractual Clauses or equivalent transfer tools offered by providers.",
        },
      ],
    },
    {
      id: "changes",
      heading: "Changes",
      blocks: [
        {
          type: "p",
          text: `We may update this Privacy Policy from time to time. The “Effective as of” / last updated date above reflects the latest revision. Material changes may be highlighted on the Site or emailed when appropriate.`,
        },
      ],
    },
    {
      id: "contact",
      heading: "Contact",
      blocks: [
        {
          type: "p",
          text: `Privacy questions: ${mail(LEGAL.contactEmail)}. ${LEGAL.noticeAddress}.`,
        },
      ],
    },
  ],
};

/** Cookie Notice — adapted from General Legal cookie-notice template (CC0) + CommoHedge inventory. */
export const COOKIES_DOC: LegalDocument = {
  h1: "Cookie Notice",
  intro: [
    `This Cookie Notice explains how ${LEGAL.legalName} (“${LEGAL.companyName},” “we,” “us” or “our”) uses cookies and similar technologies on ${LEGAL.siteUrl} and other sites we control that link here (collectively, the “Sites”). Authenticated terminal sessions may use additional essential storage described when you sign in.`,
    `Last modified ${LEGAL.lastUpdated}.`,
  ],
  sections: [
    {
      heading: "What are cookies?",
      blocks: [
        {
          type: "p",
          text: "Cookies are small data files placed on your computer or mobile device when you visit a website. They help sites work, remember preferences, and understand usage. Sites may use session cookies (expire when you close the browser) and persistent cookies (remain until deleted or expired).",
        },
        {
          type: "p",
          text: "We use first-party cookies/storage served by us, and may allow third-party technologies (for example analytics or font CDNs) as described below.",
        },
      ],
    },
    {
      heading: "What we use on the Sites",
      blocks: [
        {
          type: "table",
          headers: ["Type", "Description", "Who", "How to control"],
          rows: [
            [
              "Essential",
              "Required for technical operation — consent record, security/session, theme/UI prefs needed to render the Sites correctly.",
              `${LEGAL.companyName} (first party)`,
              "Cannot be switched off via the banner; clear via browser settings (may break features).",
            ],
            [
              "Analytics (optional)",
              "Aggregated page views and referrers via Vercel Web Analytics. No advertising cookies; visitor hashing as described by Vercel.",
              "Vercel",
              "Accept/reject in the cookie banner or Manage preferences.",
            ],
            [
              "Functionality",
              "May include CDN requests for fonts/icons (e.g. Google Fonts / Material Symbols) that improve presentation.",
              "Google Fonts CDN (when loaded)",
              "Browser controls / network blocking; Sites remain usable with system fonts as fallback in many cases.",
            ],
            [
              "Advertising",
              "Not used on the public marketing Sites today.",
              "—",
              "—",
            ],
            [
              "Social",
              "Outbound links to LinkedIn/X only; we do not load social login or share widgets that set tracking cookies by default.",
              "—",
              "—",
            ],
          ],
        },
        {
          type: "p",
          text: "Inventory detail (names / duration):",
        },
        {
          type: "table",
          headers: ["Name", "Category", "Purpose", "Duration"],
          rows: [
            ["ch_consent", "Essential", "Stores analytics consent choice (cookie + localStorage).", "12 months"],
            ["theme / UI prefs", "Essential", "Remembers display preferences.", "Local / persistent"],
            ["Landing ticker cache", "Essential / functional", "Local cache of last public ticker values for faster paint (no advertising).", "Up to 7 days locally"],
            ["Vercel Web Analytics", "Analytics (optional)", "Aggregated usage metrics when you opt in.", "Session / ~24h hash"],
          ],
        },
      ],
    },
    {
      heading: "Other technologies",
      blocks: [
        {
          type: "p",
          text: "Browser web storage (localStorage / sessionStorage). We may use browser storage for similar purposes as cookies (consent, theme, short-lived UI caches). Your browser can clear this storage.",
        },
        {
          type: "p",
          text: "We do not currently use Flash LSOs, session-replay SDKs, or advertising pixels on the public Sites. If that changes, we will update this notice and the banner.",
        },
      ],
    },
    {
      heading: "Your choices",
      blocks: [
        {
          type: "ol",
          items: [
            "Cookie banner / Manage preferences — accept, refuse or change optional analytics when you visit the Sites (strictly necessary storage does not require consent).",
            "Browser settings — most browsers let you remove or reject cookies; disabling all cookies may affect login and preferences.",
            "Industry opt-outs — relevant if we later use interest-based advertising; links will be added here if that happens.",
          ],
        },
        {
          type: "p",
          text: `For more on how we process personal information, see our ${link("Privacy Policy", LEGAL.privacyPath)}.`,
        },
      ],
    },
    {
      heading: "Changes & questions",
      blocks: [
        {
          type: "p",
          text: `We may update this Cookie Notice periodically. Questions: ${mail(LEGAL.contactEmail)}.`,
        },
      ],
    },
  ],
};

/**
 * Risk & Market Data Disclosure — product-specific notice (no 1:1 General Legal template;
 * structured from Terms disclaimers + hedging-product practice).
 */
export const DISCLOSURE_DOC: LegalDocument = {
  h1: "Risk & Market Data Disclosure",
  intro: [
    `Last updated: ${LEGAL.lastUpdated}.`,
    `This disclosure applies to ${LEGAL.companyName} websites, demos, documentation and the hedging terminal (together, the “Services”). It supplements the ${link("Terms of Use", LEGAL.termsPath)}.`,
  ],
  sections: [
    {
      heading: "Not advice",
      blocks: [
        {
          type: "p",
          text: "Nothing in the Services constitutes investment, trading, hedging, tax, accounting or legal advice. You are solely responsible for decisions made using the Services, including whether and how to hedge. Consult your own advisors before acting.",
        },
      ],
    },
    {
      heading: "Market data & calculations",
      blocks: [
        {
          type: "ul",
          items: [
            "Prices, curves, volatilities, news and reference data may be delayed, incomplete, estimated or sourced from third parties.",
            "Model outputs (forwards, options, Greeks, scenarios, VaR-style metrics, hedge ratios, etc.) depend on inputs and assumptions you control or that we supply for illustration.",
            "We do not warrant accuracy, completeness, timeliness or fitness of any data or calculation for a particular trade or regulatory filing.",
          ],
        },
      ],
    },
    {
      heading: "Illustrative content",
      blocks: [
        {
          type: "p",
          text: "Landing pages, screenshots, blog articles, sample desks and “live” marketing tickers may use illustrative, cached or anonymized figures. They are for education and product demonstration — not live executable quotes or client-specific recommendations.",
        },
      ],
    },
    {
      heading: "Risk of loss",
      blocks: [
        {
          type: "p",
          text: "Commodity and FX markets are volatile. Hedging can reduce some risks and leave or create others (basis, liquidity, counterparty, operational and model risk). Past performance and backtests are not indicative of future results.",
        },
      ],
    },
    {
      heading: "No duty to update",
      blocks: [
        {
          type: "p",
          text: "We may change features, models and data sources at any time. We have no obligation to update any particular figure, scenario or article after publication.",
        },
      ],
    },
    {
      heading: "Contact",
      blocks: [
        {
          type: "p",
          text: `Questions about this disclosure: ${mail(LEGAL.contactEmail)}.`,
        },
      ],
    },
  ],
};
