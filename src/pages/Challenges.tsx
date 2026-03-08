import { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Trophy, Play, CheckCircle2, Flame, Calendar, Search, ChevronLeft, ChevronRight, Users, Link2, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { GRATITUDE_CHALLENGES, GratitudeChallenge } from '@/data/challenges';
import { useChallenges } from '@/hooks/useChallenges';
import { useChallengeRooms } from '@/hooks/useChallengeRooms';
import { CreateRoomDialog } from '@/components/challenges/CreateRoomDialog';
import { JoinByCodeDialog } from '@/components/challenges/JoinByCodeDialog';
import { RoomCard } from '@/components/challenges/RoomCard';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

function ChallengeCard({ 
  challenge, 
  userChallenge,
  onStart,
  onStartGroup,
  onCompleteDay 
}: { 
  challenge: GratitudeChallenge;
  userChallenge?: ReturnType<typeof useChallenges>['activeChallenges'][number];
  onStart: () => void;
  onStartGroup: () => void;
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
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="flex-1 gap-2" onClick={onStart}>
              <Play className="w-4 h-4" />
              Start Solo
            </Button>
            <Button size="sm" className="flex-1 gap-2" onClick={onStartGroup}>
              <Users className="w-4 h-4" />
              Start Group
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

const ITEMS_PER_PAGE = 6;

export default function ChallengesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { activeChallenges, loading, startChallenge, completeDay } = useChallenges();
  const {
    myRooms, exploreRooms, loading: roomsLoading,
    createRoom, joinRoom, leaveRoom, deleteRoom,
    getLeaderboard, joinByInviteCode,
  } = useChallengeRooms();

  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [createDialogChallenge, setCreateDialogChallenge] = useState<GratitudeChallenge | null>(null);
  const [showJoinDialog, setShowJoinDialog] = useState(false);

  // Handle join from URL query param (?join=CODE)
  useEffect(() => {
    const joinCode = searchParams.get('join');
    if (joinCode) {
      joinByInviteCode(joinCode).then(() => {
        setSearchParams({}, { replace: true });
      });
    }
  }, [searchParams, joinByInviteCode, setSearchParams]);

  const activeOnes = activeChallenges.filter(c => !c.isCompleted);
  const completedOnes = activeChallenges.filter(c => c.isCompleted);

  const filteredActive = useMemo(() => {
    return activeOnes.filter(uc => {
      const c = GRATITUDE_CHALLENGES.find(ch => ch.id === uc.challengeId);
      return c && (
        c.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
        c.description.toLowerCase().includes(searchQuery.toLowerCase())
      );
    });
  }, [activeOnes, searchQuery]);

  const filteredBrowse = useMemo(() => {
    return GRATITUDE_CHALLENGES.filter(c => 
      c.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
      c.description.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [searchQuery]);

  const filteredCompleted = useMemo(() => {
    return completedOnes.filter(uc => {
      const c = GRATITUDE_CHALLENGES.find(ch => ch.id === uc.challengeId);
      return c && (
        c.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
        c.description.toLowerCase().includes(searchQuery.toLowerCase())
      );
    });
  }, [completedOnes, searchQuery]);

  const filteredMyRooms = useMemo(() => {
    return myRooms.filter(r => 
      r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      GRATITUDE_CHALLENGES.find(c => c.id === r.challengeId)?.title.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [myRooms, searchQuery]);

  const filteredExploreRooms = useMemo(() => {
    return exploreRooms.filter(r => 
      r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      GRATITUDE_CHALLENGES.find(c => c.id === r.challengeId)?.title.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [exploreRooms, searchQuery]);

  const getPaginatedData = <T,>(data: T[]) => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return data.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  };

  const getTotalPages = (length: number) => Math.ceil(length / ITEMS_PER_PAGE);

  const renderPagination = (totalItems: number) => {
    const totalPages = getTotalPages(totalItems);
    if (totalPages <= 1) return null;

    return (
      <div className="flex items-center justify-center gap-4 pt-6">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
          disabled={currentPage === 1}
          className="rounded-full hover:bg-accent/10 disabled:opacity-30"
        >
          <ChevronLeft className="w-5 h-5" />
        </Button>
        <span className="text-sm font-medium text-muted-foreground">
          Page <span className="text-foreground">{currentPage}</span> of {totalPages}
        </span>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
          disabled={currentPage === totalPages}
          className="rounded-full hover:bg-accent/10 disabled:opacity-30"
        >
          <ChevronRight className="w-5 h-5" />
        </Button>
      </div>
    );
  };

  return (
    <div className="min-h-full">
      <header className="bg-gradient-to-b from-accent/5 to-transparent px-4 py-8 md:py-12">
        <div className="max-w-2xl mx-auto text-center space-y-2">
          <h1 className="text-2xl md:text-3xl font-display font-bold flex items-center justify-center gap-2">
            <Flame className="w-7 h-7 text-accent" />
            Gratitude <span className="gold-text">Challenges</span>
          </h1>
          <p className="text-sm text-muted-foreground">
            Solo or with friends — themed challenges to deepen your gratitude
          </p>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 pb-8">
        {/* Search + Join Button */}
        <div className="flex gap-2 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search challenges..."
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
              className="pl-10 bg-card/50 backdrop-blur-sm"
            />
          </div>
          <Button variant="outline" size="icon" onClick={() => setShowJoinDialog(true)} title="Join with code">
            <Link2 className="w-4 h-4" />
          </Button>
        </div>

        <Tabs defaultValue={activeOnes.length > 0 ? "active" : "browse"} className="w-full" onValueChange={() => setCurrentPage(1)}>
          <TabsList className="grid w-full grid-cols-5 mb-6">
            <TabsTrigger value="active" className="gap-1 text-xs px-1">
              <Flame className="w-3.5 h-3.5" /> Active
            </TabsTrigger>
            <TabsTrigger value="browse" className="gap-1 text-xs px-1">
              <Calendar className="w-3.5 h-3.5" /> Browse
            </TabsTrigger>
            <TabsTrigger value="my-groups" className="gap-1 text-xs px-1">
              <Users className="w-3.5 h-3.5" /> Groups
            </TabsTrigger>
            <TabsTrigger value="explore" className="gap-1 text-xs px-1">
              <Search className="w-3.5 h-3.5" /> Explore
            </TabsTrigger>
            <TabsTrigger value="completed" className="gap-1 text-xs px-1">
              <Trophy className="w-3.5 h-3.5" /> Done
            </TabsTrigger>
          </TabsList>

          {/* Active Solo Challenges */}
          <TabsContent value="active" className="space-y-4">
            {filteredActive.length === 0 ? (
              <div className="text-center py-12 space-y-3">
                <Flame className="w-12 h-12 mx-auto text-muted-foreground/40" />
                <p className="text-muted-foreground">{searchQuery ? "No matching active challenges." : "No active challenges. Browse and start one!"}</p>
              </div>
            ) : (
              getPaginatedData(filteredActive).map(uc => {
                const challenge = GRATITUDE_CHALLENGES.find(c => c.id === uc.challengeId);
                if (!challenge) return null;
                return (
                  <ChallengeCard
                    key={uc.id}
                    challenge={challenge}
                    userChallenge={uc}
                    onStart={() => {}}
                    onStartGroup={() => {}}
                    onCompleteDay={() => completeDay(uc.id, challenge.duration)}
                  />
                );
              })
            )}
            {renderPagination(filteredActive.length)}
          </TabsContent>

          {/* Browse Templates */}
          <TabsContent value="browse" className="space-y-4">
            {getPaginatedData(filteredBrowse).map(challenge => {
              const uc = activeChallenges.find(c => c.challengeId === challenge.id);
              return (
                <ChallengeCard
                  key={challenge.id}
                  challenge={challenge}
                  userChallenge={uc}
                  onStart={() => startChallenge(challenge.id)}
                  onStartGroup={() => setCreateDialogChallenge(challenge)}
                  onCompleteDay={() => uc && completeDay(uc.id, challenge.duration)}
                />
              );
            })}
            {renderPagination(filteredBrowse.length)}
          </TabsContent>

          {/* My Groups */}
          <TabsContent value="my-groups" className="space-y-4">
            {filteredMyRooms.length === 0 ? (
              <div className="text-center py-12 space-y-3">
                <Users className="w-12 h-12 mx-auto text-muted-foreground/40" />
                <p className="text-muted-foreground">
                  {searchQuery ? "No matching groups." : "No group challenges yet."}
                </p>
                <p className="text-xs text-muted-foreground">
                  Start a group from the Browse tab, or join one with an invite code.
                </p>
              </div>
            ) : (
              getPaginatedData(filteredMyRooms).map(room => (
                <RoomCard
                  key={room.id}
                  room={room}
                  onLeave={() => leaveRoom(room.id)}
                  onDelete={() => deleteRoom(room.id)}
                  getLeaderboard={getLeaderboard}
                />
              ))
            )}
            {renderPagination(filteredMyRooms.length)}
          </TabsContent>

          {/* Explore Public Groups */}
          <TabsContent value="explore" className="space-y-4">
            {filteredExploreRooms.length === 0 ? (
              <div className="text-center py-12 space-y-3">
                <Search className="w-12 h-12 mx-auto text-muted-foreground/40" />
                <p className="text-muted-foreground">
                  {searchQuery ? "No matching public groups." : "No public groups to explore yet. Be the first to create one!"}
                </p>
              </div>
            ) : (
              getPaginatedData(filteredExploreRooms).map(room => (
                <RoomCard
                  key={room.id}
                  room={room}
                  onJoin={() => joinRoom(room.id, room.challengeId)}
                />
              ))
            )}
            {renderPagination(filteredExploreRooms.length)}
          </TabsContent>

          {/* Completed */}
          <TabsContent value="completed" className="space-y-4">
            {filteredCompleted.length === 0 ? (
              <div className="text-center py-12 space-y-3">
                <Trophy className="w-12 h-12 mx-auto text-muted-foreground/40" />
                <p className="text-muted-foreground">{searchQuery ? "No matching completed challenges." : "Complete a challenge to see it here!"}</p>
              </div>
            ) : (
              getPaginatedData(filteredCompleted).map(uc => {
                const challenge = GRATITUDE_CHALLENGES.find(c => c.id === uc.challengeId);
                if (!challenge) return null;
                return (
                  <ChallengeCard
                    key={uc.id}
                    challenge={challenge}
                    userChallenge={uc}
                    onStart={() => startChallenge(challenge.id)}
                    onStartGroup={() => setCreateDialogChallenge(challenge)}
                    onCompleteDay={() => {}}
                  />
                );
              })
            )}
            {renderPagination(filteredCompleted.length)}
          </TabsContent>
        </Tabs>
      </div>

      {/* Dialogs */}
      {createDialogChallenge && (
        <CreateRoomDialog
          open={!!createDialogChallenge}
          onOpenChange={(open) => !open && setCreateDialogChallenge(null)}
          challenge={createDialogChallenge}
          onCreate={createRoom}
        />
      )}

      <JoinByCodeDialog
        open={showJoinDialog}
        onOpenChange={setShowJoinDialog}
        onJoin={joinByInviteCode}
      />
    </div>
  );
}
