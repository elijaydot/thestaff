
-- =============================================
-- FIX 1: Challenge room members INSERT policy
-- Only allow joining public rooms directly. Private rooms must use RPC.
-- =============================================

-- Drop existing INSERT policy
DROP POLICY IF EXISTS "Users can join rooms" ON challenge_room_members;

-- New INSERT policy: only public rooms or room owner
CREATE POLICY "Users can join public rooms"
  ON challenge_room_members FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND (
      EXISTS (SELECT 1 FROM challenge_rooms WHERE id = room_id AND is_public = true)
      OR is_challenge_room_owner(room_id)
    )
  );

-- RPC for joining private rooms via invite code (SECURITY DEFINER bypasses RLS)
CREATE OR REPLACE FUNCTION public.join_challenge_room_by_invite(p_invite_code text, p_challenge_id text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_room_id uuid;
  v_user_id uuid;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- Find room by invite code
  SELECT id INTO v_room_id
  FROM challenge_rooms
  WHERE invite_code = lower(trim(p_invite_code));

  IF v_room_id IS NULL THEN
    RAISE EXCEPTION 'Invalid invite code';
  END IF;

  -- Check if already a member
  IF EXISTS (SELECT 1 FROM challenge_room_members WHERE room_id = v_room_id AND user_id = v_user_id) THEN
    RETURN v_room_id;
  END IF;

  -- Insert member
  INSERT INTO challenge_room_members (room_id, user_id)
  VALUES (v_room_id, v_user_id);

  -- Start user_challenge linked to room
  INSERT INTO user_challenges (user_id, challenge_id, room_id)
  VALUES (v_user_id, p_challenge_id, v_room_id)
  ON CONFLICT DO NOTHING;

  RETURN v_room_id;
END;
$$;

-- =============================================
-- FIX 2: Notifications UPDATE policy
-- Create per-user read tracking for broadcasts
-- =============================================

-- Create table for per-user broadcast read tracking
CREATE TABLE public.notification_reads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  notification_id uuid NOT NULL REFERENCES notifications(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  read_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(notification_id, user_id)
);

ALTER TABLE public.notification_reads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own reads"
  ON notification_reads FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert their own reads"
  ON notification_reads FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete their own reads"
  ON notification_reads FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Now restrict notifications UPDATE to targeted notifications only
DROP POLICY IF EXISTS "Users can mark own notifications as read" ON notifications;

CREATE POLICY "Users can mark own targeted notifications as read"
  ON notifications FOR UPDATE
  TO authenticated
  USING (target_user_id = auth.uid())
  WITH CHECK (target_user_id = auth.uid());
