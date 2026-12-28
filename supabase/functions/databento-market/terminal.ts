/**
 * Databento Data Terminal.
 * Each phase is quoted for free, then downloaded only after confirm=true.
 * Futures curve, rate curve, option definitions, then option prices.
 * Implied volatility is computed by the app from those option prices.
 */
import {
  RATES,
  closesBySymbol,
  definitionWindow,
  expirationDate,
  fetchLeg,
  impliedRate,
  isTerminalOutright,
  num,
  outrightDefinitions,
  quoteLeg,
  resolveProduct,
  schemaEnd,
  usablePrice,
  windowEnding,
  type Leg,
  type Outright,
} from "./strategy.ts";

const SYMBOL_LIMIT = 2000;

function weeks(prefix: string, suffix = "") {
  return [1, 2, 3, 4, 5].map((week) => `${prefix}${week}${suffix}.OPT`);
}

/**
 * Monthly option roots, plus weekly roots confirmed on the Databento catalog.
 * A parent that Databento rejects is skipped so one missing weekly does not drop the chain.
 * ICE option parents already include the weekly and yearly terms of that option root.
 */
const OPTION_PARENTS: Record<string, string[]> = {
  CL: ["LO.OPT", ...weeks("LO"), ...weeks("ML"), ...weeks("NL"), ...weeks("WL"), ...weeks("XL")],
  NG: ["ON.OPT", ...weeks("ON")],
  HO: ["OH.OPT"],
  RB: ["OB.OPT"],
  BRN: ["BRN.OPT"],
  G: ["G.OPT"],
  TFM: ["TFO.OPT"],
  GC: ["OG.OPT", ...weeks("OG"), ...weeks("G", "M"), ...weeks("G", "T"), ...weeks("G", "W"), ...weeks("G", "R")],
  SI: ["SO.OPT", ...weeks("SO"), ...weeks("R", "S")],
  HG: ["HXE.OPT", ...weeks("H", "E"), ...weeks("H", "W")],
  PL: ["PO.OPT"],
  PA: ["PAO.OPT"],
  ALI: ["ALI.OPT"],
  ZC: ["OZC.OPT"],
  ZW: ["OZW.OPT"],
  KE: ["OKE.OPT"],
  ZS: ["OZS.OPT"],
  ZL: ["OZL.OPT"],
  ZM: ["OZM.OPT"],
  ZO: ["OZO.OPT"],
  ZR: ["OZR.OPT"],
  LE: ["LE.OPT"],
  HE: ["HE.OPT"],
  GF: ["GF.OPT"],
  CC: ["CC.OPT"],
  KC: ["KC.OPT"],
  CT: ["CT.OPT"],
  SB: ["SB.OPT"],
  OJ: ["OJ.OPT"],
  C: ["C.OPT"],
  RC: ["RC.OPT"],
  W: ["W.OPT"],
};

export type TerminalOption = {
  symbol: string;
  underlying: string;
  expiration: string;
  strike: number;
  right: "C" | "P";
};

type Phase = "futures-definitions" | "futures-prices" | "rate-definitions" | "rate-prices" | "option-definitions" | "option-prices";
type PriceRow = { symbol: string; price: number; asOf: string; source: "settlement" | "close"; venueIv?: number };

const PHASES: Phase[] = [
  "futures-definitions",
  "futures-prices",
  "rate-definitions",
  "rate-prices",
  "option-definitions",
  "option-prices",
];

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function cleanOutrights(rows: unknown): Outright[] {
  return (Array.isArray(rows) ? rows : [])
    .map((row) => ({
      symbol: String((row as Outright)?.symbol || "").trim(),
      expiration: String((row as Outright)?.expiration || "").slice(0, 10),
    }))
    .filter((row) => isTerminalOutright(row.symbol) && /^\d{4}-\d{2}-\d{2}$/.test(row.expiration));
}

