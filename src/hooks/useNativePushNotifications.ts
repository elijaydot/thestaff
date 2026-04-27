import { useState, useEffect, useCallback } from 'react';
import { platform } from '@/lib/platform';
import { useToast } from '@/hooks/use-toast';

interface PushNotificationState {
  isSupported: boolean;
  permission: 'prompt' | 'granted' | 'denied' | 'default';
  token: string | null;
}

const DAILY_REMINDER_NOTIFICATION_ID = 41001;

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
  const [state, setState] = useState<PushNotificationState>({
    isSupported: false,
    permission: 'default',
    token: null,
  });

  useEffect(() => {
    if (platform.isNative && platform.isPluginAvailable('PushNotifications')) {
      setState((s) => ({ ...s, isSupported: true }));
      checkNativePermission();
    } else if ('Notification' in window) {
      setState((s) => ({
        ...s,
        isSupported: true,
        permission: Notification.permission as any,
      }));
    }
  }, []);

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

        // Register for push
        await PushNotifications.register();

        // Listen for registration token
        PushNotifications.addListener('registration', (token) => {
          // Push registration token received
          setState((s) => ({
            ...s,
            permission: 'granted',
            token: token.value,
          }));

          // TODO: Store token in database for server-side push
          // await supabase.from('push_tokens').upsert({ user_id, token: token.value, platform: platform.os });
        });

        PushNotifications.addListener('registrationError', (error) => {
          console.error('Push registration error:', error);
        });

        // Listen for incoming notifications
        PushNotifications.addListener('pushNotificationReceived', (notification) => {
          // Push notification received
          toast({
            title: notification.title || 'THE STAFF',
            description: notification.body || '',
          });
        });

        // Listen for notification taps
        PushNotifications.addListener('pushNotificationActionPerformed', (notification) => {
          // Push notification action performed
          // Navigate to relevant page based on notification data
          window.location.href = '/';
        });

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
  }, [toast]);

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
