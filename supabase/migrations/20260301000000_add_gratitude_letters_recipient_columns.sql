-- Add columns on public.gratitude_letters that were missing from early migrations
-- Required by RLS policy in 20260302042001 and index in 20260418162000
ALTER TABLE public.gratitude_letters
  ADD COLUMN IF NOT EXISTS recipient_user_id uuid,
  ADD COLUMN IF NOT EXISTS recipient_email text,
  ADD COLUMN IF NOT EXISTS sender_name text,
  ADD COLUMN IF NOT EXISTS sent_at timestamptz;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'gratitude_letters_recipient_user_id_fkey'
      AND conrelid = 'public.gratitude_letters'::regclass
  ) THEN
    ALTER TABLE public.gratitude_letters
      ADD CONSTRAINT gratitude_letters_recipient_user_id_fkey
      FOREIGN KEY (recipient_user_id)
      REFERENCES public.profiles(id)
      ON DELETE SET NULL;
  END IF;
END $$;
