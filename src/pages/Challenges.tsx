import { useState, useMemo, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Trophy, Play, Flame, Calendar, Search, ChevronLeft, ChevronRight, Users, Link2, LayoutGrid, List, AlignJustify } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { GratitudeChallenge } from '@/data/challenges';
import { useChallenges } from '@/hooks/useChallenges';
import { useChallengeRooms } from '@/hooks/useChallengeRooms';
import { useChallengeCatalog } from '@/hooks/useChallengeCatalog';
import { ChallengeCard } from '@/components/challenges/ChallengeCard';
import { CreateRoomDialog } from '@/components/challenges/CreateRoomDialog';
import { JoinByCodeDialog } from '@/components/challenges/JoinByCodeDialog';
import { RoomCard } from '@/components/challenges/RoomCard';
import { ChallengeNotificationBell } from '@/components/challenges/ChallengeNotificationBell';
import { cn } from '@/lib/utils';

type ViewMode = 'grid' | 'list' | 'compact';

const ITEMS_PER_PAGE = 9;

function ViewToggle({ viewMode, setViewMode }: { viewMode: ViewMode; setViewMode: (v: ViewMode) => void }) {
  return (
    <div className="flex items-center border rounded-lg overflow-hidden bg-card/50">
      <button
        onClick={() => setViewMode('grid')}
        className={cn("p-1.5 transition-colors", viewMode === 'grid' ? "bg-accent/20 text-accent" : "text-muted-foreground hover:text-foreground")}
        title="Grid view"
      >
        <LayoutGrid className="w-4 h-4" />
      </button>
      <button
        onClick={() => setViewMode('list')}
        className={cn("p-1.5 transition-colors", viewMode === 'list' ? "bg-accent/20 text-accent" : "text-muted-foreground hover:text-foreground")}
        title="List view"
      >
        <List className="w-4 h-4" />
      </button>
      <button
        onClick={() => setViewMode('compact')}
        className={cn("p-1.5 transition-colors", viewMode === 'compact' ? "bg-accent/20 text-accent" : "text-muted-foreground hover:text-foreground")}
        title="Compact view"
      >
        <AlignJustify className="w-4 h-4" />
      </button>
    </div>
  );
}

function Pagination({ currentPage, totalItems, onPageChange }: { currentPage: number; totalItems: number; onPageChange: (p: number) => void }) {
  const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE);
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-center gap-4 pt-6">
      <Button variant="ghost" size="icon" onClick={() => onPageChange(Math.max(1, currentPage - 1))} disabled={currentPage === 1} className="rounded-full hover:bg-accent/10 disabled:opacity-30">
        <ChevronLeft className="w-5 h-5" />
      </Button>
      <span className="text-sm font-medium text-muted-foreground">
        Page <span className="text-foreground">{currentPage}</span> of {totalPages}
      </span>
      <Button variant="ghost" size="icon" onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))} disabled={currentPage === totalPages} className="rounded-full hover:bg-accent/10 disabled:opacity-30">
        <ChevronRight className="w-5 h-5" />
      </Button>
    </div>
  );
}