function cleanSymbols(rows: unknown) {
  const seen = new Set<string>();
  const symbols: string[] = [];
  for (const row of Array.isArray(rows) ? rows : []) {
    const symbol = String(row || "").trim();
    if (!symbol || symbol.length > 80 || symbol.startsWith("UD:") || seen.has(symbol)) continue;
    seen.add(symbol);
    symbols.push(symbol);
  }
  return symbols;
}

function chunks(symbols: string[]) {
  const groups: string[][] = [];
  for (let i = 0; i < symbols.length; i += SYMBOL_LIMIT) groups.push(symbols.slice(i, i + SYMBOL_LIMIT));
  return groups;
}

function strikePrice(value: unknown) {
  const n = num(value);
  if (!Number.isFinite(n) || n === 0) return null;
  return Math.abs(n) > 1e6 ? n / 1e9 : n;
}

function symbolKey(symbol: string) {
  return symbol.replace(/\s+/g, " ").trim();
}

function iceContractKey(symbol: string) {
  return symbol.split("_")[0].match(/F[A-Z0-9]{2}\d{4}/)?.[0] || "";
}

function optionDefinitions(records: Record<string, unknown>[], futures: Outright[], today: string): TerminalOption[] {
  const byExact = new Map(futures.map((row) => [row.symbol, row.symbol]));
  const byKey = new Map(futures.map((row) => [symbolKey(row.symbol), row.symbol]));
  const byIce = new Map(futures.flatMap((row) => {
    const key = iceContractKey(row.symbol);
    return key ? [[key, row.symbol] as const] : [];
  }));
  const bySymbol = new Map<string, TerminalOption>();
  for (const rec of records) {
    const right = String(rec.instrument_class || "");
    if (right !== "C" && right !== "P") continue;
    const symbol = String(rec.raw_symbol || rec.symbol || "").trim();
    const rawUnderlying = String(rec.underlying || "").trim();
    const underlying = byExact.get(rawUnderlying)
      || byKey.get(symbolKey(rawUnderlying))
      || byIce.get(iceContractKey(symbol))
      || "";
    const expiration = expirationDate(rec.expiration);
    const strike = strikePrice(rec.strike_price);
    if (!symbol || symbol.startsWith("UD:") || symbol.length > 80 || !underlying || !expiration || expiration < today || strike == null) continue;
    bySymbol.set(symbol, { symbol, underlying, expiration, strike, right });
  }
  return [...bySymbol.values()].sort((a, b) => a.expiration.localeCompare(b.expiration) || a.strike - b.strike || a.right.localeCompare(b.right));
}

function liveFutures(outrights: Outright[], today: string) {
  return outrights.filter((contract) => contract.expiration >= today);
}

function recordTime(rec: Record<string, unknown>) {
  return String((rec.hd as { ts_event?: string } | undefined)?.ts_event || rec.ts_event || rec.ts_recv || "");
}

/** Settlement type 3. Prefer the final print, then the latest message for that contract. */
function settlementsBySymbol(records: Record<string, unknown>[]) {
  const map = new Map<string, { price: number; asOf: string; final: boolean; ts: string }>();
  for (const rec of records) {
    if (num(rec.stat_type) !== 3 || num(rec.update_action) === 2) continue;
    const symbol = String(rec.symbol || "").trim();
    const price = usablePrice(rec.price);
    if (!symbol || price == null) continue;
    const flags = num(rec.stat_flags);
    const next = { price, asOf: recordTime(rec).slice(0, 10), final: (flags & 1) === 1, ts: recordTime(rec) };
    const prev = map.get(symbol);
    if (!prev || (next.final && !prev.final) || (next.final === prev.final && next.ts >= prev.ts)) map.set(symbol, next);
  }
  return map;
}

