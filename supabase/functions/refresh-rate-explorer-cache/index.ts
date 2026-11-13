/**
 * Morning Rate Explorer cache refresh — orchestrates existing scrape-* functions.
 * No Vercel compute.
 *
 * Auth: Bearer CRON_SECRET | x-cron-secret | SUPABASE_SERVICE_ROLE_KEY
 * Query/body flags:
 *   ratesOnly | irsOnly | skipBonds | skipCountries | category=rates|irs|bonds
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-cron-secret",
};

const TTL_MS = 26 * 60 * 60 * 1000;

const RATE_INDICES = [
  "euribor3m",
  "sofr",
  "sonia",
  "estr3m",
  "estr1m",
  "estr3m_long",
  "tona3m",
  "saron3m",
  "corra3m",
  "sora3m",
];

const IRS_CURRENCIES = ["USD", "EUR", "GBP", "CHF", "JPY"];

const MAJOR_BOND_COUNTRIES = [
  "united-states",
  "germany",
  "france",
  "united-kingdom",
  "japan",
  "switzerland",
  "china",
  "canada",
  "australia",
  "italy",
  "spain",
  "netherlands",
  "sweden",
  "norway",
  "brazil",
  "india",
  "mexico",
  "south-korea",
  "turkey",
  "poland",
];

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

function payloadLength(payload: unknown): number {
  if (Array.isArray(payload)) return payload.length;
  if (payload && typeof payload === "object") return 1;
  return 0;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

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
  const anonKey =
    Deno.env.get("SUPABASE_ANON_KEY") ||
    Deno.env.get("RATE_EXPLORER_SUPABASE_ANON_KEY") ||
    "";

  if (!supabaseUrl || !serviceKey) {
    return json({ error: "Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY" }, 500);
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const url = new URL(req.url);
  let ratesOnly = url.searchParams.get("ratesOnly") === "1";
  let irsOnly = url.searchParams.get("irsOnly") === "1";
  let skipBonds = url.searchParams.get("skipBonds") === "1";
  let skipCountries = url.searchParams.get("skipCountries") === "1";
  let category = url.searchParams.get("category");

  if (req.method === "POST") {
    const body = await req.json().catch(() => ({}));
    if (body?.ratesOnly) ratesOnly = true;
    if (body?.irsOnly) irsOnly = true;
    if (body?.skipBonds) skipBonds = true;
    if (body?.skipCountries) skipCountries = true;
    if (typeof body?.category === "string") category = body.category;
  }

  if (category === "rates") {
    ratesOnly = true;
    irsOnly = false;
    skipBonds = true;
    skipCountries = true;
  } else if (category === "irs") {
    irsOnly = true;
    ratesOnly = false;
    skipBonds = true;
    skipCountries = true;
  } else if (category === "bonds") {
    ratesOnly = false;
    irsOnly = false;
  }

  const includeRates = !irsOnly;
  const includeIrs = !ratesOnly;
  const includeBondsCountries = !ratesOnly && !irsOnly && !skipCountries;
  const includeMajorBondCountries = !ratesOnly && !irsOnly && !skipBonds;
  const delayMs = 250;
  const fnKey = anonKey || serviceKey;

  async function invokeFunction(fnName: string, body: Record<string, unknown>) {
    const res = await fetch(`${supabaseUrl}/functions/v1/${fnName}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${fnKey}`,
        apikey: fnKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(90000),
    });
    const text = await res.text();
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error(`${fnName} HTTP ${res.status}: ${text.slice(0, 200)}`);
    }
    if (!res.ok) {
      throw new Error(String(parsed?.error || `${fnName} HTTP ${res.status}`));
    }
    return parsed;
  }

  async function upsert(cacheKey: string, kind: string, payload: unknown, meta: Record<string, unknown> = {}) {
    if (!payload || payloadLength(payload) === 0) {
      return { ok: false, error: "empty payload", cacheKey };
    }
    const now = new Date();
    const { error } = await admin.from("rate_explorer_cache").upsert(
      {
        cache_key: cacheKey,
        kind,
        payload,
        meta,
        item_count: payloadLength(payload),
        scraped_at: now.toISOString(),
        expires_at: new Date(now.getTime() + TTL_MS).toISOString(),
        updated_at: now.toISOString(),
      },
      { onConflict: "cache_key" },
    );
    if (error) return { ok: false, error: error.message, cacheKey };
    return { ok: true, cacheKey, count: payloadLength(payload) };
  }

  const started = Date.now();
  const results: Record<string, unknown> = {};

  try {
    if (includeRates) {
      for (const indexId of RATE_INDICES) {
        try {
          const scraped = await invokeFunction("scrape-rates", { index: indexId });
          if (!scraped?.success || !Array.isArray(scraped.data) || !scraped.data.length) {
            results[`rates:${indexId}`] = {
              ok: false,
              error: scraped?.error || "empty rates",
            };
          } else {
            results[`rates:${indexId}`] = await upsert(
              `rates:${indexId}`,
              "rates",
              scraped.data,
              {
                index: scraped.index || indexId,
                name: scraped.name,
                currency: scraped.currency,
                lastUpdated: scraped.lastUpdated,
              },
            );
          }
        } catch (e) {
          results[`rates:${indexId}`] = {
            ok: false,
            error: e instanceof Error ? e.message : String(e),
          };
        }
        await sleep(delayMs);
      }
    }

    if (includeIrs) {
      for (const currency of IRS_CURRENCIES) {
        try {
          const scraped = await invokeFunction("scrape-irs", { currency });
          if (!scraped?.success || !Array.isArray(scraped.data) || !scraped.data.length) {
            results[`irs:${currency}`] = {
              ok: false,
              error: scraped?.error || "empty irs",
            };
          } else {
            results[`irs:${currency}`] = await upsert(
              `irs:${currency.toUpperCase()}`,
              "irs",
              scraped.data,
              {
                currency: scraped.currency || currency,
                name: scraped.name,
                lastUpdated: scraped.lastUpdated,
              },
            );
          }
        } catch (e) {
          results[`irs:${currency}`] = {
            ok: false,
            error: e instanceof Error ? e.message : String(e),
          };
        }
        await sleep(delayMs);
      }
    }

    if (includeBondsCountries) {
      try {
        const scraped = await invokeFunction("scrape-bonds", { type: "countries" });
        if (!scraped?.success || !Array.isArray(scraped.data) || !scraped.data.length) {
          results["bonds:countries"] = {
            ok: false,
            error: scraped?.error || "empty countries",
          };
        } else {
          results["bonds:countries"] = await upsert(
            "bonds:countries",
            "bonds",
            scraped.data,
            { scrapedAt: scraped.scrapedAt },
          );
        }
      } catch (e) {
        results["bonds:countries"] = {
          ok: false,
          error: e instanceof Error ? e.message : String(e),
        };
      }
    }

    if (includeMajorBondCountries) {
      for (const slug of MAJOR_BOND_COUNTRIES) {
        try {
          const scraped = await invokeFunction("scrape-bonds", {
            type: "country",
            country: slug,
          });
          if (!scraped?.success || !Array.isArray(scraped.data) || !scraped.data.length) {
            results[`bonds:country:${slug}`] = {
              ok: false,
              error: scraped?.error || "empty country yields",
            };
          } else {
            results[`bonds:country:${slug}`] = await upsert(
              `bonds:country:${slug}`,
              "bonds",
              scraped.data,
              {
                country: scraped.country || slug,
                currency: scraped.currency,
                scrapedAt: scraped.scrapedAt,
              },
            );
          }
        } catch (e) {
          results[`bonds:country:${slug}`] = {
            ok: false,
            error: e instanceof Error ? e.message : String(e),
          };
        }
        await sleep(delayMs);
      }
    }

    const okCount = Object.values(results).filter(
      (r) => r && typeof r === "object" && (r as { ok?: boolean }).ok,
    ).length;

    return json({
      ok: okCount > 0,
      okCount,
      total: Object.keys(results).length,
      elapsedMs: Date.now() - started,
      results,
    });
  } catch (e) {
    console.error("[refresh-rate-explorer-cache]", e);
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
