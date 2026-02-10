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
}

export function useGratitudeLetters() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [letters, setLetters] = useState<GratitudeLetter[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchLetters = useCallback(async () => {
    if (!user) return;
    
    const { data, error } = await supabase
      .from('gratitude_letters')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching letters:', error);
      return;
    }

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
    })));
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchLetters().finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [user, fetchLetters]);

  const addLetter = useCallback(async (letterData: {
    recipientName: string;
    content: string;
    recipientEmail?: string;
    recipientUserId?: string;
  }) => {
    if (!user) return null;

    const senderName = user.user_metadata.full_name || user.email;

    const { data, error } = await supabase
      .from('gratitude_letters')
      .insert({ 
        user_id: user.id, 
        recipient_name: letterData.recipientName, 
        content: letterData.content,
        recipient_email: letterData.recipientEmail,
        recipient_user_id: letterData.recipientUserId,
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

  return { letters, loading, addLetter, sendLetter, deleteLetter, refetch: fetchLetters };
}
