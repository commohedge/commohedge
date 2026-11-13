/**
 * Hourly commodity_market_cache refresh — no Vercel / Puppeteer.
 *
 * - energy / metals / agricultural / freight → TradingView scanner API
 * - bunker → plain HTTP fetch of Ship & Bunker (SSR HTML)
 *
 * Auth: Bearer CRON_SECRET | x-cron-secret | SUPABASE_SERVICE_ROLE_KEY
 * Query: ?category=energy|metals|agricultural|freight|bunker
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
import { DOMParser } from "https://deno.land/x/deno_dom@v0.1.48/deno-dom-wasm.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-cron-secret",
};

const TTL_MS = 60 * 60 * 1000;
const TV_CATEGORIES = ["energy", "metals", "agricultural"] as const;
const ALL_CATEGORIES = [...TV_CATEGORIES, "freight", "bunker"] as const;

const EXCHANGE_PREFIXES = [
  "NYMEX",
  "COMEX",
  "CBOT",
  "CME",
  "ICEUS",
  "ICEEUR",
  "LME",
  "SGX",
  "MCX",
  "INE",
  "TFEX",
  "OSE",
  "TOCOM",
  "SHFE",
  "DCE",
  "CZCE",
  "EUREX",
  "MATIF",
];

const FREIGHT_SYMBOLS = [
  { symbol: "CS61!", name: "Container Freight (China/East Asia to Mediterranean) (FBX13) (Baltic) Futures", type: "container" },
  { symbol: "CS31!", name: "Container Freight (China/East Asia to US East Coast) (FBX03) (Baltic) Futures", type: "container" },
  { symbol: "CS51!", name: "Container Freight (North Europe to China/East Asia) (FBX12) (Baltic) Futures", type: "container" },
  { symbol: "CS11!", name: "Container Freight (China/East Asia to US West Coast) (FBX01) (Baltic) Futures", type: "container" },
  { symbol: "CS21!", name: "Container Freight (US West Coast to China/East Asia) (FBX02) (Baltic) Futures", type: "container" },
  { symbol: "CS41!", name: "Container Freight (China/East Asia to North Europe) (FBX11) (Baltic) Futures", type: "container" },
  { symbol: "TM1!", name: "Freight Route TC2 (Baltic) Futures", type: "freight_route" },
  { symbol: "TD81!", name: "Freight Route TD8 (Baltic) Futures", type: "freight_route" },
  { symbol: "TC71!", name: "Freight Route TC7 (Baltic) Futures", type: "freight_route" },
  { symbol: "TC61!", name: "Freight Route TC6 (Baltic) Futures", type: "freight_route" },
  { symbol: "TH1!", name: "Freight Route TC5 (Platts) Futures", type: "freight_route" },
  { symbol: "TK1!", name: "Freight Route TD7 (Baltic) Futures", type: "freight_route" },
  { symbol: "TL1!", name: "Freight Route TD3C (Baltic) Futures", type: "freight_route" },
  { symbol: "AEB1!", name: "Freight Route TD25 (Baltic) Futures", type: "freight_route" },
  { symbol: "T2D1!", name: "Freight Route TD20 (Baltic) Futures", type: "freight_route" },
  { symbol: "T7C1!", name: "Freight Route TC17 (Baltic) Futures", type: "freight_route" },
  { symbol: "TD31!", name: "Freight Route TD3C (Platts) Futures", type: "freight_route" },
  { symbol: "TDM1!", name: "Freight Route TD19 (Baltic) Futures", type: "freight_route" },
  { symbol: "FRS1!", name: "Freight Route TC12 (Baltic) Futures", type: "freight_route" },
  { symbol: "T5C1!", name: "Freight Route TC15 (Baltic) Futures", type: "freight_route" },
  { symbol: "ACB1!", name: "Freight Route TD22 (Baltic) Futures", type: "freight_route" },
  { symbol: "FRC1!", name: "Freight Route TC14 (Baltic) Futures", type: "freight_route" },
  { symbol: "T8C1!", name: "Freight Route TC18 (Baltic) Futures", type: "freight_route" },
  { symbol: "TC11!", name: "Freight Route South Korea to Singapore (TC11) (Baltic) Futures", type: "freight_route" },
  { symbol: "TF21!", name: "Freight Route Middle East to UK Continent (TC20) (Baltic) Futures", type: "freight_route" },
  { symbol: "BG11!", name: "LNG Freight Australia to Japan (BLNG1-174)", type: "lng_freight" },
  { symbol: "BG31!", name: "LNG Freight US Gulf to Japan (BLNG3-174)", type: "lng_freight" },
  { symbol: "BG21!", name: "LNG Freight US Gulf to Continent (BLNG2-174)", type: "lng_freight" },
  { symbol: "BL11!", name: "LNG Freight Route BLNG1g (LNG Fuel) (Baltic) Futures", type: "lng_freight" },
  { symbol: "BL21!", name: "LNG Freight Route BLNG2g (LNG Fuel) (Baltic) Futures", type: "lng_freight" },
  { symbol: "BL31!", name: "LNG Freight Route BLNG3g (LNG Fuel) (Baltic) Futures", type: "lng_freight" },
  { symbol: "USC1!", name: "USGC to China (Platts) Dirty Freight Futures", type: "dirty_freight" },
  { symbol: "USE1!", name: "USGC to UK Continent (Platts) Dirty Freight Futures", type: "dirty_freight" },
  { symbol: "XUK1!", name: "Cross North Sea Dirty Freight 80kt (Platts) Futures", type: "dirty_freight" },
  { symbol: "FLJ1!", name: "Freight Route Liquid Petroleum Gas (BLPG3) (Baltic) Futures", type: "lng_freight" },
  { symbol: "FLP1!", name: "Freight Route Liquid Petroleum Gas (BLPG1) (Baltic) Futures", type: "lng_freight" },
];

type CommodityRow = {
  symbol: string;
  name: string;
  price: number;
  currency: string;
  percentChange: number;
  absoluteChange: number;
  high: number;
  low: number;
  technicalEvaluation: string;
  type: string;
  category: string;
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function isAuthorized(req: Request): boolean {
  const cronSecret = Deno.env.get("CRON_SECRET") || "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const auth = req.headers.get("authorization") || "";
  const bearer = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  const headerSecret = req.headers.get("x-cron-secret") || "";

  if (cronSecret && (bearer === cronSecret || headerSecret === cronSecret)) {
    return true;
  }
  if (serviceKey && bearer === serviceKey) return true;
  return false;
}

function parseNumber(text: string | null | undefined): number {
  if (!text) return 0;
  let cleanText = String(text).replace(/[^\d.,-]/g, "");
  if (cleanText.includes(",") && cleanText.includes(".")) {
    const lastDotIndex = cleanText.lastIndexOf(".");
    const lastCommaIndex = cleanText.lastIndexOf(",");
    if (lastDotIndex > lastCommaIndex) cleanText = cleanText.replace(/,/g, "");
    else cleanText = cleanText.replace(/\./g, "").replace(",", ".");
  } else if (cleanText.includes(",")) {
    const parts = cleanText.split(",");
    if (parts.length === 2 && parts[1].length === 3) cleanText = cleanText.replace(/,/g, "");
    else cleanText = cleanText.replace(",", ".");
  }
  return parseFloat(cleanText) || 0;
}

async function scannerQuote(
  tickers: string[],
): Promise<Array<{ s: string; d: unknown[] }>> {
  const out: Array<{ s: string; d: unknown[] }> = [];
  const chunkSize = 80;
  for (let i = 0; i < tickers.length; i += chunkSize) {
    const chunk = tickers.slice(i, i + chunkSize);
    const res = await fetch("https://scanner.tradingview.com/futures/scan", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "Mozilla/5.0 (compatible; CommoHedgeCache/2.0)",
      },
      body: JSON.stringify({
        symbols: { tickers: chunk, query: { types: [] } },
        columns: ["name", "close", "change", "change_abs", "high", "low", "description"],
      }),
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) throw new Error(`TradingView scanner HTTP ${res.status}`);
    const body = await res.json();
    for (const row of body.data || []) out.push(row);
  }
  return out;
}

function rowFromScanner(
  row: { s: string; d: unknown[] },
  category: string,
  meta?: { name?: string; type?: string },
): CommodityRow | null {
  const symbol = String(row.s || "").replace(/^[^:]+:/, "");
  const d = row.d || [];
  const price = Number(d[1]);
  if (!(price >= 0) || Number.isNaN(price)) return null;
  if (category !== "freight" && !(price > 0)) return null;
  const pct = Number(d[2]) || 0;
  const abs = Number(d[3]) || 0;
  return {
    symbol,
    name: meta?.name || String(d[6] || d[0] || symbol),
    price,
    currency: "USD",
    percentChange: pct,
    absoluteChange: abs,
    high: Number(d[4]) || price,
    low: Number(d[5]) || price,
    technicalEvaluation: abs >= 0 ? "Positive" : "Negative",
    type: meta?.type || "other",
    category,
  };
}

async function upsertCommodityCache(
  // deno-lint-ignore no-explicit-any
  admin: any,
  category: string,
  payload: CommodityRow[],
) {
  if (!payload.length) return { ok: false, error: "empty payload", count: 0 };
  const now = new Date();
  const { error } = await admin.from("commodity_market_cache").upsert(
    {
      category,
      payload,
      item_count: payload.length,
      scraped_at: now.toISOString(),
      expires_at: new Date(now.getTime() + TTL_MS).toISOString(),
      updated_at: now.toISOString(),
    },
    { onConflict: "category" },
  );
  if (error) return { ok: false, error: error.message, count: payload.length };
  return { ok: true, count: payload.length };
}

async function loadCachedMeta(
  // deno-lint-ignore no-explicit-any
  admin: any,
  category: string,
): Promise<Map<string, { name: string; type: string }>> {
  const map = new Map<string, { name: string; type: string }>();
  const { data } = await admin
    .from("commodity_market_cache")
    .select("payload")
    .eq("category", category)
    .maybeSingle();
  const payload = Array.isArray(data?.payload) ? data.payload : [];
  for (const row of payload) {
    const symbol = String(row?.symbol || "");
    if (!symbol) continue;
    map.set(symbol, {
      name: String(row?.name || symbol),
      type: String(row?.type || "other"),
    });
  }
  return map;
}

async function refreshTvCategory(
  // deno-lint-ignore no-explicit-any
  admin: any,
  category: string,
) {
  const meta = await loadCachedMeta(admin, category);
  const symbols = [...meta.keys()];
  if (!symbols.length) {
    return { ok: false, error: `no cached symbols for ${category} — seed once first` };
  }

  const tickers = symbols.flatMap((s) =>
    EXCHANGE_PREFIXES.map((p) => `${p}:${s}`),
  );
  const scanned = await scannerQuote(tickers);
  const seen = new Set<string>();
  const out: CommodityRow[] = [];

  for (const row of scanned) {
    const parsed = rowFromScanner(row, category, meta.get(String(row.s || "").replace(/^[^:]+:/, "")));
    if (!parsed || seen.has(parsed.symbol)) continue;
    seen.add(parsed.symbol);
    const m = meta.get(parsed.symbol);
    if (m) {
      parsed.name = m.name || parsed.name;
      parsed.type = m.type || parsed.type;
    }
    out.push(parsed);
  }

  return upsertCommodityCache(admin, category, out);
}

async function refreshFreight(
  // deno-lint-ignore no-explicit-any
  admin: any,
) {
  const metaBySymbol = new Map(FREIGHT_SYMBOLS.map((s) => [s.symbol, s]));
  const tickers = FREIGHT_SYMBOLS.map((s) => `NYMEX:${s.symbol}`);
  const scanned = await scannerQuote(tickers);
  const out: CommodityRow[] = [];
  for (const row of scanned) {
    const symbol = String(row.s || "").replace(/^NYMEX:/i, "");
    const parsed = rowFromScanner(row, "freight", metaBySymbol.get(symbol));
    if (!parsed) continue;
    const meta = metaBySymbol.get(symbol);
    if (meta) {
      parsed.name = meta.name;
      parsed.type = meta.type;
    }
    out.push(parsed);
  }
  return upsertCommodityCache(admin, "freight", out);
}

function parseBunkerPriceCell(text: string | null): { price: number; change: number } | null {
  if (!text) return null;
  const t = String(text).replace(/[▼▲]/g, " ").replace(/—/g, " ").trim();
  if (!t || t === "-" || t.toLowerCase().includes("login")) return null;
  const m = t.match(/\$?\s*([\d,]+(?:\.\d+)?)/);
  if (!m) return null;
  const price = parseNumber(m[1]);
  if (!(price > 0)) return null;
  const rest = t.slice((m.index || 0) + m[0].length);
  const cm = rest.match(/([+-]\s*[\d,.]+)/);
  const change = cm ? parseNumber(cm[1]) : 0;
  return { price, change };
}

function safePortKey(portName: string) {
  return portName
    .replace(/\s+/g, "_")
    .replace(/[^a-zA-Z0-9_./-]/g, "")
    .slice(0, 40);
}

function createBunker(
  symbol: string,
  name: string,
  type: string,
  price: number,
  absoluteChange = 0,
): CommodityRow {
  const isGibraltar = symbol.includes("Gibraltar");
  return {
    symbol,
    name,
    price,
    currency: "USD",
    percentChange: 0,
    absoluteChange,
    high: isGibraltar ? 0 : price * 1.05,
    low: isGibraltar ? 0 : price * 0.95,
    technicalEvaluation: absoluteChange >= 0 ? "Positive" : "Negative",
    type,
    category: "bunker",
  };
}

function parseBunkerHtml(html: string): CommodityRow[] {
  const doc = new DOMParser().parseFromString(html, "text/html");
  if (!doc) return [];
  const commodities: CommodityRow[] = [];
  const seen = new Set<string>();
  const push = (c: CommodityRow | null) => {
    if (!c || !(c.price > 0) || seen.has(c.symbol)) return;
    seen.add(c.symbol);
    commodities.push(c);
  };

  const table =
    doc.querySelector("table.prices-table") ||
    doc.querySelector("table[class*='price']") ||
    doc.querySelector("table");
  if (!table) return commodities;

  let colMap = { vlsfo: 1, ifo380: 2, mgo: 3 };
  for (const row of table.querySelectorAll("tr")) {
    const cells = [...row.querySelectorAll("td, th")];
    if (cells.length < 4) continue;
    const headers = cells.map((c) => (c.textContent || "").trim().toUpperCase());
    if (headers[0].includes("PORT")) {
      headers.forEach((h, i) => {
        if (h.includes("VLSFO")) colMap.vlsfo = i;
        else if (h.includes("IFO380") || h.includes("HSFO")) colMap.ifo380 = i;
        else if (h.includes("MGO")) colMap.mgo = i;
      });
      continue;
    }

    const portName = (cells[0]?.textContent || "").trim().replace(/\s+/g, " ");
    if (!portName || portName.toLowerCase().includes("login")) continue;
    const specs = [
      { key: "vlsfo" as const, type: "vlsfo", name: "VLSFO" },
      { key: "ifo380" as const, type: "ifo380", name: "IFO380" },
      { key: "mgo" as const, type: "mgo", name: "MGO" },
    ];
    for (const s of specs) {
      const parsed = parseBunkerPriceCell(cells[colMap[s.key]]?.textContent || null);
      if (!parsed) continue;
      const portKey = safePortKey(portName);
      push(
        createBunker(
          `${s.name}_${portKey}`,
          `${s.name} - ${portName}`,
          s.type,
          parsed.price,
          parsed.change,
        ),
      );
    }
  }
  return commodities;
}

function parseGibraltarBunkerHtml(html: string): CommodityRow[] {
  const doc = new DOMParser().parseFromString(html, "text/html");
  if (!doc) return [];
  const commodities: CommodityRow[] = [];
  for (const row of doc.querySelectorAll("tr")) {
    const text = (row.textContent || "").toLowerCase();
    if (!text.includes("gibraltar")) continue;
    const cells = [...row.querySelectorAll("td, th")];
    if (cells.length < 4) continue;
    const portName = (cells[0]?.textContent || "").trim();
    if (!portName.toLowerCase().includes("gibraltar")) continue;
    const specs = [
      { idx: 1, type: "vlsfo", name: "VLSFO", symbol: "VLSFO_Gibraltar" },
      { idx: 2, type: "mgo", name: "MGO", symbol: "MGO_Gibraltar" },
      { idx: 3, type: "ifo380", name: "IFO380", symbol: "IFO380_Gibraltar" },
    ];
    for (const s of specs) {
      const parsed = parseBunkerPriceCell(cells[s.idx]?.textContent || null);
      if (!parsed) continue;
      commodities.push(
        createBunker(s.symbol, `${s.name} - Gibraltar`, s.type, parsed.price, parsed.change),
      );
    }
  }
  return commodities;
}

function mergeBunker(...lists: CommodityRow[][]): CommodityRow[] {
  const seen = new Set<string>();
  const out: CommodityRow[] = [];
  for (const list of lists) {
    for (const c of list) {
      if (!c?.symbol || !(c.price > 0) || seen.has(c.symbol)) continue;
      seen.add(c.symbol);
      out.push(c);
    }
  }
  return out;
}

async function fetchHtml(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      Accept: "text/html,application/xhtml+xml",
    },
    signal: AbortSignal.timeout(45000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

async function refreshBunker(
  // deno-lint-ignore no-explicit-any
  admin: any,
) {
  const [pricesSettled, emeaSettled] = await Promise.allSettled([
    fetchHtml("https://shipandbunker.com/prices"),
    fetchHtml("https://shipandbunker.com/prices/emea"),
  ]);

  const fromPrices =
    pricesSettled.status === "fulfilled" ? parseBunkerHtml(pricesSettled.value) : [];
  const fromEmea =
    emeaSettled.status === "fulfilled"
      ? parseGibraltarBunkerHtml(emeaSettled.value)
      : [];

  if (pricesSettled.status === "rejected") {
    console.warn("[refresh-commodity-cache] bunker prices:", pricesSettled.reason);
  }
  if (emeaSettled.status === "rejected") {
    console.warn("[refresh-commodity-cache] bunker emea:", emeaSettled.reason);
  }

  const rows = mergeBunker(fromEmea, fromPrices);
  return upsertCommodityCache(admin, "bunker", rows);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }
  if (req.method !== "GET" && req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }
  if (!isAuthorized(req)) {
    return json({ error: "Unauthorized" }, 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) {
    return json({ error: "Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY" }, 500);
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const url = new URL(req.url);
  let only = url.searchParams.get("category");
  if (req.method === "POST") {
    const body = await req.json().catch(() => ({}));
    if (typeof body?.category === "string") only = body.category;
  }

  const started = Date.now();
  const results: Record<string, unknown> = {};

  try {
    const runTv = !only || (TV_CATEGORIES as readonly string[]).includes(only);
    const runFreight = !only || only === "freight";
    const runBunker = !only || only === "bunker";

    if (runTv) {
      const cats = only
        ? [only].filter((c) => (TV_CATEGORIES as readonly string[]).includes(c))
        : [...TV_CATEGORIES];
      for (const category of cats) {
        try {
          results[category] = await refreshTvCategory(admin, category);
        } catch (e) {
          results[category] = {
            ok: false,
            error: e instanceof Error ? e.message : String(e),
          };
        }
      }
    }

    if (runFreight) {
      try {
        results.freight = await refreshFreight(admin);
      } catch (e) {
        results.freight = {
          ok: false,
          error: e instanceof Error ? e.message : String(e),
        };
      }
    }

    if (runBunker) {
      try {
        results.bunker = await refreshBunker(admin);
      } catch (e) {
        results.bunker = {
          ok: false,
          error: e instanceof Error ? e.message : String(e),
        };
      }
    }

    const okCount = Object.values(results).filter(
      (r) => r && typeof r === "object" && (r as { ok?: boolean }).ok,
    ).length;

    return json({
      ok: okCount > 0,
      elapsedMs: Date.now() - started,
      results,
      categories: ALL_CATEGORIES,
    });
  } catch (e) {
    console.error("[refresh-commodity-cache]", e);
    return json(
      {
        ok: false,
        error: e instanceof Error ? e.message : String(e),
        elapsedMs: Date.now() - started,
        results,
      },
      500,
    );
  }
});
