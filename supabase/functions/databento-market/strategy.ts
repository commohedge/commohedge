/**
 * Strategy inputs from Databento, scoped to one commodity and one maturity.
 * Two paid steps, each quoted for free first:
 *  1. definitions — outright futures of this product, and of the rate future for the currency
 *  2. prices — daily bars of the contracts that cover the hedge, and 90 days of the maturity contract for volatility
 */
const HIST = "https://hist.databento.com/v0";

export type Product = { dataset: string; root: string; currency: string; name: string };

/** Exchange contracts only. Default list symbols (WTI, CORN) map to the same contract. */
export const PRODUCTS: Record<string, Product> = {
  CL: { dataset: "GLBX.MDP3", root: "CL", currency: "USD", name: "WTI Crude Oil" },
  NG: { dataset: "GLBX.MDP3", root: "NG", currency: "USD", name: "Natural Gas" },
  HO: { dataset: "GLBX.MDP3", root: "HO", currency: "USD", name: "NY Harbor ULSD" },
  RB: { dataset: "GLBX.MDP3", root: "RB", currency: "USD", name: "RBOB Gasoline" },
  BRN: { dataset: "IFEU.IMPACT", root: "BRN", currency: "USD", name: "Brent Crude" },
  G: { dataset: "IFEU.IMPACT", root: "G", currency: "USD", name: "Low Sulphur Gasoil" },
  TFM: { dataset: "NDEX.IMPACT", root: "TFM", currency: "EUR", name: "Dutch TTF Gas" },
  GC: { dataset: "GLBX.MDP3", root: "GC", currency: "USD", name: "Gold" },
  SI: { dataset: "GLBX.MDP3", root: "SI", currency: "USD", name: "Silver" },
  HG: { dataset: "GLBX.MDP3", root: "HG", currency: "USD", name: "Copper" },
  PL: { dataset: "GLBX.MDP3", root: "PL", currency: "USD", name: "Platinum" },
  PA: { dataset: "GLBX.MDP3", root: "PA", currency: "USD", name: "Palladium" },
  ALI: { dataset: "GLBX.MDP3", root: "ALI", currency: "USD", name: "Aluminum" },
  ZC: { dataset: "GLBX.MDP3", root: "ZC", currency: "USD", name: "Corn" },
  ZW: { dataset: "GLBX.MDP3", root: "ZW", currency: "USD", name: "Chicago Wheat" },
  KE: { dataset: "GLBX.MDP3", root: "KE", currency: "USD", name: "KC Wheat" },
  ZS: { dataset: "GLBX.MDP3", root: "ZS", currency: "USD", name: "Soybeans" },
  ZL: { dataset: "GLBX.MDP3", root: "ZL", currency: "USD", name: "Soybean Oil" },
  ZM: { dataset: "GLBX.MDP3", root: "ZM", currency: "USD", name: "Soybean Meal" },
  ZO: { dataset: "GLBX.MDP3", root: "ZO", currency: "USD", name: "Oats" },
  ZR: { dataset: "GLBX.MDP3", root: "ZR", currency: "USD", name: "Rough Rice" },
  LE: { dataset: "GLBX.MDP3", root: "LE", currency: "USD", name: "Live Cattle" },
  HE: { dataset: "GLBX.MDP3", root: "HE", currency: "USD", name: "Lean Hogs" },
  GF: { dataset: "GLBX.MDP3", root: "GF", currency: "USD", name: "Feeder Cattle" },
  CC: { dataset: "IFUS.IMPACT", root: "CC", currency: "USD", name: "Cocoa" },
  KC: { dataset: "IFUS.IMPACT", root: "KC", currency: "USD", name: "Coffee C" },
  CT: { dataset: "IFUS.IMPACT", root: "CT", currency: "USD", name: "Cotton No. 2" },
  SB: { dataset: "IFUS.IMPACT", root: "SB", currency: "USD", name: "Sugar No. 11" },
  OJ: { dataset: "IFUS.IMPACT", root: "OJ", currency: "USD", name: "Orange Juice" },
  C: { dataset: "IFEU.IMPACT", root: "C", currency: "GBP", name: "London Cocoa" },
  RC: { dataset: "IFEU.IMPACT", root: "RC", currency: "USD", name: "Robusta Coffee" },
  W: { dataset: "IFEU.IMPACT", root: "W", currency: "USD", name: "White Sugar" },
};

