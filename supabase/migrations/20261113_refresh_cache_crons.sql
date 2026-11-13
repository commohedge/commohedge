-- Move commodity + rate-explorer cache refresh off Vercel Fluid CPU.
-- Requires pg_cron + pg_net and vault secret world_bank_cron_secret
-- (same Bearer value as function secret CRON_SECRET).
--
-- Commodity jobs are split by category with long pg_net timeouts so a
-- single 5s default timeout cannot kill the refresh mid-flight.

CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

DO $$ BEGIN PERFORM cron.unschedule('refresh-commodity-cache-hourly'); EXCEPTION WHEN OTHERS THEN NULL; END $$;
DO $$ BEGIN PERFORM cron.unschedule('refresh-commodity-energy-hourly'); EXCEPTION WHEN OTHERS THEN NULL; END $$;
DO $$ BEGIN PERFORM cron.unschedule('refresh-commodity-metals-hourly'); EXCEPTION WHEN OTHERS THEN NULL; END $$;
DO $$ BEGIN PERFORM cron.unschedule('refresh-commodity-agricultural-hourly'); EXCEPTION WHEN OTHERS THEN NULL; END $$;
DO $$ BEGIN PERFORM cron.unschedule('refresh-commodity-freight-hourly'); EXCEPTION WHEN OTHERS THEN NULL; END $$;
DO $$ BEGIN PERFORM cron.unschedule('refresh-commodity-bunker-hourly'); EXCEPTION WHEN OTHERS THEN NULL; END $$;
DO $$ BEGIN PERFORM cron.unschedule('refresh-rate-explorer-rates-daily'); EXCEPTION WHEN OTHERS THEN NULL; END $$;
DO $$ BEGIN PERFORM cron.unschedule('refresh-rate-explorer-irs-daily'); EXCEPTION WHEN OTHERS THEN NULL; END $$;
DO $$ BEGIN PERFORM cron.unschedule('refresh-rate-explorer-bonds-daily'); EXCEPTION WHEN OTHERS THEN NULL; END $$;

SELECT cron.schedule(
  'refresh-commodity-energy-hourly',
  '0 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://iflnsckduohrcafafcpj.supabase.co/functions/v1/refresh-commodity-cache?category=energy',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'world_bank_cron_secret' LIMIT 1)
    ),
    body := '{"category":"energy"}'::jsonb,
    timeout_milliseconds := 120000
  );
  $$
);

SELECT cron.schedule(
  'refresh-commodity-metals-hourly',
  '2 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://iflnsckduohrcafafcpj.supabase.co/functions/v1/refresh-commodity-cache?category=metals',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'world_bank_cron_secret' LIMIT 1)
    ),
    body := '{"category":"metals"}'::jsonb,
    timeout_milliseconds := 120000
  );
  $$
);

SELECT cron.schedule(
  'refresh-commodity-agricultural-hourly',
  '4 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://iflnsckduohrcafafcpj.supabase.co/functions/v1/refresh-commodity-cache?category=agricultural',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'world_bank_cron_secret' LIMIT 1)
    ),
    body := '{"category":"agricultural"}'::jsonb,
    timeout_milliseconds := 120000
  );
  $$
);

SELECT cron.schedule(
  'refresh-commodity-freight-hourly',
  '6 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://iflnsckduohrcafafcpj.supabase.co/functions/v1/refresh-commodity-cache?category=freight',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'world_bank_cron_secret' LIMIT 1)
    ),
    body := '{"category":"freight"}'::jsonb,
    timeout_milliseconds := 60000
  );
  $$
);

SELECT cron.schedule(
  'refresh-commodity-bunker-hourly',
  '8 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://iflnsckduohrcafafcpj.supabase.co/functions/v1/refresh-commodity-cache?category=bunker',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'world_bank_cron_secret' LIMIT 1)
    ),
    body := '{"category":"bunker"}'::jsonb,
    timeout_milliseconds := 90000
  );
  $$
);

SELECT cron.schedule(
  'refresh-rate-explorer-rates-daily',
  '0 6 * * *',
  $$
  SELECT net.http_post(
    url := 'https://iflnsckduohrcafafcpj.supabase.co/functions/v1/refresh-rate-explorer-cache?category=rates',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'world_bank_cron_secret' LIMIT 1)
    ),
    body := '{"category":"rates"}'::jsonb,
    timeout_milliseconds := 150000
  );
  $$
);

SELECT cron.schedule(
  'refresh-rate-explorer-irs-daily',
  '10 6 * * *',
  $$
  SELECT net.http_post(
    url := 'https://iflnsckduohrcafafcpj.supabase.co/functions/v1/refresh-rate-explorer-cache?category=irs',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'world_bank_cron_secret' LIMIT 1)
    ),
    body := '{"category":"irs"}'::jsonb,
    timeout_milliseconds := 120000
  );
  $$
);

SELECT cron.schedule(
  'refresh-rate-explorer-bonds-daily',
  '20 6 * * *',
  $$
  SELECT net.http_post(
    url := 'https://iflnsckduohrcafafcpj.supabase.co/functions/v1/refresh-rate-explorer-cache?category=bonds',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'world_bank_cron_secret' LIMIT 1)
    ),
    body := '{"category":"bonds"}'::jsonb,
    timeout_milliseconds := 150000
  );
  $$
);
