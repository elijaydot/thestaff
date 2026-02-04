-- Fix security scan findings (groups invite code exposure + missing RLS policies)

-- 1) Tighten groups SELECT policy (remove invite_code IS NOT NULL exposure)
DROP POLICY IF EXISTS "Users can view groups by invite code" ON public.groups;

CREATE POLICY "Users can view their groups"
ON public.groups
FOR SELECT
TO authenticated
USING (
  owner_id = auth.uid()
  OR public.is_group_member(id)
);

-- 2) Provide a safe lookup for joining by invite code (returns minimal fields)
CREATE OR REPLACE FUNCTION public.get_group_by_invite_code(p_invite_code text)
RETURNS TABLE(id uuid, name text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT g.id, g.name
  FROM public.groups g
  WHERE g.invite_code = lower(trim(p_invite_code))
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_group_by_invite_code(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_group_by_invite_code(text) TO authenticated;

-- 3) Allow users to delete their own settings (warn)
CREATE POLICY "Users can delete their own settings"
ON public.user_settings
FOR DELETE
TO authenticated
USING (user_id = auth.uid());

-- 4) Allow users to delete their own profile (warn)
CREATE POLICY "Users can delete their own profile"
ON public.profiles
FOR DELETE
TO authenticated
USING (id = auth.uid());

-- 5) Allow group owners to update group_members (info)
CREATE POLICY "Group owners can update member roles"
ON public.group_members
FOR UPDATE
TO authenticated
USING (public.is_group_owner(group_id))
WITH CHECK (public.is_group_owner(group_id));

-- 6) Allow entry owners to update shared_entries if needed (info)
CREATE POLICY "Entry owners can update shared entries"
ON public.shared_entries
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.gratitude_entries ge
    WHERE ge.id = shared_entries.entry_id
      AND ge.user_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.gratitude_entries ge
    WHERE ge.id = shared_entries.entry_id
      AND ge.user_id = auth.uid()
  )
  AND public.is_group_member(shared_entries.group_id)
);
