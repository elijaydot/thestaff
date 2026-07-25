import React, { createContext, useContext, useCallback, useMemo, ReactNode } from 'react';
import { GratitudeEntry, UserSettings, StreakData, GratitudeCategory } from '@/types/gratitude';
import { parseISO, differenceInCalendarDays, startOfDay, format } from 'date-fns';
import { useCloudSync } from '@/hooks/useCloudSync';
import { useAuth } from '@/contexts/AuthContext';
import { PRESET_CATEGORIES } from '@/lib/categories';
import { DEFAULT_BIBLE_VERSION } from '@/lib/bibleVersions';
import { DEFAULT_NOTIFICATION_SETTINGS } from '@/lib/reminderPreferences';
import { clearAllStoredStreakShieldUsage, getShieldProtectionDateForUser } from '@/lib/streakShield';

// Default settings
const DEFAULT_SETTINGS: UserSettings = {
  notifications: DEFAULT_NOTIFICATION_SETTINGS,
  appearance: {
    theme: 'auto',
    fontSize: 'medium',
    staffDesign: 'classic',
    accentColor: '38 70% 50%',
  },
  scripture: {
    preferredVersion: DEFAULT_BIBLE_VERSION,
    showVerseOfTheDay: true,
  },
  privacy: {
    exportFormat: 'json',
  },
};

interface GratitudeContextType {
  entries: GratitudeEntry[];
  settings: UserSettings;
  streak: StreakData;
  loading: boolean;
  syncing: boolean;
  addEntry: (content: string, categories: GratitudeCategory[], scripture?: { reference: string }, photo?: string, isPrayerRequest?: boolean, audioUrl?: string) => void;
  updateEntry: (id: string, updates: Partial<GratitudeEntry>) => void;
  deleteEntry: (id: string) => void;
  updateSettings: (updates: Partial<UserSettings>) => void;
  getEntriesByDateRange: (startDate: Date, endDate: Date) => GratitudeEntry[];
  getTodayEntries: () => GratitudeEntry[];
  getEntriesCount: () => { daily: number; weekly: number; monthly: number; yearly: number; total: number };
  getCategoryStats: () => Record<GratitudeCategory, number>;
  getPrayerRequests: () => GratitudeEntry[];
  getAnsweredPrayers: () => GratitudeEntry[];
  markPrayerAnswered: (id: string, answered: boolean) => void;
  exportData: () => string;
  clearAllData: () => void;
}

const GratitudeContext = createContext<GratitudeContextType | undefined>(undefined);

// Calculate streak from entries
function calculateStreak(entries: GratitudeEntry[], shieldProtectedDate: string | null = null): StreakData {
  if (entries.length === 0) {
    const today = format(new Date(), 'yyyy-MM-dd');
    const yesterday = format(new Date(Date.now() - 86400000), 'yyyy-MM-dd');
    if (shieldProtectedDate && (shieldProtectedDate === today || shieldProtectedDate === yesterday)) {
      return { currentStreak: 1, longestStreak: 1, lastEntryDate: shieldProtectedDate };
    }
    return { currentStreak: 0, longestStreak: 0, lastEntryDate: null };
  }

  // Sort entries by date (newest first)
  const sortedEntries = [...entries].sort((a, b) => b.timestamp - a.timestamp);
  
  // Get unique dates with entries and include any currently protected streak day.
  const uniqueDateSet = new Set(sortedEntries.map(e => e.date));
  if (shieldProtectedDate) {
    uniqueDateSet.add(shieldProtectedDate);
  }
  const uniqueDates = [...uniqueDateSet].sort().reverse();
  
  if (uniqueDates.length === 0) {
    return { currentStreak: 0, longestStreak: 0, lastEntryDate: null };
  }

  const lastEntryDate = uniqueDates[0];
  const today = format(new Date(), 'yyyy-MM-dd');
  const yesterday = format(new Date(Date.now() - 86400000), 'yyyy-MM-dd');

  // Check if streak is still active
  const isStreakActive = lastEntryDate === today || lastEntryDate === yesterday;

  let currentStreak = 0;
  let longestStreak = 0;
  let tempStreak = 1;

  if (isStreakActive) {
    currentStreak = 1;
    for (let i = 1; i < uniqueDates.length; i++) {
      const current = parseISO(uniqueDates[i - 1]);
      const previous = parseISO(uniqueDates[i]);
      const diff = differenceInCalendarDays(current, previous);
      
      if (diff === 1) {
        currentStreak++;
        tempStreak++;
      } else {
        longestStreak = Math.max(longestStreak, tempStreak);
        tempStreak = 1;
        break;
      }
    }
  }

  // Calculate longest streak through all entries
  tempStreak = 1;
  for (let i = 1; i < uniqueDates.length; i++) {
    const current = parseISO(uniqueDates[i - 1]);
    const previous = parseISO(uniqueDates[i]);
    const diff = differenceInCalendarDays(current, previous);
    
    if (diff === 1) {
      tempStreak++;
    } else {
      longestStreak = Math.max(longestStreak, tempStreak);
      tempStreak = 1;
    }
  }
  longestStreak = Math.max(longestStreak, tempStreak, currentStreak);

  return { currentStreak, longestStreak, lastEntryDate };
}

