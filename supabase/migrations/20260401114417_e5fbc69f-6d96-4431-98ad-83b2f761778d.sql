
-- Create role enum
CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');

-- Create user_roles table
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Security definer function to check roles (avoids recursive RLS)
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- RLS for user_roles
CREATE POLICY "Admins can view all roles"
  ON public.user_roles FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view their own roles"
  ON public.user_roles FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Admins can insert roles"
  ON public.user_roles FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete roles"
  ON public.user_roles FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Create notifications table for app-wide notifications
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'broadcast',
  target_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  is_read BOOLEAN NOT NULL DEFAULT false,
  sent_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- RLS for notifications
CREATE POLICY "Users can view their notifications"
  ON public.notifications FOR SELECT
  TO authenticated
  USING (target_user_id = auth.uid() OR target_user_id IS NULL);

CREATE POLICY "Users can mark own notifications as read"
  ON public.notifications FOR UPDATE
  TO authenticated
  USING (target_user_id = auth.uid() OR target_user_id IS NULL)
  WITH CHECK (target_user_id = auth.uid() OR target_user_id IS NULL);

CREATE POLICY "Admins can insert notifications"
  ON public.notifications FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete notifications"
  ON public.notifications FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Admin analytics functions
CREATE OR REPLACE FUNCTION public.get_admin_user_stats()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result JSON;
BEGIN
  IF NOT has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  SELECT json_build_object(
    'total_users', (SELECT COUNT(*) FROM auth.users),
    'users_today', (SELECT COUNT(*) FROM auth.users WHERE created_at >= CURRENT_DATE),
    'users_this_week', (SELECT COUNT(*) FROM auth.users WHERE created_at >= CURRENT_DATE - INTERVAL '7 days'),
    'users_this_month', (SELECT COUNT(*) FROM auth.users WHERE created_at >= date_trunc('month', CURRENT_DATE)),
    'total_entries', (SELECT COUNT(*) FROM gratitude_entries),
    'entries_today', (SELECT COUNT(*) FROM gratitude_entries WHERE date = CURRENT_DATE),
    'total_prayers', (SELECT COUNT(*) FROM gratitude_entries WHERE is_prayer_request = true),
    'total_letters', (SELECT COUNT(*) FROM gratitude_letters),
    'total_groups', (SELECT COUNT(*) FROM groups),
    'total_challenge_rooms', (SELECT COUNT(*) FROM challenge_rooms)
  ) INTO result;

  RETURN result;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_admin_entries_per_day(p_days INTEGER DEFAULT 30)
RETURNS TABLE(day DATE, entry_count BIGINT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  RETURN QUERY
  SELECT d::date AS day, COALESCE(COUNT(ge.id), 0) AS entry_count
  FROM generate_series(CURRENT_DATE - (p_days || ' days')::INTERVAL, CURRENT_DATE, '1 day') d
  LEFT JOIN gratitude_entries ge ON ge.date = d::date
  GROUP BY d::date
  ORDER BY d::date;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_admin_dau(p_days INTEGER DEFAULT 30)
RETURNS TABLE(day DATE, active_users BIGINT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  RETURN QUERY
  SELECT d::date AS day, COUNT(DISTINCT ge.user_id) AS active_users
  FROM generate_series(CURRENT_DATE - (p_days || ' days')::INTERVAL, CURRENT_DATE, '1 day') d
  LEFT JOIN gratitude_entries ge ON ge.date = d::date
  GROUP BY d::date
  ORDER BY d::date;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_admin_mau(p_months INTEGER DEFAULT 6)
RETURNS TABLE(month TEXT, active_users BIGINT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  RETURN QUERY
  SELECT to_char(d, 'YYYY-MM') AS month, 
         COUNT(DISTINCT ge.user_id) AS active_users
  FROM generate_series(
    date_trunc('month', CURRENT_DATE) - ((p_months - 1) || ' months')::INTERVAL,
    date_trunc('month', CURRENT_DATE),
    '1 month'
  ) d
  LEFT JOIN gratitude_entries ge 
    ON ge.date >= d::date 
    AND ge.date < (d + INTERVAL '1 month')::date
  GROUP BY to_char(d, 'YYYY-MM')
  ORDER BY to_char(d, 'YYYY-MM');
END;
$$;

CREATE OR REPLACE FUNCTION public.get_admin_users_list(p_limit INTEGER DEFAULT 50, p_offset INTEGER DEFAULT 0)
RETURNS TABLE(user_id UUID, email TEXT, display_name TEXT, avatar_url TEXT, created_at TIMESTAMPTZ, entry_count BIGINT, last_entry_date DATE)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  RETURN QUERY
  SELECT 
    u.id AS user_id,
    u.email::text,
    p.display_name,
    p.avatar_url,
    u.created_at,
    COALESCE(COUNT(ge.id), 0) AS entry_count,
    MAX(ge.date) AS last_entry_date
  FROM auth.users u
  LEFT JOIN profiles p ON p.id = u.id
  LEFT JOIN gratitude_entries ge ON ge.user_id = u.id
  GROUP BY u.id, u.email, p.display_name, p.avatar_url, u.created_at
  ORDER BY u.created_at DESC
  LIMIT p_limit OFFSET p_offset;
END;
$$;
