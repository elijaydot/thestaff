import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Play, Users, CheckCircle2, RotateCcw, Trophy, Share2, Copy, Clock, Calendar, Flame, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { useChallenges } from '@/hooks/useChallenges';
import { useChallengeRooms, ChallengeRoom, RoomLeaderboardEntry } from '@/hooks/useChallengeRooms';
import { useChallengeCatalog } from '@/hooks/useChallengeCatalog';
import { CreateRoomDialog } from '@/components/challenges/CreateRoomDialog';
import { useNativeShare } from '@/hooks/useNativeShare';
import { ChallengeNotificationBell } from '@/components/challenges/ChallengeNotificationBell';

import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

export default function ChallengeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { share: nativeShare } = useNativeShare();
  const { challengeMap } = useChallengeCatalog();
  const { activeChallenges, startChallenge, completeDay } = useChallenges();
  const { myRooms, exploreRooms, createRoom, joinRoom, getLeaderboard } = useChallengeRooms();

  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [roomLeaderboards, setRoomLeaderboards] = useState<Record<string, RoomLeaderboardEntry[]>>({});
  const [loadingLb, setLoadingLb] = useState<string | null>(null);

  const challenge = id ? challengeMap.get(id) : undefined;
  const userChallenge = activeChallenges.find(c => c.challengeId === id && !c.isCompleted);
  const completedInstances = activeChallenges.filter(c => c.challengeId === id && c.isCompleted);
  const isActive = !!userChallenge;
  const isCompleted = completedInstances.length > 0;

  // Rooms for this challenge
  const relatedMyRooms = myRooms.filter(r => r.challengeId === id);
  const relatedExploreRooms = exploreRooms.filter(r => r.challengeId === id);

  const progress = userChallenge ? (userChallenge.completedDays / (challenge?.duration || 1)) * 100 : 0;
  const todayDone = userChallenge?.lastCompletedDate === format(new Date(), 'yyyy-MM-dd');

  const handleLoadLeaderboard = async (roomId: string) => {
    if (roomLeaderboards[roomId]) return;
    setLoadingLb(roomId);
    const data = await getLeaderboard(roomId);
    setRoomLeaderboards(prev => ({ ...prev, [roomId]: data }));
    setLoadingLb(null);
  };

  if (!challenge) {
    return (
      <div className="min-h-full flex items-center justify-center">
        <div className="text-center space-y-4">
          <p className="text-muted-foreground">Challenge not found</p>
          <Button variant="outline" onClick={() => navigate('/challenges')}>
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Challenges
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full">
      {/* Hero Header */}
      <header className="bg-gradient-to-b from-accent/10 via-accent/5 to-transparent px-4 pt-6 pb-8">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-4">
            <Button variant="ghost" size="sm" className="-ml-2 gap-1.5 text-muted-foreground" onClick={() => navigate('/challenges')}>
              <ArrowLeft className="w-4 h-4" /> Challenges
            </Button>
            <ChallengeNotificationBell />
          </div>

          <div className="flex items-start gap-4">
            <span className="text-5xl">{challenge.icon}</span>
            <div className="flex-1 min-w-0 space-y-1">
              <h1 className="text-xl md:text-2xl font-display font-bold leading-tight">{challenge.title}</h1>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary" className="text-xs gap-1">
                  <Calendar className="w-3 h-3" /> {challenge.duration} days
                </Badge>
                <Badge variant="outline" className="text-xs">{challenge.theme}</Badge>
                {isCompleted && (
                  <Badge className="text-xs gap-1 bg-green-500/10 text-green-600 border-green-500/20">
                    <CheckCircle2 className="w-3 h-3" /> Completed {completedInstances.length}x
                  </Badge>
                )}
              </div>
            </div>
          </div>

          <p className="mt-4 text-sm text-muted-foreground leading-relaxed">{challenge.description}</p>

          {/* Progress bar for active challenge */}
          {isActive && (
            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Day {userChallenge!.completedDays} of {challenge.duration}</span>
                <span className="font-medium text-accent">{Math.round(progress)}%</span>
              </div>
              <Progress value={progress} className="h-2.5" />
            </div>
          )}

          {/* Action buttons */}
          <div className="mt-5 flex flex-wrap gap-2">
            {isActive && !todayDone && (
              <Button className="gap-2" onClick={() => completeDay(userChallenge!.id, challenge.duration)}>
                <CheckCircle2 className="w-4 h-4" /> Complete Today
              </Button>
            )}
            {isActive && todayDone && (
              <Button variant="outline" disabled className="gap-2">
                <CheckCircle2 className="w-4 h-4" /> Today Done ✅
              </Button>
            )}
            {!isActive && (
              <Button className="gap-2" onClick={() => startChallenge(challenge.id)}>
                <Play className="w-4 h-4" /> {isCompleted ? 'Restart Solo' : 'Start Solo'}
              </Button>
            )}
            <Button variant="outline" className="gap-2" onClick={() => setShowCreateRoom(true)}>
              <Users className="w-4 h-4" /> Start Group
            </Button>
            <Button variant="outline" className="gap-2" onClick={() => {
              const deepLink = `${window.location.origin}/challenges/${challenge.id}`;
              nativeShare({
                title: challenge.title,
                text: `Join me in the "${challenge.title}" gratitude challenge on The Staff! ${challenge.duration} days of ${challenge.theme.toLowerCase()}.`,
                url: deepLink,
                dialogTitle: 'Share Challenge',
              });
            }}>
              <Share2 className="w-4 h-4" /> Share
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 pb-8 space-y-8">
        {/* Today's Task (if active) */}
        {isActive && (
          <Card className="border-accent/30 ring-1 ring-accent/10">
            <CardContent className="p-4">
              <p className="text-xs font-semibold text-accent mb-2 flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5" />
                {todayDone ? "Today's task (completed)" : `Day ${userChallenge!.completedDays + 1} Task`}
              </p>
              <p className="text-sm leading-relaxed">
                {challenge.dailyTasks[Math.min(userChallenge!.completedDays, challenge.duration - 1)]}
              </p>
            </CardContent>
          </Card>
        )}

        {/* Full Daily Task List */}
        <section>
          <h2 className="text-lg font-display font-semibold mb-4 flex items-center gap-2">
            <Clock className="w-5 h-5 text-accent" /> Daily Tasks
          </h2>
          <div className="space-y-2">
            {challenge.dailyTasks.map((task, i) => {
              const isDone = userChallenge ? i < userChallenge.completedDays : false;
              const isCurrent = userChallenge ? i === userChallenge.completedDays : false;

              return (
                <div
                  key={i}
                  className={cn(
                    "flex gap-3 p-3 rounded-lg border transition-colors",
                    isDone && "bg-accent/5 border-accent/20",
                    isCurrent && "bg-accent/10 border-accent/30 ring-1 ring-accent/20",
                    !isDone && !isCurrent && "bg-card/50 border-border/50"
                  )}
                >
                  <div className={cn(
                    "w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-bold",
                    isDone && "bg-accent/20 text-accent",
                    isCurrent && "bg-accent text-accent-foreground",
                    !isDone && !isCurrent && "bg-muted text-muted-foreground"
                  )}>
                    {isDone ? <CheckCircle2 className="w-4 h-4" /> : i + 1}
                  </div>
                  <p className={cn(
                    "text-sm leading-relaxed pt-0.5",
                    isDone && "text-muted-foreground line-through",
                    isCurrent && "font-medium"
                  )}>
                    {task}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Group Activity */}
        {(relatedMyRooms.length > 0 || relatedExploreRooms.length > 0) && (
          <section>
            <h2 className="text-lg font-display font-semibold mb-4 flex items-center gap-2">
              <Users className="w-5 h-5 text-accent" /> Group Activity
            </h2>

            {relatedMyRooms.length > 0 && (
              <div className="space-y-3 mb-4">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Your Groups</p>
                {relatedMyRooms.map(room => (
                  <GroupActivityCard
                    key={room.id}
                    room={room}
                    challenge={challenge}
                    leaderboard={roomLeaderboards[room.id]}
                    loadingLb={loadingLb === room.id}
                    onLoadLeaderboard={() => handleLoadLeaderboard(room.id)}
                    onShare={async () => {
                      await nativeShare({
                        title: `Join "${room.name}" on The Staff`,
                        text: `Join my gratitude challenge! Code: ${room.inviteCode}`,
                        url: `${window.location.origin}/challenges?join=${room.inviteCode}`,
                      });
                    }}
                    onCopyCode={() => {
                      navigator.clipboard.writeText(room.inviteCode || '');
                      toast({ title: 'Code copied!' });
                    }}
                  />
                ))}
              </div>
            )}

            {relatedExploreRooms.length > 0 && (
              <div className="space-y-3">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Public Groups</p>
                {relatedExploreRooms.map(room => (
                  <Card key={room.id} className="border-border/50">
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium">{room.name}</p>
                        <p className="text-xs text-muted-foreground">{room.memberCount} members • by {room.ownerName}</p>
                      </div>
                      <Button size="sm" className="gap-1.5" onClick={() => joinRoom(room.id, room.challengeId)}>
                        <Users className="w-3.5 h-3.5" /> Join
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Completion History */}
        {completedInstances.length > 0 && (
          <section>
            <h2 className="text-lg font-display font-semibold mb-4 flex items-center gap-2">
              <Trophy className="w-5 h-5 text-accent" /> Completion History
            </h2>
            <div className="space-y-2">
              {completedInstances.map((inst, i) => (
                <Card key={inst.id} className="border-border/50">
                  <CardContent className="p-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-600" />
                      <span className="text-sm">Completed #{completedInstances.length - i}</span>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {inst.completedAt ? format(new Date(inst.completedAt), 'MMM d, yyyy') : 'Unknown date'}
                    </span>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        )}
      </div>

      {showCreateRoom && (
        <CreateRoomDialog
          open={showCreateRoom}
          onOpenChange={setShowCreateRoom}
          challenge={challenge}
          onCreate={createRoom}
        />
      )}
    </div>
  );
}

// Sub-component for group activity within detail
function GroupActivityCard({
  room,
  challenge,
  leaderboard,
  loadingLb,
  onLoadLeaderboard,
  onShare,
  onCopyCode,
}: {
  room: ChallengeRoom;
  challenge: { duration: number };
  leaderboard?: RoomLeaderboardEntry[];
  loadingLb: boolean;
  onLoadLeaderboard: () => void;
  onShare: () => void;
  onCopyCode: () => void;
}) {
  const [showLb, setShowLb] = useState(false);

  const handleToggleLb = () => {
    if (!showLb) onLoadLeaderboard();
    setShowLb(!showLb);
  };

  return (
    <Card className="border-accent/20">
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium">{room.name}</p>
            <p className="text-xs text-muted-foreground">{room.memberCount} members</p>
          </div>
          <div className="flex gap-1.5">
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onCopyCode} title="Copy invite code">
              <Copy className="w-3.5 h-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onShare} title="Share">
              <Share2 className="w-3.5 h-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleToggleLb} title="Leaderboard">
              <Trophy className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>

        {showLb && (
          <div className="rounded-lg border bg-card/50 p-3 space-y-2">
            <p className="text-xs font-semibold flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-accent" /> Leaderboard
            </p>
            {loadingLb ? (
              <p className="text-xs text-muted-foreground animate-pulse">Loading...</p>
            ) : leaderboard && leaderboard.length > 0 ? (
              leaderboard.map((entry, i) => (
                <div key={entry.userId} className="flex items-center gap-2 text-xs">
                  <span className="w-5 text-center font-bold text-muted-foreground">
                    {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`}
                  </span>
                  <Avatar className="w-5 h-5">
                    <AvatarFallback className="text-[8px]">
                      {(entry.displayName || '?')[0].toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <span className="flex-1 truncate">{entry.displayName || 'User'}</span>
                  <span className="font-medium">
                    {entry.completedDays}/{challenge.duration}
                    {entry.isCompleted && ' ✅'}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-xs text-muted-foreground">No progress yet</p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
