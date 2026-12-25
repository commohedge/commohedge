export type MarketDataSource = "scrape" | "databento";

const SETTINGS_KEY = "fxRiskManagerSettings";

export function getMarketDataSource(): MarketDataSource {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return "scrape";
    const parsed = JSON.parse(raw);
    return parsed?.data?.marketDataSource === "databento" ? "databento" : "scrape";
  } catch {
    return "scrape";
  }
}

export function isDatabentoSource(): boolean {
  return getMarketDataSource() === "databento";
}
