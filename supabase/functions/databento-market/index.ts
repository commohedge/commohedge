/**
 * Manual Databento market data.
 * - action=quote  → metadata.get_cost / get_billable_size / get_record_count (free)
 * - action=fetch  → timeseries.get_range (paid) AFTER confirm=true
 *
 * Never called by cron. Scraped commodity_market_cache is left untouched.
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
import { handleStrategy } from "./strategy.ts";
import { handleTerminal, quoteTerminalAll } from "./terminal.ts";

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

/**
 * Databento-covered products. Unmapped scrape symbols stay on the scrape snapshot.
 * Only map the SAME exchange contract (same unit and currency): MCX (INR), SHFE (CNY),
 * OSE (JPY) or YO1! (USD/lb vs SB cents/lb) must never receive a CME/ICE price.
 */
const SYMBOL_MAP: MappedSymbol[] = [
  // Energy — CME / NYMEX
  { dataset: "GLBX.MDP3", continuous: "CL.v.0", category: "energy", appSymbols: ["CL1!", "MCL1!"] },
  { dataset: "GLBX.MDP3", continuous: "NG.v.0", category: "energy", appSymbols: ["NG1!"] },
  { dataset: "GLBX.MDP3", continuous: "HO.v.0", category: "energy", appSymbols: ["HO1!"] },
  { dataset: "GLBX.MDP3", continuous: "RB.v.0", category: "energy", appSymbols: ["RB1!"] },
  { dataset: "GLBX.MDP3", continuous: "BZ.v.0", category: "energy", appSymbols: ["BZ1!"] },
  // Energy — ICE
  { dataset: "IFEU.IMPACT", continuous: "BRN.v.0", category: "energy", appSymbols: ["BRN1!"] },
  { dataset: "IFEU.IMPACT", continuous: "G.v.0", category: "energy", appSymbols: ["ULS1!"] },
  { dataset: "NDEX.IMPACT", continuous: "TFM.v.0", category: "energy", appSymbols: ["TFN1!"] },
  // Metals — COMEX
  { dataset: "GLBX.MDP3", continuous: "GC.v.0", category: "metals", appSymbols: ["GC1!"] },
  { dataset: "GLBX.MDP3", continuous: "SI.v.0", category: "metals", appSymbols: ["SI1!"] },
  { dataset: "GLBX.MDP3", continuous: "HG.v.0", category: "metals", appSymbols: ["HG1!"] },
  { dataset: "GLBX.MDP3", continuous: "PL.v.0", category: "metals", appSymbols: ["PL1!"] },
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
  { dataset: "IFUS.IMPACT", continuous: "SB.v.0", category: "agricultural", appSymbols: ["SB1!"] },
  { dataset: "IFUS.IMPACT", continuous: "OJ.v.0", category: "agricultural", appSymbols: ["OJ1!"] },
  { dataset: "IFUS.IMPACT", continuous: "RS.v.0", category: "agricultural", appSymbols: ["RS1!"] },
  { dataset: "IFEU.IMPACT", continuous: "C.v.0", category: "agricultural", appSymbols: ["C1!"] },
  { dataset: "IFEU.IMPACT", continuous: "RC.v.0", category: "agricultural", appSymbols: ["RC1!"] },
  { dataset: "IFEU.IMPACT", continuous: "W.v.0", category: "agricultural", appSymbols: ["W1!"] },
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

/** Free call: daily bars stop at the last published UTC day, not at "now". */
async function requestWindow(dataset: string, key: string) {
  const range = JSON.parse(await databentoGet("metadata.get_dataset_range", { dataset }, key));
  const availableEnd = new Date(range?.schema?.[SCHEMA]?.end ?? range?.end);
  if (Number.isNaN(availableEnd.getTime())) {
    throw new Error(`Databento returned no available range for ${dataset}`);
  }
  const end = alignUtc(new Date(Math.min(availableEnd.getTime(), Date.now())));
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

function databentoError(path: string, status: number, text: string): string {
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
  const res = await fetch(url, {
    headers: { Authorization: authHeader(key) },
    signal: AbortSignal.timeout(30000),
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(databentoError(path, res.status, text));
  }
  return text;
}

async function quoteDataset(
  dataset: string,
  symbols: string[],
  key: string,
) {
  const { start, end } = await requestWindow(dataset, key);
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
    start,
    end,
    costUsd: Number(JSON.parse(costRaw)),
    billableBytes: Number(JSON.parse(sizeRaw)),
    recordCount: Number(JSON.parse(countRaw)),
  };
}

/** Quote every dataset; one unavailable dataset must not block the others. */
async function quoteAll(groups: { dataset: string; symbols: string[] }[], key: string) {
  const settled = await Promise.allSettled(groups.map((g) => quoteDataset(g.dataset, g.symbols, key)));
  const datasets: Awaited<ReturnType<typeof quoteDataset>>[] = [];
  const skipped: { dataset: string; error: string }[] = [];
  settled.forEach((r, i) => {
    if (r.status === "rejected") {
      skipped.push({ dataset: groups[i].dataset, error: r.reason instanceof Error ? r.reason.message : String(r.reason) });
    } else if (![r.value.costUsd, r.value.billableBytes, r.value.recordCount].every(Number.isFinite)) {
      skipped.push({ dataset: groups[i].dataset, error: "Databento returned an unreadable cost quote" });
    } else {
      datasets.push(r.value);
    }
  });
  if (skipped.length) console.warn("[databento-market] skipped", JSON.stringify(skipped));
  if (!datasets.length) throw new Error(skipped.map((s) => `${s.dataset}: ${s.error}`).join(" | "));
  return { datasets, skipped, costUsd: datasets.reduce((s, d) => s + d.costUsd, 0) };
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
    throw new Error(databentoError("timeseries.get_range", res.status, text));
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
      ts: String((rec.hd as { ts_event?: string } | undefined)?.ts_event || rec.ts_event || ""),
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
  const rejected: string[] = [];

  for (const row of scrapeRows) {
    const symbol = String(row.symbol || "");
    const mapped = byApp.get(symbol);
    if (!mapped) {
      out.push(row);
      continue;
    }
    const hit = bars.get(mapped.continuous);
    seen.add(symbol);
    if (!hit) {
      out.push(row);
      continue;
    }
    // Same contract cannot differ by 2x: that means a unit or mapping error, keep the scraped row.
    const scraped = num(row.price);
    const ratio = scraped > 0 ? hit.last.close / scraped : 1;
    if (ratio < 0.5 || ratio > 2) {
      rejected.push(`${symbol}: Databento ${hit.last.close} vs scraped ${scraped}`);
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

  return { rows: out, rejected };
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

  if (action === "quoteStrategy" || action === "fetchStrategy") {
    try {
      const result = await handleStrategy(body, key);
      return json(result.body, result.status);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Databento strategy request failed";
      console.error("[databento-market]", message);
      return json({ success: false, error: message }, 502);
    }
  }

  if (action === "quoteTerminalAll") {
    try {
      const result = await quoteTerminalAll(body, key);
      return json(result.body, result.status);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Databento terminal quote failed";
      console.error("[databento-market]", message);
      return json({ success: false, error: message }, 502);
    }
  }

  if (action === "quoteTerminal" || action === "fetchTerminal") {
    try {
      const result = await handleTerminal(body, key);
      return json(result.body, result.status);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Databento terminal request failed";
      console.error("[databento-market]", message);
      return json({ success: false, error: message }, 502);
    }
  }

  const groups = groupedRequests(categories);
  if (!groups.length) {
    return json({
      success: false,
      error: "No Databento-covered symbols for the requested categories. Freight and bunker stay on scraped data.",
    }, 400);
  }

  try {
    if (action === "quote") {
      const { datasets, skipped, costUsd } = await quoteAll(groups, key);
      return json({
        success: true,
        billed: false,
        schema: SCHEMA,
        stypeIn: STYPE_IN,
        start: datasets.map((d) => d.start).sort()[0],
        end: datasets.map((d) => d.end).sort().at(-1),
        costUsd,
        billableBytes: datasets.reduce((s, d) => s + d.billableBytes, 0),
        recordCount: datasets.reduce((s, d) => s + d.recordCount, 0),
        datasets,
        skipped,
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

      const accepted = Number(body?.acceptedCostUsd);
      if (body?.acceptedCostUsd == null || !Number.isFinite(accepted)) {
        return json({ success: false, error: "acceptedCostUsd from the cost quote is required." }, 400);
      }

      const { datasets, skipped, costUsd: quotedCost } = await quoteAll(groups, key);
      if (quotedCost > accepted + 1e-6) {
        return json({
          success: false,
          error: `The cost is now $${quotedCost.toFixed(6)}, above the accepted quote. Nothing was downloaded. Request a new quote.`,
        }, 409);
      }

      // Datasets already downloaded are billed, so a later failure must not discard them.
      const allBars = new Map<string, { last: Bar; prev?: Bar }>();
      let downloaded = 0;
      for (const d of datasets) {
        try {
          const records = await fetchDataset(d.dataset, d.symbols, d.start, d.end, key);
          downloaded++;
          for (const [sym, value] of latestBars(records)) allBars.set(sym, value);
        } catch (e) {
          skipped.push({ dataset: d.dataset, error: e instanceof Error ? e.message : String(e) });
        }
      }
      if (!downloaded) throw new Error(skipped.map((s) => `${s.dataset}: ${s.error}`).join(" | "));

      const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
      const admin = supabaseUrl && serviceKey
        ? createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
        : null;

      const payloadByCategory: Record<string, unknown[]> = {};
      const rejected: string[] = [];
      const targetCats: Category[] = (categories?.length ? categories : ["energy", "metals", "agricultural"])
        .filter((c) => c === "energy" || c === "metals" || c === "agricultural");

      for (const category of targetCats) {
        const scrapeRows = admin ? await loadScrapePayload(admin, category) : [];
        const { rows: overlay, rejected: bad } = overlayCategory(category, scrapeRows, allBars);
        rejected.push(...bad);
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
        quotedCostUsd: quotedCost,
        datasets,
        skipped,
        rejected,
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
