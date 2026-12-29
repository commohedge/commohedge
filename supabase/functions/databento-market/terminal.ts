/**
 * Databento Data Terminal.
 * Each phase is quoted for free, then downloaded only after confirm=true.
 * Futures curve, rate curve, option definitions, then option prices.
 * Implied volatility is computed by the app from those option prices.
 */
import {
  RATES,
  definitionWindow,
  expirationDate,
  fetchLeg,
  impliedRate,
  isTerminalOutright,
  num,
  outrightDefinitions,
  quoteLeg,
  resolveProduct,
  priceWindow,
  schemaEnd,
  usablePrice,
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
  asset?: string;
  currency?: string;
};

type Phase = "futures-definitions" | "futures-prices" | "rate-definitions" | "rate-prices" | "option-definitions" | "option-prices";
type PriceRow = {
  symbol: string;
  price: number;
  asOf: string;
  source: "settlement" | "close";
  venueIv?: number;
  venueDelta?: number;
  settlementFinal?: boolean;
  open?: number;
  high?: number;
  low?: number;
  close?: number;
  volume?: number;
  openInterest?: number;
  clearedVolume?: number;
  officialClose?: number;
  vwap?: number;
  netChange?: number;
  settlementActual?: boolean;
};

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
    .map((row) => {
      const item = row as Outright;
      return {
        symbol: String(item?.symbol || "").trim(),
        expiration: String(item?.expiration || "").slice(0, 10),
        ...(item?.exchange ? { exchange: item.exchange } : {}),
        ...(item?.currency ? { currency: item.currency } : {}),
        ...(item?.tick != null ? { tick: item.tick } : {}),
        ...(item?.contractSize != null ? { contractSize: item.contractSize } : {}),
        ...(item?.unit ? { unit: item.unit } : {}),
        ...(item?.asset ? { asset: item.asset } : {}),
      };
    })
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
    bySymbol.set(symbol, {
      symbol,
      underlying,
      expiration,
      strike,
      right,
      ...(String(rec.asset || "").trim() ? { asset: String(rec.asset).trim() } : {}),
      ...(String(rec.currency || "").trim() ? { currency: String(rec.currency).trim() } : {}),
    });
  }
  return [...bySymbol.values()].sort((a, b) => a.expiration.localeCompare(b.expiration) || a.strike - b.strike || a.right.localeCompare(b.right));
}

function liveFutures(outrights: Outright[], today: string) {
  return outrights.filter((contract) => contract.expiration >= today);
}

function recordTime(rec: Record<string, unknown>) {
  return String((rec.hd as { ts_event?: string } | undefined)?.ts_event || rec.ts_event || rec.ts_recv || "");
}

/** Trading session date from ts_ref when the venue published one. */
function tradeDate(rec: Record<string, unknown>) {
  const ref = String(rec.ts_ref || "");
  if (/^\d{4}-\d{2}-\d{2}/.test(ref) && !ref.startsWith("1970-01-01")) return ref.slice(0, 10);
  return recordTime(rec).slice(0, 10);
}

/** Settlement type 3. Prefer the final print, then the latest message for that contract. */
function settlementsBySymbol(records: Record<string, unknown>[]) {
  const map = new Map<string, { price: number; asOf: string; final: boolean; actual: boolean; ts: string }>();
  for (const rec of records) {
    if (num(rec.stat_type) !== 3 || num(rec.update_action) === 2) continue;
    const symbol = String(rec.symbol || "").trim();
    const price = usablePrice(rec.price);
    if (!symbol || price == null) continue;
    const flags = num(rec.stat_flags);
    const next = {
      price,
      asOf: tradeDate(rec),
      final: (flags & 1) === 1,
      actual: (flags & 2) === 2,
      ts: recordTime(rec),
    };
    const prev = map.get(symbol);
    if (!prev || (next.final && !prev.final) || (next.final === prev.final && next.ts >= prev.ts)) map.set(symbol, next);
  }
  return map;
}