export default function ChallengesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { challenges: challengeCatalog, challengeMap, loading: catalogLoading } = useChallengeCatalog();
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
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    return (localStorage.getItem('challenges-view') as ViewMode) || 'grid';
  });

  useEffect(() => {
    localStorage.setItem('challenges-view', viewMode);
  }, [viewMode]);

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

  const matchesSearch = useCallback((text: string) => {
    return text.toLowerCase().includes(searchQuery.toLowerCase());
  }, [searchQuery]);

  const filteredActive = useMemo(() => {
    return activeOnes.filter(uc => {
      const c = challengeMap.get(uc.challengeId);
      return c && (matchesSearch(c.title) || matchesSearch(c.description));
    });
  }, [activeOnes, challengeMap, matchesSearch]);

  const filteredBrowse = useMemo(() => {
    return challengeCatalog.filter(c => matchesSearch(c.title) || matchesSearch(c.description) || matchesSearch(c.theme));
  }, [challengeCatalog, matchesSearch]);

  const filteredCompleted = useMemo(() => {
    return completedOnes.filter(uc => {
      const c = challengeMap.get(uc.challengeId);
      return c && (matchesSearch(c.title) || matchesSearch(c.description));
    });
  }, [completedOnes, challengeMap, matchesSearch]);

  const filteredMyRooms = useMemo(() => {
    return myRooms.filter(r => matchesSearch(r.name) || matchesSearch(challengeMap.get(r.challengeId)?.title || ''));
  }, [challengeMap, matchesSearch, myRooms]);

  const filteredExploreRooms = useMemo(() => {
    return exploreRooms.filter(r => matchesSearch(r.name) || matchesSearch(challengeMap.get(r.challengeId)?.title || ''));
  }, [challengeMap, exploreRooms, matchesSearch]);

  const paginate = <T,>(data: T[]) => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return data.slice(start, start + ITEMS_PER_PAGE);
  };

  const containerClass = viewMode === 'grid'
    ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 auto-rows-fr"
    : "space-y-3";

  const handleRestart = (challengeId: string) => {
    startChallenge(challengeId);
  };

  return (
    <div className="min-h-full">
      <header className="bg-gradient-to-b from-accent/5 to-transparent px-4 py-8 md:py-12">
        <div className="max-w-3xl mx-auto text-center space-y-2">
          <h1 className="text-2xl md:text-3xl font-display font-bold flex items-center justify-center gap-2">
            <Flame className="w-7 h-7 text-accent" />
            Gratitude <span className="gold-text">Challenges</span>
          </h1>
          <p className="text-sm text-muted-foreground">
            Solo or with friends — themed challenges to deepen your gratitude
          </p>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 pb-8">
        {/* Search + View Toggle + Join */}
        <div className="flex gap-2 mb-6 items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search challenges..."
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
              className="pl-10 bg-card/50 backdrop-blur-sm"
            />
          </div>
          <ViewToggle viewMode={viewMode} setViewMode={setViewMode} />
          <ChallengeNotificationBell />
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
          <TabsContent value="active">
            {catalogLoading ? (
              <div className="text-center py-12 space-y-3">
                <p className="text-muted-foreground">Loading challenges...</p>
              </div>
            ) : filteredActive.length === 0 ? (
              <div className="text-center py-12 space-y-3">
                <Flame className="w-12 h-12 mx-auto text-muted-foreground/40" />
                <p className="text-muted-foreground">{searchQuery ? "No matching active challenges." : "No active challenges. Browse and start one!"}</p>
              </div>
            ) : (
              <div className={containerClass}>
                {paginate(filteredActive).map(uc => {
                  const challenge = challengeMap.get(uc.challengeId);
                  if (!challenge) return null;
                  return (
                    <ChallengeCard
                      key={uc.id}
                      challenge={challenge}
                      userChallenge={uc}
                      onStart={() => {}}
                      onStartGroup={() => {}}
                      onCompleteDay={() => completeDay(uc.id, challenge.duration)}
                      viewMode={viewMode}
                    />
                  );
                })}
              </div>
            )}
            <Pagination currentPage={currentPage} totalItems={filteredActive.length} onPageChange={setCurrentPage} />
          </TabsContent>

          {/* Browse Templates */}
          <TabsContent value="browse">
            <div className={containerClass}>
              {paginate(filteredBrowse).map(challenge => {
                const uc = activeChallenges.find(c => c.challengeId === challenge.id);
                return (
                  <ChallengeCard
                    key={challenge.id}
                    challenge={challenge}
                    userChallenge={uc}
                    onStart={() => startChallenge(challenge.id)}
                    onStartGroup={() => setCreateDialogChallenge(challenge)}
                    onCompleteDay={() => uc && completeDay(uc.id, challenge.duration)}
                    onRestart={uc?.isCompleted ? () => handleRestart(challenge.id) : undefined}
                    viewMode={viewMode}
                  />
                );
              })}
            </div>
            <Pagination currentPage={currentPage} totalItems={filteredBrowse.length} onPageChange={setCurrentPage} />
          </TabsContent>

          {/* My Groups */}
          <TabsContent value="my-groups">
            {filteredMyRooms.length === 0 ? (
              <div className="text-center py-12 space-y-3">
                <Users className="w-12 h-12 mx-auto text-muted-foreground/40" />
                <p className="text-muted-foreground">{searchQuery ? "No matching groups." : "No group challenges yet."}</p>
                <p className="text-xs text-muted-foreground">Start a group from the Browse tab, or join one with an invite code.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {paginate(filteredMyRooms).map(room => (
                  <RoomCard
                    key={room.id}
                    room={room}
                    challenge={challengeMap.get(room.challengeId)}
                    onLeave={() => leaveRoom(room.id)}
                    onDelete={() => deleteRoom(room.id)}
                    getLeaderboard={getLeaderboard}
                  />
                ))}
              </div>
            )}
            <Pagination currentPage={currentPage} totalItems={filteredMyRooms.length} onPageChange={setCurrentPage} />
          </TabsContent>

          {/* Explore Public Groups */}
          <TabsContent value="explore">
            {filteredExploreRooms.length === 0 ? (
              <div className="text-center py-12 space-y-3">
                <Search className="w-12 h-12 mx-auto text-muted-foreground/40" />
                <p className="text-muted-foreground">{searchQuery ? "No matching public groups." : "No public groups to explore yet. Be the first to create one!"}</p>
              </div>
            ) : (
              <div className="space-y-4">
                {paginate(filteredExploreRooms).map(room => (
                  <RoomCard
                    key={room.id}
                    room={room}
                    challenge={challengeMap.get(room.challengeId)}
                    onJoin={() => joinRoom(room.id, room.challengeId)}
                  />
                ))}
              </div>
            )}
            <Pagination currentPage={currentPage} totalItems={filteredExploreRooms.length} onPageChange={setCurrentPage} />
          </TabsContent>

          {/* Completed */}
          <TabsContent value="completed">
            {filteredCompleted.length === 0 ? (
              <div className="text-center py-12 space-y-3">
                <Trophy className="w-12 h-12 mx-auto text-muted-foreground/40" />
                <p className="text-muted-foreground">{searchQuery ? "No matching completed challenges." : "Complete a challenge to see it here!"}</p>
              </div>
            ) : (
              <div className={containerClass}>
                {paginate(filteredCompleted).map(uc => {
                  const challenge = challengeMap.get(uc.challengeId);
                  if (!challenge) return null;
                  return (
                    <ChallengeCard
                      key={uc.id}
                      challenge={challenge}
                      userChallenge={uc}
                      onStart={() => startChallenge(challenge.id)}
                      onStartGroup={() => setCreateDialogChallenge(challenge)}
                      onCompleteDay={() => {}}
                      onRestart={() => handleRestart(challenge.id)}
                      viewMode={viewMode}
                    />
                  );
                })}
              </div>
            )}
            <Pagination currentPage={currentPage} totalItems={filteredCompleted.length} onPageChange={setCurrentPage} />
          </TabsContent>
        </Tabs>
      </div>

      {createDialogChallenge && (
        <CreateRoomDialog
          open={!!createDialogChallenge}
          onOpenChange={(open) => !open && setCreateDialogChallenge(null)}
          challenge={createDialogChallenge}
          onCreate={createRoom}
        />
      )}

      <JoinByCodeDialog open={showJoinDialog} onOpenChange={setShowJoinDialog} onJoin={joinByInviteCode} />
    </div>
  );
}
