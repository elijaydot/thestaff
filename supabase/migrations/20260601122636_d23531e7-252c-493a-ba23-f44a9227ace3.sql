CREATE TABLE IF NOT EXISTS public.push_notification_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  installation_id text NOT NULL,
  platform text NOT NULL CHECK (platform IN ('ios', 'android', 'web')),
  event_type text NOT NULL CHECK (event_type IN ('native_received', 'native_tap', 'deep_link_open')),
  notification_id text,
  campaign_id text,
  notification_type text,
  target_route text,
  target_id text,
  raw_payload jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_push_notification_events_user_created
  ON public.push_notification_events(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_push_notification_events_type_created
  ON public.push_notification_events(event_type, created_at DESC);

GRANT SELECT, INSERT ON public.push_notification_events TO authenticated;
GRANT ALL ON public.push_notification_events TO service_role;

ALTER TABLE public.push_notification_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own push notification events" ON public.push_notification_events;
CREATE POLICY "Users can view their own push notification events"
  ON public.push_notification_events FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own push notification events" ON public.push_notification_events;
CREATE POLICY "Users can insert their own push notification events"
  ON public.push_notification_events FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can view all push notification events" ON public.push_notification_events;
CREATE POLICY "Admins can view all push notification events"
  ON public.push_notification_events FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));