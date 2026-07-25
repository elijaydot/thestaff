import { useState, useEffect, useCallback } from 'react';
import { Achievement, AchievementId, UserAchievement, GratitudeEntry } from '@/types/gratitude';
import { useAuth } from '@/contexts/AuthContext';
import { useGratitude } from '@/contexts/GratitudeContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import {
  parseISO,
  getHours,
  startOfWeek,
  isWithinInterval,
  format,
  subDays,
  differenceInCalendarDays,
  startOfDay,
  addDays,
  differenceInHours,
} from 'date-fns';
import {
  getStoredStreakShieldUsage,
  setStoredStreakShieldUsage,
  StreakShieldUsageRecord,
} from '@/lib/streakShield';

// Achievement definitions
export const ACHIEVEMENTS: Achievement[] = [
  // Milestone achievements
  {
    id: 'first_entry',
    name: 'First Thanks',
    description: 'Record your first gratitude entry',
    icon: '🌱',
    category: 'milestone',
    requirement: 1,
    tier: 'bronze'
  },
  {
    id: 'week_warrior',
    name: 'Week Warrior',
    description: 'Record gratitude for 7 days in a row',
    icon: '⚔️',
    category: 'consistency',
    requirement: 7,
    tier: 'bronze'
  },
  {
    id: 'month_master',
    name: 'Month Master',
    description: 'Record gratitude for 30 days in a row',
    icon: '👑',
    category: 'consistency',
    requirement: 30,
    tier: 'silver'
  },
  {
    id: 'century_club',
    name: 'Century Club',
    description: 'Record 100 gratitude entries',
    icon: '💯',
    category: 'milestone',
    requirement: 100,
    tier: 'gold'
  },
  {
    id: 'year_faithful',
    name: 'Year of Faithfulness',
    description: 'Record gratitude for 365 days in a row',
    icon: '🏆',
    category: 'consistency',
    requirement: 365,
    tier: 'platinum'
  },
  {
    id: 'early_bird',
    name: 'Early Bird',
    description: 'Record 7 entries before 7am',
    icon: '🌅',
    category: 'special',
    requirement: 7,
    tier: 'bronze'
  },
  {
    id: 'night_owl',
    name: 'Night Owl',
    description: 'Record 7 entries after 10pm',
    icon: '🦉',
    category: 'special',
    requirement: 7,
    tier: 'bronze'
  },
  {
    id: 'category_explorer',
    name: 'Category Explorer',
    description: 'Use all 7 gratitude categories',
    icon: '🧭',
    category: 'special',
    requirement: 7,
    tier: 'silver'
  },
  {
    id: 'scripture_scholar',
    name: 'Scripture Scholar',
    description: 'Add scripture references to 10 entries',
    icon: '📖',
    category: 'special',
    requirement: 10,
    tier: 'silver'
  },
  {
    id: 'photo_journalist',
    name: 'Photo Journalist',
    description: 'Add photos to 10 entries',
    icon: '📸',
    category: 'special',
    requirement: 10,
    tier: 'silver'
  },
  {
    id: 'prayer_warrior',
    name: 'Prayer Warrior',
    description: 'Record 25 prayer requests',
    icon: '🙏',
    category: 'special',
    requirement: 25,
    tier: 'gold'
  },
  {
    id: 'answered_prayers',
    name: 'Answered Prayers',
    description: 'Mark 10 prayers as answered',
    icon: '✨',
    category: 'special',
    requirement: 10,
    tier: 'gold'
  },
  {
    id: 'streak_starter',
    name: 'Streak Starter',
    description: 'Achieve a 3-day streak',
    icon: '🔥',
    category: 'consistency',
    requirement: 3,
    tier: 'bronze'
  },
  {
    id: 'streak_keeper',
    name: 'Streak Keeper',
    description: 'Achieve a 14-day streak',
    icon: '💪',
    category: 'consistency',
    requirement: 14,
    tier: 'silver'
  },
  {
    id: 'streak_champion',
    name: 'Streak Champion',
    description: 'Achieve a 60-day streak',
    icon: '🏅',
    category: 'consistency',
    requirement: 60,
    tier: 'gold'
  },
  {
    id: 'consistency_king',
    name: 'Consistency King',
    description: 'Never miss more than 1 day in a month',
    icon: '👸',
    category: 'consistency',
    requirement: 1,
    tier: 'gold'
  },
  {
    id: 'gratitude_guru',
    name: 'Gratitude Guru',
    description: 'Record 500 total gratitude entries',
    icon: '🧘',
    category: 'milestone',
    requirement: 500,
    tier: 'platinum'
  },
  {
    id: 'reflection_master',
    name: 'Reflection Master',
    description: 'Complete 12 monthly reflections',
    icon: '🪞',
    category: 'special',
    requirement: 12,
    tier: 'gold'
  },
  {
    id: 'family_connector',
    name: 'Family Connector',
    description: 'Share 10 entries with family groups',
    icon: '👨‍👩‍👧‍👦',
    category: 'community',
    requirement: 10,
    tier: 'silver'
  },
  {
    id: 'season_survivor',
    name: 'Season Survivor',
    description: 'Continue journaling through a wilderness season',
    icon: '🏜️',
    category: 'special',
    requirement: 1,
    tier: 'gold'
  }
];

