import { supabase } from "@/lib/supabase";
import type { CommodityMarketCategory } from "@/services/commodityMarketDbCache";
import {
  writeDatabentoMarketToDb,
  writeDatabentoMarketToLocal,
} from "@/services/databentoMarketDbCache";

export type DatabentoQuoteDataset = {
  dataset: string;
  symbols: string[];
  costUsd: number;
  billableBytes: number;
  recordCount: number;
};

export type DatabentoSkipped = { dataset: string; error: string };

export type DatabentoQuote = {
  success: boolean;
  billed: boolean;
  schema: string;
  start: string;
  end: string;
  costUsd: number;
  billableBytes: number;
  recordCount: number;
  datasets: DatabentoQuoteDataset[];
  /** Datasets Databento refused to quote. Not billed, not downloaded. */
  skipped?: DatabentoSkipped[];
  note?: string;
  error?: string;
};

export type DatabentoFetchResult = {
  success: boolean;
  billed: boolean;
  quotedCostUsd: number;
  skipped?: DatabentoSkipped[];
  /** Prices refused because they are too far from the scraped contract. */
  rejected?: string[];
  payloadByCategory: Partial<Record<CommodityMarketCategory, unknown[]>>;
  error?: string;
};

async function invokeDatabento<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke("databento-market", { body });
  if (error) {
    // On non-2xx, supabase-js leaves data null and puts the Response in error.context.
    const context = (error as { context?: unknown }).context;
    const errorBody = context instanceof Response ? await context.json().catch(() => null) : null;
    throw new Error(errorBody?.error || errorBody?.message || error.message || "Databento function call failed");
  }
  if (!data?.success) {
    throw new Error(data?.error || "Databento request failed");
  }
  return data as T;
}

/** Free metadata quote. Never downloads market data. */
export async function quoteDatabentoMarket(
  categories?: CommodityMarketCategory[],
): Promise<DatabentoQuote> {
  return invokeDatabento<DatabentoQuote>({
    action: "quote",
    categories,
  });
}

/** Paid download. Caller must have shown the quote and received user confirmation. */
export async function fetchDatabentoMarket(
  acceptedCostUsd: number,
  categories?: CommodityMarketCategory[],
): Promise<DatabentoFetchResult> {
  const result = await invokeDatabento<DatabentoFetchResult>({
    action: "fetch",
    confirm: true,
    acceptedCostUsd,
    categories,
  });

  const fetchedAt = new Date().toISOString();
  for (const [category, payload] of Object.entries(result.payloadByCategory || {})) {
    if (Array.isArray(payload) && payload.length) {
      const cat = category as CommodityMarketCategory;
      writeDatabentoMarketToLocal(cat, payload, fetchedAt);
      void writeDatabentoMarketToDb(cat, payload, result.quotedCostUsd);
    }
  }
  window.dispatchEvent(new CustomEvent("databentoSnapshotUpdated"));
  return result;
}

export function formatUsd(value: number): string {
  if (!Number.isFinite(value)) return "—";
  if (value === 0) return "$0.00";
  if (value < 0.01) return `$${value.toFixed(6)}`;
  return `$${value.toFixed(4)}`;
}

export function formatBytes(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "0 B";
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / (1024 * 1024)).toFixed(2)} MB`;
}