const ALIASES: Record<string, string> = {
  WTI: "CL", CL1: "CL", "CL1!": "CL",
  BRENT: "BRN", BRN1: "BRN", "BRN1!": "BRN",
  NATGAS: "NG", NG1: "NG", "NG1!": "NG",
  HEATING: "HO", HO1: "HO", "HO1!": "HO",
  RBOB: "RB", RB1: "RB", "RB1!": "RB",
  GOLD: "GC", GC1: "GC", "GC1!": "GC",
  SILVER: "SI", SI1: "SI", "SI1!": "SI",
  COPPER: "HG", HG1: "HG", "HG1!": "HG",
  PLATINUM: "PL", PL1: "PL", "PL1!": "PL",
  PALLADIUM: "PA", PA1: "PA", "PA1!": "PA",
  ALUMINUM: "ALI", ALI1: "ALI", "ALI1!": "ALI",
  CORN: "ZC", ZC1: "ZC", "ZC1!": "ZC",
  WHEAT: "ZW", ZW1: "ZW", "ZW1!": "ZW",
  SOYBEAN: "ZS", ZS1: "ZS", "ZS1!": "ZS",
  COFFEE: "KC", KC1: "KC", "KC1!": "KC",
  SUGAR: "SB", SB1: "SB", "SB1!": "SB",
  COTTON: "CT", CT1: "CT", "CT1!": "CT",
  CATTLE: "LE", LE1: "LE", "LE1!": "LE",
  HOGS: "HE", HE1: "HE", "HE1!": "HE",
};

/** Money-market futures quoted as 100 - rate. */
export const RATES: Record<string, { dataset: string; root: string; name: string }> = {
  USD: { dataset: "GLBX.MDP3", root: "SR3", name: "3-month SOFR" },
  EUR: { dataset: "IFLL.IMPACT", root: "I", name: "3-month Euribor" },
  GBP: { dataset: "IFLL.IMPACT", root: "SO3", name: "3-month SONIA" },
  CHF: { dataset: "IFLL.IMPACT", root: "SA3", name: "3-month SARON" },
};

export type Outright = {
  symbol: string;
  expiration: string;
  exchange?: string;
  currency?: string;
  tick?: number;
  contractSize?: number;
  unit?: string;
  asset?: string;
};

/**
 * CME symbols have no spaces. ICE raw symbols pad the root to four characters,
 * so they contain spaces, and the standard monthly outright ends with !.
 * Other switch characters, such as _Z, are different contracts.
 */
export function isListedOutright(symbol: string) {
  if (!symbol || symbol.includes("-") || symbol.length >= 32) return false;
  if (!symbol.includes(" ")) return true;
  return /FM[FGHJKMNQUVXZ]00\d{2}!$/.test(symbol);
}

/**
 * Terminal outright. CME symbols have no spaces. ICE outrights keep the
 * four-character padded root and the switch character !, including daily,
 * weekly, monthly, quarterly and yearly terms. Spreads and extra switch data stay out.
 */
export function isTerminalOutright(symbol: string) {
  if (!symbol || symbol.startsWith("UD:") || symbol.includes("-") || symbol.length > 32) return false;
  if (!symbol.includes(" ")) return true;
  return /^.{4}F[A-Z0-9]{2}\d{4}!$/.test(symbol);
}

/** Latest Monday-Friday UTC midnight still included by an exclusive end. Definition snapshots are published then. */
export function definitionWindow(endDate: Date) {
  const end = new Date(endDate);
  end.setUTCSeconds(0, 0);
  const start = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate()));
  if (end.getTime() === start.getTime()) start.setUTCDate(start.getUTCDate() - 1);
  while (start.getUTCDay() === 0 || start.getUTCDay() === 6) start.setUTCDate(start.getUTCDate() - 1);
  return { start: iso(start), end: iso(end) };
}

