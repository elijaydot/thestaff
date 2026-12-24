import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { platform } from '@/lib/platform';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { parsePushPayload, resolvePushTargetRoute } from '@/lib/notifications/pushPayload';
import { ReminderCategory, UserSettings } from '@/types/gratitude';
import { normalizeNotificationSettings } from '@/lib/reminderPreferences';
import { LocalNotifications } from '@capacitor/local-notifications';

interface PushNotificationState {
  isSupported: boolean;
  permission: 'prompt' | 'granted' | 'denied' | 'default';
  token: string | null;
}

interface NotificationDiagnostics {
  platform: {
    isNative: boolean;
    isAndroid: boolean;
    isIOS: boolean;
    os: string;
  };
  permissions: {
    pushPermission: PushNotificationState['permission'];
    localDisplayPermission?: string;
  };
  localPluginAvailable: boolean;
  pendingCount?: number;
  pendingIds?: number[];
}

type ExactAlarmStatusResult = {
  exact_alarm?: 'prompt' | 'prompt-with-rationale' | 'granted' | 'denied';
  value?: boolean;
};

const DAILY_REMINDER_NOTIFICATION_ID = 41001;
const DAILY_ENTRY_FREQUENCY_NOTIFICATION_IDS = [41001, 41101, 41102, 41103] as const;
const TEST_REMINDER_NOTIFICATION_ID = DAILY_REMINDER_NOTIFICATION_ID + 99;
const PUSH_INSTALLATION_ID_KEY = 'push_installation_id';
const REMINDER_NOTIFICATION_IDS: Record<ReminderCategory, number> = {
  daily_entry: DAILY_REMINDER_NOTIFICATION_ID,
  streaks: 41002,
  verse_of_day: 41003,
  prayer_checkin: 41004,
  challenge_community: 41005,
  weekly_insights: 41006,
  weekly_letter: 41007,
  family_milestones: 41008,
  category_deep_dive: 41009,
  monthly_reflection: 41010,
  achievement_progress: 41011,
  on_this_day: 41012,
  scripture_depth: 41013,
  group_invite: 41014,
};

const ALL_REMINDER_NOTIFICATION_IDS = Array.from(
  new Set([...Object.values(REMINDER_NOTIFICATION_IDS), ...DAILY_ENTRY_FREQUENCY_NOTIFICATION_IDS])
);

const CATEGORY_BODY_BANK: Record<ReminderCategory, string[]> = {
  daily_entry: [
    'Take a moment to record today\'s gratitude.',
    'Your staff is ready for another mark of thanksgiving.',
    'Count today\'s gifts before the day slips away.',
  ],
  streaks: [
    'Your streak is alive. Keep the chain strong today.',
    'A small entry today keeps your rhythm growing.',
    'Your consistency is a testimony. Add today\'s mark.',
  ],
  verse_of_day: [
    'A verse is waiting to shepherd your day.',
    'Let today\'s scripture shape your gratitude.',
    'Return for a fresh verse and a quiet reflection.',
  ],
  prayer_checkin: [
    'Check in on your prayers. Have you seen grace move?',
    'Revisit your prayer list and mark any answered requests.',
    'Your prayer journey matters. Take a gentle look today.',
  ],
  challenge_community: [
    'Your gratitude circle is active. Join in today.',
    'A challenge step is waiting for you.',
    'Your community is building momentum. Add your voice.',
  ],
  weekly_insights: [
    'Your weekly insights are ready. See your growth.',
    'Patterns of grace are emerging. Review your week.',
    'Reflect on this week\'s gratitude highlights.',
  ],
  weekly_letter: [
    'A thoughtful letter can bless someone this week.',
    'Set aside a moment to write from the heart.',
    'Your words can become a legacy. Write a letter today.',
  ],
  family_milestones: [
    'Your family journey is growing. Check your shared progress.',
    'A family milestone may be within reach this week.',
    'Celebrate what your group has built together.',
  ],
  category_deep_dive: [
    'Try a fresh gratitude category today for deeper reflection.',
    'Explore a category you have not visited in a while.',
    'Grow your gratitude map with a new focus.',
  ],
  monthly_reflection: [
    'Your monthly reflection is ready. Look back with wonder.',
    'Review this month\'s journey and celebrate progress.',
    'A month of grace is behind you. Reflect and give thanks.',
  ],
  achievement_progress: [
    'You are close to your next milestone. Keep going.',
    'One more faithful step moves you toward your goal.',
    'Your growth is visible. Finish strong this week.',
  ],
  on_this_day: [
    'On this day, you recorded a beautiful memory. Revisit it.',
    'A past gratitude moment is waiting to encourage you today.',
    'Remember what God did then, and mark what He is doing now.',
  ],
  scripture_depth: [
    'What verse is anchoring your heart today?',
    'Pair your gratitude with scripture for deeper reflection.',
    'A scripture note today can strengthen your journal rhythm.',
  ],
  group_invite: [
    'Invite someone to share this gratitude journey with you.',
    'A small invitation can create lasting accountability.',
    'Build your gratitude circle by inviting family or friends.',
  ],
};

