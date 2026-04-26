import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { isThisWeek, isThisMonth } from 'date-fns';

export interface LeaderboardMember {
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  total_entries: number;
  current_streak: number;
  entries_this_week: number;
  entries_this_month: number;
}

export function useLeaderboard() {
  const [loading, setLoading] = useState(false);
  const [leaderboard, setLeaderboard] = useState<LeaderboardMember[]>([]);

  const fetchLeaderboard = useCallback(async (groupId: string) => {
    setLoading(true);
    
    try {
      // Build a baseline set of all members so zero-entry users are still shown.
      const { data: members, error: membersError } = await supabase
        .from('group_members')
        .select('user_id')
        .eq('group_id', groupId);

      if (membersError) throw membersError;

      if (!members || members.length === 0) {
        setLeaderboard([]);
        return [];
      }

      const memberIds = members.map((m) => m.user_id);

      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, display_name, avatar_url')
        .in('id', memberIds);

      if (profilesError) throw profilesError;

      const profileMap = new Map((profiles || []).map((p) => [p.id, p]));

      // Prefer server-side stats when available.
      const { data: rpcData, error: rpcError } = await supabase.rpc('get_group_leaderboard', {
        p_group_id: groupId,
      });

      if (!rpcError && Array.isArray(rpcData)) {
        const rpcMap = new Map(rpcData.map((member) => [member.user_id, member]));

        const merged: LeaderboardMember[] = memberIds.map((userId) => {
          const profile = profileMap.get(userId);
          const stats = rpcMap.get(userId);
          return {
            user_id: userId,
            display_name: stats?.display_name || profile?.display_name || 'Anonymous',
            avatar_url: stats?.avatar_url || profile?.avatar_url || null,
            total_entries: stats?.total_entries || 0,
            current_streak: stats?.current_streak || 0,
            entries_this_week: stats?.entries_this_week || 0,
            entries_this_month: stats?.entries_this_month || 0,
          };
        });

        merged.sort((a, b) => b.total_entries - a.total_entries);
        setLeaderboard(merged);
        return merged;
      }

      const { data: entries, error: entriesError } = await supabase
        .from('gratitude_entries')
        .select('user_id, created_at')
        .in('user_id', memberIds);

      if (entriesError) throw entriesError;

      const mappedData: LeaderboardMember[] = members.map((m) => {
        const userEntries = entries?.filter((e) => e.user_id === m.user_id) || [];
        const profile = profileMap.get(m.user_id);

        return {
          user_id: m.user_id,
          display_name: profile?.display_name || 'Anonymous',
          avatar_url: profile?.avatar_url || null,
          total_entries: userEntries.length,
          current_streak: 0,
          entries_this_week: userEntries.filter((e) => isThisWeek(new Date(e.created_at))).length,
          entries_this_month: userEntries.filter((e) => isThisMonth(new Date(e.created_at))).length,
        };
      });

      mappedData.sort((a, b) => b.total_entries - a.total_entries);
      setLeaderboard(mappedData);
      return mappedData;
    } catch (err) {
      console.error('Error fetching leaderboard:', err);
      setLeaderboard([]);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    leaderboard,
    loading,
    fetchLeaderboard,
  };
}