export function usablePrice(value: unknown) {
  const price = num(value);
  if (!(price > 0) || price > 1e12) return null;
  return price;
}

export type Leg = {
  name: string;
  dataset: string;
  schema: string;
  stypeIn: string;
  symbols: string[];
  start: string;
  end: string;
};

function authHeader(key: string) {
  return `Basic ${btoa(`${key}:`)}`;
}

function iso(date: Date) {
  return date.toISOString().replace(/\.\d{3}Z$/, "Z");
}

function databentoError(path: string, status: number, text: string) {
  let message = text.slice(0, 300);
  try {
    const detail = JSON.parse(text)?.detail;
    message = typeof detail === "string" ? detail : detail?.message || message;
  } catch {
    // keep raw text
  }
  return `Databento ${path} HTTP ${status}: ${message}`;
}

async function databentoGet(path: string, params: Record<string, string>, key: string) {
  const url = new URL(`${HIST}/${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const res = await fetch(url, { headers: { Authorization: authHeader(key) }, signal: AbortSignal.timeout(30000) });
  const text = await res.text();
  if (!res.ok) throw new Error(databentoError(path, res.status, text));
  return text;
}

export async function schemaEnd(dataset: string, schema: string, key: string) {
  const range = JSON.parse(await databentoGet("metadata.get_dataset_range", { dataset }, key));
  const end = new Date(range?.schema?.[schema]?.end ?? range?.end);
  if (Number.isNaN(end.getTime())) throw new Error(`Databento returned no ${schema} range for ${dataset}`);
  return end;
}

export function windowEnding(endDate: Date, lookbackDays: number) {
  const end = new Date(endDate);
  end.setUTCSeconds(0, 0);
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - lookbackDays);
  start.setUTCHours(0, 0, 0, 0);
  return { start: iso(start), end: iso(end) };
}

/** Statistics and ohlcv-1d can end on different timestamps. Price requests must stay inside both. */
export async function priceWindow(dataset: string, key: string, lookbackDays: number) {
  const [statsEnd, barEnd] = await Promise.all([
    schemaEnd(dataset, "statistics", key),
    schemaEnd(dataset, "ohlcv-1d", key),
  ]);
  return windowEnding(statsEnd.getTime() <= barEnd.getTime() ? statsEnd : barEnd, lookbackDays);
}

export function resolveProduct(appSymbol: string): Product | null {
  const key = String(appSymbol || "").trim().toUpperCase();
  const root = ALIASES[key] || key.replace(/1!$/, "");
  return PRODUCTS[root] || PRODUCTS[ALIASES[root] || ""] || null;
}

function parseJsonLines(text: string) {
  const rows: Record<string, unknown>[] = [];
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      rows.push(JSON.parse(trimmed));
    } catch {
      // skip
    }
  }
  return rows;
}

export function expirationDate(value: unknown): string {
  if (typeof value === "string" && value.includes("-")) return value.slice(0, 10);
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return "";
  const ms = n > 1e14 ? n / 1e6 : n > 1e11 ? n : n * 1000;
  return new Date(ms).toISOString().slice(0, 10);
}

export function outrightDefinitions(
  records: Record<string, unknown>[],
  listed: (symbol: string) => boolean = isListedOutright,
): Outright[] {
  const bySymbol = new Map<string, Outright>();
  for (const rec of records) {
    if (String(rec.instrument_class || "") !== "F") continue;
    const symbol = String(rec.raw_symbol || rec.symbol || "").trim();
    const expiration = expirationDate(rec.expiration);
    if (!expiration || !listed(symbol)) continue;
    const tick = definitionNumber(rec.min_price_increment);
    const contractSize = definitionNumber(rec.unit_of_measure_qty);
    bySymbol.set(symbol, {
      symbol,
      expiration,
      ...(textField(rec.exchange) ? { exchange: textField(rec.exchange) } : {}),
      ...(textField(rec.currency) ? { currency: textField(rec.currency) } : {}),
      ...(tick != null ? { tick } : {}),
      ...(contractSize != null ? { contractSize } : {}),
      ...(textField(rec.unit_of_measure) ? { unit: textField(rec.unit_of_measure) } : {}),
      ...(textField(rec.asset) ? { asset: textField(rec.asset) } : {}),
    });
  }
  return [...bySymbol.values()].sort((a, b) => a.expiration.localeCompare(b.expiration));
}

export function num(value: unknown) {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

function textField(value: unknown) {
  const text = String(value ?? "").trim();
  return text && text !== "undefined" ? text : "";
}

/** Definition prices use the 1e-9 scale unless pretty_px already returned a decimal. */
function definitionNumber(value: unknown) {
  const n = num(value);
  if (!Number.isFinite(n) || n === 0) return null;
  return Math.abs(n) > 1e6 ? n / 1e9 : n;
}

export function closesBySymbol(records: Record<string, unknown>[]) {
  const map = new Map<string, { ts: string; close: number }[]>();
  for (const rec of records) {
    const symbol = String(rec.symbol || "").trim();
    const close = usablePrice(rec.close);
    if (!symbol || close == null) continue;
    const ts = String((rec.hd as { ts_event?: string } | undefined)?.ts_event || rec.ts_event || "");
    const list = map.get(symbol) || [];
    list.push({ ts, close });
    map.set(symbol, list);
  }
  for (const list of map.values()) list.sort((a, b) => a.ts.localeCompare(b.ts));
  return map;
}

export async function quoteLeg(leg: Leg, key: string) {
  const params = {
    dataset: leg.dataset,
    symbols: leg.symbols.join(","),
    schema: leg.schema,
    stype_in: leg.stypeIn,
    start: leg.start,
    end: leg.end,
  };
  const [costRaw, sizeRaw, countRaw] = await Promise.all([
    databentoGet("metadata.get_cost", params, key),
    databentoGet("metadata.get_billable_size", params, key),
    databentoGet("metadata.get_record_count", params, key),
  ]);
  const costUsd = Number(JSON.parse(costRaw));
  const billableBytes = Number(JSON.parse(sizeRaw));
  const recordCount = Number(JSON.parse(countRaw));
  if (![costUsd, billableBytes, recordCount].every(Number.isFinite)) {
    throw new Error(`Databento returned an unreadable quote for ${leg.name}`);
  }
  return { ...leg, costUsd, billableBytes, recordCount };
}

export async function fetchLeg(leg: Leg, key: string) {
  const body = new URLSearchParams({
    dataset: leg.dataset,
    symbols: leg.symbols.join(","),
    schema: leg.schema,
    stype_in: leg.stypeIn,
    start: leg.start,
    end: leg.end,
    encoding: "json",
    pretty_px: "true",
    pretty_ts: "true",
    map_symbols: "true",
  });
  const res = await fetch(`${HIST}/timeseries.get_range`, {
    method: "POST",
    headers: { Authorization: authHeader(key), "Content-Type": "application/x-www-form-urlencoded" },
    body,
    signal: AbortSignal.timeout(180000),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(databentoError("timeseries.get_range", res.status, text));
  return parseJsonLines(text);
}

/** Read a timeseries response line by line so a large price download is not held twice in memory. */
export async function streamLeg(leg: Leg, key: string, onRecord: (rec: Record<string, unknown>) => void) {
  const body = new URLSearchParams({
    dataset: leg.dataset,
    symbols: leg.symbols.join(","),
    schema: leg.schema,
    stype_in: leg.stypeIn,
    start: leg.start,
    end: leg.end,
    encoding: "json",
    pretty_px: "true",
    pretty_ts: "true",
    map_symbols: "true",
  });
  const res = await fetch(`${HIST}/timeseries.get_range`, {
    method: "POST",
    headers: { Authorization: authHeader(key), "Content-Type": "application/x-www-form-urlencoded" },
    body,
    signal: AbortSignal.timeout(180000),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(databentoError("timeseries.get_range", res.status, text));
  }
  if (!res.body) {
    for (const rec of parseJsonLines(await res.text())) onRecord(rec);
    return;
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  const take = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      onRecord(JSON.parse(trimmed));
    } catch {
      // skip a broken line
    }
  };
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let idx = buf.indexOf("\n");
    while (idx >= 0) {
      take(buf.slice(0, idx));
      buf = buf.slice(idx + 1);
      idx = buf.indexOf("\n");
    }
  }
  buf += decoder.decode();
  take(buf);
}

async function definitionLegs(product: Product, currency: string, key: string): Promise<Leg[]> {
  const futEnd = await schemaEnd(product.dataset, "definition", key);
  const legs: Leg[] = [{
    name: `${product.root} futures definitions`,
    dataset: product.dataset,
    schema: "definition",
    stypeIn: "parent",
    symbols: [`${product.root}.FUT`],
    ...windowEnding(futEnd, 1),
  }];
  const rate = RATES[currency];
  if (rate) {
    const rateEnd = await schemaEnd(rate.dataset, "definition", key);
    legs.push({
      name: `${rate.name} definitions`,
      dataset: rate.dataset,
      schema: "definition",
      stypeIn: "parent",
      symbols: [`${rate.root}.FUT`],
      ...windowEnding(rateEnd, 1),
    });
  }
  return legs;
}

function addMonths(isoDate: string, months: number) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 10);
}

/** Contracts from the first live expiry through the hedge maturity, plus one after it for interpolation. */
export function contractsForHedge(outrights: Outright[], hedgeStart: string, maturityDate: string) {
  const live = outrights.filter((c) => c.expiration >= hedgeStart);
  const covering = live.filter((c) => c.expiration <= addMonths(maturityDate, 2));
  const after = live.find((c) => c.expiration > (covering.at(-1)?.expiration || maturityDate));
  const chosen = covering.length ? covering : live.slice(0, 1);
  if (after && !chosen.some((c) => c.symbol === after.symbol)) chosen.push(after);
  return chosen.slice(0, 24);
}

function pickMaturity(contracts: Outright[], maturityDate: string) {
  return contracts.find((c) => c.expiration >= maturityDate) || contracts.at(-1) || null;
}

function rateContracts(outrights: Outright[], maturityDate: string) {
  const before = [...outrights].reverse().find((c) => c.expiration <= maturityDate);
  const after = outrights.find((c) => c.expiration >= maturityDate);
  const picked = [before, after].filter((c): c is Outright => !!c);
  const unique = picked.filter((c, i, arr) => arr.findIndex((x) => x.symbol === c.symbol) === i);
  return unique.length ? unique : outrights.slice(-1);
}

async function priceLegs(
  product: Product,
  currency: string,
  futures: Outright[],
  rates: Outright[],
  maturitySymbol: string,
  key: string,
): Promise<Leg[]> {
  const legs: Leg[] = [];
  const futEnd = await schemaEnd(product.dataset, "ohlcv-1d", key);
  const short = windowEnding(futEnd, 7);
  const others = futures.filter((c) => c.symbol !== maturitySymbol).map((c) => c.symbol);
  if (others.length) {
    legs.push({
      name: `${product.root} hedge-month futures`,
      dataset: product.dataset,
      schema: "ohlcv-1d",
      stypeIn: "raw_symbol",
      symbols: others,
      ...short,
    });
  }
  legs.push({
    name: `${maturitySymbol} price and volatility history`,
    dataset: product.dataset,
    schema: "ohlcv-1d",
    stypeIn: "raw_symbol",
    symbols: [maturitySymbol],
    ...windowEnding(futEnd, 90),
  });
  const rate = RATES[currency];
  if (rate && rates.length) {
    const rateEnd = await schemaEnd(rate.dataset, "ohlcv-1d", key);
    legs.push({
      name: `${rate.name} for the maturity`,
      dataset: rate.dataset,
      schema: "ohlcv-1d",
      stypeIn: "raw_symbol",
      symbols: rates.map((c) => c.symbol),
      ...windowEnding(rateEnd, 7),
    });
  }
  return legs;
}

function historicalVol(closes: number[]) {
  const returns: number[] = [];
  for (let i = 1; i < closes.length; i++) {
    if (closes[i - 1] > 0 && closes[i] > 0) returns.push(Math.log(closes[i] / closes[i - 1]));
  }
  if (returns.length < 10) return null;
  const mean = returns.reduce((s, r) => s + r, 0) / returns.length;
  const variance = returns.reduce((s, r) => s + (r - mean) ** 2, 0) / (returns.length - 1);
  return { percent: Math.sqrt(variance) * Math.sqrt(252) * 100, sampleSize: returns.length };
}

export function impliedRate(price: number) {
  if (!(price > 80 && price <= 105)) return null;
  return 100 - price;
}

export async function handleStrategy(body: Record<string, unknown>, key: string) {
  const product = resolveProduct(String(body.appSymbol || ""));
  if (!product) {
    return { status: 400, body: { success: false, error: "This commodity is not covered by Databento." } };
  }
  const currency = String(body.currency || product.currency).toUpperCase();
  const hedgeStart = String(body.hedgeStart || "").slice(0, 10);
  const months = Number(body.monthsToHedge);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(hedgeStart) || !Number.isFinite(months) || months < 1 || months > 36) {
    return { status: 400, body: { success: false, error: "hedgeStart and monthsToHedge are required." } };
  }
  const maturityDate = addMonths(hedgeStart, months);
  const phase = String(body.phase || "");
  const action = String(body.action || "");

  if (phase === "definitions") {
    const legs = await definitionLegs(product, currency, key);
    const quoted = await Promise.all(legs.map((leg) => quoteLeg(leg, key)));
    const costUsd = quoted.reduce((s, l) => s + l.costUsd, 0);
    if (action === "quoteStrategy") {
      return {
        status: 200,
        body: {
          success: true,
          billed: false,
          phase,
          costUsd,
          billableBytes: quoted.reduce((s, l) => s + l.billableBytes, 0),
          recordCount: quoted.reduce((s, l) => s + l.recordCount, 0),
          legs: quoted,
          product,
          rateProduct: RATES[currency] || null,
          maturityDate,
          note: "Step 1 of 2. Definitions only, so the next quote can name the exact contracts. Nothing downloaded.",
        },
      };
    }
    if (action !== "fetchStrategy" || body.confirm !== true) {
      return { status: 400, body: { success: false, error: "Paid download requires confirm=true after the cost quote." } };
    }
    const accepted = Number(body.acceptedCostUsd);
    if (!Number.isFinite(accepted) || costUsd > accepted + 1e-6) {
      return { status: 409, body: { success: false, error: `The cost is now $${costUsd.toFixed(6)}, above the accepted quote. Nothing was downloaded.` } };
    }
    const futures: Outright[] = [];
    const rateOutrights: Outright[] = [];
    for (const leg of legs) {
      const records = await fetchLeg(leg, key);
      const parsed = outrightDefinitions(records);
      if (leg.symbols[0] === `${product.root}.FUT`) futures.push(...parsed);
      else rateOutrights.push(...parsed);
    }
    if (!futures.length) {
      return { status: 502, body: { success: false, error: `No outright ${product.root} futures were returned.` } };
    }
    return {
      status: 200,
      body: {
        success: true,
        billed: true,
        phase,
        quotedCostUsd: costUsd,
        maturityDate,
        futures,
        rateOutrights,
        rateProduct: RATES[currency] || null,
      },
    };
  }

  if (phase === "prices") {
    const clean = (rows: unknown): Outright[] =>
      (Array.isArray(rows) ? rows : [])
        .map((row) => ({
          symbol: String((row as Outright)?.symbol || "").trim(),
          expiration: String((row as Outright)?.expiration || "").slice(0, 10),
        }))
        .filter((row) => row.symbol.length > 0 && row.symbol.length < 32 && /^\d{4}-\d{2}-\d{2}$/.test(row.expiration) && !row.symbol.includes("-"))
        .slice(0, 80);
    const futures = clean(body.futures);
    const rateOutrights = clean(body.rateOutrights);
    const hedgeContracts = contractsForHedge(futures, hedgeStart, maturityDate);
    const maturity = pickMaturity(hedgeContracts, maturityDate);
    if (!maturity) {
      return { status: 400, body: { success: false, error: "No futures contract covers this maturity." } };
    }
    const chosenRates = RATES[currency] ? rateContracts(rateOutrights, maturityDate) : [];
    const legs = await priceLegs(product, currency, hedgeContracts, chosenRates, maturity.symbol, key);
    const quoted = await Promise.all(legs.map((leg) => quoteLeg(leg, key)));
    const costUsd = quoted.reduce((s, l) => s + l.costUsd, 0);
    if (action === "quoteStrategy") {
      return {
        status: 200,
        body: {
          success: true,
          billed: false,
          phase,
          costUsd,
          billableBytes: quoted.reduce((s, l) => s + l.billableBytes, 0),
          recordCount: quoted.reduce((s, l) => s + l.recordCount, 0),
          legs: quoted,
          maturityDate,
          maturitySymbol: maturity.symbol,
          maturityExpiration: maturity.expiration,
          rateSymbols: chosenRates.map((c) => c.symbol),
          note: "Step 2 of 2. Only the contracts needed for this hedge. Nothing downloaded.",
        },
      };
    }
    if (action !== "fetchStrategy" || body.confirm !== true) {
      return { status: 400, body: { success: false, error: "Paid download requires confirm=true after the cost quote." } };
    }
    const accepted = Number(body.acceptedCostUsd);
    if (!Number.isFinite(accepted) || costUsd > accepted + 1e-6) {
      return { status: 409, body: { success: false, error: `The cost is now $${costUsd.toFixed(6)}, above the accepted quote. Nothing was downloaded.` } };
    }

    const bars = new Map<string, { ts: string; close: number }[]>();
    for (const leg of legs) {
      for (const [symbol, list] of closesBySymbol(await fetchLeg(leg, key))) bars.set(symbol, list);
    }

    const curve = hedgeContracts.flatMap((c) => {
      const last = bars.get(c.symbol)?.at(-1);
      return last ? [{ symbol: c.symbol, expiration: c.expiration, price: last.close, asOf: last.ts.slice(0, 10) }] : [];
    });
    const maturityBar = bars.get(maturity.symbol)?.at(-1);
    if (!maturityBar) {
      return { status: 502, body: { success: false, error: `No daily price returned for ${maturity.symbol}.` } };
    }
    const vol = historicalVol((bars.get(maturity.symbol) || []).map((b) => b.close));

    let ratePercent: number | null = null;
    const ratePoints = chosenRates.flatMap((c) => {
      const last = bars.get(c.symbol)?.at(-1);
      const pct = last ? impliedRate(last.close) : null;
      return last && pct != null ? [{ symbol: c.symbol, expiration: c.expiration, price: last.close, rate: pct }] : [];
    });
    if (ratePoints.length === 1) ratePercent = ratePoints[0].rate;
    if (ratePoints.length >= 2) {
      const [a, b] = ratePoints;
      const t0 = Date.parse(a.expiration);
      const t1 = Date.parse(b.expiration);
      const tt = Date.parse(maturityDate);
      const w = t1 === t0 ? 0 : Math.min(1, Math.max(0, (tt - t0) / (t1 - t0)));
      ratePercent = a.rate + (b.rate - a.rate) * w;
    }

    return {
      status: 200,
      body: {
        success: true,
        billed: true,
        phase,
        quotedCostUsd: costUsd,
        maturityDate,
        future: { symbol: maturity.symbol, expiration: maturity.expiration, price: maturityBar.close, asOf: maturityBar.ts.slice(0, 10) },
        curve,
        rate: ratePercent == null ? null : { currency, percent: ratePercent, contracts: ratePoints, product: RATES[currency]?.name || null },
        volatility: vol ? { percent: vol.percent, sampleSize: vol.sampleSize, symbol: maturity.symbol, method: "historical" } : null,
        warnings: [
          ...(vol ? [] : ["Not enough daily prices to compute volatility."]),
          ...(RATES[currency] ? (ratePercent == null ? [`No usable ${currency} rate future for this maturity.`] : []) : [`No Databento rate future for ${currency}. The current rate was kept.`]),
        ],
      },
    };
  }

  return { status: 400, body: { success: false, error: "phase must be definitions or prices." } };
}
