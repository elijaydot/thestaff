-- Fix RLS: Allow recipients to view sent letters
DROP POLICY IF EXISTS "Users can view their own letters" ON public.gratitude_letters;

CREATE POLICY "Users can view their own and received letters"
ON public.gratitude_letters
FOR SELECT
USING (
  auth.uid() = user_id 
  OR (auth.uid() = recipient_user_id AND is_sent = true)
);