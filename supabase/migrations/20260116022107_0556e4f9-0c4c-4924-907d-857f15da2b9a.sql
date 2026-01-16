-- =============================================
-- THE STAFF - Phase 4 Database Schema
-- =============================================

-- 1. PROFILES TABLE (linked to auth.users)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  avatar_url TEXT,
  staff_design TEXT DEFAULT 'classic',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 2. GRATITUDE ENTRIES TABLE
CREATE TABLE public.gratitude_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  categories TEXT[] DEFAULT '{}',
  scripture_reference JSONB,
  photo_url TEXT,
  is_prayer_request BOOLEAN DEFAULT false,
  is_answered BOOLEAN DEFAULT false,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 3. USER SETTINGS TABLE
CREATE TABLE public.user_settings (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  notifications JSONB DEFAULT '{"enabled": false, "reminderTime": "09:00", "sabbathMode": false, "sabbathDays": [0]}',
  appearance JSONB DEFAULT '{"theme": "auto", "fontSize": "medium", "staffDesign": "classic"}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 4. GROUPS TABLE (for family sharing)
CREATE TABLE public.groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  invite_code TEXT UNIQUE DEFAULT substring(md5(random()::text), 1, 8),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 5. GROUP MEMBERS TABLE
CREATE TABLE public.group_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'member')),
  joined_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(group_id, user_id)
);

-- 6. SHARED ENTRIES TABLE (link entries to groups)
CREATE TABLE public.shared_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_id UUID NOT NULL REFERENCES public.gratitude_entries(id) ON DELETE CASCADE,
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  shared_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(entry_id, group_id)
);

-- =============================================
-- HELPER FUNCTIONS
-- =============================================

-- Check if user is a member of a group
CREATE OR REPLACE FUNCTION public.is_group_member(group_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.group_members 
    WHERE group_id = group_uuid AND user_id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Check if user is owner of a group
CREATE OR REPLACE FUNCTION public.is_group_owner(group_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.groups 
    WHERE id = group_uuid AND owner_id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Check if user can access a gratitude entry (owns it or is in a shared group)
CREATE OR REPLACE FUNCTION public.can_access_entry(entry_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.gratitude_entries 
    WHERE id = entry_uuid AND user_id = auth.uid()
  ) OR EXISTS (
    SELECT 1 FROM public.shared_entries se
    JOIN public.group_members gm ON se.group_id = gm.group_id
    WHERE se.entry_id = entry_uuid AND gm.user_id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- =============================================
-- TRIGGERS
-- =============================================

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_gratitude_entries_updated_at
  BEFORE UPDATE ON public.gratitude_entries
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_user_settings_updated_at
  BEFORE UPDATE ON public.user_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_groups_updated_at
  BEFORE UPDATE ON public.groups
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Auto-create profile and settings when user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)));
  
  INSERT INTO public.user_settings (user_id)
  VALUES (NEW.id);
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Auto-add group owner as member when group is created
CREATE OR REPLACE FUNCTION public.handle_new_group()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.group_members (group_id, user_id, role)
  VALUES (NEW.id, NEW.owner_id, 'owner');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER on_group_created
  AFTER INSERT ON public.groups
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_group();

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gratitude_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shared_entries ENABLE ROW LEVEL SECURITY;

-- PROFILES policies
CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT
  USING (id = auth.uid());

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (id = auth.uid());

-- GRATITUDE ENTRIES policies
CREATE POLICY "Users can view own entries or shared entries"
  ON public.gratitude_entries FOR SELECT
  USING (user_id = auth.uid() OR public.can_access_entry(id));

CREATE POLICY "Users can insert their own entries"
  ON public.gratitude_entries FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own entries"
  ON public.gratitude_entries FOR UPDATE
  USING (user_id = auth.uid());

CREATE POLICY "Users can delete their own entries"
  ON public.gratitude_entries FOR DELETE
  USING (user_id = auth.uid());

-- USER SETTINGS policies
CREATE POLICY "Users can view their own settings"
  ON public.user_settings FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Users can update their own settings"
  ON public.user_settings FOR UPDATE
  USING (user_id = auth.uid());

-- GROUPS policies
CREATE POLICY "Users can view groups they own or are members of"
  ON public.groups FOR SELECT
  USING (owner_id = auth.uid() OR public.is_group_member(id));

CREATE POLICY "Users can create groups"
  ON public.groups FOR INSERT
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Group owners can update their groups"
  ON public.groups FOR UPDATE
  USING (owner_id = auth.uid());

CREATE POLICY "Group owners can delete their groups"
  ON public.groups FOR DELETE
  USING (owner_id = auth.uid());

-- GROUP MEMBERS policies
CREATE POLICY "Group members can view membership"
  ON public.group_members FOR SELECT
  USING (public.is_group_member(group_id) OR public.is_group_owner(group_id));

CREATE POLICY "Group owners can add members"
  ON public.group_members FOR INSERT
  WITH CHECK (public.is_group_owner(group_id) OR (
    -- Allow self-join via invite code (handled in app logic)
    user_id = auth.uid() AND role = 'member'
  ));

CREATE POLICY "Group owners can remove members"
  ON public.group_members FOR DELETE
  USING (public.is_group_owner(group_id) OR user_id = auth.uid());

-- SHARED ENTRIES policies
CREATE POLICY "Users can view shared entries in their groups"
  ON public.shared_entries FOR SELECT
  USING (public.is_group_member(group_id));

CREATE POLICY "Entry owners can share to their groups"
  ON public.shared_entries FOR INSERT
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.gratitude_entries WHERE id = entry_id AND user_id = auth.uid())
    AND public.is_group_member(group_id)
  );

CREATE POLICY "Entry owners can unshare their entries"
  ON public.shared_entries FOR DELETE
  USING (
    EXISTS (SELECT 1 FROM public.gratitude_entries WHERE id = entry_id AND user_id = auth.uid())
  );

-- =============================================
-- INDEXES
-- =============================================
CREATE INDEX idx_gratitude_entries_user_id ON public.gratitude_entries(user_id);
CREATE INDEX idx_gratitude_entries_date ON public.gratitude_entries(date);
CREATE INDEX idx_gratitude_entries_is_prayer ON public.gratitude_entries(is_prayer_request);
CREATE INDEX idx_group_members_user_id ON public.group_members(user_id);
CREATE INDEX idx_group_members_group_id ON public.group_members(group_id);
CREATE INDEX idx_shared_entries_entry_id ON public.shared_entries(entry_id);
CREATE INDEX idx_shared_entries_group_id ON public.shared_entries(group_id);