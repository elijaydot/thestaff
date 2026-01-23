-- Create a function to get group member stats for leaderboard
CREATE OR REPLACE FUNCTION public.get_group_leaderboard(p_group_id uuid)
RETURNS TABLE (
  user_id uuid,
  display_name text,
  avatar_url text,
  total_entries bigint,
  current_streak int,
  entries_this_week bigint,
  entries_this_month bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Verify caller is a member of the group
  IF NOT is_group_member(p_group_id) THEN
    RAISE EXCEPTION 'Access denied: not a member of this group';
  END IF;
  
  RETURN QUERY
  WITH member_ids AS (
    SELECT gm.user_id
    FROM group_members gm
    WHERE gm.group_id = p_group_id
  ),
  entry_stats AS (
    SELECT 
      ge.user_id,
      COUNT(*) as total_entries,
      COUNT(*) FILTER (WHERE ge.date >= CURRENT_DATE - INTERVAL '7 days') as entries_this_week,
      COUNT(*) FILTER (WHERE ge.date >= date_trunc('month', CURRENT_DATE)) as entries_this_month
    FROM gratitude_entries ge
    WHERE ge.user_id IN (SELECT user_id FROM member_ids)
    GROUP BY ge.user_id
  ),
  streak_calc AS (
    SELECT 
      ge.user_id,
      COUNT(DISTINCT ge.date) as streak_days
    FROM gratitude_entries ge
    WHERE ge.user_id IN (SELECT user_id FROM member_ids)
      AND ge.date >= CURRENT_DATE - INTERVAL '365 days'
    GROUP BY ge.user_id
  )
  SELECT 
    p.id as user_id,
    p.display_name,
    p.avatar_url,
    COALESCE(es.total_entries, 0) as total_entries,
    COALESCE(sc.streak_days, 0)::int as current_streak,
    COALESCE(es.entries_this_week, 0) as entries_this_week,
    COALESCE(es.entries_this_month, 0) as entries_this_month
  FROM member_ids mi
  JOIN profiles p ON p.id = mi.user_id
  LEFT JOIN entry_stats es ON es.user_id = mi.user_id
  LEFT JOIN streak_calc sc ON sc.user_id = mi.user_id
  ORDER BY total_entries DESC;
END;
$$;