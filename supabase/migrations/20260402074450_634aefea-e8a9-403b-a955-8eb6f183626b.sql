
DROP FUNCTION IF EXISTS public.get_admin_users_list(integer, integer);

CREATE OR REPLACE FUNCTION public.get_admin_users_list(p_limit integer DEFAULT 50, p_offset integer DEFAULT 0)
 RETURNS TABLE(user_id uuid, email text, display_name text, avatar_url text, created_at timestamp with time zone, entry_count bigint, last_entry_date date, user_role text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
    MAX(ge.date) AS last_entry_date,
    COALESCE(ur.role::text, 'user') AS user_role
  FROM auth.users u
  LEFT JOIN profiles p ON p.id = u.id
  LEFT JOIN gratitude_entries ge ON ge.user_id = u.id
  LEFT JOIN user_roles ur ON ur.user_id = u.id
  GROUP BY u.id, u.email, p.display_name, p.avatar_url, u.created_at, ur.role
  ORDER BY u.created_at DESC
  LIMIT p_limit OFFSET p_offset;
END;
$function$;
