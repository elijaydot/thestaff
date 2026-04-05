import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { GRATITUDE_CHALLENGES } from '@/data/challenges';
import { sendChallengeEmailNotification } from '@/lib/challengeEmailNotify';

export interface ChallengeRoom {
  id: string;
  challengeId: string;
  name: string;
  description: string | null;
  inviteCode: string | null;
  isPublic: boolean;
  maxMembers: number;
  ownerId: string;
  ownerName?: string;
  memberCount: number;
  startedAt: string;
  createdAt: string;
  isMember: boolean;
  isOwner: boolean;
}

export interface RoomLeaderboardEntry {
  userId: string;
  displayName: string | null;
  avatarUrl: string | null;
  completedDays: number;
  isCompleted: boolean;
  lastCompletedDate: string | null;
}

export function useChallengeRooms() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [myRooms, setMyRooms] = useState<ChallengeRoom[]>([]);
  const [exploreRooms, setExploreRooms] = useState<ChallengeRoom[]>([]);
  const [loading, setLoading] = useState(true);

  const mapRoom = useCallback((r: any, memberships: Set<string>): ChallengeRoom => ({
    id: r.id,
    challengeId: r.challenge_id,
    name: r.name,
    description: r.description,
    inviteCode: r.invite_code,
    isPublic: r.is_public,
    maxMembers: r.max_members || 50,
    ownerId: r.owner_id,
    ownerName: r.owner_profile?.display_name || undefined,
    memberCount: r.member_count?.[0]?.count || 0,
    startedAt: r.started_at,
    createdAt: r.created_at,
    isMember: memberships.has(r.id),
    isOwner: r.owner_id === user?.id,
  }), [user]);

  const fetchRooms = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    // Get user's memberships
    const { data: membershipsData } = await supabase
      .from('challenge_room_members')
      .select('room_id')
      .eq('user_id', user.id);

    const membershipSet = new Set((membershipsData || []).map(m => (m as any).room_id as string));

    // Fetch all visible rooms with member counts
    const { data: rooms, error } = await supabase
      .from('challenge_rooms')
      .select('*, member_count:challenge_room_members(count)')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching rooms:', error);
      setLoading(false);
      return;
    }

    // Get owner profiles for display names
    const ownerIds = [...new Set((rooms || []).map(r => r.owner_id))];
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, display_name')
      .in('id', ownerIds);

    const profileMap = new Map((profiles || []).map(p => [p.id, p.display_name]));

    const allRooms: ChallengeRoom[] = (rooms || []).map(r => ({
      id: r.id,
      challengeId: r.challenge_id,
      name: r.name,
      description: r.description,
      inviteCode: r.invite_code,
      isPublic: r.is_public,
      maxMembers: r.max_members || 50,
      ownerId: r.owner_id,
      ownerName: profileMap.get(r.owner_id) || undefined,
      memberCount: (r as any).member_count?.[0]?.count || 0,
      startedAt: r.started_at,
      createdAt: r.created_at,
      isMember: membershipSet.has(r.id),
      isOwner: r.owner_id === user.id,
    }));

    setMyRooms(allRooms.filter(r => r.isMember));
    setExploreRooms(allRooms.filter(r => !r.isMember && r.isPublic));
    setLoading(false);
  }, [user]);

  useEffect(() => {
    if (user) fetchRooms();
    else setLoading(false);
  }, [user, fetchRooms]);

  const createRoom = useCallback(async (data: {
    challengeId: string;
    name: string;
    description?: string;
    isPublic?: boolean;
  }) => {
    if (!user) return null;

    const { data: room, error } = await supabase
      .from('challenge_rooms')
      .insert({
        challenge_id: data.challengeId,
        name: data.name,
        description: data.description || null,
        is_public: data.isPublic ?? true,
        owner_id: user.id,
      } as any)
      .select()
      .single();

    if (error) {
      toast({ title: 'Error creating group challenge', description: error.message, variant: 'destructive' });
      return null;
    }

    // Also start the user_challenge linked to this room
    await supabase
      .from('user_challenges')
      .insert({
        user_id: user.id,
        challenge_id: data.challengeId,
        room_id: (room as any).id,
      } as any);

    toast({ title: 'Group challenge created! 🎉' });
    await fetchRooms();
    return room;
  }, [user, toast, fetchRooms]);

  const joinRoom = useCallback(async (roomId: string, challengeId: string) => {
    if (!user) return false;

    const { error: memberError } = await supabase
      .from('challenge_room_members')
      .insert({ room_id: roomId, user_id: user.id } as any);

    if (memberError) {
      if (memberError.code === '23505') {
        toast({ title: 'Already a member!' });
        return true;
      }
      toast({ title: 'Error joining', description: memberError.message, variant: 'destructive' });
      return false;
    }

    // Start user_challenge linked to room
    await supabase
      .from('user_challenges')
      .insert({
        user_id: user.id,
        challenge_id: challengeId,
        room_id: roomId,
      } as any);

    toast({ title: 'Joined challenge! 🙌' });
    await fetchRooms();

    // Fire-and-forget email notification
    const profile = await supabase.from('profiles').select('display_name').eq('id', user.id).single();
    const challengeData = GRATITUDE_CHALLENGES.find(c => c.id === challengeId);
    sendChallengeEmailNotification({
      roomId: roomId,
      eventType: 'member_joined',
      actorName: profile.data?.display_name || undefined,
      challengeTitle: challengeData?.title,
    });

    return true;
  }, [user, toast, fetchRooms]);

  const leaveRoom = useCallback(async (roomId: string) => {
    if (!user) return;

    await supabase
      .from('challenge_room_members')
      .delete()
      .eq('room_id', roomId)
      .eq('user_id', user.id);

    toast({ title: 'Left the challenge group' });
    await fetchRooms();
  }, [user, toast, fetchRooms]);

  const deleteRoom = useCallback(async (roomId: string) => {
    if (!user) return;

    const { error } = await supabase
      .from('challenge_rooms')
      .delete()
      .eq('id', roomId);

    if (error) {
      toast({ title: 'Error deleting', description: error.message, variant: 'destructive' });
      return;
    }

    toast({ title: 'Challenge group deleted' });
    await fetchRooms();
  }, [user, toast, fetchRooms]);

  const getLeaderboard = useCallback(async (roomId: string): Promise<RoomLeaderboardEntry[]> => {
    const { data, error } = await supabase.rpc('get_challenge_room_leaderboard', {
      p_room_id: roomId,
    });

    if (error) {
      console.error('Leaderboard error:', error);
      return [];
    }

    return (data || []).map((d: any) => ({
      userId: d.user_id,
      displayName: d.display_name,
      avatarUrl: d.avatar_url,
      completedDays: d.completed_days,
      isCompleted: d.is_completed,
      lastCompletedDate: d.last_completed_date,
    }));
  }, []);

  const joinByInviteCode = useCallback(async (code: string) => {
    // First look up the room to get challenge_id
    const { data: lookupData, error: lookupError } = await supabase.rpc('get_challenge_room_by_invite_code', {
      p_invite_code: code,
    });

    if (lookupError || !lookupData || (lookupData as any[]).length === 0) {
      toast({ title: 'Invalid invite code', variant: 'destructive' });
      return false;
    }

    const room = (lookupData as any[])[0];

    // Use the secure RPC to join (handles private rooms server-side)
    const { error } = await supabase.rpc('join_challenge_room_by_invite' as any, {
      p_invite_code: code,
      p_challenge_id: room.challenge_id,
    });

    if (error) {
      toast({ title: 'Error joining', description: error.message, variant: 'destructive' });
      return false;
    }

    toast({ title: 'Joined challenge! 🙌' });
    await fetchRooms();

    // Fire-and-forget email notification
    const profile = await supabase.from('profiles').select('display_name').eq('id', user!.id).single();
    const challengeData = GRATITUDE_CHALLENGES.find(c => c.id === room.challenge_id);
    sendChallengeEmailNotification({
      roomId: room.id,
      eventType: 'member_joined',
      actorName: profile.data?.display_name || undefined,
      challengeTitle: challengeData?.title,
    });

    return true;
  }, [user, toast, fetchRooms]);

  return {
    myRooms,
    exploreRooms,
    loading,
    createRoom,
    joinRoom,
    leaveRoom,
    deleteRoom,
    getLeaderboard,
    joinByInviteCode,
    refetch: fetchRooms,
  };
}
