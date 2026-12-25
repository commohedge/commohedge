/**
 * Manual Databento market data.
 * - action=quote  → metadata.get_cost / get_billable_size / get_record_count (free)
 * - action=fetch  → timeseries.get_range (paid) AFTER confirm=true
 *
 * Never called by cron. Scraped commodity_market_cache is left untouched.
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const HIST = "https://hist.databento.com/v0";
const SCHEMA = "ohlcv-1d";
const STYPE_IN = "continuous";

type Category = "metals" | "agricultural" | "energy" | "freight" | "bunker";

type MappedSymbol = {
  dataset: string;
  continuous: string;
  category: Category;
  appSymbols: string[];
};

/** Databento-covered products. Unmapped scrape symbols stay on the scrape snapshot. */
const SYMBOL_MAP: MappedSymbol[] = [
  // Energy — CME / NYMEX
  { dataset: "GLBX.MDP3", continuous: "CL.v.0", category: "energy", appSymbols: ["CL1!", "MCL1!", "CRUDEOIL1!", "CRUDEOILM1!", "WTI1!", "WBS1!"] },
  { dataset: "GLBX.MDP3", continuous: "NG.v.0", category: "energy", appSymbols: ["NG1!", "HH1!", "MNG1!", "NATURALGAS1!", "NATGASMINI1!"] },
  { dataset: "GLBX.MDP3", continuous: "HO.v.0", category: "energy", appSymbols: ["HO1!", "UHO1!"] },
  { dataset: "GLBX.MDP3", continuous: "RB.v.0", category: "energy", appSymbols: ["RB1!", "UHU1!"] },
  { dataset: "GLBX.MDP3", continuous: "BZ.v.0", category: "energy", appSymbols: ["BZ1!"] },
  // Energy — ICE
  { dataset: "IFEU.IMPACT", continuous: "B.v.0", category: "energy", appSymbols: ["BR1!", "BRN1!"] },
  { dataset: "IFEU.IMPACT", continuous: "G.v.0", category: "energy", appSymbols: ["ULS1!"] },
  { dataset: "NDEX.IMPACT", continuous: "TFM.v.0", category: "energy", appSymbols: ["TFN1!", "TTF1!", "TFU1!"] },
  // Metals — COMEX
  { dataset: "GLBX.MDP3", continuous: "GC.v.0", category: "metals", appSymbols: ["GC1!", "GOLD1!", "1OZ1!", "AU1!", "GOLDM1!"] },
  { dataset: "GLBX.MDP3", continuous: "SI.v.0", category: "metals", appSymbols: ["SI1!", "SILVER1!", "SIC1!", "AG1!", "SILVERM1!", "SILVERMIC1!"] },
  { dataset: "GLBX.MDP3", continuous: "HG.v.0", category: "metals", appSymbols: ["HG1!", "COPPER1!"] },
  { dataset: "GLBX.MDP3", continuous: "PL.v.0", category: "metals", appSymbols: ["PL1!", "TPL1!"] },
  { dataset: "GLBX.MDP3", continuous: "PA.v.0", category: "metals", appSymbols: ["PA1!"] },
  { dataset: "GLBX.MDP3", continuous: "ALI.v.0", category: "metals", appSymbols: ["ALI1!"] },
  // Agricultural — CBOT / CME
  { dataset: "GLBX.MDP3", continuous: "ZC.v.0", category: "agricultural", appSymbols: ["ZC1!"] },
  { dataset: "GLBX.MDP3", continuous: "ZW.v.0", category: "agricultural", appSymbols: ["ZW1!"] },
  { dataset: "GLBX.MDP3", continuous: "KE.v.0", category: "agricultural", appSymbols: ["KE1!"] },
  { dataset: "GLBX.MDP3", continuous: "ZS.v.0", category: "agricultural", appSymbols: ["ZS1!"] },
  { dataset: "GLBX.MDP3", continuous: "ZL.v.0", category: "agricultural", appSymbols: ["ZL1!"] },
  { dataset: "GLBX.MDP3", continuous: "ZM.v.0", category: "agricultural", appSymbols: ["ZM1!"] },
  { dataset: "GLBX.MDP3", continuous: "ZO.v.0", category: "agricultural", appSymbols: ["ZO1!"] },
  { dataset: "GLBX.MDP3", continuous: "ZR.v.0", category: "agricultural", appSymbols: ["ZR1!"] },
  { dataset: "GLBX.MDP3", continuous: "LE.v.0", category: "agricultural", appSymbols: ["LE1!"] },
  { dataset: "GLBX.MDP3", continuous: "HE.v.0", category: "agricultural", appSymbols: ["HE1!"] },
  { dataset: "GLBX.MDP3", continuous: "GF.v.0", category: "agricultural", appSymbols: ["GF1!"] },
  { dataset: "GLBX.MDP3", continuous: "DC.v.0", category: "agricultural", appSymbols: ["DC1!"] },
  { dataset: "GLBX.MDP3", continuous: "LBR.v.0", category: "agricultural", appSymbols: ["LBR1!"] },
  { dataset: "GLBX.MDP3", continuous: "CB.v.0", category: "agricultural", appSymbols: ["CB1!"] },
  { dataset: "GLBX.MDP3", continuous: "CSC.v.0", category: "agricultural", appSymbols: ["CSC1!"] },
  { dataset: "GLBX.MDP3", continuous: "DY.v.0", category: "agricultural", appSymbols: ["DY1!"] },
  { dataset: "GLBX.MDP3", continuous: "GNF.v.0", category: "agricultural", appSymbols: ["GNF1!"] },
  // Agricultural — ICE
  { dataset: "IFUS.IMPACT", continuous: "CC.v.0", category: "agricultural", appSymbols: ["CC1!"] },
  { dataset: "IFUS.IMPACT", continuous: "KC.v.0", category: "agricultural", appSymbols: ["KC1!"] },
  { dataset: "IFUS.IMPACT", continuous: "CT.v.0", category: "agricultural", appSymbols: ["CT1!"] },
  { dataset: "IFUS.IMPACT", continuous: "SB.v.0", category: "agricultural", appSymbols: ["SB1!", "YO1!"] },
  { dataset: "IFUS.IMPACT", continuous: "OJ.v.0", category: "agricultural", appSymbols: ["OJ1!"] },
  { dataset: "IFUS.IMPACT", continuous: "RS.v.0", category: "agricultural", appSymbols: ["RS1!"] },
  { dataset: "IFEU.IMPACT", continuous: "C.v.0", category: "agricultural", appSymbols: ["C1!"] },
  { dataset: "IFEU.IMPACT", continuous: "RC.v.0", category: "agricultural", appSymbols: ["RC1!"] },
  { dataset: "IFEU.IMPACT", continuous: "W.v.0", category: "agricultural", appSymbols: ["W1!", "SR1!"] },
];

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function apiKey(): string {
  return (Deno.env.get("DATABENTO_API_KEY") || "").trim();
}

