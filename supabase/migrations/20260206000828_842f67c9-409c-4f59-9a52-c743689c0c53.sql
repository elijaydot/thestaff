-- Create table for user custom categories
CREATE TABLE public.user_custom_categories (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT 'slate', -- tailwind color name
  icon TEXT NOT NULL DEFAULT 'Tag',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, name)
);

-- Enable RLS
ALTER TABLE public.user_custom_categories ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Users can view their own custom categories"
ON public.user_custom_categories
FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "Users can create their own custom categories"
ON public.user_custom_categories
FOR INSERT
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own custom categories"
ON public.user_custom_categories
FOR UPDATE
USING (user_id = auth.uid());

CREATE POLICY "Users can delete their own custom categories"
ON public.user_custom_categories
FOR DELETE
USING (user_id = auth.uid());