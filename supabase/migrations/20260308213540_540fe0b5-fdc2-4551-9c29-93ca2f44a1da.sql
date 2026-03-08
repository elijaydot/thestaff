
-- Notifications table for challenge group events
CREATE TABLE public.challenge_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  room_id uuid REFERENCES public.challenge_rooms(id) ON DELETE CASCADE NOT NULL,
  type text NOT NULL CHECK (type IN ('member_joined', 'day_completed')),
  actor_id uuid NOT NULL,
  actor_name text,
  message text NOT NULL,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.challenge_notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own notifications"
  ON public.challenge_notifications FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can update their own notifications"
  ON public.challenge_notifications FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can delete their own notifications"
  ON public.challenge_notifications FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- System can insert notifications (via trigger with SECURITY DEFINER)
CREATE POLICY "System can insert notifications"
  ON public.challenge_notifications FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Index for fast lookups
CREATE INDEX idx_challenge_notifications_user_unread 
  ON public.challenge_notifications(user_id, is_read) 
  WHERE is_read = false;

-- Function: notify room members when someone joins
CREATE OR REPLACE FUNCTION public.notify_challenge_room_join()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_room_name text;
  v_actor_name text;
  v_member record;
BEGIN
  -- Get room name
  SELECT name INTO v_room_name FROM challenge_rooms WHERE id = NEW.room_id;
  
  -- Get joiner's name
  SELECT display_name INTO v_actor_name FROM profiles WHERE id = NEW.user_id;
  
  -- Notify all existing members except the joiner
  FOR v_member IN
    SELECT user_id FROM challenge_room_members 
    WHERE room_id = NEW.room_id AND user_id != NEW.user_id
  LOOP
    INSERT INTO challenge_notifications (user_id, room_id, type, actor_id, actor_name, message)
    VALUES (
      v_member.user_id,
      NEW.room_id,
      'member_joined',
      NEW.user_id,
      COALESCE(v_actor_name, 'Someone'),
      COALESCE(v_actor_name, 'Someone') || ' joined "' || v_room_name || '"'
    );
  END LOOP;
  
  RETURN NEW;
END;
$$;

-- Function: notify room members when someone completes a day
CREATE OR REPLACE FUNCTION public.notify_challenge_day_completed()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_room_name text;
  v_actor_name text;
  v_member record;
BEGIN
  -- Only fire if completed_days actually increased and there's a room_id
  IF NEW.room_id IS NULL OR OLD.completed_days >= NEW.completed_days THEN
    RETURN NEW;
  END IF;
  
  -- Get room name
  SELECT name INTO v_room_name FROM challenge_rooms WHERE id = NEW.room_id;
  
  -- Get completer's name
  SELECT display_name INTO v_actor_name FROM profiles WHERE id = NEW.user_id;
  
  -- Notify all room members except the completer
  FOR v_member IN
    SELECT user_id FROM challenge_room_members 
    WHERE room_id = NEW.room_id AND user_id != NEW.user_id
  LOOP
    INSERT INTO challenge_notifications (user_id, room_id, type, actor_id, actor_name, message)
    VALUES (
      v_member.user_id,
      NEW.room_id,
      'day_completed',
      NEW.user_id,
      COALESCE(v_actor_name, 'Someone'),
      COALESCE(v_actor_name, 'Someone') || ' completed day ' || NEW.completed_days || ' in "' || v_room_name || '"'
    );
  END LOOP;
  
  RETURN NEW;
END;
$$;

-- Triggers
CREATE TRIGGER on_challenge_room_member_joined
  AFTER INSERT ON public.challenge_room_members
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_challenge_room_join();

CREATE TRIGGER on_challenge_day_completed
  AFTER UPDATE ON public.user_challenges
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_challenge_day_completed();

-- Enable realtime for notifications
ALTER PUBLICATION supabase_realtime ADD TABLE public.challenge_notifications;