function authHeader(key: string): string {
  return `Basic ${btoa(`${key}:`)}`;
}

function alignUtc(date: Date): Date {
  const d = new Date(date);
  d.setUTCSeconds(0, 0);
  d.setUTCMinutes(Math.floor(d.getUTCMinutes() / 10) * 10);
  return d;
}

function iso(date: Date): string {
  return date.toISOString().replace(/\.\d{3}Z$/, "Z");
}

function requestWindow() {
  const end = alignUtc(new Date());
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 7);
  start.setUTCHours(0, 0, 0, 0);
  return { start: iso(start), end: iso(end) };
}

function groupedRequests(categories?: Category[]) {
  const wanted = new Set(categories?.length ? categories : ["energy", "metals", "agricultural"]);
  const groups = new Map<string, string[]>();
  for (const row of SYMBOL_MAP) {
    if (!wanted.has(row.category)) continue;
    const list = groups.get(row.dataset) || [];
    if (!list.includes(row.continuous)) list.push(row.continuous);
    groups.set(row.dataset, list);
  }
  return [...groups.entries()].map(([dataset, symbols]) => ({ dataset, symbols }));
}

async function databentoGet(path: string, params: Record<string, string>, key: string) {
  const url = new URL(`${HIST}/${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const res = await fetch(url, {
    headers: { Authorization: authHeader(key) },
    signal: AbortSignal.timeout(30000),
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Databento ${path} HTTP ${res.status}: ${text.slice(0, 300)}`);
  }
  return text;
}

async function quoteDataset(
  dataset: string,
  symbols: string[],
  start: string,
  end: string,
  key: string,
) {
  const params = {
    dataset,
    symbols: symbols.join(","),
    schema: SCHEMA,
    stype_in: STYPE_IN,
    start,
    end,
  };
  const [costRaw, sizeRaw, countRaw] = await Promise.all([
    databentoGet("metadata.get_cost", params, key),
    databentoGet("metadata.get_billable_size", params, key),
    databentoGet("metadata.get_record_count", params, key),
  ]);
  return {
    dataset,
    symbols,
    costUsd: Number(JSON.parse(costRaw)),
    billableBytes: Number(JSON.parse(sizeRaw)),
    recordCount: Number(JSON.parse(countRaw)),
  };
}

