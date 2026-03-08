
-- Challenge rooms: when someone hosts a group challenge from a template
CREATE TABLE public.challenge_rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id text NOT NULL,
  owner_id uuid NOT NULL,
  name text NOT NULL,
  description text,
  invite_code text DEFAULT (gen_random_uuid())::text,
  is_public boolean NOT NULL DEFAULT true,
  max_members integer DEFAULT 50,
  started_at timestamp with time zone NOT NULL DEFAULT now(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Challenge room members
CREATE TABLE public.challenge_room_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.challenge_rooms(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  joined_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(room_id, user_id)
);

-- Add room_id to user_challenges to optionally link to a room
ALTER TABLE public.user_challenges
  ADD COLUMN room_id uuid REFERENCES public.challenge_rooms(id) ON DELETE SET NULL;

-- Enable RLS
ALTER TABLE public.challenge_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenge_room_members ENABLE ROW LEVEL SECURITY;

-- Helper: check if user is member of a challenge room
CREATE OR REPLACE FUNCTION public.is_challenge_room_member(p_room_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.challenge_room_members
    WHERE room_id = p_room_id AND user_id = auth.uid()
  );
$$;

-- Helper: check if user owns a challenge room
CREATE OR REPLACE FUNCTION public.is_challenge_room_owner(p_room_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.challenge_rooms
    WHERE id = p_room_id AND owner_id = auth.uid()
  );
$$;

-- RLS for challenge_rooms
CREATE POLICY "Anyone can view public rooms"
  ON public.challenge_rooms FOR SELECT
  TO authenticated
  USING (is_public = true OR owner_id = auth.uid() OR is_challenge_room_member(id));

CREATE POLICY "Users can create rooms"
  ON public.challenge_rooms FOR INSERT
  TO authenticated
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Owners can update their rooms"
  ON public.challenge_rooms FOR UPDATE
  TO authenticated
  USING (owner_id = auth.uid());

CREATE POLICY "Owners can delete their rooms"
  ON public.challenge_rooms FOR DELETE
  TO authenticated
  USING (owner_id = auth.uid());

-- RLS for challenge_room_members
CREATE POLICY "Members can view room membership"
  ON public.challenge_room_members FOR SELECT
  TO authenticated
  USING (is_challenge_room_member(room_id) OR is_challenge_room_owner(room_id));

CREATE POLICY "Users can join rooms"
  ON public.challenge_room_members FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can leave rooms"
  ON public.challenge_room_members FOR DELETE
  TO authenticated
  USING (user_id = auth.uid() OR is_challenge_room_owner(room_id));

-- Auto-add owner as member when room is created
CREATE OR REPLACE FUNCTION public.handle_new_challenge_room()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.challenge_room_members (room_id, user_id)
  VALUES (NEW.id, NEW.owner_id);
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_challenge_room_created
  AFTER INSERT ON public.challenge_rooms
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_challenge_room();

-- Leaderboard function for a challenge room
CREATE OR REPLACE FUNCTION public.get_challenge_room_leaderboard(p_room_id uuid)
RETURNS TABLE(
  user_id uuid,
  display_name text,
  avatar_url text,
  completed_days integer,
  is_completed boolean,
  last_completed_date text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_challenge_room_member(p_room_id) THEN
    RAISE EXCEPTION 'Access denied: not a member of this challenge room';
  END IF;

  RETURN QUERY
  SELECT
    p.id as user_id,
    p.display_name,
    p.avatar_url,
    COALESCE(uc.completed_days, 0) as completed_days,
    COALESCE(uc.is_completed, false) as is_completed,
    uc.last_completed_date
  FROM challenge_room_members crm
  JOIN profiles p ON p.id = crm.user_id
  LEFT JOIN user_challenges uc ON uc.user_id = crm.user_id AND uc.room_id = p_room_id
  WHERE crm.room_id = p_room_id
  ORDER BY COALESCE(uc.completed_days, 0) DESC;
END;
$$;

-- Function to get room by invite code
CREATE OR REPLACE FUNCTION public.get_challenge_room_by_invite_code(p_invite_code text)
RETURNS TABLE(id uuid, name text, challenge_id text, owner_display_name text, member_count bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    cr.id,
    cr.name,
    cr.challenge_id,
    p.display_name as owner_display_name,
    (SELECT count(*) FROM challenge_room_members WHERE room_id = cr.id) as member_count
  FROM challenge_rooms cr
  JOIN profiles p ON p.id = cr.owner_id
  WHERE cr.invite_code = lower(trim(p_invite_code))
  LIMIT 1;
$$;

-- Enable realtime for rooms
ALTER PUBLICATION supabase_realtime ADD TABLE public.challenge_rooms;
ALTER PUBLICATION supabase_realtime ADD TABLE public.challenge_room_members;
