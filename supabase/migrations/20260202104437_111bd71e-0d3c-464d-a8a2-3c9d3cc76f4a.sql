-- Fix: Allow group members to view each other's basic profile information
CREATE POLICY "Group members can view profiles of other members"
ON public.profiles
FOR SELECT
USING (
  id = auth.uid() 
  OR EXISTS (
    SELECT 1 FROM group_members gm1
    INNER JOIN group_members gm2 ON gm1.group_id = gm2.group_id
    WHERE gm1.user_id = auth.uid()
    AND gm2.user_id = profiles.id
  )
);

-- Drop the old restrictive policy
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;

-- Fix: Allow users to view groups by invite code for joining
CREATE POLICY "Users can view groups by invite code"
ON public.groups
FOR SELECT
USING (
  owner_id = auth.uid() 
  OR is_group_member(id)
  OR invite_code IS NOT NULL
);

-- Drop the old policy
DROP POLICY IF EXISTS "Users can view groups they own or are members of" ON public.groups;