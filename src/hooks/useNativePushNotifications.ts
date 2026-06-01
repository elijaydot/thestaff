import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { platform } from '@/lib/platform';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { parsePushPayload, resolvePushTargetRoute } from '@/lib/notifications/pushPayload';

interface PushNotificationState {
  isSupported: boolean;
  permission: 'prompt' | 'granted' | 'denied' | 'default';
  token: string | null;
}

const DAILY_REMINDER_NOTIFICATION_ID = 41001;
const PUSH_INSTALLATION_ID_KEY = 'push_installation_id';

let nativePushListenersRegistered = false;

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
  return {
    enabled: localStorage.getItem('gratitude_reminder_enabled') === 'true',
    time: localStorage.getItem('gratitude_reminder_time') || '09:00',
  };
}

function getLocalNotificationsPlugin(): any | null {
  const cap = (window as any)?.Capacitor;
  if (!cap?.isNativePlatform?.()) return null;
  return cap?.Plugins?.LocalNotifications || null;
}

async function getLocalNotificationsModule(): Promise<any | null> {
  try {
    const mod = await import('@capacitor/local-notifications');
    return mod?.LocalNotifications || null;
  } catch {
    return getLocalNotificationsPlugin();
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
        const localNotifications = await getLocalNotificationsModule();
        if (localNotifications) {
          try {
            await localNotifications.schedule({
              notifications: [
                {
                  id: DAILY_REMINDER_NOTIFICATION_ID + 99,
                  title: 'THE STAFF',
                  body: message,
                  schedule: { at: new Date(Date.now() + 2000), allowWhileIdle: true },
                  extra: { type: 'test_reminder' },
                },
              ],
            });
          } catch {
            toast({
              title: 'THE STAFF',
              description: message,
            });
          }
        } else {
          toast({
            title: 'THE STAFF',
            description: message,
          });
        }

        toast({
          title: 'Test notification sent!',
          description: 'Check your notifications.',
        });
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
    async (time: string, enabled: boolean) => {
      const [hours, minutes] = time.split(':').map(Number);

      // Store reminder preferences
      localStorage.setItem('gratitude_reminder_time', time);
      localStorage.setItem('gratitude_reminder_enabled', String(enabled));

      if (!enabled || state.permission !== 'granted') {
        if (platform.isNative) {
          const localNotifications = await getLocalNotificationsModule();
          if (localNotifications) {
            await localNotifications.cancel({ notifications: [{ id: DAILY_REMINDER_NOTIFICATION_ID }] });
          }
        }
        return;
      }

      if (platform.isNative) {
        const localNotifications = await getLocalNotificationsModule();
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

            await localNotifications.cancel({ notifications: [{ id: DAILY_REMINDER_NOTIFICATION_ID }] });
            await localNotifications.schedule({
              notifications: [
                {
                  id: DAILY_REMINDER_NOTIFICATION_ID,
                  title: 'THE STAFF',
                  body: 'Take a moment to record today\'s gratitude.',
                  schedule: {
                    on: { hour: hours, minute: minutes },
                    repeats: true,
                    allowWhileIdle: true,
                  },
                  extra: { type: 'daily_reminder', reminderTime: time },
                },
              ],
            });

            const canBypassDnd = await localNotifications.checkExactNotificationSetting?.();
            if (canBypassDnd?.value === false) {
              toast({
                title: 'Reminder scheduled',
                description: 'Android battery/DND settings may still delay alerts while the device is idle.',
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

      // On web, use setTimeout (only while page is open)
      if (platform.isWeb) {
        const now = new Date();
        const reminderTime = new Date(now);
        reminderTime.setHours(hours, minutes, 0, 0);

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

  return {
    ...state,
    requestPermission,
    sendTestNotification,
    scheduleReminder,
  };
}
