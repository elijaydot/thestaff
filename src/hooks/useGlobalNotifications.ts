import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { usePushNotifications } from '@/hooks/usePushNotifications';

const NOTIFICATION_SYNC_EVENT = 'global-notifications-sync';

function getReadLettersStorageKey(userId: string) {
  return `read_letter_notifications_${userId}`;
}

function getReadLetterIds(userId: string) {
  try {
    const raw = localStorage.getItem(getReadLettersStorageKey(userId));
    if (!raw) return new Set<string>();
    const parsed = JSON.parse(raw) as string[];
    return new Set(parsed);
  } catch {
    return new Set<string>();
  }
}

function saveReadLetterIds(userId: string, ids: Set<string>) {
  localStorage.setItem(getReadLettersStorageKey(userId), JSON.stringify(Array.from(ids)));
}

export interface GlobalNotification {
  id: string;
  source: 'challenge' | 'broadcast' | 'letter' | 'achievement';
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  targetRoute?: string;
  targetId?: string;
  meta?: Record<string, any>;
}

function getNotificationTarget(item: Pick<GlobalNotification, 'source' | 'type' | 'meta' | 'id'>) {
  if (item.source === 'challenge') {
    return {
      route: '/challenges',
      id: item.meta?.roomId as string | undefined,
    };
  }

  if (item.source === 'letter') {
    const letterId = item.id.replace('letter-', '');
    return {
      route: `/letters?letterId=${encodeURIComponent(letterId)}`,
      id: letterId,
    };
  }

  if (item.source === 'achievement') {
    return {
      route: '/achievements',
      id: item.meta?.achievementId as string | undefined,
    };
  }

  if (item.source === 'broadcast') {
    if (item.type === 'challenge' || item.type === 'day_completed' || item.type === 'member_joined') {
      return {
        route: '/challenges',
        id: item.meta?.roomId as string | undefined,
      };
    }

    if (item.type === 'prayer' || item.type === 'prayer_followup') {
      return {
        route: '/prayers',
        id: item.meta?.prayerId as string | undefined,
      };
    }

    if (item.type === 'entry' || item.type === 'daily_reminder' || item.type === 'entry_update') {
      return {
        route: '/entries',
        id: item.meta?.entryId as string | undefined,
      };
    }

    if (item.type === 'achievement') {
      return {
        route: '/achievements',
        id: item.meta?.achievementId as string | undefined,
      };
    }

    if (item.type === 'group_update') {
      return {
        route: '/family',
        id: item.meta?.groupId as string | undefined,
      };
    }

    if (item.type === 'group_join_request' || item.type === 'group_request_approved' || item.type === 'group_request_declined') {
      return {
        route: '/family',
        id: item.meta?.groupId as string | undefined,
      };
    }
  }

  return {
    route: '/notifications',
    id: undefined,
  };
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
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(30),
      supabase
        .from('notifications')
        .select('id, title, message, type, is_read, created_at, target_user_id, target_route, target_id')
        .or(`target_user_id.eq.${user.id},target_user_id.is.null`)
        .order('created_at', { ascending: false })
        .limit(20),
      supabase
        .from('gratitude_letters')
        .select('id, sender_name, subject, created_at, recipient_user_id, is_read')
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
      const target = getNotificationTarget({
        source: 'challenge',
        type: n.type,
        meta: { roomId: n.room_id },
        id: `challenge-${n.id}`,
      });

      items.push({
        id: `challenge-${n.id}`,
        source: 'challenge',
        type: n.type,
        title: 'Challenge Update',
        message: n.message,
        isRead: n.is_read,
        createdAt: n.created_at,
        targetRoute: target.route,
        targetId: target.id,
        meta: { roomId: n.room_id },
      });
    });

    (broadcastRes.data || []).forEach(n => {
      const row = n as any;
      const isBroadcast = !row.target_user_id;
      const isRead = isBroadcast ? broadcastReadIds.has(row.id) : row.is_read;
      const target = getNotificationTarget({
        source: 'broadcast',
        type: row.type,
        meta: {},
        id: `broadcast-${row.id}`,
      });

      items.push({
        id: `broadcast-${row.id}`,
        source: 'broadcast',
        type: row.type,
        title: row.title,
        message: row.message,
        isRead: isRead,
        createdAt: row.created_at,
        targetRoute: row.target_route || target.route,
        targetId: row.target_id || target.id,
      });
    });

    const readLetterIds = getReadLetterIds(user.id);

    (lettersRes.data || []).forEach(l => {
      const target = getNotificationTarget({
        source: 'letter',
        type: 'received_letter',
        meta: {},
        id: `letter-${l.id}`,
      });
      const row = l as any;
      const letterId = `letter-${row.id}`;

      items.push({
        id: letterId,
        source: 'letter',
        type: 'received_letter',
        title: 'New Gratitude Letter',
        message: `${row.sender_name || 'Someone'} sent you "${row.subject || 'A Letter of Gratitude'}"`,
        isRead: Boolean(row.is_read) || readLetterIds.has(letterId),
        createdAt: row.created_at,
        targetRoute: target.route,
        targetId: target.id,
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
          targetRoute: '/challenges',
          targetId: n.room_id,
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
          targetRoute: n.target_route || '/notifications',
          targetId: n.target_id,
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
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'challenge_notifications',
        filter: `user_id=eq.${user.id}`,
      }, (payload) => {
        const n = payload.new as any;
        const event = new CustomEvent(NOTIFICATION_SYNC_EVENT, {
          detail: { type: 'update', id: `challenge-${n.id}` },
        });
        window.dispatchEvent(event);
      })
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'notifications',
      }, (payload) => {
        const n = payload.new as any;
        if (n.target_user_id && n.target_user_id !== user.id) return;
        const event = new CustomEvent(NOTIFICATION_SYNC_EVENT, {
          detail: { type: 'update', id: `broadcast-${n.id}` },
        });
        window.dispatchEvent(event);
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user, permission]);

  useEffect(() => {
    const handleSync = () => {
      fetchAll();
    };

    window.addEventListener(NOTIFICATION_SYNC_EVENT, handleSync as EventListener);
    return () => {
      window.removeEventListener(NOTIFICATION_SYNC_EVENT, handleSync as EventListener);
    };
  }, [fetchAll]);

  const markAsRead = useCallback(async (notifId: string) => {
    if (!user) return;
    setNotifications(prev => prev.map(n => n.id === notifId ? { ...n, isRead: true } : n));

    // Persist to DB
    if (notifId.startsWith('challenge-')) {
      const dbId = notifId.replace('challenge-', '');
      await supabase
        .from('challenge_notifications')
        .update({ is_read: true } as any)
        .eq('id', dbId)
        .eq('user_id', user.id);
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
          user_id: user.id,
        } as any);
      }
    } else if (notifId.startsWith('letter-')) {
      const dbId = notifId.replace('letter-', '');
      await supabase
        .from('gratitude_letters')
        .update({ is_read: true } as any)
        .eq('id', dbId)
        .eq('recipient_user_id', user.id);

      const readLetterIds = getReadLetterIds(user.id);
      readLetterIds.add(notifId);
      saveReadLetterIds(user.id, readLetterIds);
    }

    window.dispatchEvent(new CustomEvent(NOTIFICATION_SYNC_EVENT, {
      detail: { type: 'mark-read', id: notifId },
    }));
  }, [user]);

  const markAllAsRead = useCallback(async () => {
    if (!user) return;
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));

    // Mark targeted notifications as read directly
    await supabase
      .from('challenge_notifications')
      .update({ is_read: true } as any)
      .eq('user_id', user.id)
      .eq('is_read', false);
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('target_user_id', user.id)
      .eq('is_read', false);
    await supabase
      .from('gratitude_letters')
      .update({ is_read: true } as any)
      .eq('recipient_user_id', user.id)
      .eq('is_sent', true)
      .eq('is_read', false);

    // Mark broadcast notifications as read via notification_reads
    const unreadBroadcasts = notifications
      .filter(n => n.source === 'broadcast' && !n.isRead)
      .map(n => n.id.replace('broadcast-', ''));
    
    if (unreadBroadcasts.length > 0) {
      const inserts = unreadBroadcasts.map(nId => ({
        notification_id: nId,
        user_id: user.id,
      }));
      await supabase.from('notification_reads' as any).upsert(inserts as any);
    }

    window.dispatchEvent(new CustomEvent(NOTIFICATION_SYNC_EVENT, {
      detail: { type: 'mark-all-read' },
    }));
  }, [notifications, user]);

  const clearAll = useCallback(async () => {
    if (!user) return;
    setNotifications([]);

    await Promise.all([
      supabase.from('challenge_notifications').delete().eq('user_id', user.id),
    ]);

    window.dispatchEvent(new CustomEvent(NOTIFICATION_SYNC_EVENT, {
      detail: { type: 'clear-all' },
    }));
  }, [user]);

  return { notifications, unreadCount, loading, markAsRead, markAllAsRead, clearAll, refetch: fetchAll };
}
