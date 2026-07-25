-- Mobile web install funnel analytics (iOS forced install + Android optional install)
CREATE TABLE IF NOT EXISTS public.mobile_install_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  event_type text NOT NULL,
  platform text NOT NULL DEFAULT 'web',
  device_os text NOT NULL,
  session_id text NOT NULL,
  user_id uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  install_context text NULL,
  detail jsonb NULL
);

CREATE INDEX IF NOT EXISTS idx_mobile_install_events_created_at
  ON public.mobile_install_events(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_mobile_install_events_event_type
  ON public.mobile_install_events(event_type);

CREATE INDEX IF NOT EXISTS idx_mobile_install_events_device_os
  ON public.mobile_install_events(device_os);

CREATE INDEX IF NOT EXISTS idx_mobile_install_events_session_id
  ON public.mobile_install_events(session_id);

CREATE INDEX IF NOT EXISTS idx_mobile_install_events_user_id
  ON public.mobile_install_events(user_id);

ALTER TABLE public.mobile_install_events ENABLE ROW LEVEL SECURITY;

-- Allow all clients (anon + authenticated) to append telemetry only.
DROP POLICY IF EXISTS "Insert mobile install events" ON public.mobile_install_events;
CREATE POLICY "Insert mobile install events"
  ON public.mobile_install_events
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Allow authenticated users to view their own events for debugging if needed.
DROP POLICY IF EXISTS "Users can view own mobile install events" ON public.mobile_install_events;
CREATE POLICY "Users can view own mobile install events"
  ON public.mobile_install_events
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);
