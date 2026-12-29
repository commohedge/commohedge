-- Hedge Assistant chat history, scoped to the signed-in user.
-- Run in the Supabase SQL editor on the main app project (iflnsckduohrcafafcpj).

CREATE TABLE IF NOT EXISTS public.hedge_assistant_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'New chat',
  asset_class TEXT NOT NULL DEFAULT 'forex' CHECK (asset_class IN ('forex', 'commodities')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.hedge_assistant_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.hedge_assistant_conversations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.hedge_assistant_conversations IS
  'Hedge Assistant conversations belonging to one authenticated user.';
COMMENT ON TABLE public.hedge_assistant_messages IS
  'Messages of a Hedge Assistant conversation. Visible only to the owning user.';

CREATE INDEX IF NOT EXISTS hedge_assistant_conversations_user_updated_idx
  ON public.hedge_assistant_conversations (user_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS hedge_assistant_messages_conversation_created_idx
  ON public.hedge_assistant_messages (conversation_id, created_at);

CREATE INDEX IF NOT EXISTS hedge_assistant_messages_user_idx
  ON public.hedge_assistant_messages (user_id);

-- The signed-in account owns every row. The browser cannot assign a chat to another user.
CREATE OR REPLACE FUNCTION public.hedge_assistant_enforce_owner()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF TG_OP = 'UPDATE' AND NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'Chat owner cannot be changed';
  END IF;

  NEW.user_id := auth.uid();

  IF TG_TABLE_NAME = 'hedge_assistant_messages' THEN
    IF TG_OP = 'UPDATE' AND NEW.conversation_id IS DISTINCT FROM OLD.conversation_id THEN
      RAISE EXCEPTION 'Message conversation cannot be changed';
    END IF;

    IF NOT EXISTS (
      SELECT 1
      FROM public.hedge_assistant_conversations c
      WHERE c.id = NEW.conversation_id
        AND c.user_id = auth.uid()
    ) THEN
      RAISE EXCEPTION 'Conversation not found';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS hedge_assistant_conversations_owner ON public.hedge_assistant_conversations;
CREATE TRIGGER hedge_assistant_conversations_owner
  BEFORE INSERT OR UPDATE ON public.hedge_assistant_conversations
  FOR EACH ROW
  EXECUTE FUNCTION public.hedge_assistant_enforce_owner();

DROP TRIGGER IF EXISTS hedge_assistant_messages_owner ON public.hedge_assistant_messages;
CREATE TRIGGER hedge_assistant_messages_owner
  BEFORE INSERT OR UPDATE ON public.hedge_assistant_messages
  FOR EACH ROW
  EXECUTE FUNCTION public.hedge_assistant_enforce_owner();

ALTER TABLE public.hedge_assistant_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hedge_assistant_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hedge_assistant_conversations FORCE ROW LEVEL SECURITY;
ALTER TABLE public.hedge_assistant_messages FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.hedge_assistant_conversations FROM PUBLIC, anon;
REVOKE ALL ON public.hedge_assistant_messages FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.hedge_assistant_enforce_owner() FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hedge_assistant_conversations TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.hedge_assistant_messages TO authenticated;

DROP POLICY IF EXISTS "hedge_assistant_conversations_select_own" ON public.hedge_assistant_conversations;
CREATE POLICY "hedge_assistant_conversations_select_own"
  ON public.hedge_assistant_conversations
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "hedge_assistant_conversations_insert_own" ON public.hedge_assistant_conversations;
CREATE POLICY "hedge_assistant_conversations_insert_own"
  ON public.hedge_assistant_conversations
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "hedge_assistant_conversations_update_own" ON public.hedge_assistant_conversations;
CREATE POLICY "hedge_assistant_conversations_update_own"
  ON public.hedge_assistant_conversations
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "hedge_assistant_conversations_delete_own" ON public.hedge_assistant_conversations;
CREATE POLICY "hedge_assistant_conversations_delete_own"
  ON public.hedge_assistant_conversations
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "hedge_assistant_messages_select_own" ON public.hedge_assistant_messages;
CREATE POLICY "hedge_assistant_messages_select_own"
  ON public.hedge_assistant_messages
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "hedge_assistant_messages_insert_own" ON public.hedge_assistant_messages;
CREATE POLICY "hedge_assistant_messages_insert_own"
  ON public.hedge_assistant_messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1
      FROM public.hedge_assistant_conversations c
      WHERE c.id = conversation_id
        AND c.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "hedge_assistant_messages_delete_own" ON public.hedge_assistant_messages;
CREATE POLICY "hedge_assistant_messages_delete_own"
  ON public.hedge_assistant_messages
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

NOTIFY pgrst, 'reload schema';
