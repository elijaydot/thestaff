import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { GratitudeEntry, GratitudeCategory, UserSettings } from '@/types/gratitude';
import { format } from 'date-fns';
import { DEFAULT_BIBLE_VERSION, normalizePreferredBibleVersion } from '@/lib/bibleVersions';
import { DEFAULT_NOTIFICATION_SETTINGS, normalizeNotificationSettings } from '@/lib/reminderPreferences';

// Default settings matching local storage defaults
const DEFAULT_SETTINGS: UserSettings = {
  notifications: DEFAULT_NOTIFICATION_SETTINGS,
  appearance: {
    theme: 'auto',
    fontSize: 'medium',
    staffDesign: 'classic',
    accentColor: '38 70% 50%',
  },
  scripture: {
    preferredVersion: DEFAULT_BIBLE_VERSION,
    showVerseOfTheDay: true,
  },
  privacy: {
    exportFormat: 'json',
  },
};

export function useCloudSync() {
  const { user } = useAuth();
  const [entries, setEntries] = useState<GratitudeEntry[]>([]);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  // Fetch entries from cloud
  const fetchEntries = useCallback(async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('gratitude_entries')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching entries:', error);
      return;
    }

    const mappedEntries: GratitudeEntry[] = (data || []).map((e) => {
      const scriptureRef = e.scripture_reference as { reference?: string; book?: string; chapter?: number; verse?: number } | null;
      return {
        id: e.id,
        date: e.date,
        timestamp: new Date(e.created_at).getTime(),
        content: e.content,
        categories: (e.categories || []) as GratitudeCategory[],
        scripture: scriptureRef ? {
          reference: scriptureRef.reference || '',
          book: scriptureRef.book || '',
          chapter: scriptureRef.chapter || 0,
          verse: scriptureRef.verse || 0,
        } : undefined,
        photo: e.photo_url || undefined,
        audioUrl: e.audio_url || undefined,
        isPrayerRequest: e.is_prayer_request || false,
        isAnswered: e.is_answered || false,
        createdAt: e.created_at,
        updatedAt: e.updated_at,
      };
    });

    setEntries(mappedEntries);
  }, [user]);

  // Fetch settings from cloud
  const fetchSettings = useCallback(async () => {
    if (!user) return;

    // First try to get from cloud
    const { data, error } = await supabase
      .from('user_settings')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (error && error.code !== 'PGRST116') {
      console.error('Error fetching settings:', error);
    }

    // Also check local storage for scripture settings (not stored in DB)
    let localSettings: Partial<UserSettings> = {};
    try {
      const stored = localStorage.getItem('user_settings');
      if (stored) localSettings = JSON.parse(stored);
    } catch (e) {
      console.error('Error parsing local settings:', e);
    }

    if (data) {
      const storedScripture = localSettings.scripture || DEFAULT_SETTINGS.scripture;
      const mergedSettings: UserSettings = {
        notifications: normalizeNotificationSettings(
          (data.notifications as UserSettings['notifications']) || DEFAULT_SETTINGS.notifications
        ),
        appearance: data.appearance as UserSettings['appearance'] || DEFAULT_SETTINGS.appearance,
        // Prefer local scripture settings since they're not in DB
        scripture: {
          ...DEFAULT_SETTINGS.scripture,
          ...storedScripture,
          preferredVersion: normalizePreferredBibleVersion(storedScripture?.preferredVersion),
        },
        privacy: localSettings.privacy || DEFAULT_SETTINGS.privacy,
      };
      setSettings(mergedSettings);
      
      // Apply font size on load
      const fontSizeMap = { small: '14px', medium: '16px', large: '18px' };
      document.documentElement.style.setProperty('--base-font-size', fontSizeMap[mergedSettings.appearance.fontSize] || '16px');
    } else if (localSettings.scripture || localSettings.appearance) {
      // No cloud data, use local
      const merged = { ...DEFAULT_SETTINGS, ...localSettings } as UserSettings;
      merged.notifications = normalizeNotificationSettings(localSettings.notifications);
      merged.scripture = {
        ...DEFAULT_SETTINGS.scripture,
        ...(localSettings.scripture || {}),
        preferredVersion: normalizePreferredBibleVersion(localSettings.scripture?.preferredVersion),
      };
      setSettings(merged);
    }
  }, [user]);

  // Initial load
  useEffect(() => {
    if (user) {
      setLoading(true);
      Promise.all([fetchEntries(), fetchSettings()]).finally(() => {
        setLoading(false);
      });
    } else {
      // User not logged in - use local storage fallback
      try {
        const localEntries = localStorage.getItem('gratitude_entries');
        const localSettings = localStorage.getItem('user_settings');
        if (localEntries) setEntries(JSON.parse(localEntries));
        if (localSettings) {
          const parsed = JSON.parse(localSettings);
          setSettings({
            ...DEFAULT_SETTINGS,
            ...parsed,
            notifications: normalizeNotificationSettings(parsed.notifications),
          });
        }
      } catch (e) {
        console.error('Error loading local data:', e);
      }
      setLoading(false);
    }
  }, [user, fetchEntries, fetchSettings]);

  // Add entry
  const addEntry = useCallback(async (
    content: string,
    categories: GratitudeCategory[],
    scripture?: { reference: string },
    photo?: string,
    isPrayerRequest: boolean = false,
    audioUrl?: string
  ) => {
    const now = new Date();
    const newEntry: GratitudeEntry = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      date: format(now, 'yyyy-MM-dd'),
      timestamp: now.getTime(),
      content,
      categories,
      scripture: scripture ? {
        reference: scripture.reference,
        book: '',
        chapter: 0,
        verse: 0,
      } : undefined,
      photo,
      audioUrl,
      isPrayerRequest,
      isAnswered: false,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    // Optimistic update
    setEntries(prev => [newEntry, ...prev]);

    if (user) {
      setSyncing(true);
      const { data, error } = await supabase
        .from('gratitude_entries')
        .insert({
          user_id: user.id,
          content,
          categories,
          scripture_reference: scripture ? { reference: scripture.reference } : null,
          photo_url: photo,
          audio_url: audioUrl || null,
          is_prayer_request: isPrayerRequest,
          is_answered: false,
          date: format(now, 'yyyy-MM-dd'),
        })
        .select()
        .single();

      if (error) {
        console.error('Error adding entry:', error);
        // Rollback
        setEntries(prev => prev.filter(e => e.id !== newEntry.id));
      } else if (data) {
        // Update with real ID
        setEntries(prev => prev.map(e => 
          e.id === newEntry.id ? { ...e, id: data.id } : e
        ));
      }
      setSyncing(false);
    } else {
      // Save to local storage
      const updatedEntries = [newEntry, ...entries];
      localStorage.setItem('gratitude_entries', JSON.stringify(updatedEntries));
    }
  }, [user, entries]);

  // Update entry
  const updateEntry = useCallback(async (id: string, updates: Partial<GratitudeEntry>) => {
    // Optimistic update
    setEntries(prev => prev.map(e => 
      e.id === id ? { ...e, ...updates, updatedAt: new Date().toISOString() } : e
    ));

    if (user) {
      setSyncing(true);
      const { error } = await supabase
        .from('gratitude_entries')
        .update({
          content: updates.content,
          categories: updates.categories,
          scripture_reference: updates.scripture ? { reference: updates.scripture.reference } : null,
          photo_url: updates.photo,
          audio_url: updates.audioUrl,
          is_prayer_request: updates.isPrayerRequest,
          is_answered: updates.isAnswered,
        })
        .eq('id', id);

      if (error) {
        console.error('Error updating entry:', error);
        // Could rollback here
      }
      setSyncing(false);
    } else {
      const updatedEntries = entries.map(e => 
        e.id === id ? { ...e, ...updates } : e
      );
      localStorage.setItem('gratitude_entries', JSON.stringify(updatedEntries));
    }
  }, [user, entries]);

  // Delete entry
  const deleteEntry = useCallback(async (id: string) => {
    const deletedEntry = entries.find(e => e.id === id);
    
    // Optimistic update
    setEntries(prev => prev.filter(e => e.id !== id));

    if (user) {
      setSyncing(true);
      const { error } = await supabase
        .from('gratitude_entries')
        .delete()
        .eq('id', id);

      if (error) {
        console.error('Error deleting entry:', error);
        // Rollback
        if (deletedEntry) {
          setEntries(prev => [deletedEntry, ...prev]);
        }
      }
      setSyncing(false);
    } else {
      const updatedEntries = entries.filter(e => e.id !== id);
      localStorage.setItem('gratitude_entries', JSON.stringify(updatedEntries));
    }
  }, [user, entries]);

  // Mark prayer answered
  const markPrayerAnswered = useCallback(async (id: string, answered: boolean) => {
    await updateEntry(id, { isAnswered: answered });
  }, [updateEntry]);

  // Update settings
  const updateSettings = useCallback(async (updates: Partial<UserSettings>) => {
    const mergedNotifications = normalizeNotificationSettings({
      ...settings.notifications,
      ...updates.notifications,
    });
    const newSettings = {
      notifications: mergedNotifications,
      appearance: { ...settings.appearance, ...updates.appearance },
      scripture: { ...settings.scripture, ...updates.scripture },
      privacy: { ...settings.privacy, ...updates.privacy },
    };
    setSettings(newSettings);

    // Apply font size to document
    const fontSizeMap = { small: '14px', medium: '16px', large: '18px' };
    document.documentElement.style.setProperty('--base-font-size', fontSizeMap[newSettings.appearance.fontSize] || '16px');

    if (user) {
      setSyncing(true);
      // Use upsert to handle both insert and update
      const { error } = await supabase
        .from('user_settings')
        .upsert({
          user_id: user.id,
          notifications: newSettings.notifications,
          appearance: newSettings.appearance,
        }, { onConflict: 'user_id' });

      if (error) {
        console.error('Error updating settings:', error);
      }
      setSyncing(false);
    }
    
    // Always save to local storage as backup
    localStorage.setItem('user_settings', JSON.stringify(newSettings));
  }, [user, settings]);

  return {
    entries,
    settings,
    loading,
    syncing,
    addEntry,
    updateEntry,
    deleteEntry,
    markPrayerAnswered,
    updateSettings,
    refetch: () => {
      fetchEntries();
      fetchSettings();
    },
  };
}
