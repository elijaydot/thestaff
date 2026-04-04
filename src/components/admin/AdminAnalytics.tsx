import { useAdminData } from '@/hooks/useAdminData';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid, PieChart, Pie, Cell } from 'recharts';
import { format, parseISO } from 'date-fns';
import { Flame, Trophy, Users, UsersRound, Tag, Zap } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

const PIE_COLORS = [
  'hsl(var(--accent))',
  'hsl(var(--primary))',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#06b6d4',
  '#ec4899',
  '#14b8a6',
  '#f97316',
  '#6366f1',
  '#84cc16',
];

export function AdminAnalytics() {
  const { entriesPerDay, dau, mau, topStreaks, featureUsage, topChallenges, topGroups, categoryUsage, loading } = useAdminData();

  if (loading) {
    return (
      <div className="grid gap-6">
        {Array.from({ length: 3 }).map((_, i) => (
          <Card key={i}><CardContent className="p-6"><Skeleton className="h-64 w-full" /></CardContent></Card>
        ))}
      </div>
    );
  }

  const formattedEntries = entriesPerDay.map(d => ({
    ...d,
    label: format(parseISO(d.day), 'MMM d'),
  }));

  const formattedDAU = dau.map(d => ({
    ...d,
    label: format(parseISO(d.day), 'MMM d'),
  }));

  const formattedMAU = mau.map(d => ({
    ...d,
    label: d.month,
  }));

  const tooltipStyle = {
    background: 'hsl(var(--card))',
    border: '1px solid hsl(var(--border))',
    borderRadius: '8px',
    color: 'hsl(var(--foreground))',
  };

  return (
    <div className="grid gap-6">
      {/* Feature Usage Breakdown */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Zap className="w-5 h-5 text-accent" />
              Feature Usage
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={featureUsage} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis type="number" fontSize={10} tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                <YAxis type="category" dataKey="feature" fontSize={10} tick={{ fill: 'hsl(var(--muted-foreground))' }} width={120} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="usage_count" fill="hsl(var(--accent))" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Category Usage Pie */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Tag className="w-5 h-5 text-accent" />
              Top Categories
            </CardTitle>
          </CardHeader>
          <CardContent>
            {categoryUsage.length === 0 ? (
              <p className="text-muted-foreground text-center py-12">No category data yet</p>
            ) : (
              <div className="flex flex-col items-center gap-4">
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie data={categoryUsage} dataKey="usage_count" nameKey="category" cx="50%" cy="50%" outerRadius={90} label={({ category, percent }) => `${category} (${(percent * 100).toFixed(0)}%)`} labelLine={false} fontSize={10}>
                      {categoryUsage.map((_, index) => (
                        <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex flex-wrap gap-2 justify-center">
                  {categoryUsage.slice(0, 8).map((c, i) => (
                    <Badge key={c.category} variant="outline" className="text-xs gap-1">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                      {c.category}: {c.usage_count}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Top 20 Users by Streak */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Flame className="w-5 h-5 text-orange-500" />
            Top 20 Users by Active Streak
          </CardTitle>
        </CardHeader>
        <CardContent>
          {topStreaks.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">No active streaks found</p>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {topStreaks.map((user, index) => (
                <div key={user.user_id} className="flex items-center gap-3 p-3 rounded-lg border border-border/50 bg-muted/20 hover:bg-muted/40 transition-colors">
                  <div className="relative">
                    <Avatar className="w-9 h-9">
                      <AvatarFallback className="text-xs bg-accent/20 text-accent font-bold">
                        {index + 1}
                      </AvatarFallback>
                    </Avatar>
                    {index < 3 && (
                      <Trophy className="absolute -top-1 -right-1 w-3.5 h-3.5 text-amber-500" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{user.display_name || 'Anonymous'}</p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="flex items-center gap-0.5 text-orange-500 font-semibold">
                        <Flame className="w-3 h-3" />
                        {user.current_streak}d
                      </span>
                      <span>•</span>
                      <span>{user.total_entries} entries</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Top Challenge Rooms & Family Groups side by side */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Trophy className="w-5 h-5 text-purple-500" />
              Top Challenge Rooms
            </CardTitle>
          </CardHeader>
          <CardContent>
            {topChallenges.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">No challenge rooms yet</p>
            ) : (
              <div className="space-y-3">
                {topChallenges.map((room, i) => (
                  <div key={room.room_id} className="flex items-center justify-between p-3 rounded-lg border border-border/50 bg-muted/20">
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold text-muted-foreground w-6">{i + 1}</span>
                      <div>
                        <p className="text-sm font-medium">{room.room_name}</p>
                        <p className="text-xs text-muted-foreground">by {room.owner_name || 'Unknown'}</p>
                      </div>
                    </div>
                    <Badge variant="secondary" className="gap-1">
                      <Users className="w-3 h-3" />
                      {room.member_count}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <UsersRound className="w-5 h-5 text-cyan-500" />
              Top Family Groups
            </CardTitle>
          </CardHeader>
          <CardContent>
            {topGroups.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">No family groups yet</p>
            ) : (
              <div className="space-y-3">
                {topGroups.map((group, i) => (
                  <div key={group.group_id} className="flex items-center justify-between p-3 rounded-lg border border-border/50 bg-muted/20">
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold text-muted-foreground w-6">{i + 1}</span>
                      <div>
                        <p className="text-sm font-medium">{group.group_name}</p>
                        <p className="text-xs text-muted-foreground">by {group.owner_name || 'Unknown'} • {group.total_entries} shared</p>
                      </div>
                    </div>
                    <Badge variant="secondary" className="gap-1">
                      <Users className="w-3 h-3" />
                      {group.member_count}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Original Charts */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Entries Per Day (30 days)</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={formattedEntries}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="label" fontSize={10} tick={{ fill: 'hsl(var(--muted-foreground))' }} />
              <YAxis fontSize={10} tick={{ fill: 'hsl(var(--muted-foreground))' }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="entry_count" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Daily Active Users (30 days)</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={formattedDAU}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="label" fontSize={10} tick={{ fill: 'hsl(var(--muted-foreground))' }} />
              <YAxis fontSize={10} tick={{ fill: 'hsl(var(--muted-foreground))' }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Line type="monotone" dataKey="active_users" stroke="hsl(var(--accent))" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Monthly Active Users (6 months)</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={formattedMAU}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="label" fontSize={10} tick={{ fill: 'hsl(var(--muted-foreground))' }} />
              <YAxis fontSize={10} tick={{ fill: 'hsl(var(--muted-foreground))' }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="active_users" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
