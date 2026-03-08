import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { usePushNotifications } from '@/hooks/usePushNotifications';

export interface ChallengeNotification {
  id: string;
  roomId: string;
  type: 'member_joined' | 'day_completed';
  actorName: string | null;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export function useChallengeNotifications() {
  const { user } = useAuth();
  const { permission, showNotification: showBrowserNotification } = usePushNotifications();
  const [notifications, setNotifications] = useState<ChallengeNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchNotifications = useCallback(async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('challenge_notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      console.error('Error fetching notifications:', error);
      return;
    }

    const mapped: ChallengeNotification[] = (data || []).map((n: any) => ({
      id: n.id,
      roomId: n.room_id,
      type: n.type,
      actorName: n.actor_name,
      message: n.message,
      isRead: n.is_read,
      createdAt: n.created_at,
    }));

    setNotifications(mapped);
    setUnreadCount(mapped.filter(n => !n.isRead).length);
  }, [user]);

  // Subscribe to realtime notifications
  useEffect(() => {
    if (!user) return;

    fetchNotifications();

    const channel = supabase
      .channel('challenge-notifications')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'challenge_notifications',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          const n = payload.new as any;
          const newNotif: ChallengeNotification = {
            id: n.id,
            roomId: n.room_id,
            type: n.type,
            actorName: n.actor_name,
            message: n.message,
            isRead: false,
            createdAt: n.created_at,
          };

          setNotifications(prev => [newNotif, ...prev]);
          setUnreadCount(prev => prev + 1);

          // Show browser notification if permitted
          if (permission === 'granted') {
            try {
              new Notification('The Staff - Challenge Update', {
                body: n.message,
                icon: '/staff-favicon.png',
                tag: `challenge-${n.id}`,
              });
            } catch {
              // Browser notification failed silently
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, permission, fetchNotifications]);

  const markAsRead = useCallback(async (notificationId: string) => {
    await supabase
      .from('challenge_notifications')
      .update({ is_read: true } as any)
      .eq('id', notificationId);

    setNotifications(prev =>
      prev.map(n => n.id === notificationId ? { ...n, isRead: true } : n)
    );
    setUnreadCount(prev => Math.max(0, prev - 1));
  }, []);

  const markAllAsRead = useCallback(async () => {
    if (!user) return;

    await supabase
      .from('challenge_notifications')
      .update({ is_read: true } as any)
      .eq('is_read', false);

    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    setUnreadCount(0);
  }, [user]);

  const clearAll = useCallback(async () => {
    if (!user) return;

    await supabase
      .from('challenge_notifications')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000'); // delete all

    setNotifications([]);
    setUnreadCount(0);
  }, [user]);

  return {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    clearAll,
    refetch: fetchNotifications,
  };
}