export function GratitudeProvider({ children }: { children: ReactNode }) {
  const cloudSync = useCloudSync();
  const { user } = useAuth();
  const shieldProtectedDate = useMemo(() => getShieldProtectionDateForUser(user?.id || null), [user?.id]);
  
  // Calculate streak
  const streak = useMemo(
    () => calculateStreak(cloudSync.entries, shieldProtectedDate),
    [cloudSync.entries, shieldProtectedDate]
  );

  // Get entries by date range
  const getEntriesByDateRange = useCallback((startDate: Date, endDate: Date) => {
    const start = startOfDay(startDate).getTime();
    const end = startOfDay(endDate).getTime() + 86400000;
    
    return cloudSync.entries.filter(entry => {
      const entryTime = parseISO(entry.date).getTime();
      return entryTime >= start && entryTime < end;
    });
  }, [cloudSync.entries]);

  // Get today's entries
  const getTodayEntries = useCallback(() => {
    const today = format(new Date(), 'yyyy-MM-dd');
    return cloudSync.entries.filter(entry => entry.date === today);
  }, [cloudSync.entries]);

  // Get entries count by time period
  const getEntriesCount = useCallback(() => {
    const now = new Date();
    const today = format(now, 'yyyy-MM-dd');
    
    // This week (Sunday start)
    const dayOfWeek = now.getDay();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - dayOfWeek);
    weekStart.setHours(0, 0, 0, 0);
    
    // This month
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    
    // This year
    const yearStart = new Date(now.getFullYear(), 0, 1);

    return {
      daily: cloudSync.entries.filter(e => e.date === today).length,
      weekly: cloudSync.entries.filter(e => parseISO(e.date) >= weekStart).length,
      monthly: cloudSync.entries.filter(e => parseISO(e.date) >= monthStart).length,
      yearly: cloudSync.entries.filter(e => parseISO(e.date) >= yearStart).length,
      total: cloudSync.entries.length,
    };
  }, [cloudSync.entries]);

  // Get category statistics (handles both preset and custom categories dynamically)
  const getCategoryStats = useCallback(() => {
    const stats: Record<string, number> = {};
    
    // Initialize preset categories
    PRESET_CATEGORIES.forEach(cat => {
      stats[cat.value] = 0;
    });

    // Count all categories from entries (including custom ones)
    cloudSync.entries.forEach(entry => {
      entry.categories.forEach(cat => {
        if (stats[cat] === undefined) {
          stats[cat] = 0;
        }
        stats[cat]++;
      });
    });

    return stats as Record<GratitudeCategory, number>;
  }, [cloudSync.entries]);

  // Get prayer requests
  const getPrayerRequests = useCallback(() => {
    return cloudSync.entries.filter(e => e.isPrayerRequest);
  }, [cloudSync.entries]);

  // Get answered prayers
  const getAnsweredPrayers = useCallback(() => {
    return cloudSync.entries.filter(e => e.isPrayerRequest && e.isAnswered);
  }, [cloudSync.entries]);

  // Export all data as JSON
  const exportData = useCallback(() => {
    const data = {
      entries: cloudSync.entries,
      settings: cloudSync.settings,
      exportedAt: new Date().toISOString(),
      version: '2.0',
    };
    return JSON.stringify(data, null, 2);
  }, [cloudSync.entries, cloudSync.settings]);

  // Clear all data
  const clearAllData = useCallback(() => {
    // This clears local storage - for cloud, user would need to delete entries individually
    localStorage.removeItem('gratitude_entries');
    localStorage.removeItem('user_settings');
    localStorage.removeItem('current_streak');
    clearAllStoredStreakShieldUsage();
  }, []);

  const value: GratitudeContextType = {
    entries: cloudSync.entries,
    settings: cloudSync.settings,
    streak,
    loading: cloudSync.loading,
    syncing: cloudSync.syncing,
    addEntry: cloudSync.addEntry,
    updateEntry: cloudSync.updateEntry,
    deleteEntry: cloudSync.deleteEntry,
    updateSettings: cloudSync.updateSettings,
    getEntriesByDateRange,
    getTodayEntries,
    getEntriesCount,
    getCategoryStats,
    getPrayerRequests,
    getAnsweredPrayers,
    markPrayerAnswered: cloudSync.markPrayerAnswered,
    exportData,
    clearAllData,
  };

  return (
    <GratitudeContext.Provider value={value}>
      {children}
    </GratitudeContext.Provider>
  );
}

export function useGratitude() {
  const context = useContext(GratitudeContext);
  if (context === undefined) {
    throw new Error('useGratitude must be used within a GratitudeProvider');
  }
  return context;
}
