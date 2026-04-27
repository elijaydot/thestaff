import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface GratitudeLetter {
  id: string;
  senderUserId?: string | null;
  recipientName: string;
  recipientEmail?: string | null;
  recipientUserId?: string | null;
  content: string;
  subject: string;
  isSent: boolean;
  isRead?: boolean;
  parentId?: string | null;
  threadId?: string | null;
  isForwarded?: boolean;
  forwardedFromId?: string | null;
  createdAt: string;
  updatedAt: string;
  senderName?: string | null;
  sentAt?: string | null;
}

export type LetterTab = 'received' | 'sent' | 'drafts' | 'all';

function mapLetter(l: any, isReceivedTab = false): GratitudeLetter {
  return {
    id: l.id,
    senderUserId: l.user_id,
    recipientName: l.recipient_name,
    recipientEmail: isReceivedTab ? undefined : l.recipient_email,
    recipientUserId: l.recipient_user_id,
    content: l.content,
    subject: l.subject || 'A Letter of Gratitude',
    isSent: l.is_sent,
    isRead: l.is_read,
    parentId: l.parent_id,
    threadId: l.thread_id,
    isForwarded: l.is_forwarded,
    forwardedFromId: l.forwarded_from_id,
    createdAt: l.created_at,
    updatedAt: l.updated_at,
    senderName: l.sender_name,
    sentAt: l.sent_at,
  };
}

