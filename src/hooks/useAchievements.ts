import { useState, useEffect, useCallback } from 'react';
import { Achievement, AchievementId, UserAchievement, GratitudeEntry } from '@/types/gratitude';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { parseISO, getHours, startOfWeek, isWithinInterval, subWeeks } from 'date-fns';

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
  isStreakShieldAvailable: () => boolean;
  getTotalPoints: () => number;
  getLevel: () => number;
}

export function useAchievements(): UseAchievementsReturn {
  const { user } = useAuth();
  const { toast } = useToast();
  const [achievements, setAchievements] = useState<UserAchievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [streakShieldUsedThisWeek, setStreakShieldUsedThisWeek] = useState<string | null>(null);

  // Load achievements from localStorage (could be enhanced with Supabase later)
  useEffect(() => {
    if (user) {
      const stored = localStorage.getItem(`achievements_${user.id}`);
      if (stored) {
        setAchievements(JSON.parse(stored));
      }
      const shieldUsed = localStorage.getItem(`streak_shield_${user.id}`);
      if (shieldUsed) {
        setStreakShieldUsedThisWeek(shieldUsed);
      }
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
    if (!isStreakShieldAvailable()) {
      return false;
    }
    
    const now = new Date().toISOString();
    setStreakShieldUsedThisWeek(now);
    if (user) {
      localStorage.setItem(`streak_shield_${user.id}`, now);
    }
    
    toast({
      title: "🛡️ Streak Shield Activated!",
      description: "Your streak has been protected for today.",
    });
    
    return true;
  }, [user, toast]);

  // Check if streak shield is available
  const isStreakShieldAvailable = useCallback((): boolean => {
    if (!streakShieldUsedThisWeek) return true;
    
    const usedDate = parseISO(streakShieldUsedThisWeek);
    const weekStart = startOfWeek(new Date());
    const weekEnd = new Date();
    
    return !isWithinInterval(usedDate, { start: weekStart, end: weekEnd });
  }, [streakShieldUsedThisWeek]);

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
    isStreakShieldAvailable,
    getTotalPoints,
    getLevel
  };
}
