import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface Group {
  id: string;
  owner_id: string;
  name: string;
  description: string | null;
  settings?: Record<string, any> | null;
  group_invite_token?: string;
  group_metadata?: Record<string, any> | null;
  invite_code: string;
  created_at: string;
  memberCount?: number;
  memberList?: GroupMember[];
  isOwner?: boolean;
}

export interface GroupMember {
  id: string;
  user_id: string;
  role: 'owner' | 'moderator' | 'member';
  status?: 'ACTIVE_MEMBER' | 'PENDING_APPROVAL' | 'BANNED';
  can_approve_members?: boolean;
  joined_at: string;
  display_name?: string;
  email?: string;
}

export interface GroupJoinRequest {
  id: string;
  group_id: string;
  requester_user_id: string;
  requested_via: string;
  note?: string | null;
  status: 'PENDING_APPROVAL' | 'APPROVED' | 'DECLINED' | 'EXPIRED' | 'BANNED';
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  review_reason?: string | null;
  created_at: string;
  updated_at: string;
  requester_name?: string;
}

type RpcJoinResult = {
  ok: boolean;
  code: string;
  message: string;
  group_id?: string;
  request_id?: string;
};

type JoinRequestResult = {
  ok: boolean;
  code?: string;
  message?: string;
  group_id?: string;
  request_id?: string;
  alreadyPending?: boolean;
};

