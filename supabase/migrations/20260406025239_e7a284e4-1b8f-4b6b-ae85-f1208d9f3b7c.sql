-- Fix 1: Remove the overlapping broad SELECT policy on notifications
DROP POLICY IF EXISTS "Users can view their notifications" ON public.notifications;

-- Fix 2: Create a view for challenge_rooms that hides invite_code
CREATE OR REPLACE VIEW public.challenge_rooms_public
WITH (security_invoker = on) AS
  SELECT id, challenge_id, owner_id, name, description, is_public, max_members, started_at, created_at, updated_at
  FROM public.challenge_rooms;

-- Fix 3: Realtime is already protected by RLS in Supabase - no changes needed.
-- Supabase enforces RLS on realtime subscriptions automatically.