-- Add deep-link targets for notifications
ALTER TABLE public.notifications
ADD COLUMN IF NOT EXISTS target_route text,
ADD COLUMN IF NOT EXISTS target_id text;

-- Add settings blob for group-level preferences
ALTER TABLE public.groups
ADD COLUMN IF NOT EXISTS settings jsonb NOT NULL DEFAULT '{}'::jsonb;

-- Add threading and read-tracking fields for gratitude letters
ALTER TABLE public.gratitude_letters
ADD COLUMN IF NOT EXISTS parent_id uuid REFERENCES public.gratitude_letters(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS thread_id uuid,
ADD COLUMN IF NOT EXISTS is_read boolean NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS is_forwarded boolean NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS forwarded_from_id uuid REFERENCES public.gratitude_letters(id) ON DELETE SET NULL;

-- Backfill thread_id to each letter's id where missing
UPDATE public.gratitude_letters
SET thread_id = id
WHERE thread_id IS NULL;

-- Keep root letters valid without client precomputing id/thread
CREATE OR REPLACE FUNCTION public.ensure_letter_thread_id()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.thread_id IS NULL THEN
    NEW.thread_id := NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_gratitude_letter_thread_id ON public.gratitude_letters;
CREATE TRIGGER set_gratitude_letter_thread_id
BEFORE INSERT ON public.gratitude_letters
FOR EACH ROW
EXECUTE FUNCTION public.ensure_letter_thread_id();

-- Ensure thread_id always present
ALTER TABLE public.gratitude_letters
ALTER COLUMN thread_id SET NOT NULL;

-- Indexes for nested/threaded letter retrieval
CREATE INDEX IF NOT EXISTS idx_gratitude_letters_thread_id ON public.gratitude_letters(thread_id);
CREATE INDEX IF NOT EXISTS idx_gratitude_letters_parent_id ON public.gratitude_letters(parent_id);
CREATE INDEX IF NOT EXISTS idx_gratitude_letters_recipient_unread ON public.gratitude_letters(recipient_user_id, is_sent, is_read);
