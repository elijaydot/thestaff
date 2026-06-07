// Core data types for THE STAFF app

export interface ScriptureReference {
  reference: string;
  book: string;
  chapter: number;
  verse: number;
}

// Preset categories
export type PresetCategory = 
  | 'Provision'
  | 'Relationships'
  | 'Health'
  | 'Spiritual Growth'
  | 'Answered Prayer'
  | 'Nature & Creation'
  | 'Work & Purpose'
  | 'Personal Growth'
  | 'Simple Joys'
  | 'Community'
  | 'Self-Care'
  | 'Other';

// Category can be preset or custom (string)
export type GratitudeCategory = PresetCategory | string;

export interface CustomCategory {
  id: string;
  name: string;
  color: string;
  icon: string;
}

export interface GratitudeEntry {
  id: string;
  date: string; // ISO date string
  timestamp: number;
  content: string;
  categories: GratitudeCategory[];
  scripture?: ScriptureReference;
  photo?: string; // base64 or null
  audioUrl?: string;
  isPrayerRequest: boolean;
  isAnswered: boolean;
  createdAt: string;
  updatedAt: string;
}

export type StaffDesign = 'classic' | 'minimalist' | 'ornate';

export type BibleVersion = "ESV" | "NIV" | "KJV" | "NKJV" | "NLT" | "NASB" | "MSG" | "AMP" | "AMPC" | "TPT" | "BSB" | "ASV" | "GNT" | "NRSV" | "CSB";

export type ReminderCategory =
  | 'daily_entry'
  | 'streaks'
  | 'verse_of_day'
  | 'prayer_checkin'
  | 'challenge_community'
  | 'weekly_insights'
  | 'weekly_letter'
  | 'family_milestones'
  | 'category_deep_dive'
  | 'monthly_reflection'
  | 'achievement_progress'
  | 'on_this_day'
  | 'scripture_depth'
  | 'group_invite';

export type NotificationFrequency = 'daily' | 'every_6_hours';

export interface UserSettings {
  notifications: {
    enabled: boolean;
    reminderTime: string; // HH:mm format
    frequency: NotificationFrequency;
    sabbathMode: boolean;
    sabbathDays: number[]; // 0-6 (Sunday-Saturday)
    quietHoursEnabled: boolean;
    quietHoursStart: string; // HH:mm format
    quietHoursEnd: string; // HH:mm format
    dailyCap: number;
    categories: Record<ReminderCategory, boolean>;
  };
  appearance: {
    theme: 'light' | 'dark' | 'auto';
    fontSize: 'small' | 'medium' | 'large';
    staffDesign: StaffDesign;
    accentColor?: string; // HSL values like "38 70% 50%"
  };
  scripture: {
    preferredVersion: BibleVersion;
    showVerseOfTheDay: boolean;
  };
  privacy: {
    exportFormat: 'csv' | 'json' | 'pdf';
  };
}

export interface StreakData {
  currentStreak: number;
  longestStreak: number;
  lastEntryDate: string | null;
  streakShieldAvailable?: boolean;
  streakShieldUsedThisWeek?: boolean;
}

export interface VerseOfTheDay {
  text: string;
  reference: string;
}

// Achievement System Types
export type AchievementId = 
  | 'first_entry'
  | 'early_bird'
  | 'night_owl'
  | 'week_warrior'
  | 'month_master'
  | 'century_club'
  | 'year_faithful'
  | 'category_explorer'
  | 'scripture_scholar'
  | 'photo_journalist'
  | 'prayer_warrior'
  | 'answered_prayers'
  | 'streak_starter'
  | 'streak_keeper'
  | 'streak_champion'
  | 'consistency_king'
  | 'gratitude_guru'
  | 'reflection_master'
  | 'family_connector'
  | 'season_survivor';

export interface Achievement {
  id: AchievementId;
  name: string;
  description: string;
  icon: string;
  category: 'milestone' | 'consistency' | 'special' | 'community';
  requirement: number;
  tier?: 'bronze' | 'silver' | 'gold' | 'platinum';
}

export interface UserAchievement {
  id: string;
  achievementId: AchievementId;
  unlockedAt: string;
  progress: number;
}

export interface GamificationData {
  achievements: UserAchievement[];
  totalPoints: number;
  level: number;
  streakShieldAvailable: boolean;
  streakShieldUsedThisWeek: string | null; // ISO date of when used
  milestonesReached: number[];
}
