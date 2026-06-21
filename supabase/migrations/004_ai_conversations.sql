-- =============================================================
-- AI Conversation Logging (per-message rows)
-- Adds individual message columns to existing ai_conversations table
-- so Bryson can see each message sent to/from the AI assistant
-- =============================================================

-- Add per-message columns to the existing ai_conversations table
-- (the table already exists from migration 001 with JSONB messages column)
ALTER TABLE public.ai_conversations
  ADD COLUMN IF NOT EXISTS message TEXT,
  ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'user',
  ADD COLUMN IF NOT EXISTS compound_mentioned TEXT[],
  ADD COLUMN IF NOT EXISTS session_id TEXT;

-- Add index for efficient per-user queries by time
CREATE INDEX IF NOT EXISTS idx_ai_conversations_user
  ON public.ai_conversations (user_id, created_at DESC);

-- Add insert policy if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'ai_conversations'
      AND policyname = 'Users can insert own conversations'
  ) THEN
    EXECUTE 'CREATE POLICY "Users can insert own conversations" ON public.ai_conversations FOR INSERT WITH CHECK (auth.uid() = user_id)';
  END IF;
END$$;
