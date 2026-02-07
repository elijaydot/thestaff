import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface GratitudeLetter {
  id: string;
  recipientName: string;
  content: string;
  isSent: boolean;
  createdAt: string;
  updatedAt: string;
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
      content: l.content,
      isSent: l.is_sent,
      createdAt: l.created_at,
      updatedAt: l.updated_at,
    })));
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchLetters().finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [user, fetchLetters]);

  const addLetter = useCallback(async (recipientName: string, content: string) => {
    if (!user) return;

    const { data, error } = await supabase
      .from('gratitude_letters')
      .insert({ user_id: user.id, recipient_name: recipientName, content })
      .select()
      .single();

    if (error) {
      toast({ title: "Error saving letter", variant: "destructive" });
      return;
    }

    if (data) {
      setLetters(prev => [{
        id: data.id,
        recipientName: data.recipient_name,
        content: data.content,
        isSent: data.is_sent,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      }, ...prev]);
      toast({ title: "Letter saved ✉️" });
    }
  }, [user, toast]);

  const markAsSent = useCallback(async (id: string) => {
    const { error } = await supabase
      .from('gratitude_letters')
      .update({ is_sent: true })
      .eq('id', id);

    if (!error) {
      setLetters(prev => prev.map(l => l.id === id ? { ...l, isSent: true } : l));
      toast({ title: "Marked as sent 💌" });
    }
  }, [toast]);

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

  return { letters, loading, addLetter, markAsSent, deleteLetter, refetch: fetchLetters };
}
