-- Allow admins to read all mobile install analytics rows.
DROP POLICY IF EXISTS "Admins can view all mobile install events" ON public.mobile_install_events;
CREATE POLICY "Admins can view all mobile install events"
  ON public.mobile_install_events
  FOR SELECT
  TO authenticated
  USING (public.is_admin_user(auth.uid()));
