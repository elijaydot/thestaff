import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Group } from '@/hooks/useGroups';

export interface SharedEntry {
  id: string;
  entry_id: string;
  group_id: string;
  shared_at: string;
  group_name?: string;
}

export function useShareEntry() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [sharing, setSharing] = useState(false);

  // Share an entry with a group
  const shareWithGroup = useCallback(async (entryId: string, groupId: string, groupName: string) => {
    if (!user) {
      toast({
        title: "Not signed in",
        description: "Please sign in to share entries.",
        variant: "destructive",
      });
      return false;
    }

    setSharing(true);

    // Check if already shared
    const { data: existing } = await supabase
      .from('shared_entries')
      .select('id')
      .eq('entry_id', entryId)
      .eq('group_id', groupId)
      .single();

    if (existing) {
      toast({
        title: "Already shared",
        description: `This entry is already shared with ${groupName}.`,
      });
      setSharing(false);
      return false;
    }

    const { error } = await supabase
      .from('shared_entries')
      .insert({
        entry_id: entryId,
        group_id: groupId,
      });

    if (error) {
      console.error('Error sharing entry:', error);
      toast({
        title: "Error sharing",
        description: error.message,
        variant: "destructive",
      });
      setSharing(false);
      return false;
    }

    toast({
      title: "Shared! 🎉",
      description: `Entry shared with ${groupName}.`,
    });
    setSharing(false);
    return true;
  }, [user, toast]);

  // Unshare an entry from a group
  const unshareFromGroup = useCallback(async (entryId: string, groupId: string) => {
    if (!user) return false;

    setSharing(true);

    const { error } = await supabase
      .from('shared_entries')
      .delete()
      .eq('entry_id', entryId)
      .eq('group_id', groupId);

    if (error) {
      console.error('Error unsharing entry:', error);
      toast({
        title: "Error unsharing",
        description: error.message,
        variant: "destructive",
      });
      setSharing(false);
      return false;
    }

    toast({
      title: "Unshared",
      description: "Entry has been removed from the group.",
    });
    setSharing(false);
    return true;
  }, [user, toast]);

  // Get groups an entry is shared with
  const getSharedGroups = useCallback(async (entryId: string): Promise<SharedEntry[]> => {
    if (!user) return [];

    const { data, error } = await supabase
      .from('shared_entries')
      .select(`
        id,
        entry_id,
        group_id,
        shared_at,
        groups:group_id (name)
      `)
      .eq('entry_id', entryId);

    if (error) {
      console.error('Error fetching shared groups:', error);
      return [];
    }

    return (data || []).map((item: any) => ({
      id: item.id,
      entry_id: item.entry_id,
      group_id: item.group_id,
      shared_at: item.shared_at,
      group_name: item.groups?.name,
    }));
  }, [user]);

  // Get all entries shared with a group
  const getGroupSharedEntries = useCallback(async (groupId: string) => {
    if (!user) return [];

    const { data, error } = await supabase
      .from('shared_entries')
      .select(`
        id,
        entry_id,
        shared_at,
        gratitude_entries!inner (
          id,
          content,
          date,
          categories,
          is_prayer_request,
          created_at,
          user_id,
          profiles:user_id (display_name)
        )
      `)
      .eq('group_id', groupId)
      .order('shared_at', { ascending: false });

    if (error) {
      console.error('Error fetching group shared entries:', error);
      return [];
    }

    return (data || []).map((item: any) => ({
      id: item.id,
      sharedAt: item.shared_at,
      entry: {
        id: item.gratitude_entries.id,
        content: item.gratitude_entries.content,
        date: item.gratitude_entries.date,
        categories: item.gratitude_entries.categories,
        isPrayerRequest: item.gratitude_entries.is_prayer_request,
        createdAt: item.gratitude_entries.created_at,
        authorName: item.gratitude_entries.profiles?.display_name || 'Unknown',
      },
    }));
  }, [user]);

  return {
    sharing,
    shareWithGroup,
    unshareFromGroup,
    getSharedGroups,
    getGroupSharedEntries,
  };
}
