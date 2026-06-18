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

function toDayKey(value: string): string {
  return new Date(value).toISOString().slice(0, 10);
}

function computeCurrentStreak(entryDates: string[]): number {
  if (entryDates.length === 0) return 0;

  const uniqueDays = new Set(entryDates.map(toDayKey));
  const today = new Date();
  const cursor = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));

  if (!uniqueDays.has(cursor.toISOString().slice(0, 10))) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
    if (!uniqueDays.has(cursor.toISOString().slice(0, 10))) {
      return 0;
    }
  }

  let streak = 0;
  while (uniqueDays.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  return streak;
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

      // Pull entries once so streak/week/month are always accurate even if RPC returns incomplete values.
      const { data: allEntries, error: allEntriesError } = await supabase
        .from('gratitude_entries')
        .select('user_id, created_at')
        .in('user_id', memberIds);

      if (allEntriesError) throw allEntriesError;

      const entriesByUser = new Map<string, string[]>();
      (allEntries || []).forEach((entry) => {
        const list = entriesByUser.get(entry.user_id) || [];
        list.push(entry.created_at);
        entriesByUser.set(entry.user_id, list);
      });

      // Prefer server-side stats when available.
      const { data: rpcData, error: rpcError } = await supabase.rpc('get_group_leaderboard', {
        p_group_id: groupId,
      });

      if (!rpcError && Array.isArray(rpcData)) {
        const rpcMap = new Map(rpcData.map((member) => [member.user_id, member]));

        const merged: LeaderboardMember[] = memberIds.map((userId) => {
          const profile = profileMap.get(userId);
          const stats = rpcMap.get(userId);
          const userEntries = entriesByUser.get(userId) || [];

          const fallbackWeek = userEntries.filter((createdAt) => isThisWeek(new Date(createdAt))).length;
          const fallbackMonth = userEntries.filter((createdAt) => isThisMonth(new Date(createdAt))).length;
          const fallbackStreak = computeCurrentStreak(userEntries);

          return {
            user_id: userId,
            display_name: stats?.display_name || profile?.display_name || 'Anonymous',
            avatar_url: stats?.avatar_url || profile?.avatar_url || null,
            total_entries: stats?.total_entries ?? userEntries.length,
            current_streak: stats?.current_streak ?? fallbackStreak,
            entries_this_week: stats?.entries_this_week ?? fallbackWeek,
            entries_this_month: stats?.entries_this_month ?? fallbackMonth,
          };
        });

        merged.sort((a, b) => b.total_entries - a.total_entries);
        setLeaderboard(merged);
        return merged;
      }

      const mappedData: LeaderboardMember[] = members.map((m) => {
        const userEntries = entriesByUser.get(m.user_id) || [];
        const profile = profileMap.get(m.user_id);

        return {
          user_id: m.user_id,
          display_name: profile?.display_name || 'Anonymous',
          avatar_url: profile?.avatar_url || null,
          total_entries: userEntries.length,
          current_streak: computeCurrentStreak(userEntries),
          entries_this_week: userEntries.filter((createdAt) => isThisWeek(new Date(createdAt))).length,
          entries_this_month: userEntries.filter((createdAt) => isThisMonth(new Date(createdAt))).length,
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
