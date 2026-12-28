-- Shared Gemini and Grok keys for Hedge Assistant.
-- Insert or update the single row from the Supabase SQL editor.
-- The browser has no access. The chat function reads the row with the service role.

CREATE TABLE IF NOT EXISTS public.hedge_assistant_provider_keys (
  id TEXT PRIMARY KEY DEFAULT 'default' CHECK (id = 'default'),
  gemini_api_key TEXT,
  grok_api_key TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.hedge_assistant_provider_keys IS
  'Manual Gemini and Grok API keys used by hedge-assistant-chat. One shared row.';

ALTER TABLE public.hedge_assistant_provider_keys ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.hedge_assistant_provider_keys FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.hedge_assistant_provider_keys TO service_role;

INSERT INTO public.hedge_assistant_provider_keys (id)
VALUES ('default')
ON CONFLICT (id) DO NOTHING;