// Milestone thresholds for celebrations
export const STREAK_MILESTONES = [7, 14, 30, 60, 100, 180, 365];
export const ENTRY_MILESTONES = [10, 25, 50, 100, 250, 500, 1000];

interface UseAchievementsReturn {
  achievements: UserAchievement[];
  loading: boolean;
  checkAndUnlockAchievements: (entries: GratitudeEntry[], streak: number) => Promise<AchievementId[]>;
  getAchievementProgress: (achievementId: AchievementId, entries: GratitudeEntry[], streak: number) => number;
  activateStreakShield: () => Promise<boolean>;
  useStreakShield: () => Promise<boolean>;
  isStreakShieldAvailable: () => boolean;
  getStreakShieldStatus: () => {
    canUse: boolean;
    mode: 'protect_today' | 'restore_48h' | null;
    protectedDate: string | null;
    hoursLeft: number | null;
    reason: string | null;
  };
  getTotalPoints: () => number;
  getLevel: () => number;
}

export interface StreakShieldStatus {
  canUse: boolean;
  mode: 'protect_today' | 'restore_48h' | null;
  protectedDate: string | null;
  hoursLeft: number | null;
  reason: string | null;
}

interface EvaluateStreakShieldStatusInput {
  entries: GratitudeEntry[];
  lastEntryDate: string | null;
  shieldAvailable: boolean;
  now?: Date;
}

function getConsecutiveStreakEndingAt(entries: GratitudeEntry[], endDate: string | null): number {
  if (!endDate) return 0;

  const uniqueDates = new Set(entries.map((entry) => entry.date));
  if (!uniqueDates.has(endDate)) return 0;

  let streak = 1;
  let cursor = parseISO(endDate);

  while (true) {
    const previous = subDays(cursor, 1);
    const previousDate = format(previous, 'yyyy-MM-dd');
    if (!uniqueDates.has(previousDate)) {
      break;
    }
    streak += 1;
    cursor = previous;
  }

  return streak;
}