export function useGroups() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);

  const mapGroups = useCallback((rows: any[]) => {
    const mapped = (rows || []).map((g: any) => ({
      id: g.id,
      owner_id: g.owner_id,
      name: g.name,
      description: g.description,
      settings: g.settings || null,
      group_invite_token: g.group_invite_token,
      group_metadata: g.group_metadata || null,
      invite_code: g.invite_code,
      created_at: g.created_at,
      memberCount: Array.isArray(g.group_members) ? g.group_members.length : undefined,
      memberList: (g.group_members || []).map((m: any) => ({
        id: m.id,
        user_id: m.user_id,
        role: m.role,
        status: m.status,
        can_approve_members: m.can_approve_members,
        joined_at: m.joined_at,
        display_name: 'Unknown',
      })),
      isOwner: g.owner_id === user?.id,
    })) as Group[];

    return mapped;
  }, [user?.id]);

  const hydrateMemberNames = useCallback(async (groupsList: Group[]) => {
    const userIds = Array.from(new Set(
      groupsList
        .flatMap((g) => g.memberList || [])
        .map((m) => m.user_id)
        .filter(Boolean)
    ));

    if (userIds.length === 0) return groupsList;

    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, display_name')
      .in('id', userIds);

    const profileMap = Object.fromEntries((profiles || []).map((p: any) => [p.id, p.display_name || 'Unknown']));

    return groupsList.map((g) => ({
      ...g,
      memberList: (g.memberList || []).map((m) => ({
        ...m,
        display_name: profileMap[m.user_id] || m.display_name || 'Unknown',
      })),
    }));
  }, []);

  const fetchGroups = useCallback(async () => {
    if (!user) return;

    setLoading(true);
    const { data, error } = await supabase
      .from('groups')
      .select(`
        *,
        group_members(
          id,
          user_id,
          role,
          status,
          can_approve_members,
          joined_at
        )
      `);

    if (error) {
      // Backward-compatible fallback for instances where new migration columns are not yet applied.
      const { data: fallbackData, error: fallbackError } = await supabase
        .from('groups')
        .select(`
          id,
          owner_id,
          name,
          description,
          invite_code,
          created_at,
          group_members(
            id,
            user_id,
            role,
            joined_at
          )
        `);

      if (fallbackError) {
        // Final fallback: load only base group records (no joins), so the page remains usable.
        const { data: basicData, error: basicError } = await supabase
          .from('groups')
          .select('id, owner_id, name, description, invite_code, created_at');

        if (basicError) {
          console.error('Error fetching groups:', error, fallbackError, basicError);
          toast({
            title: 'Could not load groups',
            description: 'Group query failed in this environment. Apply latest DB migrations and confirm RLS policies.',
            variant: 'destructive',
          });
          setGroups([]);
          setLoading(false);
          return;
        }

        const mappedBasic = mapGroups(basicData || []);
        const hydratedBasic = await hydrateMemberNames(mappedBasic);
        setGroups(hydratedBasic);
        setLoading(false);
        return;
      }

      const mappedFallback = mapGroups(fallbackData || []);
      const hydratedFallback = await hydrateMemberNames(mappedFallback);
      setGroups(hydratedFallback);
      setLoading(false);
      return;
    }

    const mapped = mapGroups(data || []);
    const hydrated = await hydrateMemberNames(mapped);
    setGroups(hydrated);
    setLoading(false);
  }, [hydrateMemberNames, mapGroups, toast, user]);

  useEffect(() => {
    fetchGroups();
  }, [fetchGroups]);

  const createGroup = useCallback(async (name: string, description?: string) => {
    if (!user) return null;

    const { data, error } = await supabase
      .from('groups')
      .insert({
        owner_id: user.id,
        name,
        description,
      })
      .select()
      .single();

    if (error) {
      toast({
        title: 'Error creating group',
        description: error.message,
        variant: 'destructive',
      });
      return null;
    }

    toast({
      title: 'Group created! ✨',
      description: `${name} is ready. Share the invite code with family.`,
    });

    fetchGroups();
    return data;
  }, [user, toast, fetchGroups]);

  const updateGroup = useCallback(async (groupId: string, updates: { name?: string; description?: string; settings?: Record<string, any> | null }) => {
    if (!user) return false;

    const payload: Record<string, any> = {};
    if (typeof updates.name === 'string') payload.name = updates.name;
    if (typeof updates.description === 'string') payload.description = updates.description;
    if (updates.settings !== undefined) payload.settings = updates.settings;

    const { error } = await supabase
      .from('groups')
      .update(payload as any)
      .eq('id', groupId);

    if (error) {
      toast({
        title: 'Could not update group',
        description: error.message,
        variant: 'destructive',
      });
      return false;
    }

    toast({ title: 'Group updated' });
    fetchGroups();
    return true;
  }, [fetchGroups, toast, user]);

  const joinGroup = useCallback(async (inviteCode: string) => {
    if (!user) return false;

    const { data, error } = await (supabase.rpc as any)('submit_group_join_request_by_code', {
      p_invite_code: inviteCode.trim(),
      p_requested_via: 'CODE',
      p_note: null,
    });

    if (error) {
      const rpcErrorMessage = (error.message || '').toLowerCase();
      const duplicatePendingConstraint =
        rpcErrorMessage.includes('group_join_requests_unique_pending') ||
        (rpcErrorMessage.includes('duplicate key value violates unique constraint') &&
          rpcErrorMessage.includes('group_join_requests'));

      if (duplicatePendingConstraint) {
        toast({
          title: 'Request already pending',
          description: 'Your request is already pending approval.',
        });
        fetchGroups();
        return true;
      }

      // Backward-compatible join path if approval workflow RPC is not yet deployed.
      const { data: groupData, error: groupError } = await supabase
        .rpc('get_group_by_invite_code', { p_invite_code: inviteCode.trim() })
        .single();

      if (!groupError && groupData) {
        const { data: existingMember } = await supabase
          .from('group_members')
          .select('id')
          .eq('group_id', (groupData as any).id)
          .eq('user_id', user.id)
          .single();

        if (existingMember) {
          toast({
            title: 'Already a member',
            description: `You're already in ${(groupData as any).name}.`,
          });
          return false;
        }

        const { error: joinError } = await supabase
          .from('group_members')
          .insert({ group_id: (groupData as any).id, user_id: user.id, role: 'member' } as any);

        if (!joinError) {
          toast({
            title: 'Joined group! 🎉',
            description: `Welcome to ${(groupData as any).name}.`,
          });
          fetchGroups();
          return true;
        }
      }

      toast({
        title: 'Could not send request',
        description: error.message,
        variant: 'destructive',
      });
      return false;
    }

    const result = data as RpcJoinResult;
    const code = (result?.code || '').toUpperCase();
    const message = result?.message || '';
    const isAlreadyPending =
      code.includes('ALREADY') && code.includes('PENDING') ||
      message.toLowerCase().includes('already pending approval');

    if (!result?.ok && !isAlreadyPending) {
      toast({
        title: code === 'BANNED_USER' ? 'Join blocked' : 'Join request failed',
        description: message || 'Unable to submit join request.',
        variant: 'destructive',
      });
      return false;
    }

    if (isAlreadyPending) {
      toast({
        title: 'Request already pending',
        description: message || 'Your request is already pending approval.',
      });
      fetchGroups();
      return true;
    }

    toast({
      title: 'Request sent',
      description: result?.message || 'Your request is pending approval.',
    });

    fetchGroups();
    return true;
  }, [user, toast, fetchGroups]);

  const requestToJoinByToken = useCallback(async (inviteToken: string): Promise<JoinRequestResult> => {
    if (!user) {
      return {
        ok: false,
        code: 'NOT_AUTHENTICATED',
        message: 'You must be signed in to request joining a group.',
      };
    }

    const { data, error } = await (supabase.rpc as any)('submit_group_join_request', {
      p_group_invite_token: inviteToken.trim(),
      p_requested_via: 'LINK',
      p_note: null,
    });

    if (error) {
      const rpcErrorMessage = (error.message || '').toLowerCase();
      const duplicatePendingConstraint =
        rpcErrorMessage.includes('group_join_requests_unique_pending') ||
        (rpcErrorMessage.includes('duplicate key value violates unique constraint') &&
          rpcErrorMessage.includes('group_join_requests'));

      if (duplicatePendingConstraint) {
        toast({
          title: 'Request already pending',
          description: 'Your request is already pending approval.',
        });
        fetchGroups();
        return {
          ok: true,
          code: 'REQUEST_PENDING',
          message: 'Your request is already pending approval.',
          alreadyPending: true,
        };
      }

      toast({
        title: 'Could not send request',
        description: error.message,
        variant: 'destructive',
      });
      return {
        ok: false,
        code: 'RPC_ERROR',
        message: error.message,
      };
    }

    const result = data as RpcJoinResult;
    const code = (result?.code || '').toUpperCase();
    const message = result?.message || '';
    const isAlreadyPending =
      code.includes('ALREADY') && code.includes('PENDING') ||
      message.toLowerCase().includes('already pending approval');

    if (!result?.ok && !isAlreadyPending) {
      toast({
        title: code === 'BANNED_USER' ? 'Join blocked' : 'Join request failed',
        description: message || 'Unable to submit join request.',
        variant: 'destructive',
      });
      return {
        ok: false,
        code,
        message,
        group_id: result?.group_id,
        request_id: result?.request_id,
      };
    }

    if (isAlreadyPending) {
      toast({
        title: 'Request already pending',
        description: message || 'Your request is already pending approval.',
      });
      fetchGroups();
      return {
        ok: true,
        code,
        message,
        group_id: result?.group_id,
        request_id: result?.request_id,
        alreadyPending: true,
      };
    }

    toast({
      title: 'Request sent',
      description: message || 'Your request is pending approval.',
    });

    fetchGroups();
    return {
      ok: true,
      code,
      message,
      group_id: result?.group_id,
      request_id: result?.request_id,
    };
  }, [user, toast, fetchGroups]);

  const getGroupPreviewByInviteToken = useCallback(async (inviteToken: string) => {
    const token = inviteToken.trim();
    if (!token) return null;

    const { data: group, error } = await supabase
      .from('groups')
      .select('id, name, description, owner_id')
      .eq('group_invite_token', token)
      .single();

    if (error || !group) {
      return null;
    }

    let ownerName: string | null = null;
    const { data: ownerProfile } = await supabase
      .from('profiles')
      .select('display_name')
      .eq('id', (group as any).owner_id)
      .maybeSingle();

    ownerName = ownerProfile?.display_name || null;

    return {
      id: (group as any).id as string,
      name: (group as any).name as string,
      description: ((group as any).description || null) as string | null,
      ownerName,
    };
  }, []);

  const leaveGroup = useCallback(async (groupId: string) => {
    if (!user) return false;

    const group = groups.find(g => g.id === groupId);
    if (group?.isOwner) {
      toast({
        title: 'Cannot leave',
        description: 'Owners cannot leave their own groups. Delete the group instead.',
        variant: 'destructive',
      });
      return false;
    }

    const { error } = await supabase
      .from('group_members')
      .delete()
      .eq('group_id', groupId)
      .eq('user_id', user.id);

    if (error) {
      toast({
        title: 'Error leaving group',
        description: error.message,
        variant: 'destructive',
      });
      return false;
    }

    toast({
      title: 'Left group',
      description: "You've left the group.",
    });

    fetchGroups();
    return true;
  }, [user, groups, toast, fetchGroups]);

  const deleteGroup = useCallback(async (groupId: string) => {
    if (!user) return false;

    const { error } = await supabase
      .from('groups')
      .delete()
      .eq('id', groupId)
      .eq('owner_id', user.id);

    if (error) {
      toast({
        title: 'Error deleting group',
        description: error.message,
        variant: 'destructive',
      });
      return false;
    }

    toast({
      title: 'Group deleted',
      description: 'The group has been removed.',
    });

    fetchGroups();
    return true;
  }, [user, toast, fetchGroups]);

  const getGroupMembers = useCallback(async (groupId: string): Promise<GroupMember[]> => {
    const { data, error } = await supabase
      .from('group_members')
      .select(`
        id,
        user_id,
        role,
        status,
        can_approve_members,
        joined_at
      `)
      .eq('group_id', groupId);

    if (error) {
      const { data: fallbackData, error: fallbackError } = await supabase
        .from('group_members')
        .select(`
          id,
          user_id,
          role,
          joined_at
        `)
        .eq('group_id', groupId);

      if (fallbackError) {
        console.error('Error fetching members:', error, fallbackError);
        toast({
          title: 'Could not load members',
          description: 'Member list is unavailable in this environment. Apply latest group migrations and verify RLS policies.',
          variant: 'destructive',
        });
        return [];
      }

      const fallbackMembers = (fallbackData || []).map((m: any) => ({
        id: m.id,
        user_id: m.user_id,
        role: m.role,
        joined_at: m.joined_at,
        display_name: 'Unknown',
      }));

      const userIds = Array.from(new Set(fallbackMembers.map((m) => m.user_id).filter(Boolean)));
      if (userIds.length === 0) return fallbackMembers;

      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, display_name')
        .in('id', userIds);

      const profileMap = Object.fromEntries((profiles || []).map((p: any) => [p.id, p.display_name || 'Unknown']));
      return fallbackMembers.map((m) => ({ ...m, display_name: profileMap[m.user_id] || m.display_name }));
    }

    const members = (data || []).map((m: any) => ({
      id: m.id,
      user_id: m.user_id,
      role: m.role,
      status: m.status,
      can_approve_members: m.can_approve_members,
      joined_at: m.joined_at,
      display_name: 'Unknown',
    }));

    const userIds = Array.from(new Set(members.map((m) => m.user_id).filter(Boolean)));
    if (userIds.length === 0) return members;

    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, display_name')
      .in('id', userIds);

    const profileMap = Object.fromEntries((profiles || []).map((p: any) => [p.id, p.display_name || 'Unknown']));
    return members.map((m) => ({ ...m, display_name: profileMap[m.user_id] || m.display_name }));
  }, [toast]);

  const removeMember = useCallback(async (groupId: string, memberUserId: string) => {
    if (!user) return false;

    const { error } = await supabase
      .from('group_members')
      .delete()
      .eq('group_id', groupId)
      .eq('user_id', memberUserId);

    if (error) {
      toast({
        title: 'Could not remove member',
        description: error.message,
        variant: 'destructive',
      });
      return false;
    }

    return true;
  }, [toast, user]);

  const updateMemberRole = useCallback(async (groupId: string, memberUserId: string, role: GroupMember['role']) => {
    if (!user) return false;

    const { error } = await supabase
      .from('group_members')
      .update({ role, can_approve_members: role === 'moderator' || role === 'owner' } as any)
      .eq('group_id', groupId)
      .eq('user_id', memberUserId);

    if (error) {
      const { error: fallbackError } = await supabase
        .from('group_members')
        .update({ role } as any)
        .eq('group_id', groupId)
        .eq('user_id', memberUserId);

      if (!fallbackError) {
        return true;
      }

      toast({
        title: 'Could not update role',
        description: fallbackError.message,
        variant: 'destructive',
      });
      return false;
    }

    return true;
  }, [toast, user]);

  const fetchPendingJoinRequests = useCallback(async (groupId: string): Promise<GroupJoinRequest[]> => {
    const { data, error } = await supabase
      .from('group_join_requests' as any)
      .select('*')
      .eq('group_id', groupId)
      .eq('status', 'PENDING_APPROVAL')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching join requests:', error);
      return [];
    }

    const requests = (data || []) as any[];
    const requesterIds = Array.from(new Set(requests.map((r) => r.requester_user_id).filter(Boolean)));
    const requestIds = Array.from(new Set(requests.map((r) => r.id).filter(Boolean)));

    let profileMap: Record<string, string> = {};
    if (requesterIds.length > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, display_name')
        .in('id', requesterIds as string[]);

      profileMap = Object.fromEntries((profiles || []).map((p: any) => [p.id, p.display_name || 'Unknown']));
    }

    let notificationNameByRequestId: Record<string, string> = {};
    if (user?.id && requestIds.length > 0) {
      const { data: notifications } = await supabase
        .from('notifications' as any)
        .select('target_id, message, type, target_user_id')
        .eq('type', 'group_join_request')
        .eq('target_user_id', user.id)
        .in('target_id', requestIds as string[]);

      notificationNameByRequestId = Object.fromEntries(
        (notifications || [])
          .map((n: any) => {
            const message = String(n.message || '');
            const match = message.match(/^(.*?)\s+requested to join\s+/i);
            const parsedName = match?.[1]?.trim();
            return parsedName ? [String(n.target_id), parsedName] : null;
          })
          .filter(Boolean) as [string, string][]
      );
    }

    return requests.map((r) => {
      const requestAny = r as any;
      const fallbackName =
        notificationNameByRequestId[String(requestAny.id)] ||
        requestAny.requester_name ||
        requestAny.requester_display_name ||
        requestAny.requester_email ||
        null;

      return {
        ...r,
        requester_name: profileMap[r.requester_user_id] || fallbackName || 'Unknown',
      };
    });
  }, [user?.id]);

  const reviewJoinRequest = useCallback(async (requestId: string, action: 'APPROVE' | 'DECLINE', reason?: string) => {
    const { data, error } = await (supabase.rpc as any)('review_group_join_request', {
      p_request_id: requestId,
      p_action: action,
      p_reason: reason || null,
    });

    if (error) {
      toast({
        title: 'Review failed',
        description: error.message,
        variant: 'destructive',
      });
      return false;
    }

    const result = data as RpcJoinResult;
    if (!result?.ok) {
      toast({
        title: 'Review failed',
        description: result?.message || 'Could not review request.',
        variant: 'destructive',
      });
      return false;
    }

    toast({ title: action === 'APPROVE' ? 'Request approved' : 'Request declined' });
    fetchGroups();
    return true;
  }, [fetchGroups, toast]);

  return {
    groups,
    loading,
    createGroup,
    updateGroup,
    joinGroup,
    requestToJoinByToken,
    getGroupPreviewByInviteToken,
    leaveGroup,
    deleteGroup,
    getGroupMembers,
    removeMember,
    updateMemberRole,
    fetchPendingJoinRequests,
    reviewJoinRequest,
    refetch: fetchGroups,
  };
}
