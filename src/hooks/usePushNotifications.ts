import { useState, useEffect, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';

export function usePushNotifications() {
  const { toast } = useToast();
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [isSupported, setIsSupported] = useState(false);

  useEffect(() => {
    // Check if push notifications are supported
    const supported = 'Notification' in window && 'serviceWorker' in navigator;
    setIsSupported(supported);
    
    if (supported) {
      setPermission(Notification.permission);
    }
  }, []);

  const requestPermission = useCallback(async () => {
    if (!isSupported) {
      toast({
        title: "Not supported",
        description: "Push notifications are not supported in this browser.",
        variant: "destructive",
      });
      return false;
    }

    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      
      if (result === 'granted') {
        toast({
          title: "Notifications enabled! 🔔",
          description: "You'll receive daily gratitude reminders.",
        });
        
        // Register service worker for push notifications
        if ('serviceWorker' in navigator) {
          try {
            await navigator.serviceWorker.register('/sw.js');
          } catch (swError) {
            console.log('Service worker not registered:', swError);
          }
        }
        
        return true;
      } else if (result === 'denied') {
        toast({
          title: "Notifications blocked",
          description: "Please enable notifications in your browser settings.",
          variant: "destructive",
        });
        return false;
      }
      
      return false;
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      return false;
    }
  }, [isSupported, toast]);

  const scheduleReminder = useCallback((time: string, enabled: boolean) => {
    if (!enabled || permission !== 'granted') return;

    // Store reminder time for service worker
    localStorage.setItem('gratitude_reminder_time', time);
    localStorage.setItem('gratitude_reminder_enabled', String(enabled));

    // Calculate time until next reminder
    const [hours, minutes] = time.split(':').map(Number);
    const now = new Date();
    const reminderTime = new Date(now);
    reminderTime.setHours(hours, minutes, 0, 0);
    
    // If time has passed today, schedule for tomorrow
    if (reminderTime <= now) {
      reminderTime.setDate(reminderTime.getDate() + 1);
    }
    
    const msUntilReminder = reminderTime.getTime() - now.getTime();
    
    // Clear any existing timeout
    const existingTimeout = window.sessionStorage.getItem('reminder_timeout');
    if (existingTimeout) {
      clearTimeout(Number(existingTimeout));
    }
    
    // Set a timeout (note: this only works while the page is open)
    // For true background notifications, a service worker with push subscription is needed
    const timeoutId = setTimeout(() => {
      showNotification();
      // Reschedule for next day
      scheduleReminder(time, enabled);
    }, msUntilReminder);
    
    window.sessionStorage.setItem('reminder_timeout', String(timeoutId));
  }, [permission]);

  const showNotification = useCallback(() => {
    if (permission !== 'granted') return;

    const messages = [
      "What blessing can you name today?",
      "Take a moment to count your blessings.",
      "Your rod and staff are waiting...",
      "A grateful heart is a magnet for miracles.",
      "What made you smile today?",
      "Record today's gift of grace.",
    ];

    const message = messages[Math.floor(Math.random() * messages.length)];

    const notification = new Notification('THE STAFF', {
      body: message,
      icon: '/staff-favicon.png',
      badge: '/staff-favicon.png',
      tag: 'gratitude-reminder',
      requireInteraction: false,
    });

    notification.onclick = () => {
      window.focus();
      notification.close();
    };
  }, [permission]);

  const sendTestNotification = useCallback(() => {
    if (permission !== 'granted') {
      toast({
        title: "Enable notifications first",
        description: "Please enable notifications to receive reminders.",
        variant: "destructive",
      });
      return;
    }

    showNotification();
    toast({
      title: "Test notification sent!",
      description: "Check your notifications.",
    });
  }, [permission, showNotification, toast]);

  return {
    isSupported,
    permission,
    requestPermission,
    scheduleReminder,
    sendTestNotification,
    showNotification,
  };
}
