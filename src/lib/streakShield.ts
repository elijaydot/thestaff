import { format } from 'date-fns';

export const STREAK_SHIELD_STORAGE_PREFIX = 'streak_shield_';
export const STREAK_SHIELD_LOCAL_KEY = 'streak_shield_local';

export interface StreakShieldUsageRecord {
  usedAt: string;
  protectedDate: string | null;
}

function parseShieldRecord(raw: string | null): StreakShieldUsageRecord | null {
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Partial<StreakShieldUsageRecord>;
    if (typeof parsed.usedAt === 'string') {
      return {
        usedAt: parsed.usedAt,
        protectedDate: typeof parsed.protectedDate === 'string' ? parsed.protectedDate : null,
      };
    }
  } catch {
    // Backward compatibility: older versions stored a plain ISO timestamp string.
  }

  return {
    usedAt: raw,
    protectedDate: null,
  };
}

function storageKeyForUser(userId: string | null | undefined): string {
  return userId ? `${STREAK_SHIELD_STORAGE_PREFIX}${userId}` : STREAK_SHIELD_LOCAL_KEY;
}

export function getStoredStreakShieldUsage(userId?: string | null): StreakShieldUsageRecord | null {
  if (typeof window === 'undefined') return null;
  const key = storageKeyForUser(userId);
  try {
    return parseShieldRecord(localStorage.getItem(key));
  } catch {
    return null;
  }
}

export function setStoredStreakShieldUsage(usage: StreakShieldUsageRecord, userId?: string | null): void {
  if (typeof window === 'undefined') return;
  const key = storageKeyForUser(userId);
  try {
    localStorage.setItem(key, JSON.stringify(usage));
  } catch {
    // Ignore storage write failures (private mode / quota exceeded) to avoid app crash.
  }
}

export function clearStoredStreakShieldUsage(userId?: string | null): void {
  if (typeof window === 'undefined') return;
  const key = storageKeyForUser(userId);
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore storage cleanup failures.
  }
}

export function clearAllStoredStreakShieldUsage(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(STREAK_SHIELD_LOCAL_KEY);
    const keysToDelete: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(STREAK_SHIELD_STORAGE_PREFIX)) {
        keysToDelete.push(key);
      }
    }
    keysToDelete.forEach((key) => localStorage.removeItem(key));
  } catch {
    // Ignore storage cleanup failures.
  }
}

export function getShieldProtectionDateForUser(userId?: string | null): string | null {
  const usage = getStoredStreakShieldUsage(userId);
  if (!usage?.protectedDate) return null;

  // Keep date-only format normalized for streak calculations.
  if (/^\d{4}-\d{2}-\d{2}$/.test(usage.protectedDate)) {
    return usage.protectedDate;
  }

  const parsed = new Date(usage.protectedDate);
  if (Number.isNaN(parsed.getTime())) return null;
  return format(parsed, 'yyyy-MM-dd');
}
