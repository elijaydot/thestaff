import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { usePushNotifications } from '@/hooks/usePushNotifications';

export interface GlobalNotification {
  id: string;
  source: 'challenge' | 'broadcast' | 'letter' | 'achievement';
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  meta?: Record<string, any>;
}

export function useGlobalNotifications() {
  const { user } = useAuth();
  const { permission } = usePushNotifications();
  const [notifications, setNotifications] = useState<GlobalNotification[]>([]);
  const [loading, setLoading] = useState(true);

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const fetchAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    const [challengeRes, broadcastRes, lettersRes, broadcastReadsRes] = await Promise.all([
      supabase
        .from('challenge_notifications')
        .select('id, type, message, is_read, created_at, actor_name, room_id')
        .order('created_at', { ascending: false })
        .limit(30),
      supabase
        .from('notifications')
        .select('id, title, message, type, is_read, created_at, target_user_id')
        .order('created_at', { ascending: false })
        .limit(20),
      supabase
        .from('gratitude_letters')
        .select('id, sender_name, subject, created_at, recipient_user_id')
        .eq('recipient_user_id', user.id)
        .eq('is_sent', true)
        .order('created_at', { ascending: false })
        .limit(10),
      supabase
        .from('notification_reads' as any)
        .select('notification_id')
    ]);

    const broadcastReadIds = new Set((broadcastReadsRes.data || []).map((r: any) => r.notification_id));

    const items: GlobalNotification[] = [];

    (challengeRes.data || []).forEach(n => {
      items.push({
        id: `challenge-${n.id}`,
        source: 'challenge',
        type: n.type,
        title: 'Challenge Update',
        message: n.message,
        isRead: n.is_read,
        createdAt: n.created_at,
        meta: { roomId: n.room_id },
      });
    });

    (broadcastRes.data || []).forEach(n => {
      const isBroadcast = !(n as any).target_user_id;
      const isRead = isBroadcast ? broadcastReadIds.has(n.id) : n.is_read;
      items.push({
        id: `broadcast-${n.id}`,
        source: 'broadcast',
        type: n.type,
        title: n.title,
        message: n.message,
        isRead: isRead,
        createdAt: n.created_at,
      });
    });

    (lettersRes.data || []).forEach(l => {
      items.push({
        id: `letter-${l.id}`,
        source: 'letter',
        type: 'received_letter',
        title: 'New Gratitude Letter',
        message: `${l.sender_name || 'Someone'} sent you "${l.subject || 'A Letter of Gratitude'}"`,
        isRead: false, // letters don't have is_read yet; treat as unread
        createdAt: l.created_at,
      });
    });

    items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    setNotifications(items);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  // Realtime for challenge_notifications
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('global-notifications')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'challenge_notifications',
        filter: `user_id=eq.${user.id}`,
      }, (payload) => {
        const n = payload.new as any;
        const item: GlobalNotification = {
          id: `challenge-${n.id}`,
          source: 'challenge',
          type: n.type,
          title: 'Challenge Update',
          message: n.message,
          isRead: false,
          createdAt: n.created_at,
          meta: { roomId: n.room_id },
        };
        setNotifications(prev => [item, ...prev]);

        if (permission === 'granted') {
          try {
            new Notification('The Staff - Challenge Update', {
              body: n.message,
              icon: '/staff-favicon.png',
            });
          } catch { /* silent */ }
        }
      })
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
      }, (payload) => {
        const n = payload.new as any;
        if (n.target_user_id && n.target_user_id !== user.id) return;
        const item: GlobalNotification = {
          id: `broadcast-${n.id}`,
          source: 'broadcast',
          type: n.type,
          title: n.title,
          message: n.message,
          isRead: false,
          createdAt: n.created_at,
        };
        setNotifications(prev => [item, ...prev]);

        if (permission === 'granted') {
          try {
            new Notification(n.title, {
              body: n.message,
              icon: '/staff-favicon.png',
            });
          } catch { /* silent */ }
        }
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user, permission]);

  const markAsRead = useCallback(async (notifId: string) => {
    setNotifications(prev => prev.map(n => n.id === notifId ? { ...n, isRead: true } : n));

    // Persist to DB
    if (notifId.startsWith('challenge-')) {
      const dbId = notifId.replace('challenge-', '');
      await supabase.from('challenge_notifications').update({ is_read: true } as any).eq('id', dbId);
    } else if (notifId.startsWith('broadcast-')) {
      const dbId = notifId.replace('broadcast-', '');
      // For broadcasts (target_user_id IS NULL), use notification_reads table
      // For targeted notifications, update directly
      const { data: notif } = await supabase
        .from('notifications')
        .select('target_user_id')
        .eq('id', dbId)
        .single();
      
      if (notif && notif.target_user_id) {
        await supabase.from('notifications').update({ is_read: true }).eq('id', dbId);
      } else {
        await supabase.from('notification_reads' as any).insert({
          notification_id: dbId,
          user_id: user!.id,
        } as any);
      }
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    if (!user) return;
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));

    // Mark targeted notifications as read directly
    await supabase.from('challenge_notifications').update({ is_read: true } as any).eq('is_read', false);
    await supabase.from('notifications').update({ is_read: true }).eq('is_read', false).not('target_user_id', 'is', null);

    // Mark broadcast notifications as read via notification_reads
    const unreadBroadcasts = notifications
      .filter(n => n.source === 'broadcast' && !n.isRead)
      .map(n => n.id.replace('broadcast-', ''));
    
    if (unreadBroadcasts.length > 0) {
      const inserts = unreadBroadcasts.map(nId => ({
        notification_id: nId,
        user_id: user!.id,
      }));
      await supabase.from('notification_reads' as any).upsert(inserts as any);
    }
  }, [user]);

  const clearAll = useCallback(async () => {
    if (!user) return;
    setNotifications([]);

    await Promise.all([
      supabase.from('challenge_notifications').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
    ]);
  }, [user]);

  return { notifications, unreadCount, loading, markAsRead, markAllAsRead, clearAll, refetch: fetchAll };
}
