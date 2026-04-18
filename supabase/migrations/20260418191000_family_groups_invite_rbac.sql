-- Family & Groups enhancements: invite token, QR metadata, join approval workflow, RBAC

-- 1) Group-level invite token + metadata for dynamic link/QR persistence
ALTER TABLE public.groups
ADD COLUMN IF NOT EXISTS group_invite_token uuid DEFAULT gen_random_uuid(),
ADD COLUMN IF NOT EXISTS group_metadata jsonb NOT NULL DEFAULT '{}'::jsonb;

UPDATE public.groups
SET group_invite_token = gen_random_uuid()
WHERE group_invite_token IS NULL;

ALTER TABLE public.groups
ALTER COLUMN group_invite_token SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_groups_group_invite_token
ON public.groups(group_invite_token);

-- Backfill invite metadata for existing groups
UPDATE public.groups g
SET group_metadata = COALESCE(g.group_metadata, '{}'::jsonb)
  || jsonb_build_object(
    'invite_link', 'https://thestaffjournal.app/join/' || g.group_invite_token::text,
    'qr_code_data', 'https://thestaffjournal.app/join/' || g.group_invite_token::text
  )
WHERE (g.group_metadata->>'invite_link') IS NULL;

-- Keep metadata invite link aligned when token changes
CREATE OR REPLACE FUNCTION public.sync_group_invite_metadata()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.group_metadata IS NULL THEN
    NEW.group_metadata := '{}'::jsonb;
  END IF;

  NEW.group_metadata := NEW.group_metadata
    || jsonb_build_object(
      'invite_link', 'https://thestaffjournal.app/join/' || NEW.group_invite_token::text,
      'qr_code_data', 'https://thestaffjournal.app/join/' || NEW.group_invite_token::text
    );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_group_invite_metadata ON public.groups;
CREATE TRIGGER trg_sync_group_invite_metadata
BEFORE INSERT OR UPDATE OF group_invite_token, group_metadata ON public.groups
FOR EACH ROW
EXECUTE FUNCTION public.sync_group_invite_metadata();

-- 2) Membership RBAC fields
ALTER TABLE public.group_members
DROP CONSTRAINT IF EXISTS group_members_role_check;

ALTER TABLE public.group_members
ADD CONSTRAINT group_members_role_check
CHECK (lower(role) IN ('owner', 'moderator', 'member'));

ALTER TABLE public.group_members
ADD COLUMN IF NOT EXISTS can_approve_members boolean NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'ACTIVE_MEMBER';

UPDATE public.group_members
SET can_approve_members = true
WHERE lower(role) IN ('owner', 'moderator');

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'group_members_status_check'
      AND conrelid = 'public.group_members'::regclass
  ) THEN
    ALTER TABLE public.group_members
    ADD CONSTRAINT group_members_status_check
    CHECK (status IN ('ACTIVE_MEMBER', 'PENDING_APPROVAL', 'BANNED'));
  END IF;
END $$;

-- 3) Join request table
CREATE TABLE IF NOT EXISTS public.group_join_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  requester_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  requested_via text NOT NULL DEFAULT 'LINK',
  note text,
  status text NOT NULL DEFAULT 'PENDING_APPROVAL',
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  review_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT group_join_requests_status_check CHECK (status IN ('PENDING_APPROVAL', 'APPROVED', 'DECLINED', 'EXPIRED', 'BANNED')),
  CONSTRAINT group_join_requests_unique_pending UNIQUE (group_id, requester_user_id, status)
);

CREATE INDEX IF NOT EXISTS idx_group_join_requests_group_status
ON public.group_join_requests(group_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_group_join_requests_requester
ON public.group_join_requests(requester_user_id, created_at DESC);

DROP TRIGGER IF EXISTS update_group_join_requests_updated_at ON public.group_join_requests;
CREATE TRIGGER update_group_join_requests_updated_at
  BEFORE UPDATE ON public.group_join_requests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.group_join_requests ENABLE ROW LEVEL SECURITY;

-- Only requester sees their own requests; approvers see group requests
CREATE POLICY "Requesters view own join requests"
ON public.group_join_requests
FOR SELECT
TO authenticated
USING (
  requester_user_id = auth.uid()
  OR EXISTS (
    SELECT 1
    FROM public.group_members gm
    WHERE gm.group_id = group_join_requests.group_id
      AND gm.user_id = auth.uid()
      AND gm.status = 'ACTIVE_MEMBER'
      AND (lower(gm.role) IN ('owner', 'moderator') OR gm.can_approve_members = true)
  )
);

CREATE POLICY "Requesters create own join requests"
ON public.group_join_requests
FOR INSERT
TO authenticated
WITH CHECK (requester_user_id = auth.uid());

CREATE POLICY "Approvers update join requests"
ON public.group_join_requests
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.group_members gm
    WHERE gm.group_id = group_join_requests.group_id
      AND gm.user_id = auth.uid()
      AND gm.status = 'ACTIVE_MEMBER'
      AND (lower(gm.role) IN ('owner', 'moderator') OR gm.can_approve_members = true)
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.group_members gm
    WHERE gm.group_id = group_join_requests.group_id
      AND gm.user_id = auth.uid()
      AND gm.status = 'ACTIVE_MEMBER'
      AND (lower(gm.role) IN ('owner', 'moderator') OR gm.can_approve_members = true)
  )
);

