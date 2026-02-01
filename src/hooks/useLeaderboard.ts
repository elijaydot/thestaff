import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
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
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [leaderboard, setLeaderboard] = useState<LeaderboardMember[]>([]);

  const fetchLeaderboard = useCallback(async (groupId: string) => {
    setLoading(true);
    
    try {
      // Fetch group members with profiles
      const { data: members, error: membersError } = await supabase
        .from('group_members')
        .select('user_id, profiles(display_name, avatar_url)')
        .eq('group_id', groupId);

      if (membersError) throw membersError;

      if (!members || members.length === 0) {
        setLeaderboard([]);
        return [];
      }

      const memberIds = members.map(m => m.user_id);

      // Fetch entries for these members to calculate stats client-side
      // This avoids the "ambiguous column" error in the get_group_leaderboard RPC
      const { data: entries, error: entriesError } = await supabase
        .from('gratitude_entries')
        .select('user_id, created_at')
        .in('user_id', memberIds);

      if (entriesError) throw entriesError;

      const mappedData: LeaderboardMember[] = members.map((m: any) => {
        const userEntries = entries?.filter(e => e.user_id === m.user_id) || [];
        
        return {
          user_id: m.user_id,
          display_name: m.profiles?.display_name || 'Anonymous',
          avatar_url: m.profiles?.avatar_url,
          total_entries: userEntries.length,
          current_streak: 0, // Streak calculation omitted for simplicity
          entries_this_week: userEntries.filter(e => isThisWeek(new Date(e.created_at))).length,
          entries_this_month: userEntries.filter(e => isThisMonth(new Date(e.created_at))).length,
        };
      });

      // Sort by total entries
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
  }, [toast]);

  return {
    leaderboard,
    loading,
    fetchLeaderboard,
  };
}