export function evaluateStreakShieldStatus({
  entries,
  lastEntryDate,
  shieldAvailable,
  now = new Date(),
}: EvaluateStreakShieldStatusInput): StreakShieldStatus {
  if (!shieldAvailable) {
    return {
      canUse: false,
      mode: null,
      protectedDate: null,
      hoursLeft: null,
      reason: 'You already used your shield this week.',
    };
  }

  const today = format(now, 'yyyy-MM-dd');
  const yesterday = format(subDays(now, 1), 'yyyy-MM-dd');

  if (!lastEntryDate) {
    return {
      canUse: false,
      mode: null,
      protectedDate: null,
      hoursLeft: null,
      reason: 'No active streak to restore yet.',
    };
  }

  if (lastEntryDate === today) {
    return {
      canUse: false,
      mode: null,
      protectedDate: null,
      hoursLeft: null,
      reason: 'Your streak is already safe today.',
    };
  }

  const streakBeforeGap = getConsecutiveStreakEndingAt(entries, lastEntryDate);
  if (streakBeforeGap < 3) {
    return {
      canUse: false,
      mode: null,
      protectedDate: null,
      hoursLeft: null,
      reason: 'Reach a 3-day streak before using the shield.',
    };
  }

  const lastEntry = parseISO(lastEntryDate);
  const daysSinceLastEntry = differenceInCalendarDays(now, lastEntry);

  if (daysSinceLastEntry === 1) {
    return {
      canUse: true,
      mode: 'protect_today',
      protectedDate: today,
      hoursLeft: 24,
      reason: null,
    };
  }

  if (daysSinceLastEntry === 2) {
    const restoreDeadline = addDays(startOfDay(lastEntry), 3);
    return {
      canUse: true,
      mode: 'restore_48h',
      protectedDate: yesterday,
      hoursLeft: Math.max(0, differenceInHours(restoreDeadline, now)),
      reason: null,
    };
  }

  return {
    canUse: false,
    mode: null,
    protectedDate: null,
    hoursLeft: null,
    reason: 'Restore window has expired.',
  };
}

