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

interface StreakUser {
  user_id: string;
  display_name: string | null;
  avatar_url: string | null;
  current_streak: number;
  total_entries: number;
}

interface FeatureUsage {
  feature: string;
  usage_count: number;
}

interface TopChallenge {
  room_id: string;
  room_name: string;
  challenge_id: string;
  member_count: number;
  owner_name: string | null;
}

interface TopGroup {
  group_id: string;
  group_name: string;
  member_count: number;
  owner_name: string | null;
  total_entries: number;
}

interface CategoryUsage {
  category: string;
  usage_count: number;
}

export function useAdminData() {
  const [stats, setStats] = useState<UserStats | null>(null);
  const [entriesPerDay, setEntriesPerDay] = useState<DayData[]>([]);
  const [dau, setDau] = useState<DAUData[]>([]);
  const [mau, setMau] = useState<MAUData[]>([]);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [topStreaks, setTopStreaks] = useState<StreakUser[]>([]);
  const [featureUsage, setFeatureUsage] = useState<FeatureUsage[]>([]);
  const [topChallenges, setTopChallenges] = useState<TopChallenge[]>([]);
  const [topGroups, setTopGroups] = useState<TopGroup[]>([]);
  const [categoryUsage, setCategoryUsage] = useState<CategoryUsage[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    const [statsRes, entriesRes, dauRes, mauRes, usersRes, streaksRes, featureRes, challengesRes, groupsRes, categoryRes] = await Promise.all([
      supabase.rpc('get_admin_user_stats'),
      supabase.rpc('get_admin_entries_per_day', { p_days: 30 }),
      supabase.rpc('get_admin_dau', { p_days: 30 }),
      supabase.rpc('get_admin_mau', { p_months: 6 }),
      supabase.rpc('get_admin_users_list', { p_limit: 100, p_offset: 0 }),
      supabase.rpc('get_admin_top_streaks', { p_limit: 20 }),
      supabase.rpc('get_admin_feature_usage'),
      supabase.rpc('get_admin_top_challenges', { p_limit: 10 }),
      supabase.rpc('get_admin_top_groups', { p_limit: 10 }),
      supabase.rpc('get_admin_category_usage', { p_limit: 15 }),
    ]);

    if (statsRes.data) setStats(statsRes.data as unknown as UserStats);
    if (entriesRes.data) setEntriesPerDay(entriesRes.data as unknown as DayData[]);
    if (dauRes.data) setDau(dauRes.data as unknown as DAUData[]);
    if (mauRes.data) setMau(mauRes.data as unknown as MAUData[]);
    if (usersRes.data) setUsers(usersRes.data as unknown as UserRow[]);
    if (streaksRes.data) setTopStreaks(streaksRes.data as unknown as StreakUser[]);
    if (featureRes.data) setFeatureUsage(featureRes.data as unknown as FeatureUsage[]);
    if (challengesRes.data) setTopChallenges(challengesRes.data as unknown as TopChallenge[]);
    if (groupsRes.data) setTopGroups(groupsRes.data as unknown as TopGroup[]);
    if (categoryRes.data) setCategoryUsage(categoryRes.data as unknown as CategoryUsage[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  return { stats, entriesPerDay, dau, mau, users, topStreaks, featureUsage, topChallenges, topGroups, categoryUsage, loading, refetch: fetchAll };
}
