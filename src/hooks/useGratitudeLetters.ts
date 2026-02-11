import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface GratitudeLetter {
  id: string;
  recipientName: string;
  recipientEmail?: string | null;
  recipientUserId?: string | null;
  content: string;
  isSent: boolean;
  createdAt: string;
  updatedAt: string;
  senderName?: string | null;
  sentAt?: string | null;
  isRead: boolean;
}

export type LetterTab = 'received' | 'sent' | 'drafts' | 'all';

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

  const fetchLetters = useCallback(async (
    tab: LetterTab = 'all',
    page: number = 1,
    limit: number = 6
  ) => {
    if (!user) return;
    
    setLoading(true);
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let query = supabase
      .from('gratitude_letters')
      .select('*', { count: 'exact' });

    // Apply filters based on tab
    if (tab === 'received') {
      // Letters sent TO the current user
      query = query.eq('recipient_user_id', user.id).eq('is_sent', true);
    } else if (tab === 'sent') {
      // Letters sent BY the current user
      query = query.eq('user_id', user.id).eq('is_sent', true);
    } else if (tab === 'drafts') {
      // Drafts by the current user
      query = query.eq('user_id', user.id).eq('is_sent', false);
    } else {
      // Fallback 'all' - usually just user's own letters (sent + drafts)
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
    setLetters((data || []).map(l => ({
      id: l.id,
      recipientName: l.recipient_name,
      recipientEmail: l.recipient_email,
      recipientUserId: l.recipient_user_id,
      content: l.content,
      isSent: l.is_sent,
      createdAt: l.created_at,
      updatedAt: l.updated_at,
      senderName: l.sender_name,
      sentAt: l.sent_at,
      isRead: l.is_read || false,
    })));
    setLoading(false);
  }, [user]);

  const addLetter = useCallback(async (letterData: {
    recipientName: string;
    content: string;
    recipientEmail?: string;
    recipientUserId?: string;
  }) => {
    if (!user) return null;

    const senderName = user.user_metadata.full_name || user.email;

    // Try to link recipient_user_id if email is provided but id is not
    let finalRecipientUserId = letterData.recipientUserId;
    if (!finalRecipientUserId && letterData.recipientEmail) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('id')
        .eq('email', letterData.recipientEmail)
        .single();
      
      if (profile) finalRecipientUserId = profile.id;
    }

    const { data, error } = await supabase
      .from('gratitude_letters')
      .insert({ 
        user_id: user.id, 
        recipient_name: letterData.recipientName, 
        content: letterData.content,
        recipient_email: letterData.recipientEmail,
        recipient_user_id: finalRecipientUserId,
        sender_name: senderName,
      })
      .select()
      .single();

    if (error) {
      toast({ title: "Error saving letter", description: error.message, variant: "destructive" });
      return null;
    }

    if (data) {
      const newLetter: GratitudeLetter = {
        id: data.id,
        recipientName: data.recipient_name,
        content: data.content,
        isSent: data.is_sent,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
        recipientEmail: data.recipient_email,
        recipientUserId: data.recipient_user_id,
        senderName: data.sender_name,
        sentAt: data.sent_at,
        isRead: data.is_read || false,
      };
      setLetters(prev => [newLetter, ...prev]);
      toast({ title: "Letter saved." });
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

      // Refetch to get the `sent_at` timestamp from the DB
      await fetchLetters();
      toast({ title: "Letter sent successfully! 💌" });
      return true;
    } catch (error: any) {
      console.error('Error sending letter:', error);
      let description = "An unexpected error occurred. Please try again.";
      if (error.message.includes('Failed to fetch') || error.message.includes('request to the Edge Function')) {
        description = "Could not connect to the email service. This usually means the 'send-gratitude-email' Edge Function is not deployed or is having issues. Please check your Supabase project.";
      } else if (error.message) {
        description = error.message;
      }
      toast({ title: "Failed to send letter", description, variant: "destructive" });
      return false;
    }
  }, [toast, fetchLetters]);

  const deleteLetter = useCallback(async (id: string) => {
    const { error } = await supabase
      .from('gratitude_letters')
      .delete()
      .eq('id', id);

    if (!error) {
      setLetters(prev => prev.filter(l => l.id !== id));
      toast({ title: "Letter deleted" });
    }
  }, [toast]);

  const markAsRead = useCallback(async (id: string) => {
    const { error } = await supabase
      .from('gratitude_letters')
      .update({ is_read: true })
      .eq('id', id);

    if (!error) {
      setLetters(prev => prev.map(l => l.id === id ? { ...l, isRead: true } : l));
      fetchUnreadCount();
    }
  }, [fetchUnreadCount]);

  return { letters, totalCount, unreadCount, loading, addLetter, sendLetter, deleteLetter, fetchLetters, markAsRead };
}