const REMINDER_ROUTE_MAP: Record<ReminderCategory, string> = {
  daily_entry: '/',
  streaks: '/achievements',
  verse_of_day: '/bible',
  prayer_checkin: '/prayers',
  challenge_community: '/challenges',
  weekly_insights: '/insights',
  weekly_letter: '/letters',
  family_milestones: '/family',
  category_deep_dive: '/insights',
  monthly_reflection: '/insights',
  achievement_progress: '/achievements',
  on_this_day: '/entries',
  scripture_depth: '/bible',
  group_invite: '/family',
};

type ReminderPreferences = UserSettings['notifications'];

const CHANNELS = {
  daily: 'staff-reminders-daily',
  community: 'staff-reminders-community',
  insights: 'staff-reminders-insights',
} as const;

const LEGACY_CHANNELS = {
  daily: 'staff-reminders-daily-v2',
  community: 'staff-reminders-community-v2',
  insights: 'staff-reminders-insights-v2',
} as const;

type PlannedReminder = {
  id: number;
  category: ReminderCategory;
  title: string;
  body: string;
  schedule: Record<string, unknown>;
  channelId:
    | typeof CHANNELS.daily
    | typeof CHANNELS.community
    | typeof CHANNELS.insights
    | typeof LEGACY_CHANNELS.daily
    | typeof LEGACY_CHANNELS.community
    | typeof LEGACY_CHANNELS.insights;
};

function parseTimeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

function minutesToTime(totalMinutes: number): { hour: number; minute: number } {
  const dayMinutes = 24 * 60;
  const normalized = ((totalMinutes % dayMinutes) + dayMinutes) % dayMinutes;
  return {
    hour: Math.floor(normalized / 60),
    minute: normalized % 60,
  };
}

function nextDateForMinutes(totalMinutes: number): Date {
  const { hour, minute } = minutesToTime(totalMinutes);
  const now = new Date();
  const next = new Date(now);
  next.setHours(hour, minute, 0, 0);

  // Guard against race at the minute boundary so the first reminder is not missed.
  if (next.getTime() <= now.getTime() + 5000) {
    next.setDate(next.getDate() + 1);
  }

  return next;
}

function isInQuietHours(minutesOfDay: number, start: number, end: number): boolean {
  if (start === end) return false;
  if (start < end) {
    return minutesOfDay >= start && minutesOfDay < end;
  }
  return minutesOfDay >= start || minutesOfDay < end;
}

function adjustForQuietHours(minutesOfDay: number, preferences: ReminderPreferences): number {
  if (!preferences.quietHoursEnabled) return minutesOfDay;
  const quietStart = parseTimeToMinutes(preferences.quietHoursStart);
  const quietEnd = parseTimeToMinutes(preferences.quietHoursEnd);
  if (!isInQuietHours(minutesOfDay, quietStart, quietEnd)) return minutesOfDay;
  return quietEnd;
}

function chooseBody(category: ReminderCategory): string {
  const bank = CATEGORY_BODY_BANK[category];
  return bank[Math.floor(Math.random() * bank.length)];
}

function resolveReminderRoute(category?: ReminderCategory | null): string {
  if (!category) return '/notifications';
  return REMINDER_ROUTE_MAP[category] || '/notifications';
}

