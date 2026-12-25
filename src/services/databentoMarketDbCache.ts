import { supabase } from "@/lib/supabase";
import type { CommodityMarketCategory } from "@/services/commodityMarketDbCache";

const LOCAL_PREFIX = "databento_market_cache_";

type DbRow = {
  category: CommodityMarketCategory;
  payload: unknown[];
  item_count: number;
  fetched_at: string;
};

function localKey(category: CommodityMarketCategory) {
  return `${LOCAL_PREFIX}${category}`;
}

export function readDatabentoMarketFromLocal(
  category: CommodityMarketCategory,
): { data: unknown[]; fetchedAt: string } | null {
  try {
    const raw = localStorage.getItem(localKey(category));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed?.data) || !parsed.data.length) return null;
    return { data: parsed.data, fetchedAt: String(parsed.fetchedAt || "") };
  } catch {
    return null;
  }
}

export function writeDatabentoMarketToLocal(
  category: CommodityMarketCategory,
  data: unknown[],
  fetchedAt = new Date().toISOString(),
) {
  try {
    localStorage.setItem(localKey(category), JSON.stringify({ data, fetchedAt }));
  } catch {
    // ignore quota errors
  }
}

export async function writeDatabentoMarketToDb(
  category: CommodityMarketCategory,
  data: unknown[],
  quotedCostUsd?: number,
): Promise<boolean> {
  if (!Array.isArray(data) || !data.length) return false;
  const now = new Date().toISOString();
  try {
    const { error } = await supabase.from("databento_market_cache").upsert(
      {
        category,
        payload: data,
        item_count: data.length,
        quoted_cost_usd: quotedCostUsd ?? null,
        schema: "ohlcv-1d",
        fetched_at: now,
        updated_at: now,
      },
      { onConflict: "category" },
    );
    if (error) {
      console.warn(`[databento-db-cache] upsert ${category}:`, error.message);
      return false;
    }
    return true;
  } catch (e) {
    console.warn(`[databento-db-cache] write failed ${category}:`, e);
    return false;
  }
}

export async function readDatabentoMarketFromDb(
  category: CommodityMarketCategory,
): Promise<{ data: unknown[]; fetchedAt: string } | null> {
  try {
    const { data, error } = await supabase
      .from("databento_market_cache")
      .select("category, payload, item_count, fetched_at")
      .eq("category", category)
      .maybeSingle();

    if (error) {
      console.warn(`[databento-db-cache] read ${category}:`, error.message);
      return readDatabentoMarketFromLocal(category);
    }
    if (!data) return readDatabentoMarketFromLocal(category);

    const row = data as DbRow;
    if (!Array.isArray(row.payload) || !row.payload.length) {
      return readDatabentoMarketFromLocal(category);
    }
    writeDatabentoMarketToLocal(category, row.payload, row.fetched_at);
    return { data: row.payload, fetchedAt: row.fetched_at };
  } catch (e) {
    console.warn(`[databento-db-cache] read failed ${category}:`, e);
    return readDatabentoMarketFromLocal(category);
  }
}

export function hasAnyDatabentoSnapshot(): boolean {
  const cats: CommodityMarketCategory[] = ["energy", "metals", "agricultural"];
  return cats.some((c) => Boolean(readDatabentoMarketFromLocal(c)?.data?.length));
}