/** ICE publishes settlement volatility as stat type 14. CME Globex does not. */
function venueIvBySymbol(records: Record<string, unknown>[]) {
  const map = new Map<string, { iv: number; ts: string }>();
  for (const rec of records) {
    if (num(rec.stat_type) !== 14 || num(rec.update_action) === 2) continue;
    const symbol = String(rec.symbol || "").trim();
    const iv = usablePrice(rec.price);
    if (!symbol || iv == null) continue;
    const ts = recordTime(rec);
    const prev = map.get(symbol);
    if (!prev || ts >= prev.ts) map.set(symbol, { iv, ts });
  }
  return map;
}

function priceLegs(name: string, dataset: string, symbols: string[], start: string, end: string): Leg[] {
  return chunks(symbols).flatMap((group, index) => {
    const suffix = symbols.length > SYMBOL_LIMIT ? ` ${index + 1}` : "";
    return [
      {
        name: `${name} settlements${suffix}`,
        dataset,
        schema: "statistics",
        stypeIn: "raw_symbol",
        symbols: group,
        start,
        end,
      },
      {
        name: `${name} closes${suffix}`,
        dataset,
        schema: "ohlcv-1d",
        stypeIn: "raw_symbol",
        symbols: group,
        start,
        end,
      },
    ];
  });
}

async function quoteLegs(legs: Leg[], key: string, skipErrors: boolean) {
  const quoted = [];
  const skipped: string[] = [];
  for (const leg of legs) {
    try {
      quoted.push(await quoteLeg(leg, key));
    } catch (error) {
      if (!skipErrors) throw error;
      skipped.push(`${leg.symbols.join(",")}: ${error instanceof Error ? error.message : "quote failed"}`);
    }
  }
  return { quoted, skipped };
}

function quoteBody(phase: Phase, legs: Awaited<ReturnType<typeof quoteLeg>>[], note: string, extra: Record<string, unknown> = {}) {
  return {
    success: true,
    billed: false,
    phase,
    costUsd: legs.reduce((s, l) => s + l.costUsd, 0),
    billableBytes: legs.reduce((s, l) => s + l.billableBytes, 0),
    recordCount: legs.reduce((s, l) => s + l.recordCount, 0),
    legs: legs.map((leg) => ({
      name: leg.name,
      dataset: leg.dataset,
      schema: leg.schema,
      symbols: leg.symbols,
      start: leg.start,
      end: leg.end,
      costUsd: leg.costUsd,
      billableBytes: leg.billableBytes,
      recordCount: leg.recordCount,
    })),
    note,
    ...extra,
  };
}

async function requireAccepted(body: Record<string, unknown>, costUsd: number) {
  if (body.confirm !== true) {
    return { status: 400, body: { success: false, error: "Paid download requires confirm=true after the cost quote." } };
  }
  const accepted = Number(body.acceptedCostUsd);
  if (!Number.isFinite(accepted) || costUsd > accepted + 1e-6) {
    return { status: 409, body: { success: false, error: `The cost is now $${costUsd.toFixed(6)}, above the accepted quote. Nothing was downloaded.` } };
  }
  return null;
}

