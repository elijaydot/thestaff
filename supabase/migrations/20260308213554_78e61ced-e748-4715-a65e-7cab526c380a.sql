
-- Tighten the insert policy: only allow system inserts where user_id matches the target
DROP POLICY "System can insert notifications" ON public.challenge_notifications;

-- Notifications are inserted by SECURITY DEFINER trigger functions, not by users directly.
-- We need a restrictive policy that still allows the trigger to work.
-- Since triggers run as SECURITY DEFINER (superuser context), they bypass RLS.
-- So we can safely have NO insert policy for regular users.
-- But we need at least one policy or RLS blocks everything, so restrict to impossible condition for direct user inserts.
CREATE POLICY "Only system can insert notifications"
  ON public.challenge_notifications FOR INSERT
  TO authenticated
  WITH CHECK (false);
