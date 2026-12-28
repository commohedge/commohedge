import type { DatabentoOutright, DatabentoTerminalOption } from "@/services/databentoApi";

export type TerminalPriceRow = { symbol: string; price: number; asOf: string; source?: "settlement" | "close"; venueIv?: number };
export type TerminalRateRow = { symbol: string; expiration: string; price: number; rate: number; asOf: string };

export type DatabentoTerminalCache = {
  symbol: string;
  savedAt: string;
  futures: DatabentoOutright[];
  futurePrices: TerminalPriceRow[];
  rateOutrights: DatabentoOutright[];
  rates: TerminalRateRow[];
  options: DatabentoTerminalOption[];
  optionPrices: TerminalPriceRow[];
  selectedUnderlyings: string[];
  bandPct: number;
};

const DB_NAME = "databento-terminal-cache";
const STORE = "snapshots";
const LOCAL_PREFIX = "databento_terminal_cache_";

function localKey(symbol: string) {
  return `${LOCAL_PREFIX}${symbol}`;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function isCache(value: unknown, symbol: string): value is DatabentoTerminalCache {
  if (!value || typeof value !== "object") return false;
  const row = value as DatabentoTerminalCache;
  return row.symbol === symbol && Array.isArray(row.futures) && Array.isArray(row.options);
}

export async function readTerminalCache(symbol: string): Promise<DatabentoTerminalCache | null> {
  try {
    const db = await openDb();
    const cached = await new Promise<unknown>((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      const request = tx.objectStore(STORE).get(symbol);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    db.close();
    if (isCache(cached, symbol)) return cached;
  } catch {
    // IndexedDB can be unavailable; localStorage is the fallback.
  }
  try {
    const raw = localStorage.getItem(localKey(symbol));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return isCache(parsed, symbol) ? parsed : null;
  } catch {
    return null;
  }
}

export async function writeTerminalCache(cache: DatabentoTerminalCache): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put(cache, cache.symbol);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    try {
      localStorage.setItem(localKey(cache.symbol), JSON.stringify(cache));
    } catch {
      // Quota exceeded: the in-memory session still holds the download.
    }
  }
}

export function cacheHasMarketData(cache: DatabentoTerminalCache | null) {
  return Boolean(cache && (cache.futures.length || cache.rates.length || cache.options.length || cache.optionPrices.length));
}
