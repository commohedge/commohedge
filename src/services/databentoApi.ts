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

export type DatabentoOutright = {
  symbol: string;
  expiration: string;
  exchange?: string;
  currency?: string;
  tick?: number;
  contractSize?: number;
  unit?: string;
  asset?: string;
};

export type DatabentoStrategyLeg = {
  name: string;
  dataset: string;
  schema: string;
  symbols: string[];
  start: string;
  end: string;
  costUsd: number;
  billableBytes: number;
  recordCount: number;
};

export type DatabentoStrategyQuote = {
  success: boolean;
  phase: "definitions" | "prices";
  costUsd: number;
  billableBytes: number;
  recordCount: number;
  legs: DatabentoStrategyLeg[];
  maturityDate: string;
  maturitySymbol?: string;
  note?: string;
};

export type DatabentoStrategyCurvePoint = {
  symbol: string;
  expiration: string;
  price: number;
  asOf: string;
};

export type DatabentoStrategyPrices = {
  success: boolean;
  quotedCostUsd: number;
  maturityDate: string;
  future: { symbol: string; expiration: string; price: number; asOf: string };
  curve: DatabentoStrategyCurvePoint[];
  rate: {
    currency: string;
    percent: number;
    product: string | null;
    contracts: { symbol: string; expiration: string; price: number; rate: number }[];
  } | null;
  volatility: { percent: number; sampleSize: number; symbol: string; method: string } | null;
  warnings: string[];
};

export type DatabentoStrategyRequest = {
  appSymbol: string;
  currency: string;
  hedgeStart: string;
  monthsToHedge: number;
};

export function quoteDatabentoStrategy(
  phase: "definitions" | "prices",
  request: DatabentoStrategyRequest,
  definitions?: { futures: DatabentoOutright[]; rateOutrights: DatabentoOutright[] },
) {
  return invokeDatabento<DatabentoStrategyQuote>({
    action: "quoteStrategy",
    phase,
    ...request,
    ...definitions,
  });
}

export function fetchDatabentoStrategyDefinitions(
  request: DatabentoStrategyRequest,
  acceptedCostUsd: number,
) {
  return invokeDatabento<{
    success: boolean;
    quotedCostUsd: number;
    maturityDate: string;
    futures: DatabentoOutright[];
    rateOutrights: DatabentoOutright[];
  }>({
    action: "fetchStrategy",
    phase: "definitions",
    confirm: true,
    acceptedCostUsd,
    ...request,
  });
}

export function fetchDatabentoStrategyPrices(
  request: DatabentoStrategyRequest,
  definitions: { futures: DatabentoOutright[]; rateOutrights: DatabentoOutright[] },
  acceptedCostUsd: number,
) {
  return invokeDatabento<DatabentoStrategyPrices>({
    action: "fetchStrategy",
    phase: "prices",
    confirm: true,
    acceptedCostUsd,
    ...request,
    ...definitions,
  });
}

export type DatabentoTerminalPhase =
  | "futures-definitions"
  | "futures-prices"
  | "rate-definitions"
  | "rate-prices"
  | "option-definitions"
  | "option-prices";

export type DatabentoTerminalQuote = {
  success: boolean;
  phase: DatabentoTerminalPhase;
  costUsd: number;
  billableBytes: number;
  recordCount: number;
  legs: { name: string; symbols: string[]; costUsd: number; billableBytes: number; recordCount: number }[];
  note?: string;
};

export type DatabentoTerminalOption = {
  symbol: string;
  underlying: string;
  expiration: string;
  strike: number;
  right: "C" | "P";
  asset?: string;
  currency?: string;
};

export type DatabentoTerminalPrice = {
  symbol: string;
  price: number;
  asOf: string;
  source?: "settlement" | "close";
  venueIv?: number;
  venueDelta?: number;
  settlementFinal?: boolean;
  settlementActual?: boolean;
  open?: number;
  high?: number;
  low?: number;
  close?: number;
  officialClose?: number;
  vwap?: number;
  netChange?: number;
  volume?: number;
  openInterest?: number;
  clearedVolume?: number;
};

export function quoteDatabentoTerminal(phase: DatabentoTerminalPhase, payload: Record<string, unknown>) {
  return invokeDatabento<DatabentoTerminalQuote>({ action: "quoteTerminal", phase, ...payload });
}

export type DatabentoTerminalAllQuote = {
  success: boolean;
  costUsd: number;
  billableBytes: number;
  recordCount: number;
  items: { phase: DatabentoTerminalPhase; costUsd: number; billableBytes: number; recordCount: number; note: string }[];
  skipped?: string[];
  note?: string;
};

export function quoteDatabentoTerminalAll(payload: Record<string, unknown>) {
  return invokeDatabento<DatabentoTerminalAllQuote>({ action: "quoteTerminalAll", ...payload });
}

export function fetchDatabentoTerminal<T>(phase: DatabentoTerminalPhase, payload: Record<string, unknown>, acceptedCostUsd: number) {
  return invokeDatabento<T>({ action: "fetchTerminal", phase, confirm: true, acceptedCostUsd, ...payload });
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
