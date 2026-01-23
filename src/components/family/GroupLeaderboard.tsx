import { useEffect, useState } from "react";
import { Trophy, Flame, Medal, TrendingUp, RefreshCw } from "lucide-react";
import { useLeaderboard, LeaderboardMember } from "@/hooks/useLeaderboard";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface GroupLeaderboardProps {
  groupId: string;
  groupName: string;
}

export function GroupLeaderboard({ groupId, groupName }: GroupLeaderboardProps) {
  const { user } = useAuth();
  const { leaderboard, loading, fetchLeaderboard } = useLeaderboard();
  const [sortBy, setSortBy] = useState<'total' | 'streak' | 'week'>('total');

  useEffect(() => {
    fetchLeaderboard(groupId);
  }, [groupId, fetchLeaderboard]);

  const sortedLeaderboard = [...leaderboard].sort((a, b) => {
    switch (sortBy) {
      case 'streak':
        return b.current_streak - a.current_streak;
      case 'week':
        return b.entries_this_week - a.entries_this_week;
      default:
        return b.total_entries - a.total_entries;
    }
  });

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Trophy className="w-5 h-5 text-yellow-500" />;
      case 2:
        return <Medal className="w-5 h-5 text-gray-400" />;
      case 3:
        return <Medal className="w-5 h-5 text-amber-600" />;
      default:
        return <span className="text-sm font-medium text-muted-foreground w-5 text-center">{rank}</span>;
    }
  };

  const renderAvatar = (member: LeaderboardMember) => {
    if (member.avatar_url?.startsWith('emoji:')) {
      return (
        <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center text-lg">
          {member.avatar_url.replace('emoji:', '')}
        </div>
      );
    }
    
    if (member.avatar_url) {
      return (
        <img 
          src={member.avatar_url} 
          alt={member.display_name}
          className="w-10 h-10 rounded-full object-cover"
        />
      );
    }

    return (
      <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center font-medium text-accent">
        {member.display_name.charAt(0).toUpperCase()}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="parchment-bg rounded-xl border border-border/30 p-6 text-center">
        <div className="animate-pulse text-accent">Loading leaderboard...</div>
      </div>
    );
  }

  return (
    <div className="parchment-bg rounded-xl border border-border/30 overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-border/30 bg-accent/5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-accent" />
            <h3 className="font-display font-semibold">{groupName} Leaderboard</h3>
          </div>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => fetchLeaderboard(groupId)}
            className="gap-1"
          >
            <RefreshCw className="w-3 h-3" />
          </Button>
        </div>
        
        {/* Sort Tabs */}
        <div className="flex gap-2 mt-3">
          {[
            { key: 'total', label: 'Total', icon: TrendingUp },
            { key: 'streak', label: 'Streak', icon: Flame },
            { key: 'week', label: 'This Week', icon: Trophy },
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setSortBy(key as 'total' | 'streak' | 'week')}
              className={cn(
                "flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium transition-colors",
                sortBy === key 
                  ? "bg-accent text-accent-foreground" 
                  : "bg-muted/50 text-muted-foreground hover:bg-muted"
              )}
            >
              <Icon className="w-3 h-3" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Leaderboard List */}
      <div className="divide-y divide-border/20">
        {sortedLeaderboard.length === 0 ? (
          <div className="p-6 text-center text-muted-foreground">
            No members with entries yet
          </div>
        ) : (
          sortedLeaderboard.map((member, index) => {
            const isCurrentUser = member.user_id === user?.id;
            const rank = index + 1;
            
            return (
              <div
                key={member.user_id}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 transition-colors",
                  isCurrentUser && "bg-accent/10"
                )}
              >
                {/* Rank */}
                <div className="flex-shrink-0 w-6">
                  {getRankIcon(rank)}
                </div>

                {/* Avatar */}
                {renderAvatar(member)}

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className={cn(
                    "font-medium truncate",
                    isCurrentUser && "text-accent"
                  )}>
                    {member.display_name}
                    {isCurrentUser && <span className="text-xs ml-1">(You)</span>}
                  </p>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <TrendingUp className="w-3 h-3" />
                      {member.total_entries} total
                    </span>
                    <span className="flex items-center gap-1">
                      <Flame className="w-3 h-3 text-orange-500" />
                      {member.current_streak} day streak
                    </span>
                  </div>
                </div>

                {/* Stats */}
                <div className="text-right flex-shrink-0">
                  <p className="font-display text-lg font-bold">
                    {sortBy === 'streak' 
                      ? member.current_streak 
                      : sortBy === 'week' 
                        ? member.entries_this_week 
                        : member.total_entries}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    {sortBy === 'streak' ? 'days' : sortBy === 'week' ? 'this week' : 'entries'}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
