import { Flame, Shield, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { STREAK_MILESTONES } from "@/hooks/useAchievements";

interface StreakBadgeProps {
  currentStreak: number;
  longestStreak: number;
  streakShieldAvailable?: boolean;
  onUseShield?: () => void;
  showShield?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function StreakBadge({ 
  currentStreak, 
  longestStreak,
  streakShieldAvailable = false,
  onUseShield,
  showShield = false,
  size = 'md',
  className 
}: StreakBadgeProps) {
  // Find next milestone
  const nextMilestone = STREAK_MILESTONES.find(m => m > currentStreak) || STREAK_MILESTONES[STREAK_MILESTONES.length - 1];
  const prevMilestone = STREAK_MILESTONES.filter(m => m <= currentStreak).pop() || 0;
  const progressToNext = prevMilestone === nextMilestone 
    ? 100 
    : ((currentStreak - prevMilestone) / (nextMilestone - prevMilestone)) * 100;

  // Determine flame intensity based on streak
  const getFlameColor = () => {
    if (currentStreak >= 100) return 'text-violet-500';
    if (currentStreak >= 60) return 'text-blue-500';
    if (currentStreak >= 30) return 'text-amber-500';
    if (currentStreak >= 7) return 'text-orange-500';
    return 'text-red-400';
  };

  const sizeClasses = {
    sm: 'text-sm gap-1',
    md: 'text-base gap-2',
    lg: 'text-lg gap-2',
  };

  const iconSizes = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6',
  };

  return (
    <div className={cn("flex items-center", sizeClasses[size], className)}>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="flex items-center gap-1 cursor-help">
            <Flame className={cn(iconSizes[size], getFlameColor(), currentStreak > 0 && "animate-pulse")} />
            <span className="font-bold">{currentStreak}</span>
            <span className="text-muted-foreground text-sm">day{currentStreak !== 1 ? 's' : ''}</span>
          </div>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="max-w-[200px]">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm">Current Streak</span>
              <span className="font-bold">{currentStreak} days</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Longest Streak</span>
              <span className="font-bold flex items-center gap-1">
                <Trophy className="w-3 h-3 text-yellow-500" />
                {longestStreak} days
              </span>
            </div>
            {nextMilestone > currentStreak && (
              <div className="pt-2 border-t border-border/50">
                <p className="text-xs text-muted-foreground">
                  {nextMilestone - currentStreak} more day{nextMilestone - currentStreak !== 1 ? 's' : ''} to {nextMilestone}-day milestone!
                </p>
                <div className="w-full h-1.5 bg-muted rounded-full mt-1 overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-orange-500 to-amber-500 transition-all"
                    style={{ width: `${progressToNext}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </TooltipContent>
      </Tooltip>

      {showShield && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                "p-1 h-auto",
                streakShieldAvailable 
                  ? "text-blue-500 hover:text-blue-600" 
                  : "text-muted-foreground opacity-50"
              )}
              onClick={onUseShield}
              disabled={!streakShieldAvailable}
            >
              <Shield className={iconSizes[size]} />
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            {streakShieldAvailable 
              ? "Streak Shield available - protects your streak once per week"
              : "Streak Shield used this week - resets on Sunday"
            }
          </TooltipContent>
        </Tooltip>
      )}
    </div>
  );
}
