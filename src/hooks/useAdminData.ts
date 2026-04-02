import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface UserStats {
  total_users: number;
  users_today: number;
  users_this_week: number;
  users_this_month: number;
  total_entries: number;
  entries_today: number;
  total_prayers: number;
  total_letters: number;
  total_groups: number;
  total_challenge_rooms: number;
}

interface DayData {
  day: string;
  entry_count: number;
}

interface DAUData {
  day: string;
  active_users: number;
}

interface MAUData {
  month: string;
  active_users: number;
}

interface UserRow {
  user_id: string;
  email: string;
  display_name: string | null;
  avatar_url: string | null;
  created_at: string;
  entry_count: number;
  last_entry_date: string | null;
  user_role: string;
}

export function useAdminData() {
  const [stats, setStats] = useState<UserStats | null>(null);
  const [entriesPerDay, setEntriesPerDay] = useState<DayData[]>([]);
  const [dau, setDau] = useState<DAUData[]>([]);
  const [mau, setMau] = useState<MAUData[]>([]);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    const [statsRes, entriesRes, dauRes, mauRes, usersRes] = await Promise.all([
      supabase.rpc('get_admin_user_stats'),
      supabase.rpc('get_admin_entries_per_day', { p_days: 30 }),
      supabase.rpc('get_admin_dau', { p_days: 30 }),
      supabase.rpc('get_admin_mau', { p_months: 6 }),
      supabase.rpc('get_admin_users_list', { p_limit: 100, p_offset: 0 }),
    ]);

    if (statsRes.data) setStats(statsRes.data as unknown as UserStats);
    if (entriesRes.data) setEntriesPerDay(entriesRes.data as unknown as DayData[]);
    if (dauRes.data) setDau(dauRes.data as unknown as DAUData[]);
    if (mauRes.data) setMau(mauRes.data as unknown as MAUData[]);
    if (usersRes.data) setUsers(usersRes.data as unknown as UserRow[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  return { stats, entriesPerDay, dau, mau, users, loading, refetch: fetchAll };
}
