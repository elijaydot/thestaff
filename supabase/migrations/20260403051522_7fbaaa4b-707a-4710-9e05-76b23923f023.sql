
CREATE OR REPLACE FUNCTION public.search_profiles_for_letters(p_query text, p_exclude_user_id uuid)
RETURNS TABLE(id uuid, display_name text)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT p.id, p.display_name
  FROM public.profiles p
  WHERE p.display_name ILIKE '%' || p_query || '%'
    AND p.id != p_exclude_user_id
  LIMIT 5;
END;
$$;
