-- Per-user Gemini and Grok keys for Hedge Assistant.
-- The browser can write its own row. Raw keys are never selectable by the client.
-- The chat edge function reads them with the service role after checking the user JWT.

CREATE TABLE IF NOT EXISTS public.hedge_assistant_api_keys (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  gemini_api_key TEXT,
  grok_api_key TEXT,
  provider TEXT NOT NULL DEFAULT 'gemini' CHECK (provider IN ('gemini', 'grok')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.hedge_assistant_api_keys IS
  'Gemini and Grok API keys for Hedge Assistant. One row per authenticated user.';

ALTER TABLE public.hedge_assistant_api_keys ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.hedge_assistant_api_keys FROM anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.hedge_assistant_api_keys TO authenticated;

DROP POLICY IF EXISTS "hedge_assistant_api_keys_insert_own" ON public.hedge_assistant_api_keys;
CREATE POLICY "hedge_assistant_api_keys_insert_own"
  ON public.hedge_assistant_api_keys
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "hedge_assistant_api_keys_update_own" ON public.hedge_assistant_api_keys;
CREATE POLICY "hedge_assistant_api_keys_update_own"
  ON public.hedge_assistant_api_keys
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "hedge_assistant_api_keys_delete_own" ON public.hedge_assistant_api_keys;
CREATE POLICY "hedge_assistant_api_keys_delete_own"
  ON public.hedge_assistant_api_keys
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.hedge_assistant_key_status()
RETURNS TABLE(has_gemini BOOLEAN, has_grok BOOLEAN, provider TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  RETURN QUERY
  SELECT
    COALESCE(NULLIF(k.gemini_api_key, ''), NULL) IS NOT NULL,
    COALESCE(NULLIF(k.grok_api_key, ''), NULL) IS NOT NULL,
    COALESCE(k.provider, 'gemini')
  FROM public.hedge_assistant_api_keys k
  WHERE k.user_id = auth.uid();

  IF NOT FOUND THEN
    has_gemini := FALSE;
    has_grok := FALSE;
    provider := 'gemini';
    RETURN NEXT;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.hedge_assistant_key_status() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.hedge_assistant_key_status() TO authenticated;

CREATE OR REPLACE FUNCTION public.save_hedge_assistant_keys(
  p_gemini_api_key TEXT DEFAULT NULL,
  p_grok_api_key TEXT DEFAULT NULL,
  p_provider TEXT DEFAULT 'gemini',
  p_clear_gemini BOOLEAN DEFAULT FALSE,
  p_clear_grok BOOLEAN DEFAULT FALSE
)
RETURNS TABLE(has_gemini BOOLEAN, has_grok BOOLEAN, provider TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_provider TEXT := CASE WHEN p_provider = 'grok' THEN 'grok' ELSE 'gemini' END;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  INSERT INTO public.hedge_assistant_api_keys (user_id, gemini_api_key, grok_api_key, provider, updated_at)
  VALUES (
    auth.uid(),
    CASE WHEN p_clear_gemini THEN NULL ELSE NULLIF(BTRIM(p_gemini_api_key), '') END,
    CASE WHEN p_clear_grok THEN NULL ELSE NULLIF(BTRIM(p_grok_api_key), '') END,
    v_provider,
    NOW()
  )
  ON CONFLICT (user_id) DO UPDATE SET
    gemini_api_key = CASE
      WHEN p_clear_gemini THEN NULL
      WHEN NULLIF(BTRIM(p_gemini_api_key), '') IS NOT NULL THEN BTRIM(p_gemini_api_key)
      ELSE public.hedge_assistant_api_keys.gemini_api_key
    END,
    grok_api_key = CASE
      WHEN p_clear_grok THEN NULL
      WHEN NULLIF(BTRIM(p_grok_api_key), '') IS NOT NULL THEN BTRIM(p_grok_api_key)
      ELSE public.hedge_assistant_api_keys.grok_api_key
    END,
    provider = v_provider,
    updated_at = NOW();

  RETURN QUERY SELECT * FROM public.hedge_assistant_key_status();
END;
$$;

REVOKE ALL ON FUNCTION public.save_hedge_assistant_keys(TEXT, TEXT, TEXT, BOOLEAN, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.save_hedge_assistant_keys(TEXT, TEXT, TEXT, BOOLEAN, BOOLEAN) TO authenticated;
