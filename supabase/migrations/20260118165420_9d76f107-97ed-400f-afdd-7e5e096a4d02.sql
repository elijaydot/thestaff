-- Fix 1: Add INSERT policy for profiles table to allow user registration
CREATE POLICY "Users can insert their own profile" 
ON public.profiles 
FOR INSERT 
WITH CHECK (id = auth.uid());

-- Fix 2: Strengthen invite codes by using full UUID instead of 8-char MD5 substring
-- Update existing groups with weak invite codes to use stronger codes
UPDATE public.groups 
SET invite_code = gen_random_uuid()::text 
WHERE LENGTH(invite_code) = 8;

-- Alter the default for new groups to use full UUID
ALTER TABLE public.groups 
ALTER COLUMN invite_code SET DEFAULT gen_random_uuid()::text;