import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface Group {
  id: string;
  owner_id: string;
  name: string;
  description: string | null;
  invite_code: string;
  created_at: string;
  memberCount?: number;
  isOwner?: boolean;
}

export interface GroupMember {
  id: string;
  user_id: string;
  role: 'owner' | 'member';
  joined_at: string;
  display_name?: string;
  email?: string;
}

export function useGroups() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch user's groups
  const fetchGroups = useCallback(async () => {
    if (!user) return;

    setLoading(true);
    const { data, error } = await supabase
      .from('groups')
      .select(`
        *,
        group_members(count)
      `);

    if (error) {
      console.error('Error fetching groups:', error);
      setLoading(false);
      return;
    }

    const mappedGroups: Group[] = (data || []).map((g: any) => ({
      id: g.id,
      owner_id: g.owner_id,
      name: g.name,
      description: g.description,
      invite_code: g.invite_code,
      created_at: g.created_at,
      memberCount: g.group_members?.[0]?.count || 0,
      isOwner: g.owner_id === user.id,
    }));

    setGroups(mappedGroups);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchGroups();
  }, [fetchGroups]);

  // Create a new group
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
        title: "Error creating group",
        description: error.message,
        variant: "destructive",
      });
      return null;
    }

    toast({
      title: "Group created! ✨",
      description: `${name} is ready. Share the invite code with family.`,
    });

    fetchGroups();
    return data;
  }, [user, toast, fetchGroups]);

  // Join a group via invite code
  const joinGroup = useCallback(async (inviteCode: string) => {
    if (!user) return false;

    // Use the secure function to look up the group by invite code
    const { data: groupData, error: groupError } = await supabase
      .rpc('get_group_by_invite_code', { p_invite_code: inviteCode.trim() })
      .single();

    if (groupError || !groupData) {
      toast({
        title: "Invalid invite code",
        description: "Please check the code and try again.",
        variant: "destructive",
      });
      return false;
    }

    // Check if already a member
    const { data: existingMember } = await supabase
      .from('group_members')
      .select('id')
      .eq('group_id', groupData.id)
      .eq('user_id', user.id)
      .single();

    if (existingMember) {
      toast({
        title: "Already a member",
        description: `You're already in ${groupData.name}.`,
      });
      return false;
    }

    // Join the group
    const { error: joinError } = await supabase
      .from('group_members')
      .insert({
        group_id: groupData.id,
        user_id: user.id,
        role: 'member',
      });

    if (joinError) {
      toast({
        title: "Error joining group",
        description: joinError.message,
        variant: "destructive",
      });
      return false;
    }

    toast({
      title: "Joined group! 🎉",
      description: `Welcome to ${groupData.name}.`,
    });

    fetchGroups();
    return true;
  }, [user, toast, fetchGroups]);

  // Leave a group
  const leaveGroup = useCallback(async (groupId: string) => {
    if (!user) return false;

    const group = groups.find(g => g.id === groupId);
    if (group?.isOwner) {
      toast({
        title: "Cannot leave",
        description: "Owners cannot leave their own groups. Delete the group instead.",
        variant: "destructive",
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
        title: "Error leaving group",
        description: error.message,
        variant: "destructive",
      });
      return false;
    }

    toast({
      title: "Left group",
      description: "You've left the group.",
    });

    fetchGroups();
    return true;
  }, [user, groups, toast, fetchGroups]);

  // Delete a group (owner only)
  const deleteGroup = useCallback(async (groupId: string) => {
    if (!user) return false;

    const { error } = await supabase
      .from('groups')
      .delete()
      .eq('id', groupId)
      .eq('owner_id', user.id);

    if (error) {
      toast({
        title: "Error deleting group",
        description: error.message,
        variant: "destructive",
      });
      return false;
    }

    toast({
      title: "Group deleted",
      description: "The group has been removed.",
    });

    fetchGroups();
    return true;
  }, [user, toast, fetchGroups]);

  // Get group members
  const getGroupMembers = useCallback(async (groupId: string): Promise<GroupMember[]> => {
    const { data, error } = await supabase
      .from('group_members')
      .select(`
        id,
        user_id,
        role,
        joined_at,
        profiles:user_id (display_name)
      `)
      .eq('group_id', groupId);

    if (error) {
      console.error('Error fetching members:', error);
      return [];
    }

    return (data || []).map((m: any) => ({
      id: m.id,
      user_id: m.user_id,
      role: m.role,
      joined_at: m.joined_at,
      display_name: m.profiles?.display_name || 'Unknown',
    }));
  }, []);

  return {
    groups,
    loading,
    createGroup,
    joinGroup,
    leaveGroup,
    deleteGroup,
    getGroupMembers,
    refetch: fetchGroups,
  };
}