export function useGratitudeLetters() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [letters, setLetters] = useState<GratitudeLetter[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchUnreadCount = useCallback(async () => {
    if (!user) return;
    const { count } = await supabase
      .from('gratitude_letters')
      .select('*', { count: 'exact', head: true })
      .eq('recipient_user_id', user.id)
      .eq('is_sent', true)
      .eq('is_read', false);

    setUnreadCount(count || 0);
  }, [user]);

  useEffect(() => {
    fetchUnreadCount();
  }, [fetchUnreadCount]);

  useEffect(() => {
    const handleGlobalNotificationSync = (event: Event) => {
      const detail = (event as CustomEvent<{ type?: string; id?: string }>).detail;
      if (!detail?.type) return;

      const isLetterReadEvent = detail.type === 'mark-read' && detail.id?.startsWith('letter-');
      if (detail.type === 'mark-letter-read' || detail.type === 'mark-all-read' || detail.type === 'clear-all' || isLetterReadEvent) {
        fetchUnreadCount();
      }
    };

    window.addEventListener('global-notifications-sync', handleGlobalNotificationSync as EventListener);
    return () => {
      window.removeEventListener('global-notifications-sync', handleGlobalNotificationSync as EventListener);
    };
  }, [fetchUnreadCount]);

  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel(`letters-unread-${user.id}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'gratitude_letters',
        filter: `recipient_user_id=eq.${user.id}`,
      }, () => {
        fetchUnreadCount();
      })
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'gratitude_letters',
        filter: `recipient_user_id=eq.${user.id}`,
      }, () => {
        fetchUnreadCount();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchUnreadCount, user]);

  const fetchLetters = useCallback(async (
    tab: LetterTab = 'all',
    page: number = 1,
    limit: number = 6
  ) => {
    if (!user) return;

    setLoading(true);
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const isReceivedTab = tab === 'received';

    let query = supabase
      .from('gratitude_letters')
      .select('*', { count: 'exact' });

    if (isReceivedTab) {
      query = query.eq('recipient_user_id', user.id).eq('is_sent', true);
    } else if (tab === 'sent') {
      query = query.eq('user_id', user.id).eq('is_sent', true);
    } else if (tab === 'drafts') {
      query = query.eq('user_id', user.id).eq('is_sent', false);
    } else {
      query = query.eq('user_id', user.id);
    }

    const { data, error, count } = await query
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) {
      console.error('Error fetching letters:', error);
      setLoading(false);
      return;
    }

    setTotalCount(count || 0);
    setLetters((data || []).map((l) => mapLetter(l, isReceivedTab)));
    setLoading(false);
  }, [user]);

  const addLetter = useCallback(async (letterData: {
    recipientName: string;
    content: string;
    subject?: string;
    recipientEmail?: string;
    recipientUserId?: string;
    sendNow?: boolean;
    parentId?: string;
    threadId?: string;
    isForwarded?: boolean;
    forwardedFromId?: string;
  }) => {
    if (!user) return null;

    const senderName = user.user_metadata?.full_name || user.user_metadata?.display_name || user.email;

    const { data, error } = await supabase
      .from('gratitude_letters')
      .insert({
        user_id: user.id,
        recipient_name: letterData.recipientName,
        content: letterData.content,
        recipient_email: letterData.recipientEmail || null,
        recipient_user_id: letterData.recipientUserId || null,
        sender_name: senderName,
        subject: letterData.subject || 'A Letter of Gratitude',
        is_sent: Boolean(letterData.sendNow),
        sent_at: letterData.sendNow ? new Date().toISOString() : null,
        parent_id: letterData.parentId || null,
        thread_id: letterData.threadId || null,
        is_forwarded: Boolean(letterData.isForwarded),
        forwarded_from_id: letterData.forwardedFromId || null,
      })
      .select()
      .single();

    if (error) {
      toast({ title: 'Error saving letter', description: error.message, variant: 'destructive' });
      return null;
    }

    if (data) {
      const newLetter = mapLetter(data);
      setLetters((prev) => [newLetter, ...prev]);
      toast({ title: letterData.sendNow ? 'Letter sent.' : 'Letter saved as draft.' });
      return newLetter;
    }
    return null;
  }, [user, toast]);

  const sendLetter = useCallback(async (letterId: string) => {
    try {
      const { error } = await supabase.functions.invoke('send-gratitude-email', {
        body: { letterId },
      });

      if (error) throw error;

      await fetchLetters();
      toast({ title: 'Letter sent successfully! 💌' });
      return true;
    } catch (error: any) {
      console.error('Error sending letter:', error);
      let description = 'An unexpected error occurred. Please try again.';
      if (error.message?.includes('Failed to fetch') || error.message?.includes('request to the Edge Function')) {
        description = 'Could not connect to the email service. Please try again later.';
      } else if (error.message) {
        description = error.message;
      }
      toast({ title: 'Failed to send letter', description, variant: 'destructive' });
      return false;
    }
  }, [toast, fetchLetters]);

  const fetchThread = useCallback(async (threadId: string) => {
    if (!user) return [] as GratitudeLetter[];

    const { data, error } = await supabase
      .from('gratitude_letters')
      .select('*')
      .or(`thread_id.eq.${threadId},id.eq.${threadId}`)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Error fetching thread:', error);
      return [] as GratitudeLetter[];
    }

    return (data || []).map((l) => mapLetter(l));
  }, [user]);

  const fetchLetterById = useCallback(async (id: string) => {
    if (!user) return null;

    const { data, error } = await supabase
      .from('gratitude_letters')
      .select('*')
      .eq('id', id)
      .eq('recipient_user_id', user.id)
      .single();

    if (error || !data) {
      return null;
    }

    return mapLetter(data, true);
  }, [user]);

  const deleteLetter = useCallback(async (id: string) => {
    const { error } = await supabase
      .from('gratitude_letters')
      .delete()
      .eq('id', id);

    if (!error) {
      setLetters((prev) => prev.filter((l) => l.id !== id));
      toast({ title: 'Letter deleted' });
    }
  }, [toast]);

  const markAsRead = useCallback(async (id: string) => {
    setLetters((prev) => prev.map((l) => (l.id === id ? { ...l, isRead: true } : l)));
    setUnreadCount((prev) => Math.max(0, prev - 1));
    await supabase
      .from('gratitude_letters')
      .update({ is_read: true } as any)
      .eq('id', id)
      .eq('recipient_user_id', user?.id || '');

    fetchUnreadCount();
    window.dispatchEvent(new CustomEvent('global-notifications-sync', {
      detail: { type: 'mark-letter-read', id: `letter-${id}` },
    }));
    window.dispatchEvent(new CustomEvent('global-notifications-sync', {
      detail: { type: 'mark-read', id: `letter-${id}` },
    }));
  }, [fetchUnreadCount, user?.id]);

  return { letters, totalCount, unreadCount, loading, addLetter, sendLetter, deleteLetter, fetchLetters, fetchThread, fetchLetterById, markAsRead };
}
