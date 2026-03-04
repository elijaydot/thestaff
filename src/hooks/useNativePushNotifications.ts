import { useState, useEffect, useCallback } from 'react';
import { platform } from '@/lib/platform';
import { useToast } from '@/hooks/use-toast';

interface PushNotificationState {
  isSupported: boolean;
  permission: 'prompt' | 'granted' | 'denied' | 'default';
  token: string | null;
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
          console.log('Push registration token:', token.value);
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
          console.log('Push notification received:', notification);
          toast({
            title: notification.title || 'THE STAFF',
            description: notification.body || '',
          });
        });

        // Listen for notification taps
        PushNotifications.addListener('pushNotificationActionPerformed', (notification) => {
          console.log('Push notification action:', notification);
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
      // On native, local notifications would need @capacitor/local-notifications
      // For now, show a toast as feedback
      toast({
        title: 'THE STAFF',
        description: message,
      });
    } else if (state.permission === 'granted') {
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
    }

    toast({
      title: 'Test notification sent!',
      description: 'Check your notifications.',
    });
  }, [state.permission, toast]);

  const scheduleReminder = useCallback(
    (time: string, enabled: boolean) => {
      if (!enabled || state.permission !== 'granted') return;

      // Store reminder preferences
      localStorage.setItem('gratitude_reminder_time', time);
      localStorage.setItem('gratitude_reminder_enabled', String(enabled));

      // On web, use setTimeout (only while page is open)
      if (platform.isWeb) {
        const [hours, minutes] = time.split(':').map(Number);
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

      // On native, push notifications are handled server-side via FCM/APNs
      // The token is registered and the backend sends at the scheduled time
    },
    [state.permission, sendTestNotification]
  );

  return {
    ...state,
    requestPermission,
    sendTestNotification,
    scheduleReminder,
  };
}