function resolveReminderRouteById(notificationId?: number | null): string {
  if (!notificationId || Number.isNaN(notificationId)) return '/notifications';
  if (notificationId === TEST_REMINDER_NOTIFICATION_ID) return '/';
  if (DAILY_ENTRY_FREQUENCY_NOTIFICATION_IDS.includes(notificationId as (typeof DAILY_ENTRY_FREQUENCY_NOTIFICATION_IDS)[number])) {
    return '/';
  }

  const match = (Object.entries(REMINDER_NOTIFICATION_IDS) as Array<[ReminderCategory, number]>).find(
    ([, id]) => id === notificationId
  );
  if (!match) return '/notifications';

  const [category] = match;
  return resolveReminderRoute(category);
}

function resolveLocalReminderRoute(payload: Record<string, unknown> | null): string {
  const routeFromPayload = typeof payload?.targetRoute === 'string' ? payload.targetRoute : null;
  if (routeFromPayload) return routeFromPayload;

  const category = typeof payload?.type === 'string' ? (payload.type as ReminderCategory) : null;
  if (category) return resolveReminderRoute(category);

  const rawId = payload?.id;
  const numericId = typeof rawId === 'number' ? rawId : Number(rawId);
  return resolveReminderRouteById(Number.isFinite(numericId) ? numericId : null);
}

function hasExactAlarmAccess(result?: ExactAlarmStatusResult | null): boolean {
  if (!result) return true;
  if (typeof result.exact_alarm === 'string') {
    return result.exact_alarm === 'granted';
  }
  if (typeof result.value === 'boolean') {
    return result.value;
  }
  return true;
}

function buildReminderPlan(time: string, preferences: ReminderPreferences): PlannedReminder[] {
  const baselineMinutes = parseTimeToMinutes(time);
  const categories = preferences.categories;

  const cappedDailyCandidates: Array<{ category: ReminderCategory; offsetMinutes: number }> = [
    { category: 'daily_entry', offsetMinutes: 0 },
    { category: 'verse_of_day', offsetMinutes: -30 },
  ] satisfies Array<{ category: ReminderCategory; offsetMinutes: number }>;
  const enabledDailyCandidates = cappedDailyCandidates.filter((item) => categories[item.category]);

  const selectedDaily = enabledDailyCandidates.slice(0, Math.max(1, preferences.dailyCap));

  // Streak reminders are explicitly user-controlled and should not disappear due to cap ordering.
  if (categories.streaks) {
    selectedDaily.push({ category: 'streaks', offsetMinutes: 240 });
  }

  const reminders: PlannedReminder[] = [];

  for (const item of selectedDaily) {
    const candidateMinutes = baselineMinutes + item.offsetMinutes;

    if (item.category === 'daily_entry' && preferences.frequency === 'every_6_hours') {
      DAILY_ENTRY_FREQUENCY_NOTIFICATION_IDS.forEach((notificationId, index) => {
        const slotMinutes = candidateMinutes + index * 360;
        reminders.push({
          id: notificationId,
          category: item.category,
          title: 'THE STAFF',
          body: chooseBody(item.category),
          schedule: {
            at: nextDateForMinutes(slotMinutes),
            every: 'day',
            allowWhileIdle: true,
          },
          channelId: CHANNELS.daily,
        });
      });
      continue;
    }

    const adjustedMinutes =
      item.category === 'daily_entry'
        ? candidateMinutes
        : adjustForQuietHours(candidateMinutes, preferences);
    reminders.push({
      id: REMINDER_NOTIFICATION_IDS[item.category],
      category: item.category,
      title: 'THE STAFF',
      body: chooseBody(item.category),
      schedule: {
        at: nextDateForMinutes(adjustedMinutes),
        every: 'day',
        allowWhileIdle: true,
      },
      channelId: CHANNELS.daily,
    });
  }

  const weeklyConfigs: Array<{
    category: ReminderCategory;
    weekday: number;
    offsetMinutes: number;
    channelId: PlannedReminder['channelId'];
  }> = [
    { category: 'prayer_checkin', weekday: 4, offsetMinutes: 60, channelId: CHANNELS.insights },
    { category: 'challenge_community', weekday: 2, offsetMinutes: 120, channelId: CHANNELS.community },
    { category: 'weekly_insights', weekday: 1, offsetMinutes: 90, channelId: CHANNELS.insights },
    { category: 'weekly_letter', weekday: 0, offsetMinutes: 180, channelId: CHANNELS.insights },
    { category: 'family_milestones', weekday: 6, offsetMinutes: 150, channelId: CHANNELS.community },
    { category: 'category_deep_dive', weekday: 1, offsetMinutes: 210, channelId: CHANNELS.insights },
    { category: 'achievement_progress', weekday: 4, offsetMinutes: 180, channelId: CHANNELS.insights },
    { category: 'on_this_day', weekday: 3, offsetMinutes: 120, channelId: CHANNELS.insights },
    { category: 'scripture_depth', weekday: 3, offsetMinutes: 75, channelId: CHANNELS.insights },
    { category: 'group_invite', weekday: 6, offsetMinutes: 90, channelId: CHANNELS.community },
  ];

  for (const item of weeklyConfigs) {
    if (!categories[item.category]) continue;
    const adjustedMinutes = adjustForQuietHours(baselineMinutes + item.offsetMinutes, preferences);
    const { hour, minute } = minutesToTime(adjustedMinutes);
    reminders.push({
      id: REMINDER_NOTIFICATION_IDS[item.category],
      category: item.category,
      title: 'THE STAFF',
      body: chooseBody(item.category),
      schedule: {
        on: { weekday: item.weekday, hour, minute },
        repeats: true,
        allowWhileIdle: true,
      },
      channelId: item.channelId,
    });
  }

  if (categories.monthly_reflection) {
    const adjustedMinutes = adjustForQuietHours(baselineMinutes + 180, preferences);
    const { hour, minute } = minutesToTime(adjustedMinutes);
    reminders.push({
      id: REMINDER_NOTIFICATION_IDS.monthly_reflection,
      category: 'monthly_reflection',
      title: 'THE STAFF',
      body: chooseBody('monthly_reflection'),
      schedule: {
        on: { day: 28, hour, minute },
        repeats: true,
        allowWhileIdle: true,
      },
      channelId: CHANNELS.insights,
    });
  }

  return reminders;
}

