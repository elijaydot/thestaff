import { useAdminData } from '@/hooks/useAdminData';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, BookOpen, HandHeart, Mail, UsersRound, Flame, TrendingUp, Calendar } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

export function AdminOverview() {
  const { stats, loading } = useAdminData();

  if (loading || !stats) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Card key={i}><CardContent className="p-4"><Skeleton className="h-16 w-full" /></CardContent></Card>
        ))}
      </div>
    );
  }

  const cards = [
    { label: 'Total Users', value: stats.total_users, icon: Users, color: 'text-blue-500' },
    { label: 'New Today', value: stats.users_today, icon: TrendingUp, color: 'text-green-500' },
    { label: 'This Week', value: stats.users_this_week, icon: Calendar, color: 'text-purple-500' },
    { label: 'This Month', value: stats.users_this_month, icon: Calendar, color: 'text-indigo-500' },
    { label: 'Total Entries', value: stats.total_entries, icon: BookOpen, color: 'text-accent' },
    { label: 'Entries Today', value: stats.entries_today, icon: BookOpen, color: 'text-emerald-500' },
    { label: 'Prayer Requests', value: stats.total_prayers, icon: HandHeart, color: 'text-rose-500' },
    { label: 'Letters Sent', value: stats.total_letters, icon: Mail, color: 'text-amber-500' },
    { label: 'Family Groups', value: stats.total_groups, icon: UsersRound, color: 'text-cyan-500' },
    { label: 'Challenge Rooms', value: stats.total_challenge_rooms, icon: Flame, color: 'text-orange-500' },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <Card key={card.label} className="hover:shadow-md transition-shadow">
            <CardContent className="p-4 flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <Icon className={`w-4 h-4 ${card.color}`} />
                <span className="text-xs text-muted-foreground">{card.label}</span>
              </div>
              <p className="text-2xl font-bold">{card.value.toLocaleString()}</p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
