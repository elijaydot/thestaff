
-- Top users by streak (based on consecutive days of entries)
CREATE OR REPLACE FUNCTION public.get_admin_top_streaks(p_limit integer DEFAULT 20)
RETURNS TABLE(user_id uuid, display_name text, avatar_url text, current_streak integer, total_entries bigint)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  RETURN QUERY
  WITH user_dates AS (
    SELECT ge.user_id, ge.date
    FROM gratitude_entries ge
    GROUP BY ge.user_id, ge.date
  ),
  streaks AS (
    SELECT 
      ud.user_id,
      ud.date,
      ud.date - (ROW_NUMBER() OVER (PARTITION BY ud.user_id ORDER BY ud.date))::int AS grp
    FROM user_dates ud
  ),
  streak_lengths AS (
    SELECT 
      s.user_id,
      COUNT(*) AS streak_len,
      MAX(s.date) AS streak_end
    FROM streaks s
    GROUP BY s.user_id, s.grp
  ),
  current_streaks AS (
    SELECT 
      sl.user_id,
      CASE WHEN sl.streak_end >= CURRENT_DATE - 1 THEN sl.streak_len ELSE 0 END AS current_streak
    FROM streak_lengths sl
    WHERE sl.streak_end = (SELECT MAX(sl2.streak_end) FROM streak_lengths sl2 WHERE sl2.user_id = sl.user_id)
  )
  SELECT 
    p.id AS user_id,
    p.display_name,
    p.avatar_url,
    COALESCE(cs.current_streak, 0)::integer AS current_streak,
    COALESCE(ec.cnt, 0) AS total_entries
  FROM profiles p
  LEFT JOIN current_streaks cs ON cs.user_id = p.id
  LEFT JOIN (SELECT ge.user_id, COUNT(*) AS cnt FROM gratitude_entries ge GROUP BY ge.user_id) ec ON ec.user_id = p.id
  WHERE COALESCE(cs.current_streak, 0) > 0
  ORDER BY current_streak DESC, total_entries DESC
  LIMIT p_limit;
END;
$$;

-- Feature usage stats
CREATE OR REPLACE FUNCTION public.get_admin_feature_usage()
RETURNS TABLE(feature text, usage_count bigint)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  RETURN QUERY
  SELECT * FROM (
    SELECT 'Gratitude Entries'::text AS feature, COUNT(*)::bigint AS usage_count FROM gratitude_entries
    UNION ALL
    SELECT 'Prayer Requests', COUNT(*) FROM gratitude_entries WHERE is_prayer_request = true
    UNION ALL
    SELECT 'Letters Sent', COUNT(*) FROM gratitude_letters WHERE is_sent = true
    UNION ALL
    SELECT 'Letters Drafted', COUNT(*) FROM gratitude_letters WHERE is_sent = false
    UNION ALL
    SELECT 'Challenge Rooms', COUNT(*) FROM challenge_rooms
    UNION ALL
    SELECT 'Challenge Participants', COUNT(*) FROM user_challenges
    UNION ALL
    SELECT 'Family Groups', COUNT(*) FROM groups
    UNION ALL
    SELECT 'Group Members', COUNT(*) FROM group_members
    UNION ALL
    SELECT 'Shared Entries', COUNT(*) FROM shared_entries
    UNION ALL
    SELECT 'Audio Entries', COUNT(*) FROM gratitude_entries WHERE audio_url IS NOT NULL
    UNION ALL
    SELECT 'Photo Entries', COUNT(*) FROM gratitude_entries WHERE photo_url IS NOT NULL
    UNION ALL
    SELECT 'Scripture References', COUNT(*) FROM gratitude_entries WHERE scripture_reference IS NOT NULL
  ) sub
  ORDER BY usage_count DESC;
END;
$$;

-- Top challenge rooms by member count
CREATE OR REPLACE FUNCTION public.get_admin_top_challenges(p_limit integer DEFAULT 10)
RETURNS TABLE(room_id uuid, room_name text, challenge_id text, member_count bigint, owner_name text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  RETURN QUERY
  SELECT 
    cr.id AS room_id,
    cr.name AS room_name,
    cr.challenge_id,
    COUNT(crm.id) AS member_count,
    p.display_name AS owner_name
  FROM challenge_rooms cr
  LEFT JOIN challenge_room_members crm ON crm.room_id = cr.id
  LEFT JOIN profiles p ON p.id = cr.owner_id
  GROUP BY cr.id, cr.name, cr.challenge_id, p.display_name
  ORDER BY member_count DESC
  LIMIT p_limit;
END;
$$;

-- Top family groups by member count
CREATE OR REPLACE FUNCTION public.get_admin_top_groups(p_limit integer DEFAULT 10)
RETURNS TABLE(group_id uuid, group_name text, member_count bigint, owner_name text, total_entries bigint)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  RETURN QUERY
  SELECT 
    g.id AS group_id,
    g.name AS group_name,
    COUNT(DISTINCT gm.user_id) AS member_count,
    p.display_name AS owner_name,
    COALESCE(se.entry_count, 0) AS total_entries
  FROM groups g
  LEFT JOIN group_members gm ON gm.group_id = g.id
  LEFT JOIN profiles p ON p.id = g.owner_id
  LEFT JOIN (
    SELECT s.group_id, COUNT(*) AS entry_count FROM shared_entries s GROUP BY s.group_id
  ) se ON se.group_id = g.id
  GROUP BY g.id, g.name, p.display_name, se.entry_count
  ORDER BY member_count DESC
  LIMIT p_limit;
END;
$$;

-- Category usage breakdown
CREATE OR REPLACE FUNCTION public.get_admin_category_usage(p_limit integer DEFAULT 15)
RETURNS TABLE(category text, usage_count bigint)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  RETURN QUERY
  SELECT unnest(ge.categories) AS category, COUNT(*) AS usage_count
  FROM gratitude_entries ge
  WHERE ge.categories IS NOT NULL AND array_length(ge.categories, 1) > 0
  GROUP BY category
  ORDER BY usage_count DESC
  LIMIT p_limit;
END;
$$;
