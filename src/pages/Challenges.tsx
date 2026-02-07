import { useState } from 'react';
import { Trophy, Play, CheckCircle2, Flame, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { GRATITUDE_CHALLENGES, GratitudeChallenge } from '@/data/challenges';
import { useChallenges } from '@/hooks/useChallenges';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

function ChallengeCard({ 
  challenge, 
  userChallenge,
  onStart,
  onCompleteDay 
}: { 
  challenge: GratitudeChallenge;
  userChallenge?: ReturnType<typeof useChallenges>['activeChallenges'][number];
  onStart: () => void;
  onCompleteDay: () => void;
}) {
  const isActive = userChallenge && !userChallenge.isCompleted;
  const isCompleted = userChallenge?.isCompleted;
  const progress = userChallenge ? (userChallenge.completedDays / challenge.duration) * 100 : 0;
  const todayDone = userChallenge?.lastCompletedDate === format(new Date(), 'yyyy-MM-dd');
  const currentDay = userChallenge ? Math.min(userChallenge.completedDays, challenge.duration - 1) : 0;
  const todayTask = challenge.dailyTasks[currentDay];

  return (
    <Card className={cn(
      "transition-all",
      isActive && "border-accent/40 ring-1 ring-accent/20",
      isCompleted && "opacity-75"
    )}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">{challenge.icon}</span>
            <div>
              <CardTitle className="text-base">{challenge.title}</CardTitle>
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
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">{challenge.description}</p>

        {isActive && (
          <>
            <Progress value={progress} className="h-2" />
            <p className="text-xs text-muted-foreground text-center">
              Day {userChallenge!.completedDays} of {challenge.duration}
            </p>
            
            {/* Today's Task */}
            <div className="p-3 rounded-lg bg-accent/10 border border-accent/20">
              <p className="text-xs font-medium text-accent mb-1">
                {todayDone ? "✅ Today's task (completed)" : `📝 Day ${userChallenge!.completedDays + 1} Task:`}
              </p>
              <p className="text-sm">{todayTask}</p>
            </div>

            {!todayDone && (
              <Button size="sm" className="w-full gap-2" onClick={onCompleteDay}>
                <CheckCircle2 className="w-4 h-4" />
                Complete Today
              </Button>
            )}
          </>
        )}

        {!isActive && !isCompleted && (
          <Button variant="outline" size="sm" className="w-full gap-2" onClick={onStart}>
            <Play className="w-4 h-4" />
            Start Challenge
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

export default function ChallengesPage() {
  const { activeChallenges, loading, startChallenge, completeDay } = useChallenges();

  const activeOnes = activeChallenges.filter(c => !c.isCompleted);
  const completedOnes = activeChallenges.filter(c => c.isCompleted);

  return (
    <div className="min-h-full">
      <header className="bg-gradient-to-b from-accent/5 to-transparent px-4 py-8 md:py-12">
        <div className="max-w-2xl mx-auto text-center space-y-2">
          <h1 className="text-2xl md:text-3xl font-display font-bold flex items-center justify-center gap-2">
            <Flame className="w-7 h-7 text-accent" />
            Gratitude <span className="gold-text">Challenges</span>
          </h1>
          <p className="text-sm text-muted-foreground">
            Themed challenges to deepen your gratitude practice
          </p>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 pb-8">
        <Tabs defaultValue={activeOnes.length > 0 ? "active" : "browse"} className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-6">
            <TabsTrigger value="active" className="gap-1.5">
              <Flame className="w-3.5 h-3.5" /> Active ({activeOnes.length})
            </TabsTrigger>
            <TabsTrigger value="browse" className="gap-1.5">
              <Calendar className="w-3.5 h-3.5" /> Browse
            </TabsTrigger>
            <TabsTrigger value="completed" className="gap-1.5">
              <Trophy className="w-3.5 h-3.5" /> Done ({completedOnes.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="active" className="space-y-4">
            {activeOnes.length === 0 ? (
              <div className="text-center py-12 space-y-3">
                <Flame className="w-12 h-12 mx-auto text-muted-foreground/40" />
                <p className="text-muted-foreground">No active challenges. Browse and start one!</p>
              </div>
            ) : (
              activeOnes.map(uc => {
                const challenge = GRATITUDE_CHALLENGES.find(c => c.id === uc.challengeId);
                if (!challenge) return null;
                return (
                  <ChallengeCard
                    key={uc.id}
                    challenge={challenge}
                    userChallenge={uc}
                    onStart={() => {}}
                    onCompleteDay={() => completeDay(uc.id, challenge.duration)}
                  />
                );
              })
            )}
          </TabsContent>

          <TabsContent value="browse" className="space-y-4">
            {GRATITUDE_CHALLENGES.map(challenge => {
              const uc = activeChallenges.find(c => c.challengeId === challenge.id);
              return (
                <ChallengeCard
                  key={challenge.id}
                  challenge={challenge}
                  userChallenge={uc}
                  onStart={() => startChallenge(challenge.id)}
                  onCompleteDay={() => uc && completeDay(uc.id, challenge.duration)}
                />
              );
            })}
          </TabsContent>

          <TabsContent value="completed" className="space-y-4">
            {completedOnes.length === 0 ? (
              <div className="text-center py-12 space-y-3">
                <Trophy className="w-12 h-12 mx-auto text-muted-foreground/40" />
                <p className="text-muted-foreground">Complete a challenge to see it here!</p>
              </div>
            ) : (
              completedOnes.map(uc => {
                const challenge = GRATITUDE_CHALLENGES.find(c => c.id === uc.challengeId);
                if (!challenge) return null;
                return (
                  <ChallengeCard
                    key={uc.id}
                    challenge={challenge}
                    userChallenge={uc}
                    onStart={() => startChallenge(challenge.id)}
                    onCompleteDay={() => {}}
                  />
                );
              })
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
