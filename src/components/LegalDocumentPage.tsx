import React from "react";
import { Link } from "react-router-dom";
import LandingNav from "@/components/LandingNav";
import { BrandLogo } from "@/components/BrandLogo";
import { LandingLegalLinks } from "@/components/LandingLegalLinks";
import { BRAND } from "@/constants/branding";
import { LEGAL, type LegalDocId, LEGAL_DOCS } from "@/legal/meta";
import {
  COOKIES_DOC,
  DISCLOSURE_DOC,
  PRIVACY_DOC,
  TERMS_DOC,
  type LegalBlock,
  type LegalDocument,
} from "@/legal/content";
import { openConsentPreferences } from "@/lib/landing-consent";
import "@/styles/landing-terminal.css";

const DOCS: Record<LegalDocId, LegalDocument> = {
  terms: TERMS_DOC,
  privacy: PRIVACY_DOC,
  cookies: COOKIES_DOC,
  disclosure: DISCLOSURE_DOC,
};

const TOKEN_RE = /\[([^\]]+)\]\(([^)]+)\)|([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g;

function RichText({ text }: { text: string }) {
  const nodes: React.ReactNode[] = [];
  let last = 0;
  let key = 0;
  for (const match of text.matchAll(TOKEN_RE)) {
    const index = match.index ?? 0;
    if (index > last) {
      nodes.push(<React.Fragment key={key++}>{text.slice(last, index)}</React.Fragment>);
    }
    if (match[1] && match[2]) {
      const href = match[2];
      const label = match[1];
      nodes.push(
        href.startsWith("/") ? (
          <Link key={key++} to={href} className="text-[#aef833] hover:underline">
            {label}
          </Link>
        ) : (
          <a key={key++} href={href} className="text-[#aef833] hover:underline" rel="noopener noreferrer">
            {label}
          </a>
        ),
      );
    } else if (match[3]) {
      const email = match[3];
      nodes.push(
        <a key={key++} href={`mailto:${email}`} className="text-[#aef833] hover:underline">
          {email}
        </a>,
      );
    }
    last = index + match[0].length;
  }
  if (last < text.length) {
    nodes.push(<React.Fragment key={key++}>{text.slice(last)}</React.Fragment>);
  }
  return <>{nodes}</>;
}

function BlockView({ block }: { block: LegalBlock }) {
  if (block.type === "p") {
    return (
      <p>
        <RichText text={block.text} />
      </p>
    );
  }
  if (block.type === "note") {
    return (
      <p className="rounded-sm border border-[#424a35]/30 bg-[#141b2b]/50 p-4 text-xs leading-relaxed text-[#dce2f7] sm:text-sm">
        <RichText text={block.text} />
      </p>
    );
  }
  if (block.type === "ul") {
    return (
      <ul className="list-disc space-y-2 pl-5">
        {block.items.map((item) => (
          <li key={item.slice(0, 48)}>
            <RichText text={item} />
          </li>
        ))}
      </ul>
    );
  }
  if (block.type === "ol") {
    return (
      <ol className="list-decimal space-y-2 pl-5">
        {block.items.map((item) => (
          <li key={item.slice(0, 48)}>
            <RichText text={item} />
          </li>
        ))}
      </ol>
    );
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[28rem] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-[#424a35]/40">
            {block.headers.map((h) => (
              <th
                key={h}
                className="py-3 pr-4 font-headline text-[10px] font-bold uppercase tracking-widest text-[#aef833]"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="text-[#c1caaf]">
          {block.rows.map((row, i) => (
            <tr key={i} className="border-b border-[#424a35]/20 align-top">
              {row.map((cell, j) => (
                <td key={j} className="py-3 pr-4">
                  <RichText text={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

type Props = { docId: LegalDocId };

export function LegalDocumentPage({ docId }: Props) {
  const meta = LEGAL_DOCS[docId];
  const doc = DOCS[docId];

  return (
    <div className="landing-terminal-root dark min-h-screen overflow-x-hidden bg-[#0c1322] font-sans text-[#dce2f7]">
      <LandingNav />

      <main id="main-content" className="pt-[3.5rem] sm:pt-[4.5rem] md:pt-[5.5rem]" tabIndex={-1}>
        <article className="px-4 py-14 sm:px-6 sm:py-20 md:px-12 md:py-24">
          <div className="mx-auto max-w-3xl">
            <p className="mb-4 font-headline text-[10px] font-bold uppercase tracking-[0.3em] text-[#aef833]">
              {meta.eyebrow}
            </p>
            <h1 className="mb-4 font-headline text-4xl font-bold uppercase tracking-tighter text-white sm:text-5xl">
              {doc.h1}
            </h1>
            <p className="mb-6 text-sm text-[#8c947b]">Last updated: {LEGAL.lastUpdated}</p>

            {docId === "cookies" ? (
              <div className="mb-10">
                <button
                  type="button"
                  onClick={() => openConsentPreferences()}
                  className="landing-btn-industrial landing-industrial-gradient px-6 py-3 font-headline text-xs font-bold uppercase tracking-widest text-[#213600] transition-transform hover:scale-[1.02]"
                >
                  Manage preferences
                </button>
              </div>
            ) : null}

            {doc.intro?.length ? (
              <div className="mb-10 space-y-4 text-sm font-light leading-relaxed text-[#c1caaf] sm:text-base">
                {doc.intro.map((p) => (
                  <p key={p.slice(0, 40)}>
                    <RichText text={p} />
                  </p>
                ))}
              </div>
            ) : null}

            <nav aria-label="Other legal documents" className="mb-10 flex flex-wrap gap-x-3 gap-y-2 border-b border-[#424a35]/20 pb-6">
              {(Object.keys(LEGAL_DOCS) as LegalDocId[]).map((id) => (
                <Link
                  key={id}
                  to={LEGAL_DOCS[id].path}
                  className={`font-headline text-[10px] uppercase tracking-widest transition-colors ${
                    id === docId ? "text-[#aef833]" : "text-[#8c947b] hover:text-white"
                  }`}
                  aria-current={id === docId ? "page" : undefined}
                >
                  {DOCS[id].h1.replace(/^Website /, "")}
                </Link>
              ))}
            </nav>

            <div className="space-y-8 text-sm font-light leading-relaxed text-[#c1caaf] sm:text-base">
              {doc.sections.map((section) => (
                <section key={section.id || section.heading} id={section.id} className="space-y-3">
                  <h2 className="font-headline text-sm font-bold uppercase tracking-widest text-white">
                    {section.heading}
                  </h2>
                  {section.blocks.map((block, i) => (
                    <BlockView key={`${section.heading}-${i}`} block={block} />
                  ))}
                </section>
              ))}
            </div>

            <p className="mt-12 border-t border-[#424a35]/20 pt-6 text-xs leading-relaxed text-[#8c947b]">
              {LEGAL.credit}
            </p>
          </div>
        </article>
      </main>

      <footer className="border-t border-[#424a35]/15 px-4 py-10 sm:px-6 md:px-12">
        <div className="mx-auto flex max-w-3xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Link to="/" className="inline-flex items-center gap-3">
            <BrandLogo
              decorative
              className="h-11 w-11 rounded-full"
            />
            <span className="font-headline text-sm font-bold uppercase tracking-widest text-white">
              {BRAND.name}
            </span>
          </Link>
          <LandingLegalLinks />
        </div>
      </footer>
    </div>
  );
}
