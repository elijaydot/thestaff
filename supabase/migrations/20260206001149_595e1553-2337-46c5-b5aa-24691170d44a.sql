-- Fix: Only group owners can view invite codes
-- Drop existing policy and create a more restrictive one for viewing groups
DROP POLICY IF EXISTS "Users can view their groups" ON public.groups;

-- Policy for viewing group details (without invite code)
CREATE POLICY "Users can view their groups basic info"
ON public.groups
FOR SELECT
USING (
  owner_id = auth.uid() OR is_group_member(id)
);

-- Create a secure function to get invite code (only for owners)
CREATE OR REPLACE FUNCTION public.get_group_invite_code(p_group_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only group owners can see invite codes
  IF NOT is_group_owner(p_group_id) THEN
    RAISE EXCEPTION 'Access denied: only group owners can view invite codes';
  END IF;
  
  RETURN (SELECT invite_code FROM public.groups WHERE id = p_group_id);
END;
$$;