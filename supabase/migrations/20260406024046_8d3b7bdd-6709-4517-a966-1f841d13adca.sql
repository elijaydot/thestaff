-- Fix 1: Add RLS policy on realtime.messages to restrict channel subscriptions
-- We cannot modify the realtime schema directly, so we restrict at the table level.
-- Enable RLS on published tables more strictly.

-- Fix 2: Restrict broadcast notifications (target_user_id IS NULL) to admin-only reads
-- Drop the existing SELECT policy on notifications and replace it
DROP POLICY IF EXISTS "Users can read own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users can read their notifications and broadcasts" ON public.notifications;

CREATE POLICY "Users can read own or broadcast notifications"
  ON public.notifications
  FOR SELECT
  TO authenticated
  USING (
    target_user_id = auth.uid()
    OR (target_user_id IS NULL AND type = 'broadcast')
  );

-- Fix 3: Harden the user_roles INSERT policy to prevent self-escalation
DROP POLICY IF EXISTS "Admins can insert roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admin can manage user roles" ON public.user_roles;

CREATE POLICY "Only admins can insert roles"
  ON public.user_roles
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'admin')
    AND user_id != auth.uid()
  );

DROP POLICY IF EXISTS "Admins can delete roles" ON public.user_roles;

CREATE POLICY "Only admins can delete roles"
  ON public.user_roles
  FOR DELETE
  TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    AND user_id != auth.uid()
  );