async function legsFor(phase: Phase, body: Record<string, unknown>, key: string): Promise<{ legs: Leg[]; extra: Record<string, unknown>; skipErrors: boolean } | { error: string; status: number }> {
  const product = resolveProduct(String(body.appSymbol || ""));
  if (!product) return { status: 400, error: "This commodity is not covered by Databento." };
  const today = todayIso();

  if (phase === "futures-definitions") {
    const end = await schemaEnd(product.dataset, "definition", key);
    return {
      legs: [{
        name: `${product.root} futures definitions`,
        dataset: product.dataset,
        schema: "definition",
        stypeIn: "parent",
        symbols: [`${product.root}.FUT`],
        ...definitionWindow(end),
      }],
      extra: { product: product.root, dataset: product.dataset },
      skipErrors: false,
    };
  }

  if (phase === "futures-prices") {
    const futures = liveFutures(cleanOutrights(body.futures), today);
    if (!futures.length) return { status: 400, error: "Load the futures definitions first." };
    const end = await schemaEnd(product.dataset, "statistics", key);
    const window = windowEnding(end, 7);
    return {
      legs: priceLegs(`${product.root} futures`, product.dataset, futures.map((c) => c.symbol), window.start, window.end),
      extra: { symbols: futures.map((c) => c.symbol) },
      skipErrors: false,
    };
  }

  const rate = RATES[product.currency];
  if (phase === "rate-definitions") {
    if (!rate) return { status: 400, error: `No Databento rate future for ${product.currency}.` };
    const end = await schemaEnd(rate.dataset, "definition", key);
    return {
      legs: [{
        name: `${rate.name} definitions`,
        dataset: rate.dataset,
        schema: "definition",
        stypeIn: "parent",
        symbols: [`${rate.root}.FUT`],
        ...definitionWindow(end),
      }],
      extra: { rateProduct: rate.name, currency: product.currency },
      skipErrors: false,
    };
  }

  if (phase === "rate-prices") {
    if (!rate) return { status: 400, error: `No Databento rate future for ${product.currency}.` };
    const contracts = liveFutures(cleanOutrights(body.rateOutrights), today);
    if (!contracts.length) return { status: 400, error: "Load the rate definitions first." };
    const end = await schemaEnd(rate.dataset, "statistics", key);
    const window = windowEnding(end, 7);
    return {
      legs: priceLegs(rate.name, rate.dataset, contracts.map((c) => c.symbol), window.start, window.end),
      extra: { symbols: contracts.map((c) => c.symbol) },
      skipErrors: false,
    };
  }

  if (phase === "option-definitions") {
    const parents = OPTION_PARENTS[product.root];
    if (!parents?.length) return { status: 400, error: `No option root is mapped for ${product.root}.` };
    const futures = liveFutures(cleanOutrights(body.futures), today);
    if (!futures.length) return { status: 400, error: "Load the futures curve first." };
    const end = await schemaEnd(product.dataset, "definition", key);
    const window = definitionWindow(end);
    return {
      legs: parents.map((parent) => ({
        name: `${parent} definitions`,
        dataset: product.dataset,
        schema: "definition",
        stypeIn: "parent",
        symbols: [parent],
        ...window,
      })),
      extra: { optionParents: parents, futures: futures.map((c) => c.symbol) },
      skipErrors: true,
    };
  }

  const symbols = cleanSymbols(body.symbols);
  if (symbols.length < 1) return { status: 400, error: "Select option contracts before requesting prices." };
  const end = await schemaEnd(product.dataset, "statistics", key);
  const window = windowEnding(end, 7);
  return {
    legs: priceLegs(`${product.root} options`, product.dataset, symbols, window.start, window.end),
    extra: { symbols },
    skipErrors: false,
  };
}

function pricesFromLegs(
  symbols: string[],
  fetched: { leg: Leg; records: Record<string, unknown>[] }[],
): PriceRow[] {
  const settlements = new Map<string, { price: number; asOf: string; final: boolean; ts: string }>();
  const closes = new Map<string, { ts: string; close: number }[]>();
  const venueIv = new Map<string, { iv: number; ts: string }>();
  for (const item of fetched) {
    if (item.leg.schema === "statistics") {
      for (const [symbol, row] of settlementsBySymbol(item.records)) settlements.set(symbol, row);
      for (const [symbol, row] of venueIvBySymbol(item.records)) venueIv.set(symbol, row);
    } else {
      for (const [symbol, list] of closesBySymbol(item.records)) closes.set(symbol, list);
    }
  }
  const prices: PriceRow[] = [];
  for (const symbol of symbols) {
    const settled = settlements.get(symbol);
    const last = closes.get(symbol)?.at(-1);
    const iv = venueIv.get(symbol)?.iv;
    if (settled) prices.push({ symbol, price: settled.price, asOf: settled.asOf, source: "settlement", ...(iv != null ? { venueIv: iv } : {}) });
    else if (last) prices.push({ symbol, price: last.close, asOf: last.ts.slice(0, 10), source: "close", ...(iv != null ? { venueIv: iv } : {}) });
  }
  return prices;
}

