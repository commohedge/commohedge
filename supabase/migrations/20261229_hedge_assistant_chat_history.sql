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

ALTER TABLE public.hedge_assistant_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hedge_assistant_messages ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.hedge_assistant_conversations FROM PUBLIC, anon;
REVOKE ALL ON public.hedge_assistant_messages FROM PUBLIC, anon;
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