/** ICE publishes settlement volatility as stat type 14. CME Globex does not. */
function venuePriceStatBySymbol(records: Record<string, unknown>[], statType: number) {
  const map = new Map<string, { value: number; ts: string }>();
  for (const rec of records) {
    if (num(rec.stat_type) !== statType || num(rec.update_action) === 2) continue;
    const symbol = String(rec.symbol || "").trim();
    const value = usablePrice(rec.price) ?? (statType === 15 ? signedPrice(rec.price) : null);
    if (!symbol || value == null) continue;
    const ts = recordTime(rec);
    const prev = map.get(symbol);
    if (!prev || ts >= prev.ts) map.set(symbol, { value, ts });
  }
  return map;
}

function signedPrice(value: unknown) {
  const price = num(value);
  if (!Number.isFinite(price) || price === 0 || Math.abs(price) > 1e12) return null;
  return price;
}

/** Quantity statistics use INT64_MAX when the venue left the field unused. */
function usableQty(value: unknown) {
  const qty = num(value);
  if (!Number.isFinite(qty) || qty < 0 || qty > 1e15) return null;
  return qty;
}

function latestQtyStat(records: Record<string, unknown>[], statType: number) {
  const map = new Map<string, { value: number; ts: string }>();
  for (const rec of records) {
    if (num(rec.stat_type) !== statType || num(rec.update_action) === 2) continue;
    const symbol = String(rec.symbol || "").trim();
    const value = usableQty(rec.quantity);
    if (!symbol || value == null) continue;
    const ts = recordTime(rec);
    const prev = map.get(symbol);
    if (!prev || ts >= prev.ts) map.set(symbol, { value, ts });
  }
  return map;
}

function latestPriceStat(records: Record<string, unknown>[], statType: number, signed = false) {
  const map = new Map<string, { value: number; ts: string }>();
  for (const rec of records) {
    if (num(rec.stat_type) !== statType || num(rec.update_action) === 2) continue;
    const symbol = String(rec.symbol || "").trim();
    const value = signed ? signedPrice(rec.price) : usablePrice(rec.price);
    if (!symbol || value == null) continue;
    const ts = recordTime(rec);
    const prev = map.get(symbol);
    if (!prev || ts >= prev.ts) map.set(symbol, { value, ts });
  }
  return map;
}

function ohlcvBySymbol(records: Record<string, unknown>[]) {
  const map = new Map<string, { ts: string; open: number | null; high: number | null; low: number | null; close: number; volume: number | null }>();
  for (const rec of records) {
    const symbol = String(rec.symbol || "").trim();
    const close = usablePrice(rec.close);
    if (!symbol || close == null) continue;
    const ts = String((rec.hd as { ts_event?: string } | undefined)?.ts_event || rec.ts_event || "");
    const prev = map.get(symbol);
    if (prev && prev.ts > ts) continue;
    map.set(symbol, {
      ts,
      open: usablePrice(rec.open),
      high: usablePrice(rec.high),
      low: usablePrice(rec.low),
      close,
      volume: usableQty(rec.volume),
    });
  }
  return map;
}