export async function handleTerminal(body: Record<string, unknown>, key: string) {
  const phase = String(body.phase || "") as Phase;
  const action = String(body.action || "");
  if (!PHASES.includes(phase)) {
    return { status: 400, body: { success: false, error: "Unknown Databento terminal phase." } };
  }

  const built = await legsFor(phase, body, key);
  if ("error" in built) return { status: built.status, body: { success: false, error: built.error } };

  const { quoted, skipped } = await quoteLegs(built.legs, key, built.skipErrors);
  if (!quoted.length) {
    return { status: 502, body: { success: false, error: skipped[0] || "Databento returned no quotable request." } };
  }
  const costUsd = quoted.reduce((s, l) => s + l.costUsd, 0);
  if (action === "quoteTerminal") {
    return {
      status: 200,
      body: quoteBody(
        phase,
        quoted,
        "Metadata quote only. No market data was downloaded and no credits were consumed.",
        { ...built.extra, skipped },
      ),
    };
  }
  if (action !== "fetchTerminal") {
    return { status: 400, body: { success: false, error: "action must be quoteTerminal or fetchTerminal." } };
  }
  const rejected = await requireAccepted(body, costUsd);
  if (rejected) return rejected;

  const product = resolveProduct(String(body.appSymbol || ""))!;
  const today = todayIso();

  if (phase === "futures-definitions") {
    const futures = liveFutures(outrightDefinitions(await fetchLeg(quoted[0], key), isTerminalOutright), today);
    if (!futures.length) return { status: 502, body: { success: false, error: `No live ${product.root} futures were returned.` } };
    return { status: 200, body: { success: true, billed: true, phase, quotedCostUsd: costUsd, futures } };
  }

  if (phase === "rate-definitions") {
    const rateOutrights = liveFutures(outrightDefinitions(await fetchLeg(quoted[0], key), isTerminalOutright), today);
    if (!rateOutrights.length) return { status: 502, body: { success: false, error: "No live rate futures were returned." } };
    return { status: 200, body: { success: true, billed: true, phase, quotedCostUsd: costUsd, rateOutrights } };
  }

  if (phase === "futures-prices" || phase === "option-prices" || phase === "rate-prices") {
    const fetched = [];
    for (const leg of quoted) fetched.push({ leg, records: await fetchLeg(leg, key) });
    const symbols = [...new Set(quoted.flatMap((leg) => leg.symbols))];
    const prices = pricesFromLegs(symbols, fetched);
    if (phase === "rate-prices") {
      const contracts = prices.flatMap((row) => {
        const rate = impliedRate(row.price);
        const expiration = cleanOutrights(body.rateOutrights).find((c) => c.symbol === row.symbol)?.expiration || "";
        return rate != null ? [{ symbol: row.symbol, expiration, price: row.price, rate, asOf: row.asOf, source: row.source }] : [];
      });
      if (!contracts.length) return { status: 502, body: { success: false, error: "No usable rate futures were returned." } };
      return { status: 200, body: { success: true, billed: true, phase, quotedCostUsd: costUsd, currency: product.currency, contracts } };
    }
    if (!prices.length) return { status: 502, body: { success: false, error: "No daily prices were returned." } };
    return { status: 200, body: { success: true, billed: true, phase, quotedCostUsd: costUsd, prices } };
  }

  const futures = liveFutures(cleanOutrights(body.futures), today);
  const records: Record<string, unknown>[] = [];
  for (const leg of quoted) records.push(...await fetchLeg(leg, key));
  const options = optionDefinitions(records, futures, today);
  if (!options.length) {
    return { status: 502, body: { success: false, error: `No live options were returned for the loaded ${product.root} futures.` } };
  }
  return {
    status: 200,
    body: {
      success: true,
      billed: true,
      phase,
      quotedCostUsd: costUsd,
      options,
      skipped,
      note: "Monthly and weekly option chains. The underlying future comes from the definition, which can differ from the option month.",
    },
  };
}