let nativePushListenersRegistered = false;
let nativeLocalListenersRegistered = false;

function getOrCreatePushInstallationId() {
  const existing = localStorage.getItem(PUSH_INSTALLATION_ID_KEY);
  if (existing) return existing;

  const generated =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `push-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  localStorage.setItem(PUSH_INSTALLATION_ID_KEY, generated);
  return generated;
}

export function getStoredReminderSettings() {
  const normalized = normalizeNotificationSettings({
    enabled: localStorage.getItem('gratitude_reminder_enabled') === 'true',
    reminderTime: localStorage.getItem('gratitude_reminder_time') || '09:00',
  });

  return {
    enabled: normalized.enabled,
    time: normalized.reminderTime,
    preferences: normalized,
  };
}

function getLocalNotificationsPlugin(): any | null {
  const cap = (window as any)?.Capacitor;
  if (!cap?.isNativePlatform?.()) return null;
  return cap?.Plugins?.LocalNotifications || null;
}

function getLocalNotificationsModule(): any | null {
  if (!platform.isNative) return null;

  // Do not return this through an async boundary; Capacitor plugin proxies expose
  // dynamic properties and can be treated as thenables by Promise resolution.
  if (LocalNotifications) return LocalNotifications;
  return getLocalNotificationsPlugin();
}

async function ensureAndroidChannels(localNotifications: any) {
  if (!platform.isAndroid || !localNotifications?.createChannel) return;

  const channelDefinitions = [
    {
      id: CHANNELS.daily,
      name: 'Daily Reminders',
      description: 'Daily gratitude and streak reminders',
      importance: 5,
      visibility: 1,
      sound: 'default',
    },
    {
      id: CHANNELS.community,
      name: 'Community Reminders',
      description: 'Challenge and family engagement alerts',
      importance: 5,
      visibility: 1,
      sound: 'default',
    },
    {
      id: CHANNELS.insights,
      name: 'Insights & Reflection',
      description: 'Weekly and monthly insight reminders',
      importance: 4,
      visibility: 1,
      sound: 'default',
    },
  ];

  for (const channel of channelDefinitions) {
    try {
      await localNotifications.createChannel(channel);
    } catch {
      // Channel may already exist or creation may be unsupported on some devices.
    }
  }
}

/**
 * Platform-aware push notifications hook.
 * Uses @capacitor/push-notifications on native, Web Notification API on web.
 */
export function useNativePushNotifications() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const installationId = useMemo(getOrCreatePushInstallationId, []);
  const previousUserIdRef = useRef<string | null>(null);
  const trackedOpenKeysRef = useRef<Set<string>>(new Set());
  const exactAlarmNoticeShownRef = useRef(false);
  const [state, setState] = useState<PushNotificationState>({
    isSupported: false,
    permission: 'default',
    token: null,
  });

  const trackPushEvent = useCallback(
    async (
      eventType: 'native_received' | 'native_tap' | 'deep_link_open',
      payload: Record<string, unknown> | null,
      routeOverride?: string
    ) => {
      if (!user?.id) return;

      const parsed = parsePushPayload(payload);
      const fallbackRoute = routeOverride || resolvePushTargetRoute(payload);
      const targetRoute = parsed.targetRoute || fallbackRoute;

      const { error } = await supabase.from('push_notification_events').insert({
        user_id: user.id,
        installation_id: installationId,
        platform: platform.os,
        event_type: eventType,
        notification_id: parsed.notificationId ?? undefined,
        campaign_id: parsed.campaignId ?? undefined,
        notification_type: parsed.type ?? undefined,
        target_route: targetRoute ?? undefined,
        target_id: parsed.targetId ?? undefined,
        raw_payload: (payload as any) ?? undefined,
      });

      if (error) {
        console.error('Failed to track push notification event:', error);
      }
    },
    [installationId, user?.id]
  );

  const upsertPushToken = useCallback(
    async (tokenValue: string) => {
      if (!user?.id || !tokenValue) return;

      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || null;
      const locale = typeof navigator !== 'undefined' ? navigator.language || null : null;

      const payload = {
        user_id: user.id,
        token: tokenValue,
        platform: platform.os,
        installation_id: installationId,
        timezone,
        locale,
        app_version: null,
        device_name: null,
        device_model: null,
        os_version: null,
        is_active: true,
        last_seen_at: new Date().toISOString(),
      };

      const { error } = await supabase
        .from('push_tokens')
        .upsert(payload, { onConflict: 'user_id,token' });

      if (error) {
        console.error('Failed to upsert push token:', error);
      }
    },
    [installationId, user?.id]
  );

  const deactivateInstallationTokens = useCallback(
    async (userId: string) => {
      if (!userId) return;

      const { error } = await supabase
        .from('push_tokens')
        .update({
          is_active: false,
          last_seen_at: new Date().toISOString(),
        })
        .eq('user_id', userId)
        .eq('installation_id', installationId)
        .eq('platform', platform.os);

      if (error) {
        console.error('Failed to deactivate push token installation:', error);
      }
    },
    [installationId]
  );

  const registerNativeListeners = useCallback(async () => {
    if (nativePushListenersRegistered) return;
    if (!platform.isNative || !platform.isPluginAvailable('PushNotifications')) return;

    const { PushNotifications } = await import('@capacitor/push-notifications');

    PushNotifications.addListener('registration', (token) => {
      setState((s) => ({
        ...s,
        permission: 'granted',
        token: token.value,
      }));

      void upsertPushToken(token.value);
    });

    PushNotifications.addListener('registrationError', (error) => {
      console.error('Push registration error:', error);
    });

    PushNotifications.addListener('pushNotificationReceived', (notification) => {
      toast({
        title: notification.title || 'THE STAFF',
        description: notification.body || '',
      });

      const payload =
        ((notification?.data as Record<string, unknown> | undefined) ||
          ((notification as any)?.extra as Record<string, unknown> | undefined)) ||
        null;
      void trackPushEvent('native_received', payload);
    });

    PushNotifications.addListener('pushNotificationActionPerformed', (notificationAction) => {
      const payload =
        ((notificationAction?.notification?.data as Record<string, unknown> | undefined) ||
          ((notificationAction?.notification as any)?.extra as Record<string, unknown> | undefined)) ||
        null;
      void trackPushEvent('native_tap', payload);
      navigate(resolvePushTargetRoute(payload));
    });

    nativePushListenersRegistered = true;
  }, [navigate, toast, trackPushEvent, upsertPushToken]);

  const registerNativeLocalNotificationListeners = useCallback(() => {
    if (nativeLocalListenersRegistered) return;
    if (!platform.isNative) return;

    const localNotifications = getLocalNotificationsModule();
    if (!localNotifications?.addListener) return;

    localNotifications.addListener('localNotificationActionPerformed', (event: any) => {
      const notification = event?.notification;
      const payload =
        ((notification?.extra as Record<string, unknown> | undefined) ||
          (notification?.data as Record<string, unknown> | undefined) ||
          (event?.extra as Record<string, unknown> | undefined)) ||
        null;

      const notificationId =
        typeof notification?.id === 'number' ? notification.id : Number(notification?.id ?? NaN);

      const route = payload
        ? resolveLocalReminderRoute(payload)
        : resolveReminderRouteById(Number.isFinite(notificationId) ? notificationId : null);

      const trackedPayload = payload || {
        id: Number.isFinite(notificationId) ? notificationId : null,
      };

      void trackPushEvent('native_tap', trackedPayload, route);
      navigate(route);
    });

    nativeLocalListenersRegistered = true;
  }, [navigate, trackPushEvent]);

  useEffect(() => {
    if (platform.isNative && platform.isPluginAvailable('PushNotifications')) {
      setState((s) => ({ ...s, isSupported: true }));
      void (async () => {
        await checkNativePermission();
        try {
          const { PushNotifications } = await import('@capacitor/push-notifications');
          const permission = await PushNotifications.checkPermissions();
          if (permission.receive === 'granted') {
            await registerNativeListeners();
            await PushNotifications.register();
          }
        } catch {}
      })();
    } else if ('Notification' in window) {
      setState((s) => ({
        ...s,
        isSupported: true,
        permission: Notification.permission as any,
      }));
    }
  }, [registerNativeListeners]);

  useEffect(() => {
    if (!platform.isNative) return;
    registerNativeLocalNotificationListeners();
  }, [registerNativeLocalNotificationListeners]);

  useEffect(() => {
    if (state.token && user?.id) {
      void upsertPushToken(state.token);
    }
  }, [state.token, upsertPushToken, user?.id]);

  useEffect(() => {
    const previousUserId = previousUserIdRef.current;
    if (previousUserId && !user?.id) {
      void deactivateInstallationTokens(previousUserId);
    }
    previousUserIdRef.current = user?.id || null;
  }, [deactivateInstallationTokens, user?.id]);

  useEffect(() => {
    if (!user?.id) return;

    const search = new URLSearchParams(location.search);
    if (search.get('source') !== 'push') return;

    const key = `${location.pathname}?${location.search}`;
    if (trackedOpenKeysRef.current.has(key)) return;
    trackedOpenKeysRef.current.add(key);

    const payload = {
      type: search.get('pushType') || null,
      targetId: search.get('targetId') || null,
      notificationId: search.get('notificationId') || null,
      route: `${location.pathname}${location.search}`,
    } as Record<string, unknown>;

    void trackPushEvent('deep_link_open', payload, `${location.pathname}${location.search}`);
  }, [location.pathname, location.search, trackPushEvent, user?.id]);

  const checkNativePermission = async () => {
    try {
      const { PushNotifications } = await import('@capacitor/push-notifications');
      const result = await PushNotifications.checkPermissions();
      setState((s) => ({
        ...s,
        permission: result.receive as any,
      }));
    } catch {}
  };

  const requestPermission = useCallback(async (): Promise<boolean> => {
    // === Native Push ===
    if (platform.isNative && platform.isPluginAvailable('PushNotifications')) {
      try {
        const { PushNotifications } = await import('@capacitor/push-notifications');

        const permResult = await PushNotifications.requestPermissions();
        if (permResult.receive !== 'granted') {
          toast({
            title: 'Notifications blocked',
            description: 'Please enable notifications in your device settings.',
            variant: 'destructive',
          });
          setState((s) => ({ ...s, permission: 'denied' }));
          return false;
        }

        await registerNativeListeners();
        await PushNotifications.register();

        toast({
          title: 'Notifications enabled! 🔔',
          description: "You'll receive daily gratitude reminders.",
        });

        return true;
      } catch (error) {
        console.error('Push notification setup error:', error);
        return false;
      }
    }

    // === Web Notifications ===
    if (!('Notification' in window)) {
      toast({
        title: 'Not supported',
        description: 'Push notifications are not supported in this browser.',
        variant: 'destructive',
      });
      return false;
    }

    try {
      const result = await Notification.requestPermission();
      setState((s) => ({ ...s, permission: result as any }));

      if (result === 'granted') {
        toast({
          title: 'Notifications enabled! 🔔',
          description: "You'll receive daily gratitude reminders.",
        });

        // Register service worker
        if ('serviceWorker' in navigator) {
          try {
            await navigator.serviceWorker.register('/sw.js');
          } catch {}
        }

        return true;
      }

      if (result === 'denied') {
        toast({
          title: 'Notifications blocked',
          description: 'Please enable notifications in your browser settings.',
          variant: 'destructive',
        });
      }

      return false;
    } catch {
      return false;
    }
  }, [registerNativeListeners, toast]);

  const sendTestNotification = useCallback(() => {
    const messages = [
      'What blessing can you name today?',
      'Take a moment to count your blessings.',
      "Your rod and staff are waiting...",
      'A grateful heart is a magnet for miracles.',
      'What made you smile today?',
      "Record today's gift of grace.",
    ];
    const message = messages[Math.floor(Math.random() * messages.length)];

    if (platform.isNative) {
      void (async () => {
        const localNotifications = getLocalNotificationsModule();
        if (localNotifications) {
          try {
            const permissionResult = await localNotifications.checkPermissions?.();
            if (permissionResult?.display !== 'granted') {
              const requested = await localNotifications.requestPermissions?.();
              if (requested?.display !== 'granted') {
                toast({
                  title: 'Reminder permission needed',
                  description: 'Enable notifications to run a test reminder.',
                  variant: 'destructive',
                });
                return;
              }
            }

            await ensureAndroidChannels(localNotifications);
            await localNotifications.schedule({
              notifications: [
                {
                  id: TEST_REMINDER_NOTIFICATION_ID,
                  title: 'THE STAFF',
                  body: message,
                  schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true },
                  channelId: CHANNELS.daily,
                  extra: {
                    id: TEST_REMINDER_NOTIFICATION_ID,
                    type: 'daily_entry',
                    targetRoute: '/',
                  },
                },
              ],
            });

            toast({
              title: 'Test notification sent!',
              description: 'Check your notifications in about 5 seconds.',
            });
          } catch {
            toast({
              title: 'Test notification failed',
              description: 'Could not schedule the native test notification.',
              variant: 'destructive',
            });
            return;
          }
        } else {
          toast({
            title: 'Local notifications unavailable',
            description: 'Could not access native notification plugin.',
            variant: 'destructive',
          });
          return;
        }
      })();
      return;
    }

    if (state.permission === 'granted') {
      const notification = new Notification('THE STAFF', {
        body: message,
        icon: '/staff-favicon.png',
        badge: '/staff-favicon.png',
        tag: 'gratitude-reminder',
      });
      notification.onclick = () => {
        window.focus();
        notification.close();
      };

      toast({
        title: 'Test notification sent!',
        description: 'Check your notifications.',
      });
    }
  }, [state.permission, toast]);

  const scheduleReminder = useCallback(
    async (time: string, enabled: boolean, preferences?: Partial<UserSettings['notifications']>) => {
      const normalizedPreferences = normalizeNotificationSettings({
        ...preferences,
        reminderTime: time,
        enabled,
      });

      // Store reminder preferences
      localStorage.setItem('gratitude_reminder_time', time);
      localStorage.setItem('gratitude_reminder_enabled', String(enabled));

      if (!enabled) {
        if (platform.isNative) {
          const localNotifications = getLocalNotificationsModule();
          if (localNotifications) {
            const allNotificationIds = ALL_REMINDER_NOTIFICATION_IDS.map((id) => ({ id }));
            await localNotifications.cancel({ notifications: allNotificationIds });
          }
        }
        return;
      }

      if (platform.isNative) {
        const localNotifications = getLocalNotificationsModule();
        if (localNotifications) {
          try {
            const permissionResult = await localNotifications.checkPermissions();
            if (permissionResult?.display !== 'granted') {
              const requested = await localNotifications.requestPermissions();
              if (requested?.display !== 'granted') {
                toast({
                  title: 'Reminder permission needed',
                  description: 'Enable notifications to schedule daily reminders.',
                  variant: 'destructive',
                });
                return;
              }
            }

            await ensureAndroidChannels(localNotifications);

            const allNotificationIds = ALL_REMINDER_NOTIFICATION_IDS.map((id) => ({ id }));
            await localNotifications.cancel({ notifications: allNotificationIds });

            const plannedReminders = buildReminderPlan(time, normalizedPreferences).map((plan) => ({
              id: plan.id,
              title: plan.title,
              body: plan.body,
              channelId: plan.channelId,
              schedule: plan.schedule,
              extra: {
                type: plan.category,
                targetRoute: resolveReminderRoute(plan.category),
                reminderTime: time,
                dailyCap: normalizedPreferences.dailyCap,
              },
            }));

            await localNotifications.schedule({ notifications: plannedReminders });

            const pending = await localNotifications.getPending?.();
            if (pending?.notifications?.length === 0) {
              toast({
                title: 'No reminders scheduled',
                description: 'Please disable quiet hours temporarily and retry.',
                variant: 'destructive',
              });
              return;
            }

            const exactAlarmStatus =
              (await localNotifications.checkExactNotificationSetting?.()) as ExactAlarmStatusResult | undefined;
            const hasExactAlarms = hasExactAlarmAccess(exactAlarmStatus);

            if (!hasExactAlarms && !exactAlarmNoticeShownRef.current) {
              exactAlarmNoticeShownRef.current = true;
              toast({
                title: 'Allow exact alarms for precise reminder time',
                description:
                  'Your device may delay reminders by a few minutes if exact alarms are restricted.',
              });
            }
          } catch (error) {
            console.error('Native reminder scheduling failed:', error);
            toast({
              title: 'Could not schedule reminder',
              description: 'Reminder scheduling failed on this device.',
              variant: 'destructive',
            });
          }
        }
        return;
      }

      if (platform.isWeb && state.permission !== 'granted') {
        toast({
          title: 'Reminder permission needed',
          description: 'Enable browser notifications to schedule reminders on web.',
          variant: 'destructive',
        });
        return;
      }

      // On web, use setTimeout (only while page is open)
      if (platform.isWeb) {
        const now = new Date();
        const reminderTime = new Date(now);
        const [hours, minutes] = time.split(':').map(Number);
        const adjustedMinutes = adjustForQuietHours(hours * 60 + minutes, normalizedPreferences);
        const adjustedTime = minutesToTime(adjustedMinutes);
        reminderTime.setHours(adjustedTime.hour, adjustedTime.minute, 0, 0);

        if (reminderTime <= now) {
          reminderTime.setDate(reminderTime.getDate() + 1);
        }

        const msUntilReminder = reminderTime.getTime() - now.getTime();

        const existingTimeout = window.sessionStorage.getItem('reminder_timeout');
        if (existingTimeout) clearTimeout(Number(existingTimeout));

        const timeoutId = setTimeout(() => {
          sendTestNotification();
          scheduleReminder(time, enabled);
        }, msUntilReminder);

        window.sessionStorage.setItem('reminder_timeout', String(timeoutId));
      }

      // On native, local notifications are scheduled above.
    },
    [state.permission, sendTestNotification, toast]
  );

  const getNotificationDiagnostics = useCallback(async (): Promise<NotificationDiagnostics> => {
    const diagnostics: NotificationDiagnostics = {
      platform: {
        isNative: platform.isNative,
        isAndroid: platform.isAndroid,
        isIOS: platform.isIOS,
        os: platform.os,
      },
      permissions: {
        pushPermission: state.permission,
      },
      localPluginAvailable: false,
    };

    if (!platform.isNative) {
      return diagnostics;
    }

    const localNotifications = getLocalNotificationsModule();
    diagnostics.localPluginAvailable = Boolean(localNotifications);

    if (!localNotifications) {
      return diagnostics;
    }

    try {
      const localPermission = await localNotifications.checkPermissions?.();
      diagnostics.permissions.localDisplayPermission = localPermission?.display;
    } catch {
      diagnostics.permissions.localDisplayPermission = 'unknown';
    }

    try {
      const pending = await localNotifications.getPending?.();
      diagnostics.pendingCount = pending?.notifications?.length || 0;
      diagnostics.pendingIds = (pending?.notifications || [])
        .map((item: { id?: number }) => item.id)
        .filter((id: number | undefined): id is number => typeof id === 'number');
    } catch {
      diagnostics.pendingCount = -1;
    }

    return diagnostics;
  }, [state.permission]);

  return {
    ...state,
    requestPermission,
    sendTestNotification,
    scheduleReminder,
    getNotificationDiagnostics,
  };
}