function parentPriceLegs(name: string, dataset: string, parents: string[], start: string, end: string): Leg[] {
  return parents.flatMap((parent) => [
    {
      name: `${name} ${parent} settlements`,
      dataset,
      schema: "statistics",
      stypeIn: "parent",
      symbols: [parent],
      start,
      end,
    },
    {
      name: `${name} ${parent} closes`,
      dataset,
      schema: "ohlcv-1d",
      stypeIn: "parent",
      symbols: [parent],
      start,
      end,
    },
  ]);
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

async function quoteLegsFast(legs: Leg[], key: string, skipErrors: boolean) {
  const quoted: Awaited<ReturnType<typeof quoteLeg>>[] = [];
  const skipped: string[] = [];
  for (let i = 0; i < legs.length; i += 8) {
    const slice = legs.slice(i, i + 8);
    const results = await Promise.all(slice.map(async (leg) => {
      try {
        return await quoteLeg(leg, key);
      } catch (error) {
        if (!skipErrors) throw error;
        skipped.push(`${leg.symbols.join(",")}: ${error instanceof Error ? error.message : "quote failed"}`);
        return null;
      }
    }));
    for (const row of results) if (row) quoted.push(row);
  }
  return { quoted, skipped };
}

function sumQuotes(rows: { costUsd: number; billableBytes: number; recordCount: number }[]) {
  return {
    costUsd: rows.reduce((sum, row) => sum + row.costUsd, 0),
    billableBytes: rows.reduce((sum, row) => sum + row.billableBytes, 0),
    recordCount: rows.reduce((sum, row) => sum + row.recordCount, 0),
  };
}

/** Free quote for every remaining terminal step. Later prices use parent symbology until the contract list exists. */
export async function quoteTerminalAll(body: Record<string, unknown>, key: string) {
  const product = resolveProduct(String(body.appSymbol || ""));
  if (!product) return { status: 400, body: { success: false, error: "This commodity is not covered by Databento." } };
  const today = todayIso();
  const futures = liveFutures(cleanOutrights(body.futures), today);
  const rateOutrights = liveFutures(cleanOutrights(body.rateOutrights), today);
  const futuresReady = futures.length > 0 && futures.every((row) => isTerminalOutright(row.symbol));
  const ratesReady = rateOutrights.length > 0 && rateOutrights.every((row) => isTerminalOutright(row.symbol));
  const futurePricesLoaded = body.futurePricesLoaded === true;
  const ratesLoaded = body.ratesLoaded === true;
  const optionsLoaded = body.optionsLoaded === true;
  const optionSymbols = cleanSymbols(body.optionSymbols);
  const items: { phase: Phase; costUsd: number; billableBytes: number; recordCount: number; note: string }[] = [];
  const skipped: string[] = [];

  const add = (phase: Phase, quoted: { costUsd: number; billableBytes: number; recordCount: number }[], note: string) => {
    if (!quoted.length) return;
    items.push({ phase, ...sumQuotes(quoted), note });
  };

  if (!futuresReady) {
    const built = await legsFor("futures-definitions", { appSymbol: product.root }, key);
    if ("error" in built) return { status: built.status, body: { success: false, error: built.error } };
    const quoted = await quoteLegsFast(built.legs, key, false);
    add("futures-definitions", quoted.quoted, "Live futures definitions.");
  }
  if (!futurePricesLoaded) {
    if (futuresReady) {
      const built = await legsFor("futures-prices", { appSymbol: product.root, futures }, key);
      if ("error" in built) return { status: built.status, body: { success: false, error: built.error } };
      const quoted = await quoteLegsFast(built.legs, key, false);
      add("futures-prices", quoted.quoted, "Settlement and daily bars for the loaded futures.");
    } else {
      const window = await priceWindow(product.dataset, key, 7);
      const quoted = await quoteLegsFast(parentPriceLegs(`${product.root} futures`, product.dataset, [`${product.root}.FUT`], window.start, window.end), key, false);
      add("futures-prices", quoted.quoted, "Parent quote for the futures curve. The download keeps the listed outrights.");
    }
  }

  const rate = RATES[product.currency];
  if (!rate) return { status: 400, body: { success: false, error: `No Databento rate future for ${product.currency}.` } };
  if (!ratesReady) {
    const built = await legsFor("rate-definitions", { appSymbol: product.root }, key);
    if ("error" in built) return { status: built.status, body: { success: false, error: built.error } };
    const quoted = await quoteLegsFast(built.legs, key, false);
    add("rate-definitions", quoted.quoted, "Live rate futures definitions.");
  }
  if (!ratesLoaded) {
    if (ratesReady) {
      const built = await legsFor("rate-prices", { appSymbol: product.root, rateOutrights }, key);
      if ("error" in built) return { status: built.status, body: { success: false, error: built.error } };
      const quoted = await quoteLegsFast(built.legs, key, false);
      add("rate-prices", quoted.quoted, "Settlement and daily bars for the loaded rate futures.");
    } else {
      const window = await priceWindow(rate.dataset, key, 7);
      const quoted = await quoteLegsFast(parentPriceLegs(rate.name, rate.dataset, [`${rate.root}.FUT`], window.start, window.end), key, false);
      add("rate-prices", quoted.quoted, "Parent quote for the rate curve. The download keeps the listed outrights.");
    }
  }

  const parents = OPTION_PARENTS[product.root] || [];
  if (!parents.length) return { status: 400, body: { success: false, error: `No option root is mapped for ${product.root}.` } };
  if (!optionsLoaded) {
    const end = await schemaEnd(product.dataset, "definition", key);
    const window = definitionWindow(end);
    const legs = parents.map((parent) => ({
      name: `${parent} definitions`,
      dataset: product.dataset,
      schema: "definition",
      stypeIn: "parent",
      symbols: [parent],
      ...window,
    }));
    const quoted = await quoteLegsFast(legs, key, true);
    skipped.push(...quoted.skipped);
    if (!quoted.quoted.length) return { status: 502, body: { success: false, error: skipped[0] || "No option definition could be quoted." } };
    add("option-definitions", quoted.quoted, "Monthly and weekly option definitions.");
  }
  if (!optionsLoaded || optionSymbols.length) {
    if (optionsLoaded) {
      const quoted = [];
      for (const group of chunks(optionSymbols)) {
        const built = await legsFor("option-prices", { appSymbol: product.root, symbols: group }, key);
        if ("error" in built) return { status: built.status, body: { success: false, error: built.error } };
        const batch = await quoteLegsFast(built.legs, key, false);
        quoted.push(...batch.quoted);
      }
      add("option-prices", quoted, "Settlement and daily bars for the option contracts still missing from cache.");
    } else {
      const window = await priceWindow(product.dataset, key, 7);
      const quoted = await quoteLegsFast(parentPriceLegs(`${product.root} options`, product.dataset, parents, window.start, window.end), key, true);
      skipped.push(...quoted.skipped);
      if (!quoted.quoted.length) return { status: 502, body: { success: false, error: skipped[0] || "No option price could be quoted." } };
      add("option-prices", quoted.quoted, "Parent quote for every option chain. The download keeps live calls and puts.");
    }
  }

  if (!items.length) {
    return {
      status: 200,
      body: {
        success: true,
        billed: false,
        costUsd: 0,
        billableBytes: 0,
        recordCount: 0,
        items,
        skipped,
        note: "Every step is already cached. No Databento request was sent.",
      },
    };
  }

  return {
    status: 200,
    body: {
      success: true,
      billed: false,
      ...sumQuotes(items),
      items,
      skipped,
      note: "One estimate for every remaining step. Metadata only. No market data was downloaded and no credits were consumed.",
    },
  };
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
    const window = await priceWindow(product.dataset, key, 7);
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
    const window = await priceWindow(rate.dataset, key, 7);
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
  const window = await priceWindow(product.dataset, key, 7);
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
  const settlements = new Map<string, { price: number; asOf: string; final: boolean; actual: boolean; ts: string }>();
  const bars = new Map<string, { ts: string; open: number | null; high: number | null; low: number | null; close: number; volume: number | null }>();
  const venueIv = new Map<string, { value: number; ts: string }>();
  const venueDelta = new Map<string, { value: number; ts: string }>();
  const openInterest = new Map<string, { value: number; ts: string }>();
  const clearedVolume = new Map<string, { value: number; ts: string }>();
  const sessionOpen = new Map<string, { value: number; ts: string }>();
  const sessionHigh = new Map<string, { value: number; ts: string }>();
  const sessionLow = new Map<string, { value: number; ts: string }>();
  const officialClose = new Map<string, { value: number; ts: string }>();
  const vwap = new Map<string, { value: number; ts: string }>();
  const netChange = new Map<string, { value: number; ts: string }>();
  for (const item of fetched) {
    if (item.leg.schema === "statistics") {
      for (const [symbol, row] of settlementsBySymbol(item.records)) settlements.set(symbol, row);
      for (const [symbol, row] of venuePriceStatBySymbol(item.records, 14)) venueIv.set(symbol, row);
      for (const [symbol, row] of venuePriceStatBySymbol(item.records, 15)) venueDelta.set(symbol, row);
      for (const [symbol, row] of latestQtyStat(item.records, 9)) openInterest.set(symbol, row);
      for (const [symbol, row] of latestQtyStat(item.records, 6)) clearedVolume.set(symbol, row);
      for (const [symbol, row] of latestPriceStat(item.records, 1)) sessionOpen.set(symbol, row);
      for (const [symbol, row] of latestPriceStat(item.records, 5)) sessionHigh.set(symbol, row);
      for (const [symbol, row] of latestPriceStat(item.records, 4)) sessionLow.set(symbol, row);
      for (const [symbol, row] of latestPriceStat(item.records, 11)) officialClose.set(symbol, row);
      for (const [symbol, row] of latestPriceStat(item.records, 13)) vwap.set(symbol, row);
      for (const [symbol, row] of latestPriceStat(item.records, 12, true)) netChange.set(symbol, row);
    } else {
      for (const [symbol, row] of ohlcvBySymbol(item.records)) bars.set(symbol, row);
    }
  }
  const prices: PriceRow[] = [];
  for (const symbol of symbols) {
    const settled = settlements.get(symbol);
    const bar = bars.get(symbol);
    const iv = venueIv.get(symbol)?.value;
    const delta = venueDelta.get(symbol)?.value;
    const extras = {
      ...(iv != null ? { venueIv: iv } : {}),
      ...(delta != null ? { venueDelta: delta } : {}),
      ...(sessionOpen.get(symbol)?.value != null ? { open: sessionOpen.get(symbol)!.value } : bar?.open != null ? { open: bar.open } : {}),
      ...(sessionHigh.get(symbol)?.value != null ? { high: sessionHigh.get(symbol)!.value } : bar?.high != null ? { high: bar.high } : {}),
      ...(sessionLow.get(symbol)?.value != null ? { low: sessionLow.get(symbol)!.value } : bar?.low != null ? { low: bar.low } : {}),
      ...(bar?.close != null ? { close: bar.close } : {}),
      ...(officialClose.get(symbol)?.value != null ? { officialClose: officialClose.get(symbol)!.value } : {}),
      ...(vwap.get(symbol)?.value != null ? { vwap: vwap.get(symbol)!.value } : {}),
      ...(netChange.get(symbol)?.value != null ? { netChange: netChange.get(symbol)!.value } : {}),
      ...(bar?.volume != null ? { volume: bar.volume } : {}),
      ...(openInterest.get(symbol)?.value != null ? { openInterest: openInterest.get(symbol)!.value } : {}),
      ...(clearedVolume.get(symbol)?.value != null ? { clearedVolume: clearedVolume.get(symbol)!.value } : {}),
    };
    if (settled) {
      prices.push({
        symbol,
        price: settled.price,
        asOf: settled.asOf,
        source: "settlement",
        settlementFinal: settled.final,
        settlementActual: settled.actual,
        ...extras,
      });
    } else if (bar) prices.push({ symbol, price: bar.close, asOf: bar.ts.slice(0, 10), source: "close", ...extras });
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
        return rate != null ? [{ ...row, expiration, rate }] : [];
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
