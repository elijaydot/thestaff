import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, ReactNode } from 'react';
import { GratitudeEntry, UserSettings, StreakData, GratitudeCategory } from '@/types/gratitude';
import { isToday, parseISO, differenceInCalendarDays, startOfDay, format } from 'date-fns';

// Storage keys
const STORAGE_KEYS = {
  entries: 'gratitude_entries',
  settings: 'user_settings',
  streak: 'current_streak',
};

// Default settings
const DEFAULT_SETTINGS: UserSettings = {
  notifications: {
    enabled: false,
    reminderTime: '09:00',
    sabbathMode: false,
    sabbathDays: [0], // Sunday
  },
  appearance: {
    theme: 'auto',
    fontSize: 'medium',
  },
  privacy: {
    exportFormat: 'json',
  },
};

interface GratitudeContextType {
  entries: GratitudeEntry[];
  settings: UserSettings;
  streak: StreakData;
  addEntry: (content: string, categories: GratitudeCategory[], scripture?: { reference: string }, photo?: string, isPrayerRequest?: boolean) => void;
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

// Parse scripture reference string
function parseScriptureReference(reference: string) {
  const match = reference.match(/^(\d?\s?[A-Za-z]+)\s+(\d+):(\d+)$/);
  if (match) {
    return {
      reference,
      book: match[1],
      chapter: parseInt(match[2], 10),
      verse: parseInt(match[3], 10),
    };
  }
  return { reference, book: '', chapter: 0, verse: 0 };
}

// Calculate streak from entries
function calculateStreak(entries: GratitudeEntry[]): StreakData {
  if (entries.length === 0) {
    return { currentStreak: 0, longestStreak: 0, lastEntryDate: null };
  }

  // Sort entries by date (newest first)
  const sortedEntries = [...entries].sort((a, b) => b.timestamp - a.timestamp);
  
  // Get unique dates with entries
  const uniqueDates = [...new Set(sortedEntries.map(e => e.date))].sort().reverse();
  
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
  const [entries, setEntries] = useState<GratitudeEntry[]>([]);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load data from localStorage on mount
  useEffect(() => {
    try {
      const storedEntries = localStorage.getItem(STORAGE_KEYS.entries);
      const storedSettings = localStorage.getItem(STORAGE_KEYS.settings);

      if (storedEntries) {
        setEntries(JSON.parse(storedEntries));
      }
      if (storedSettings) {
        setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(storedSettings) });
      }
    } catch (error) {
      console.error('Error loading data from localStorage:', error);
    }
    setIsLoaded(true);
  }, []);

  // Save entries to localStorage whenever they change
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem(STORAGE_KEYS.entries, JSON.stringify(entries));
    }
  }, [entries, isLoaded]);

  // Save settings to localStorage whenever they change
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    }
  }, [settings, isLoaded]);

  // Calculate streak
  const streak = useMemo(() => calculateStreak(entries), [entries]);

  // Add a new entry
  const addEntry = useCallback((
    content: string,
    categories: GratitudeCategory[],
    scripture?: { reference: string },
    photo?: string,
    isPrayerRequest: boolean = false
  ) => {
    const now = new Date();
    const newEntry: GratitudeEntry = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      date: format(now, 'yyyy-MM-dd'),
      timestamp: now.getTime(),
      content,
      categories,
      scripture: scripture ? parseScriptureReference(scripture.reference) : undefined,
      photo: photo || undefined,
      isPrayerRequest,
      isAnswered: false,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    setEntries(prev => [newEntry, ...prev]);
  }, []);

  // Get prayer requests
  const getPrayerRequests = useCallback(() => {
    return entries.filter(e => e.isPrayerRequest);
  }, [entries]);

  // Get answered prayers
  const getAnsweredPrayers = useCallback(() => {
    return entries.filter(e => e.isPrayerRequest && e.isAnswered);
  }, [entries]);

  // Mark prayer as answered
  const markPrayerAnswered = useCallback((id: string, answered: boolean) => {
    setEntries(prev => prev.map(entry => 
      entry.id === id 
        ? { ...entry, isAnswered: answered, updatedAt: new Date().toISOString() }
        : entry
    ));
  }, []);

  // Update an existing entry
  const updateEntry = useCallback((id: string, updates: Partial<GratitudeEntry>) => {
    setEntries(prev => prev.map(entry => 
      entry.id === id 
        ? { ...entry, ...updates, updatedAt: new Date().toISOString() }
        : entry
    ));
  }, []);

  // Delete an entry
  const deleteEntry = useCallback((id: string) => {
    setEntries(prev => prev.filter(entry => entry.id !== id));
  }, []);

  // Update settings
  const updateSettings = useCallback((updates: Partial<UserSettings>) => {
    setSettings(prev => ({ ...prev, ...updates }));
  }, []);

  // Get entries by date range
  const getEntriesByDateRange = useCallback((startDate: Date, endDate: Date) => {
    const start = startOfDay(startDate).getTime();
    const end = startOfDay(endDate).getTime() + 86400000;
    
    return entries.filter(entry => {
      const entryTime = parseISO(entry.date).getTime();
      return entryTime >= start && entryTime < end;
    });
  }, [entries]);

  // Get today's entries
  const getTodayEntries = useCallback(() => {
    const today = format(new Date(), 'yyyy-MM-dd');
    return entries.filter(entry => entry.date === today);
  }, [entries]);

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
      daily: entries.filter(e => e.date === today).length,
      weekly: entries.filter(e => parseISO(e.date) >= weekStart).length,
      monthly: entries.filter(e => parseISO(e.date) >= monthStart).length,
      yearly: entries.filter(e => parseISO(e.date) >= yearStart).length,
      total: entries.length,
    };
  }, [entries]);

  // Get category statistics
  const getCategoryStats = useCallback(() => {
    const stats: Record<GratitudeCategory, number> = {
      'Provision': 0,
      'Relationships': 0,
      'Health': 0,
      'Spiritual Growth': 0,
      'Answered Prayer': 0,
      'Beauty in Creation': 0,
      'Other': 0,
    };

    entries.forEach(entry => {
      entry.categories.forEach(cat => {
        stats[cat]++;
      });
    });

    return stats;
  }, [entries]);

  // Export all data as JSON
  const exportData = useCallback(() => {
    const data = {
      entries,
      settings,
      exportedAt: new Date().toISOString(),
      version: '1.0',
    };
    return JSON.stringify(data, null, 2);
  }, [entries, settings]);

  // Clear all data
  const clearAllData = useCallback(() => {
    setEntries([]);
    setSettings(DEFAULT_SETTINGS);
    localStorage.removeItem(STORAGE_KEYS.entries);
    localStorage.removeItem(STORAGE_KEYS.settings);
    localStorage.removeItem(STORAGE_KEYS.streak);
  }, []);

  const value: GratitudeContextType = {
    entries,
    settings,
    streak,
    addEntry,
    updateEntry,
    deleteEntry,
    updateSettings,
    getEntriesByDateRange,
    getTodayEntries,
    getEntriesCount,
    getCategoryStats,
    getPrayerRequests,
    getAnsweredPrayers,
    markPrayerAnswered,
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
