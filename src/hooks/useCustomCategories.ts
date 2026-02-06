import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { CustomCategory } from '@/types/gratitude';

export function useCustomCategories() {
  const { user } = useAuth();
  const [customCategories, setCustomCategories] = useState<CustomCategory[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchCustomCategories = useCallback(async () => {
    if (!user) {
      setCustomCategories([]);
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('user_custom_categories')
      .select('*')
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Error fetching custom categories:', error);
    } else {
      setCustomCategories(
        (data || []).map((c) => ({
          id: c.id,
          name: c.name,
          color: c.color,
          icon: c.icon,
        }))
      );
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchCustomCategories();
  }, [fetchCustomCategories]);

  const addCustomCategory = useCallback(async (name: string, color: string, icon: string) => {
    if (!user) return null;

    const { data, error } = await supabase
      .from('user_custom_categories')
      .insert({
        user_id: user.id,
        name: name.trim(),
        color,
        icon,
      })
      .select()
      .single();

    if (error) {
      console.error('Error adding custom category:', error);
      return null;
    }

    const newCategory: CustomCategory = {
      id: data.id,
      name: data.name,
      color: data.color,
      icon: data.icon,
    };
    setCustomCategories((prev) => [...prev, newCategory]);
    return newCategory;
  }, [user]);

  const deleteCustomCategory = useCallback(async (id: string) => {
    if (!user) return false;

    const { error } = await supabase
      .from('user_custom_categories')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting custom category:', error);
      return false;
    }

    setCustomCategories((prev) => prev.filter((c) => c.id !== id));
    return true;
  }, [user]);

  return {
    customCategories,
    loading,
    addCustomCategory,
    deleteCustomCategory,
    refetch: fetchCustomCategories,
  };
}
