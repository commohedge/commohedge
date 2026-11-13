/**
 * Vercel Puppeteer scrapers are permanently disabled (Hobby Fluid Active CPU).
 * Commodity / bunker / TradingView refresh runs on Supabase:
 *   refresh-commodity-cache (+ pg_cron / GitHub Actions)
 *
 * These stubs keep old imports compiling but never call /api/* scrape routes.
 */

interface ScrapingResult {
  data: string;
}

const DISABLED =
  "Vercel Puppeteer scraping disabled. Use Supabase commodity_market_cache / refresh-commodity-cache.";

export async function scrapePage(_url: string): Promise<ScrapingResult> {
  throw new Error(DISABLED);
}

export async function scrapeTradingViewSymbol(_symbol: string): Promise<ScrapingResult> {
  throw new Error(DISABLED);
}

export async function scrapeTradingViewCategory(_category: string): Promise<ScrapingResult> {
  throw new Error(DISABLED);
}

export async function scrapeShipAndBunker(_bunkerType?: string): Promise<ScrapingResult> {
  throw new Error(DISABLED);
}

export async function scrapeShipAndBunkerEMEA(): Promise<ScrapingResult> {
  throw new Error(DISABLED);
}
