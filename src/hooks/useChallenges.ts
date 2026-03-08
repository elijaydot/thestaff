import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { GRATITUDE_CHALLENGES } from '@/data/challenges';
import { sendChallengeEmailNotification } from '@/lib/challengeEmailNotify';
import { format } from 'date-fns';

export interface UserChallenge {
  id: string;
  challengeId: string;
  startedAt: string;
  completedDays: number;
  lastCompletedDate: string | null;
  isCompleted: boolean;
  completedAt: string | null;
}

export function useChallenges() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [activeChallenges, setActiveChallenges] = useState<UserChallenge[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchChallenges = useCallback(async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('user_challenges')
      .select('*')
      .order('started_at', { ascending: false });

    if (error) {
      console.error('Error fetching challenges:', error);
      return;
    }

    setActiveChallenges((data || []).map(c => ({
      id: c.id,
      challengeId: c.challenge_id,
      startedAt: c.started_at,
      completedDays: c.completed_days,
      lastCompletedDate: c.last_completed_date,
      isCompleted: c.is_completed,
      completedAt: c.completed_at,
    })));
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchChallenges().finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [user, fetchChallenges]);

  const startChallenge = useCallback(async (challengeId: string) => {
    if (!user) return;

    // Only block if there's already an active (non-completed) instance
    const existing = activeChallenges.find(c => c.challengeId === challengeId && !c.isCompleted);
    if (existing) {
      toast({ title: "Challenge already active", variant: "destructive" });
      return;
    }

    // Allow restart: a completed instance can coexist with a new one

    const { data, error } = await supabase
      .from('user_challenges')
      .insert({ user_id: user.id, challenge_id: challengeId })
      .select()
      .single();

    if (error) {
      toast({ title: "Error starting challenge", variant: "destructive" });
      return;
    }

    if (data) {
      setActiveChallenges(prev => [{
        id: data.id,
        challengeId: data.challenge_id,
        startedAt: data.started_at,
        completedDays: data.completed_days,
        lastCompletedDate: data.last_completed_date,
        isCompleted: data.is_completed,
        completedAt: data.completed_at,
      }, ...prev]);
      toast({ title: "Challenge started! 🚀" });
    }
  }, [user, activeChallenges, toast]);

  const completeDay = useCallback(async (userChallengeId: string, totalDays: number) => {
    const challenge = activeChallenges.find(c => c.id === userChallengeId);
    if (!challenge) return;

    const today = format(new Date(), 'yyyy-MM-dd');
    if (challenge.lastCompletedDate === today) {
      toast({ title: "Already completed today!", description: "Come back tomorrow." });
      return;
    }

    const newCompletedDays = challenge.completedDays + 1;
    const isNowCompleted = newCompletedDays >= totalDays;

    const { error } = await supabase
      .from('user_challenges')
      .update({
        completed_days: newCompletedDays,
        last_completed_date: today,
        is_completed: isNowCompleted,
        completed_at: isNowCompleted ? new Date().toISOString() : null,
      })
      .eq('id', userChallengeId);

    if (!error) {
      setActiveChallenges(prev => prev.map(c =>
        c.id === userChallengeId
          ? { ...c, completedDays: newCompletedDays, lastCompletedDate: today, isCompleted: isNowCompleted }
          : c
      ));
      
      if (isNowCompleted) {
        toast({ title: "🎉 Challenge Complete!", description: "You did it! God is faithful." });
      } else {
        toast({ title: `Day ${newCompletedDays} done! ✅` });
      }

      // Fire-and-forget email for group challenges
      if (challenge.challengeId) {
        // Get the room_id from the database record
        const { data: ucRecord } = await supabase
          .from('user_challenges')
          .select('room_id, challenge_id')
          .eq('id', userChallengeId)
          .single();

        if (ucRecord?.room_id) {
          const profile = await supabase.from('profiles').select('display_name').eq('id', user!.id).single();
          const challengeData = GRATITUDE_CHALLENGES.find(c => c.id === ucRecord.challenge_id);
          sendChallengeEmailNotification({
            roomId: ucRecord.room_id,
            eventType: 'day_completed',
            actorName: profile.data?.display_name || undefined,
            challengeTitle: challengeData?.title,
            completedDay: newCompletedDays,
          });
        }
      }
    }
  }, [activeChallenges, toast, user]);

  return { activeChallenges, loading, startChallenge, completeDay, refetch: fetchChallenges };
}