-- Moderators can manage basic group info in addition to owners
DROP POLICY IF EXISTS "Group owners can update their groups" ON public.groups;
DROP POLICY IF EXISTS "Owners and moderators can update groups" ON public.groups;

CREATE POLICY "Owners and moderators can update groups"
ON public.groups
FOR UPDATE
TO authenticated
USING (
  owner_id = auth.uid()
  OR EXISTS (
    SELECT 1
    FROM public.group_members gm
    WHERE gm.group_id = groups.id
      AND gm.user_id = auth.uid()
      AND gm.status = 'ACTIVE_MEMBER'
      AND (lower(gm.role) = 'moderator' OR gm.can_approve_members = true)
  )
)
WITH CHECK (
  owner_id = (
    SELECT g.owner_id
    FROM public.groups g
    WHERE g.id = groups.id
  )
);

-- 4) Secure join request submit by invite token
CREATE OR REPLACE FUNCTION public.submit_group_join_request(
  p_group_invite_token text,
  p_requested_via text DEFAULT 'LINK',
  p_note text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_group public.groups%ROWTYPE;
  v_member public.group_members%ROWTYPE;
  v_request_id uuid;
  v_expiry timestamptz;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'code', 'UNAUTHENTICATED', 'message', 'You must be signed in to request access.');
  END IF;

  SELECT * INTO v_group
  FROM public.groups
  WHERE group_invite_token::text = trim(p_group_invite_token)
  LIMIT 1;

  IF v_group.id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'code', 'INVALID_LINK', 'message', 'This invite link is invalid.');
  END IF;

  v_expiry := NULLIF(v_group.group_metadata->>'invite_expires_at', '')::timestamptz;
  IF v_expiry IS NOT NULL AND v_expiry < now() THEN
    RETURN jsonb_build_object('ok', false, 'code', 'EXPIRED_LINK', 'message', 'This invite link has expired.');
  END IF;

  SELECT * INTO v_member
  FROM public.group_members
  WHERE group_id = v_group.id
    AND user_id = auth.uid()
  LIMIT 1;

  IF v_member.id IS NOT NULL THEN
    IF v_member.status = 'BANNED' THEN
      RETURN jsonb_build_object('ok', false, 'code', 'BANNED_USER', 'message', 'You are banned from this group.');
    END IF;
    IF v_member.status = 'ACTIVE_MEMBER' THEN
      RETURN jsonb_build_object('ok', false, 'code', 'ALREADY_MEMBER', 'message', 'You are already a member of this group.', 'group_id', v_group.id);
    END IF;
  END IF;

  -- prevent duplicate pending requests
  IF EXISTS (
    SELECT 1
    FROM public.group_join_requests r
    WHERE r.group_id = v_group.id
      AND r.requester_user_id = auth.uid()
      AND r.status = 'PENDING_APPROVAL'
  ) THEN
    RETURN jsonb_build_object('ok', false, 'code', 'REQUEST_PENDING', 'message', 'Your request is already pending approval.', 'group_id', v_group.id);
  END IF;

  INSERT INTO public.group_join_requests (
    group_id,
    requester_user_id,
    requested_via,
    note,
    status
  ) VALUES (
    v_group.id,
    auth.uid(),
    upper(COALESCE(p_requested_via, 'LINK')),
    p_note,
    'PENDING_APPROVAL'
  )
  RETURNING id INTO v_request_id;

  -- notify owner/moderators
  INSERT INTO public.notifications (title, message, type, target_user_id, sent_by, target_route, target_id)
  SELECT
    'Group Join Request',
    COALESCE((SELECT p.display_name FROM public.profiles p WHERE p.id = auth.uid()), 'A user') || ' requested to join ' || v_group.name,
    'group_join_request',
    gm.user_id,
    auth.uid(),
    '/family?groupId=' || v_group.id::text,
    v_request_id::text
  FROM public.group_members gm
  WHERE gm.group_id = v_group.id
    AND gm.status = 'ACTIVE_MEMBER'
    AND (lower(gm.role) IN ('owner', 'moderator') OR gm.can_approve_members = true);

  RETURN jsonb_build_object(
    'ok', true,
    'code', 'REQUEST_CREATED',
    'message', 'Your request has been sent to the group admin for approval.',
    'group_id', v_group.id,
    'request_id', v_request_id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.submit_group_join_request(text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_group_join_request(text, text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.submit_group_join_request_by_code(
  p_invite_code text,
  p_requested_via text DEFAULT 'CODE',
  p_note text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_group public.groups%ROWTYPE;
BEGIN
  SELECT * INTO v_group
  FROM public.groups
  WHERE invite_code = lower(trim(p_invite_code))
  LIMIT 1;

  IF v_group.id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'code', 'INVALID_CODE', 'message', 'Invite code is invalid.');
  END IF;

  RETURN public.submit_group_join_request(v_group.group_invite_token::text, p_requested_via, p_note);
END;
$$;

REVOKE ALL ON FUNCTION public.submit_group_join_request_by_code(text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_group_join_request_by_code(text, text, text) TO authenticated;

-- 5) Approval/decline action with RBAC
CREATE OR REPLACE FUNCTION public.review_group_join_request(
  p_request_id uuid,
  p_action text,
  p_reason text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_request public.group_join_requests%ROWTYPE;
  v_group public.groups%ROWTYPE;
  v_can_approve boolean := false;
  v_action text := upper(trim(p_action));
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'code', 'UNAUTHENTICATED', 'message', 'You must be signed in.');
  END IF;

  SELECT * INTO v_request
  FROM public.group_join_requests
  WHERE id = p_request_id
  LIMIT 1;

  IF v_request.id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'code', 'REQUEST_NOT_FOUND', 'message', 'Join request not found.');
  END IF;

  IF v_request.status <> 'PENDING_APPROVAL' THEN
    RETURN jsonb_build_object('ok', false, 'code', 'REQUEST_NOT_PENDING', 'message', 'This request has already been reviewed.');
  END IF;

  SELECT * INTO v_group
  FROM public.groups
  WHERE id = v_request.group_id
  LIMIT 1;

  SELECT EXISTS (
    SELECT 1
    FROM public.group_members gm
    WHERE gm.group_id = v_request.group_id
      AND gm.user_id = auth.uid()
      AND gm.status = 'ACTIVE_MEMBER'
      AND (lower(gm.role) IN ('owner', 'moderator') OR gm.can_approve_members = true)
  ) INTO v_can_approve;

  IF NOT v_can_approve THEN
    RETURN jsonb_build_object('ok', false, 'code', 'FORBIDDEN', 'message', 'Only owners or moderators can review requests.');
  END IF;

  IF v_action = 'APPROVE' THEN
    INSERT INTO public.group_members (group_id, user_id, role, can_approve_members, status)
    VALUES (v_request.group_id, v_request.requester_user_id, 'member', false, 'ACTIVE_MEMBER')
    ON CONFLICT (group_id, user_id)
    DO UPDATE SET status = 'ACTIVE_MEMBER', role = COALESCE(public.group_members.role, 'member');

    UPDATE public.group_join_requests
    SET status = 'APPROVED',
        reviewed_by = auth.uid(),
        reviewed_at = now(),
        review_reason = p_reason
    WHERE id = v_request.id;

    INSERT INTO public.notifications (title, message, type, target_user_id, sent_by, target_route, target_id)
    VALUES (
      'Request Approved',
      'Your request to join ' || v_group.name || ' was approved.',
      'group_request_approved',
      v_request.requester_user_id,
      auth.uid(),
      '/family?groupId=' || v_group.id::text,
      v_group.id::text
    );

    RETURN jsonb_build_object('ok', true, 'code', 'APPROVED', 'message', 'Request approved and member activated.');
  ELSIF v_action = 'DECLINE' THEN
    UPDATE public.group_join_requests
    SET status = 'DECLINED',
        reviewed_by = auth.uid(),
        reviewed_at = now(),
        review_reason = p_reason
    WHERE id = v_request.id;

    INSERT INTO public.notifications (title, message, type, target_user_id, sent_by, target_route, target_id)
    VALUES (
      'Request Declined',
      'Your request to join ' || v_group.name || ' was declined.',
      'group_request_declined',
      v_request.requester_user_id,
      auth.uid(),
      '/family',
      v_group.id::text
    );

    RETURN jsonb_build_object('ok', true, 'code', 'DECLINED', 'message', 'Request declined.');
  END IF;

  RETURN jsonb_build_object('ok', false, 'code', 'INVALID_ACTION', 'message', 'Action must be APPROVE or DECLINE.');
END;
$$;

REVOKE ALL ON FUNCTION public.review_group_join_request(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.review_group_join_request(uuid, text, text) TO authenticated;
