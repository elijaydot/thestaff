import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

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
      const { data, error } = await supabase.rpc('get_group_leaderboard', {
        p_group_id: groupId,
      });

      if (error) {
        console.error('Error fetching leaderboard:', error);
        toast({
          title: "Error loading leaderboard",
          description: error.message,
          variant: "destructive",
        });
        setLeaderboard([]);
        return [];
      }

      const mappedData: LeaderboardMember[] = (data || []).map((m: any) => ({
        user_id: m.user_id,
        display_name: m.display_name || 'Anonymous',
        avatar_url: m.avatar_url,
        total_entries: Number(m.total_entries) || 0,
        current_streak: Number(m.current_streak) || 0,
        entries_this_week: Number(m.entries_this_week) || 0,
        entries_this_month: Number(m.entries_this_month) || 0,
      }));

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
