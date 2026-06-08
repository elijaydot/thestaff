import { ReminderCategory, UserSettings } from '@/types/gratitude';

export const REMINDER_CATEGORY_ORDER: ReminderCategory[] = [
  'daily_entry',
  'verse_of_day',
  'streaks',
  'prayer_checkin',
  'challenge_community',
  'weekly_insights',
  'weekly_letter',
  'family_milestones',
  'category_deep_dive',
  'monthly_reflection',
  'achievement_progress',
  'on_this_day',
  'scripture_depth',
  'group_invite',
];

export const DEFAULT_REMINDER_CATEGORIES: Record<ReminderCategory, boolean> = {
  daily_entry: true,
  streaks: true,
  verse_of_day: true,
  prayer_checkin: true,
  challenge_community: true,
  weekly_insights: true,
  weekly_letter: true,
  family_milestones: true,
  category_deep_dive: true,
  monthly_reflection: true,
  achievement_progress: true,
  on_this_day: true,
  scripture_depth: true,
  group_invite: true,
};

export const DEFAULT_NOTIFICATION_SETTINGS: UserSettings['notifications'] = {
  enabled: false,
  reminderTime: '09:00',
  frequency: 'daily',
  sabbathMode: false,
  sabbathDays: [0],
  quietHoursEnabled: true,
  quietHoursStart: '21:00',
  quietHoursEnd: '08:00',
  dailyCap: 2,
  categories: DEFAULT_REMINDER_CATEGORIES,
};

export const REMINDER_CATEGORY_LABELS: Record<ReminderCategory, { title: string; description: string }> = {
  daily_entry: { title: 'Daily Entry', description: 'Main gratitude journaling reminder.' },
  streaks: { title: 'Streak Protection', description: 'Stay consistent and keep your chain alive.' },
  verse_of_day: { title: 'Verse of the Day', description: 'Scripture-focused reminder to return daily.' },
  prayer_checkin: { title: 'Prayer Check-in', description: 'Revisit requests and celebrate answered prayers.' },
  challenge_community: { title: 'Challenges & Community', description: 'Challenge and family participation nudges.' },
  weekly_insights: { title: 'Weekly Insights', description: 'Reflection and trend reminders each week.' },
  weekly_letter: { title: 'Weekly Letter', description: 'Prompt to write meaningful letters weekly.' },
  family_milestones: { title: 'Family Milestones', description: 'Celebrate group progress milestones.' },
  category_deep_dive: { title: 'Category Deep-Dive', description: 'Encourages underused gratitude categories.' },
  monthly_reflection: { title: 'Monthly Reflection', description: 'Monthly recap prompt to review your growth.' },
  achievement_progress: { title: 'Achievement Progress', description: 'Near-goal encouragement reminders.' },
  on_this_day: { title: 'On This Day', description: 'Revisit meaningful memories from prior entries.' },
  scripture_depth: { title: 'Scripture Depth', description: 'Encouragement to include scripture in entries.' },
  group_invite: { title: 'Group Invite', description: 'Invite family/friends for shared gratitude.' },
};

export function normalizeNotificationSettings(
  notifications?: Partial<UserSettings['notifications']> | null
): UserSettings['notifications'] {
  const incoming = notifications || {};

  return {
    ...DEFAULT_NOTIFICATION_SETTINGS,
    ...incoming,
    frequency:
      incoming.frequency === 'every_6_hours' || incoming.frequency === 'daily'
        ? incoming.frequency
        : DEFAULT_NOTIFICATION_SETTINGS.frequency,
    sabbathDays: Array.isArray(incoming.sabbathDays)
      ? incoming.sabbathDays
      : DEFAULT_NOTIFICATION_SETTINGS.sabbathDays,
    dailyCap:
      typeof incoming.dailyCap === 'number' && incoming.dailyCap > 0
        ? Math.min(Math.max(Math.floor(incoming.dailyCap), 1), 3)
        : DEFAULT_NOTIFICATION_SETTINGS.dailyCap,
    categories: {
      ...DEFAULT_REMINDER_CATEGORIES,
      ...(incoming.categories || {}),
    },
  };
}
