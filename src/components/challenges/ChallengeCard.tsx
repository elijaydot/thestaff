import { useNavigate } from 'react-router-dom';
import { Play, CheckCircle2, Users, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { GratitudeChallenge } from '@/data/challenges';
import { UserChallenge } from '@/hooks/useChallenges';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

type ViewMode = 'grid' | 'list' | 'compact';

interface ChallengeCardProps {
  challenge: GratitudeChallenge;
  userChallenge?: UserChallenge;
  onStart: () => void;
  onStartGroup: () => void;
  onCompleteDay: () => void;
  onRestart?: () => void;
  viewMode: ViewMode;
}

export function ChallengeCard({
  challenge,
  userChallenge,
  onStart,
  onStartGroup,
  onCompleteDay,
  onRestart,
  viewMode,
}: ChallengeCardProps) {
  const navigate = useNavigate();
  const isActive = userChallenge && !userChallenge.isCompleted;
  const isCompleted = userChallenge?.isCompleted;
  const progress = userChallenge ? (userChallenge.completedDays / challenge.duration) * 100 : 0;
  const todayDone = userChallenge?.lastCompletedDate === format(new Date(), 'yyyy-MM-dd');
  const currentDay = userChallenge ? Math.min(userChallenge.completedDays, challenge.duration - 1) : 0;
  const todayTask = challenge.dailyTasks[currentDay];

  const goToDetail = () => navigate(`/challenges/${challenge.id}`);
  const stop = (fn: () => void) => (e: React.MouseEvent) => { e.stopPropagation(); fn(); };

  if (viewMode === 'compact') {
    return (
      <Card className={cn(
        "transition-all cursor-pointer hover:shadow-md",
        isActive && "border-accent/40 ring-1 ring-accent/20",
        isCompleted && "opacity-75"
      )} onClick={goToDetail}>
        <div className="flex items-center gap-3 px-4 py-3">
          <span className="text-xl shrink-0">{challenge.icon}</span>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className="font-medium text-sm truncate">{challenge.title}</p>
              <span className="text-[10px] text-muted-foreground shrink-0">{challenge.duration}d</span>
              {isCompleted && (
                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-green-500/10 text-green-600 shrink-0 flex items-center gap-0.5">
                  <CheckCircle2 className="w-2.5 h-2.5" /> Done
                </span>
              )}
            </div>
            {isActive && (
              <div className="flex items-center gap-2 mt-1">
                <Progress value={progress} className="h-1.5 flex-1" />
                <span className="text-[10px] text-muted-foreground">{userChallenge!.completedDays}/{challenge.duration}</span>
              </div>
            )}
          </div>
          <div className="shrink-0">
            {isActive && !todayDone && (
              <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={stop(onCompleteDay)}>
                <CheckCircle2 className="w-3 h-3" /> Complete
              </Button>
            )}
            {isActive && todayDone && (
              <span className="text-xs text-green-600">✅</span>
            )}
            {isCompleted && onRestart && (
              <Button size="sm" variant="ghost" className="h-7 text-xs gap-1" onClick={stop(onRestart)}>
                <RotateCcw className="w-3 h-3" /> Restart
              </Button>
            )}
            {!isActive && !isCompleted && (
              <div className="flex gap-1">
                <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={stop(onStart)}>
                  <Play className="w-3 h-3" />
                </Button>
                <Button size="sm" className="h-7 text-xs gap-1" onClick={stop(onStartGroup)}>
                  <Users className="w-3 h-3" />
                </Button>
              </div>
            )}
          </div>
        </div>
      </Card>
    );
  }

  if (viewMode === 'list') {
    return (
      <Card className={cn(
        "transition-all cursor-pointer hover:shadow-md",
        isActive && "border-accent/40 ring-1 ring-accent/20",
        isCompleted && "opacity-75"
      )} onClick={goToDetail}>
        <div className="flex gap-4 p-4">
          <span className="text-2xl shrink-0 mt-0.5">{challenge.icon}</span>
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-medium text-sm">{challenge.title}</h3>
                <p className="text-xs text-muted-foreground">{challenge.duration}-day • {challenge.theme}</p>
              </div>
              {isCompleted && (
                <span className="text-xs px-2 py-1 rounded-full bg-green-500/10 text-green-600 flex items-center gap-1 shrink-0">
                  <CheckCircle2 className="w-3 h-3" /> Done
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground line-clamp-1">{challenge.description}</p>

            {isActive && (
              <div className="flex items-center gap-3">
                <Progress value={progress} className="h-1.5 flex-1" />
                <span className="text-xs text-muted-foreground">{userChallenge!.completedDays}/{challenge.duration}</span>
                {!todayDone && (
                  <Button size="sm" className="h-7 text-xs gap-1" onClick={stop(onCompleteDay)}>
                    <CheckCircle2 className="w-3 h-3" /> Today
                  </Button>
                )}
              </div>
            )}

            {isCompleted && onRestart && (
              <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={stop(onRestart)}>
                <RotateCcw className="w-3 h-3" /> Restart
              </Button>
            )}

            {!isActive && !isCompleted && (
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={stop(onStart)}>
                  <Play className="w-3 h-3" /> Solo
                </Button>
                <Button size="sm" className="h-7 text-xs gap-1" onClick={stop(onStartGroup)}>
                  <Users className="w-3 h-3" /> Group
                </Button>
              </div>
            )}
          </div>
        </div>
      </Card>
    );
  }

  // Grid view (default) — full card
  return (
    <Card className={cn(
      "transition-all flex flex-col h-full cursor-pointer hover:shadow-md",
      isActive && "border-accent/40 ring-1 ring-accent/20",
      isCompleted && "opacity-75"
    )} onClick={goToDetail}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">{challenge.icon}</span>
            <div>
              <CardTitle className="text-sm leading-tight">{challenge.title}</CardTitle>
              <p className="text-xs text-muted-foreground">{challenge.duration}-day challenge</p>
            </div>
          </div>
          {isCompleted && (
            <span className="text-xs px-2 py-1 rounded-full bg-green-500/10 text-green-600 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> Done
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-3 flex-1 flex flex-col">
        <p className="text-sm text-muted-foreground">{challenge.description}</p>

        {isActive && (
          <>
            <Progress value={progress} className="h-2" />
            <p className="text-xs text-muted-foreground text-center">
              Day {userChallenge!.completedDays} of {challenge.duration}
            </p>

            <div className="p-3 rounded-lg bg-accent/10 border border-accent/20">
              <p className="text-xs font-medium text-accent mb-1">
                {todayDone ? "✅ Today's task (completed)" : `📝 Day ${userChallenge!.completedDays + 1} Task:`}
              </p>
              <p className="text-sm">{todayTask}</p>
            </div>

            {!todayDone && (
              <Button size="sm" className="w-full gap-2" onClick={stop(onCompleteDay)}>
                <CheckCircle2 className="w-4 h-4" />
                Complete Today
              </Button>
            )}
          </>
        )}

        {isCompleted && onRestart && (
          <Button size="sm" variant="outline" className="w-full gap-2 mt-auto" onClick={stop(onRestart)}>
            <RotateCcw className="w-4 h-4" />
            Restart Challenge
          </Button>
        )}

        {!isActive && !isCompleted && (
          <div className="flex flex-col gap-2 mt-auto">
            <Button variant="outline" size="sm" className="w-full gap-1.5 text-xs" onClick={stop(onStart)}>
              <Play className="w-3.5 h-3.5 shrink-0" />
              Start Solo
            </Button>
            <Button size="sm" className="w-full gap-1.5 text-xs" onClick={stop(onStartGroup)}>
              <Users className="w-3.5 h-3.5 shrink-0" />
              Start Group
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