function parseJsonLines(text: string): Record<string, unknown>[] {
  const rows: Record<string, unknown>[] = [];
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      rows.push(JSON.parse(trimmed));
    } catch {
      // skip malformed line
    }
  }
  return rows;
}

function num(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

async function fetchDataset(
  dataset: string,
  symbols: string[],
  start: string,
  end: string,
  key: string,
) {
  const body = new URLSearchParams({
    dataset,
    symbols: symbols.join(","),
    schema: SCHEMA,
    stype_in: STYPE_IN,
    start,
    end,
    encoding: "json",
    pretty_px: "true",
    pretty_ts: "true",
    map_symbols: "true",
  });
  const res = await fetch(`${HIST}/timeseries.get_range`, {
    method: "POST",
    headers: {
      Authorization: authHeader(key),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
    signal: AbortSignal.timeout(60000),
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Databento timeseries.get_range HTTP ${res.status}: ${text.slice(0, 300)}`);
  }
  return parseJsonLines(text);
}

type Bar = { symbol: string; close: number; high: number; low: number; ts: string };

function latestBars(records: Record<string, unknown>[]): Map<string, { last: Bar; prev?: Bar }> {
  const bySymbol = new Map<string, Bar[]>();
  for (const rec of records) {
    const symbol = String(rec.symbol || "");
    if (!symbol) continue;
    const bar: Bar = {
      symbol,
      close: num(rec.close),
      high: num(rec.high),
      low: num(rec.low),
      ts: String(rec.ts_event || rec.ts_recv || ""),
    };
    if (!(bar.close > 0)) continue;
    const list = bySymbol.get(symbol) || [];
    list.push(bar);
    bySymbol.set(symbol, list);
  }
  const out = new Map<string, { last: Bar; prev?: Bar }>();
  for (const [symbol, bars] of bySymbol) {
    bars.sort((a, b) => a.ts.localeCompare(b.ts));
    const last = bars[bars.length - 1];
    const prev = bars.length > 1 ? bars[bars.length - 2] : undefined;
    out.set(symbol, { last, prev });
  }
  return out;
}

async function loadScrapePayload(
  admin: ReturnType<typeof createClient>,
  category: Category,
): Promise<Record<string, unknown>[]> {
  const { data } = await admin
    .from("commodity_market_cache")
    .select("payload")
    .eq("category", category)
    .maybeSingle();
  return Array.isArray(data?.payload) ? data.payload as Record<string, unknown>[] : [];
}

function overlayCategory(
  category: Category,
  scrapeRows: Record<string, unknown>[],
  bars: Map<string, { last: Bar; prev?: Bar }>,
) {
  const mapForCat = SYMBOL_MAP.filter((m) => m.category === category);
  const byApp = new Map<string, MappedSymbol>();
  for (const m of mapForCat) {
    for (const sym of m.appSymbols) byApp.set(sym, m);
  }

  const out: Record<string, unknown>[] = [];
  const seen = new Set<string>();

  for (const row of scrapeRows) {
    const symbol = String(row.symbol || "");
    const mapped = byApp.get(symbol);
    if (!mapped) {
      out.push(row);
      continue;
    }
    const hit = bars.get(mapped.continuous);
    if (!hit) {
      out.push(row);
      continue;
    }
    const prevClose = hit.prev?.close || 0;
    const abs = prevClose > 0 ? hit.last.close - prevClose : num(row.absoluteChange);
    const pct = prevClose > 0 ? (abs / prevClose) * 100 : num(row.percentChange);
    out.push({
      ...row,
      price: hit.last.close,
      high: hit.last.high || hit.last.close,
      low: hit.last.low || hit.last.close,
      absoluteChange: abs,
      percentChange: pct,
      technicalEvaluation: abs >= 0 ? "Positive" : "Negative",
      source: "databento",
    });
    seen.add(symbol);
  }

  for (const mapped of mapForCat) {
    const hit = bars.get(mapped.continuous);
    if (!hit) continue;
    for (const symbol of mapped.appSymbols) {
      if (seen.has(symbol)) continue;
      const prevClose = hit.prev?.close || 0;
      const abs = prevClose > 0 ? hit.last.close - prevClose : 0;
      const pct = prevClose > 0 ? (abs / prevClose) * 100 : 0;
      out.push({
        symbol,
        name: symbol,
        price: hit.last.close,
        currency: "USD",
        percentChange: pct,
        absoluteChange: abs,
        high: hit.last.high || hit.last.close,
        low: hit.last.low || hit.last.close,
        technicalEvaluation: abs >= 0 ? "Positive" : "Negative",
        type: "other",
        category,
        source: "databento",
      });
    }
  }

  return out;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return json({ success: false, error: "Method not allowed" }, 405);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
  const authHeaderValue = req.headers.get("Authorization") || "";
  if (supabaseUrl && anonKey) {
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeaderValue } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: userData, error: userError } = await userClient.auth.getUser();
    if (userError || !userData?.user) {
      return json({ success: false, error: "Authentication required." }, 401);
    }
  }

  const key = apiKey();
  if (!key) {
    return json({
      success: false,
      error: "DATABENTO_API_KEY is not configured on the server.",
    }, 500);
  }

  const body = await req.json().catch(() => ({}));
  const action = String(body?.action || "");
  const categories = Array.isArray(body?.categories)
    ? body.categories.filter((c: unknown) =>
      ["energy", "metals", "agricultural", "freight", "bunker"].includes(String(c))
    ) as Category[]
    : undefined;

  const { start, end } = requestWindow();
  const groups = groupedRequests(categories);
  if (!groups.length) {
    return json({
      success: false,
      error: "No Databento-covered symbols for the requested categories. Freight and bunker stay on scraped data.",
    }, 400);
  }

  try {
    if (action === "quote") {
      const datasets = [];
      for (const group of groups) {
        datasets.push(await quoteDataset(group.dataset, group.symbols, start, end, key));
      }
      const costUsd = datasets.reduce((s, d) => s + (Number.isFinite(d.costUsd) ? d.costUsd : 0), 0);
      const billableBytes = datasets.reduce((s, d) => s + (Number.isFinite(d.billableBytes) ? d.billableBytes : 0), 0);
      const recordCount = datasets.reduce((s, d) => s + (Number.isFinite(d.recordCount) ? d.recordCount : 0), 0);
      return json({
        success: true,
        billed: false,
        schema: SCHEMA,
        stypeIn: STYPE_IN,
        start,
        end,
        costUsd,
        billableBytes,
        recordCount,
        datasets,
        note: "Metadata quote only. No market data was downloaded and no credits were consumed.",
      });
    }

    if (action === "fetch") {
      if (body?.confirm !== true) {
        return json({
          success: false,
          error: "Paid Databento download requires confirm=true after the cost quote.",
        }, 400);
      }

      const datasets = [];
      for (const group of groups) {
        datasets.push(await quoteDataset(group.dataset, group.symbols, start, end, key));
      }
      const quotedCost = datasets.reduce((s, d) => s + (Number.isFinite(d.costUsd) ? d.costUsd : 0), 0);

      const allBars = new Map<string, { last: Bar; prev?: Bar }>();
      for (const group of groups) {
        const records = await fetchDataset(group.dataset, group.symbols, start, end, key);
        const bars = latestBars(records);
        for (const [sym, value] of bars) allBars.set(sym, value);
      }

      const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
      const admin = supabaseUrl && serviceKey
        ? createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
        : null;

      const payloadByCategory: Record<string, unknown[]> = {};
      const targetCats: Category[] = (categories?.length ? categories : ["energy", "metals", "agricultural"])
        .filter((c) => c === "energy" || c === "metals" || c === "agricultural");

      for (const category of targetCats) {
        const scrapeRows = admin ? await loadScrapePayload(admin, category) : [];
        const overlay = overlayCategory(category, scrapeRows, allBars);
        payloadByCategory[category] = overlay;
        if (admin && overlay.length) {
          const { error } = await admin.from("databento_market_cache").upsert(
            {
              category,
              payload: overlay,
              item_count: overlay.length,
              quoted_cost_usd: quotedCost,
              schema: SCHEMA,
              fetched_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            },
            { onConflict: "category" },
          );
          if (error) {
            console.warn("[databento-market] cache upsert", category, error.message);
          }
        }
      }

      return json({
        success: true,
        billed: true,
        schema: SCHEMA,
        start,
        end,
        quotedCostUsd: quotedCost,
        datasets,
        payloadByCategory,
      });
    }

    return json({ success: false, error: "Unknown action. Use quote or fetch." }, 400);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Databento request failed";
    console.error("[databento-market]", message);
    return json({ success: false, error: message }, 502);
  }
});
