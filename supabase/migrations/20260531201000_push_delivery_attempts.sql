-- Push delivery attempt logs for observability and retries
CREATE TABLE IF NOT EXISTS public.push_delivery_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  notification_id uuid REFERENCES public.notifications(id) ON DELETE CASCADE,
  push_token_id uuid REFERENCES public.push_tokens(id) ON DELETE SET NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  platform text NOT NULL CHECK (platform IN ('ios', 'android', 'web')),
  provider text NOT NULL,
  status text NOT NULL CHECK (status IN ('sent', 'failed', 'skipped')),
  response_code integer,
  error_message text,
  payload jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_push_delivery_attempts_notification_created
  ON public.push_delivery_attempts(notification_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_push_delivery_attempts_user_created
  ON public.push_delivery_attempts(user_id, created_at DESC);

ALTER TABLE public.push_delivery_attempts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own push delivery attempts" ON public.push_delivery_attempts;
CREATE POLICY "Users can view their own push delivery attempts"
  ON public.push_delivery_attempts
  FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can view all push delivery attempts" ON public.push_delivery_attempts;
CREATE POLICY "Admins can view all push delivery attempts"
  ON public.push_delivery_attempts
  FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));
