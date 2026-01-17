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
