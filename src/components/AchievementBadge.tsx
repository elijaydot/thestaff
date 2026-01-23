import { Achievement, UserAchievement } from "@/types/gratitude";
import { cn } from "@/lib/utils";
import { Lock, CheckCircle } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Progress } from "@/components/ui/progress";

interface AchievementBadgeProps {
  achievement: Achievement;
  userAchievement?: UserAchievement;
  progress?: number;
  showProgress?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const tierColors = {
  bronze: 'from-amber-600 to-orange-700',
  silver: 'from-slate-400 to-gray-500',
  gold: 'from-yellow-400 to-amber-500',
  platinum: 'from-violet-400 to-purple-600',
};

const tierBgColors = {
  bronze: 'bg-amber-100 dark:bg-amber-900/30',
  silver: 'bg-slate-100 dark:bg-slate-800/30',
  gold: 'bg-yellow-100 dark:bg-yellow-900/30',
  platinum: 'bg-violet-100 dark:bg-violet-900/30',
};

export function AchievementBadge({ 
  achievement, 
  userAchievement, 
  progress = 0,
  showProgress = false,
  size = 'md',
  className 
}: AchievementBadgeProps) {
  const isUnlocked = !!userAchievement;
  const progressPercent = Math.min((progress / achievement.requirement) * 100, 100);
  
  const sizeClasses = {
    sm: 'w-12 h-12 text-xl',
    md: 'w-16 h-16 text-2xl',
    lg: 'w-20 h-20 text-3xl',
  };

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div className={cn("flex flex-col items-center gap-2", className)}>
          <div
            className={cn(
              "rounded-full flex items-center justify-center transition-all relative",
              sizeClasses[size],
              isUnlocked
                ? cn("bg-gradient-to-br shadow-lg", tierColors[achievement.tier || 'bronze'])
                : "bg-muted/50 grayscale opacity-60"
            )}
          >
            <span className={cn(
              "transition-transform",
              isUnlocked && "animate-bounce-subtle"
            )}>
              {achievement.icon}
            </span>
            
            {isUnlocked && (
              <CheckCircle className="absolute -bottom-0.5 -right-0.5 w-4 h-4 text-green-500 bg-background rounded-full" />
            )}
            
            {!isUnlocked && (
              <Lock className="absolute -bottom-0.5 -right-0.5 w-4 h-4 text-muted-foreground bg-background rounded-full" />
            )}
          </div>
          
          {showProgress && !isUnlocked && (
            <div className="w-full max-w-[80px]">
              <Progress value={progressPercent} className="h-1.5" />
              <p className="text-[10px] text-muted-foreground text-center mt-0.5">
                {progress}/{achievement.requirement}
              </p>
            </div>
          )}
          
          <p className={cn(
            "text-xs font-medium text-center line-clamp-2",
            isUnlocked ? "text-foreground" : "text-muted-foreground"
          )}>
            {achievement.name}
          </p>
        </div>
      </TooltipTrigger>
      <TooltipContent side="top" className="max-w-[200px]">
        <div className="space-y-1">
          <p className="font-semibold">{achievement.icon} {achievement.name}</p>
          <p className="text-xs text-muted-foreground">{achievement.description}</p>
          {isUnlocked ? (
            <p className="text-xs text-green-600">
              ✓ Unlocked {new Date(userAchievement.unlockedAt).toLocaleDateString()}
            </p>
          ) : (
            <p className="text-xs">
              Progress: {progress}/{achievement.requirement}
            </p>
          )}
        </div>
      </TooltipContent>
    </Tooltip>
  );
}
