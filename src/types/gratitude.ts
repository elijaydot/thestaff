// Core data types for THE STAFF app

export interface ScriptureReference {
  reference: string;
  book: string;
  chapter: number;
  verse: number;
}

export type GratitudeCategory = 
  | 'Provision'
  | 'Relationships'
  | 'Health'
  | 'Spiritual Growth'
  | 'Answered Prayer'
  | 'Beauty in Creation'
  | 'Other';

export interface GratitudeEntry {
  id: string;
  date: string; // ISO date string
  timestamp: number;
  content: string;
  categories: GratitudeCategory[];
  scripture?: ScriptureReference;
  photo?: string; // base64 or null
  isPrayerRequest: boolean;
  isAnswered: boolean;
  createdAt: string;
  updatedAt: string;
}

export type StaffDesign = 'classic' | 'minimalist' | 'ornate';

export type BibleVersion = "ESV" | "NIV" | "KJV" | "NKJV" | "NLT" | "NASB" | "MSG" | "AMP" | "AMPC" | "TPT";

export interface UserSettings {
  notifications: {
    enabled: boolean;
    reminderTime: string; // HH:mm format
    sabbathMode: boolean;
    sabbathDays: number[]; // 0-6 (Sunday-Saturday)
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
    exportFormat: 'json' | 'pdf';
  };
}

export interface StreakData {
  currentStreak: number;
  longestStreak: number;
  lastEntryDate: string | null;
}

export interface VerseOfTheDay {
  text: string;
  reference: string;
}