export function useAchievements(): UseAchievementsReturn {
  const { user } = useAuth();
  const { streak, entries } = useGratitude();
  const { toast } = useToast();
  const [achievements, setAchievements] = useState<UserAchievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [streakShieldUsage, setStreakShieldUsage] = useState<StreakShieldUsageRecord | null>(null);

  // Load achievements from localStorage (could be enhanced with Supabase later)
  useEffect(() => {
    if (user) {
      const stored = localStorage.getItem(`achievements_${user.id}`);
      if (stored) {
        setAchievements(JSON.parse(stored));
      }
      const shieldUsage = getStoredStreakShieldUsage(user.id);
      if (shieldUsage) {
        setStreakShieldUsage(shieldUsage);
      }
    } else {
      setStreakShieldUsage(getStoredStreakShieldUsage(null));
    }
    setLoading(false);
  }, [user]);

  // Save achievements to localStorage
  const saveAchievements = useCallback((newAchievements: UserAchievement[]) => {
    if (user) {
      localStorage.setItem(`achievements_${user.id}`, JSON.stringify(newAchievements));
    }
    setAchievements(newAchievements);
  }, [user]);

  // Calculate progress for an achievement
  const getAchievementProgress = useCallback((
    achievementId: AchievementId, 
    entries: GratitudeEntry[], 
    streak: number
  ): number => {
    switch (achievementId) {
      case 'first_entry':
        return Math.min(entries.length, 1);
      
      case 'early_bird': {
        const earlyEntries = entries.filter(e => {
          const hour = getHours(parseISO(e.createdAt));
          return hour < 7;
        });
        return earlyEntries.length;
      }
      
      case 'night_owl': {
        const lateEntries = entries.filter(e => {
          const hour = getHours(parseISO(e.createdAt));
          return hour >= 22;
        });
        return lateEntries.length;
      }
      
      case 'week_warrior':
      case 'month_master':
      case 'year_faithful':
      case 'streak_starter':
      case 'streak_keeper':
      case 'streak_champion':
        return streak;
      
      case 'century_club':
      case 'gratitude_guru':
        return entries.length;
      
      case 'category_explorer': {
        const categories = new Set(entries.flatMap(e => e.categories));
        return categories.size;
      }
      
      case 'scripture_scholar': {
        return entries.filter(e => e.scripture?.reference).length;
      }
      
      case 'photo_journalist': {
        return entries.filter(e => e.photo).length;
      }
      
      case 'prayer_warrior': {
        return entries.filter(e => e.isPrayerRequest).length;
      }
      
      case 'answered_prayers': {
        return entries.filter(e => e.isPrayerRequest && e.isAnswered).length;
      }
      
      default:
        return 0;
    }
  }, []);

  // Check and unlock achievements
  const checkAndUnlockAchievements = useCallback(async (
    entries: GratitudeEntry[], 
    streak: number
  ): Promise<AchievementId[]> => {
    const newlyUnlocked: AchievementId[] = [];
    const currentAchievements = [...achievements];
    
    for (const achievement of ACHIEVEMENTS) {
      // Skip if already unlocked
      if (currentAchievements.some(a => a.achievementId === achievement.id)) {
        continue;
      }
      
      const progress = getAchievementProgress(achievement.id, entries, streak);
      
      if (progress >= achievement.requirement) {
        const newAchievement: UserAchievement = {
          id: `${achievement.id}_${Date.now()}`,
          achievementId: achievement.id,
          unlockedAt: new Date().toISOString(),
          progress: progress
        };
        
        currentAchievements.push(newAchievement);
        newlyUnlocked.push(achievement.id);
        
        // Show toast for each unlocked achievement
        toast({
          title: `🎉 Achievement Unlocked!`,
          description: `${achievement.icon} ${achievement.name}: ${achievement.description}`,
        });
      }
    }
    
    if (newlyUnlocked.length > 0) {
      saveAchievements(currentAchievements);
    }
    
    return newlyUnlocked;
  }, [achievements, getAchievementProgress, saveAchievements, toast]);

  // Use streak shield
  const activateStreakShield = useCallback(async (): Promise<boolean> => {
    const status = getStreakShieldStatus();
    if (!status.canUse || !status.protectedDate) {
      toast({
        title: 'Streak Shield unavailable',
        description: status.reason || 'Shield cannot be used right now.',
        variant: 'destructive',
      });
      return false;
    }
    
    const usage: StreakShieldUsageRecord = {
      usedAt: new Date().toISOString(),
      protectedDate: status.protectedDate,
    };

    setStreakShieldUsage(usage);
    setStoredStreakShieldUsage(usage, user?.id || null);
    
    toast({
      title: status.mode === 'restore_48h' ? '🧩 Streak Restored' : '🛡️ Streak Shield Activated',
      description:
        status.mode === 'restore_48h'
          ? 'Your missed day has been restored inside the 48-hour grace window.'
          : 'Your streak has been protected for today.',
    });
    
    return true;
  }, [getStreakShieldStatus, toast, user?.id]);

  // Check if streak shield is available
  const isStreakShieldAvailable = useCallback((): boolean => {
    if (!streakShieldUsage?.usedAt) return true;
    
    const usedDate = parseISO(streakShieldUsage.usedAt);
    const weekStart = startOfWeek(new Date(), { weekStartsOn: 0 });
    const weekEnd = new Date();
    
    return !isWithinInterval(usedDate, { start: weekStart, end: weekEnd });
  }, [streakShieldUsage]);

  const getStreakShieldStatus = useCallback(
    () =>
      evaluateStreakShieldStatus({
        entries,
        lastEntryDate: streak.lastEntryDate,
        shieldAvailable: isStreakShieldAvailable(),
      }),
    [entries, isStreakShieldAvailable, streak.lastEntryDate]
  );

  const useStreakShield = activateStreakShield;

  // Calculate total points (each achievement has different point values based on tier)
  const getTotalPoints = useCallback((): number => {
    const tierPoints = {
      bronze: 10,
      silver: 25,
      gold: 50,
      platinum: 100
    };
    
    return achievements.reduce((total, userAchievement) => {
      const achievement = ACHIEVEMENTS.find(a => a.id === userAchievement.achievementId);
      if (achievement?.tier) {
        return total + tierPoints[achievement.tier];
      }
      return total;
    }, 0);
  }, [achievements]);

  // Calculate level based on points
  const getLevel = useCallback((): number => {
    const points = getTotalPoints();
    if (points >= 500) return 10;
    if (points >= 400) return 9;
    if (points >= 300) return 8;
    if (points >= 250) return 7;
    if (points >= 200) return 6;
    if (points >= 150) return 5;
    if (points >= 100) return 4;
    if (points >= 60) return 3;
    if (points >= 30) return 2;
    return 1;
  }, [getTotalPoints]);

  return {
    achievements,
    loading,
    checkAndUnlockAchievements,
    getAchievementProgress,
    activateStreakShield,
    useStreakShield,
    isStreakShieldAvailable,
    getStreakShieldStatus,
    getTotalPoints,
    getLevel
  };
}
