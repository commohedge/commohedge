-- Databento snapshots kept separate from scraped commodity_market_cache.
-- One row per category — upsert overwrites, no history growth.

CREATE TABLE IF NOT EXISTS public.databento_market_cache (
  category TEXT PRIMARY KEY
    CHECK (category IN ('metals', 'agricultural', 'energy', 'freight', 'bunker')),
  payload JSONB NOT NULL DEFAULT '[]'::jsonb,
  item_count INTEGER NOT NULL DEFAULT 0,
  quoted_cost_usd NUMERIC,
  billed_cost_usd NUMERIC,
  schema TEXT NOT NULL DEFAULT 'ohlcv-1d',
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.databento_market_cache IS
  'Latest user-confirmed Databento snapshot per category. Never overwritten by the scrape cron.';

GRANT SELECT, INSERT, UPDATE ON public.databento_market_cache TO anon, authenticated;

ALTER TABLE public.databento_market_cache ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "databento_market_cache_select_all" ON public.databento_market_cache;
CREATE POLICY "databento_market_cache_select_all"
  ON public.databento_market_cache
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "databento_market_cache_upsert_all" ON public.databento_market_cache;
CREATE POLICY "databento_market_cache_upsert_all"
  ON public.databento_market_cache
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "databento_market_cache_update_all" ON public.databento_market_cache;
CREATE POLICY "databento_market_cache_update_all"
  ON public.databento_market_cache
  FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);
