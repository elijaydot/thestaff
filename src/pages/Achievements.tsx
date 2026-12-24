import { useMemo, useState } from "react";
import {
  Trophy,
  Flame,
  Target,
  Star,
  Users,
  Sparkles,
  ChevronRight,
  Share2,
  Lock,
  CheckCircle2,
  Compass,
  Sunrise,
  Moon,
  BookOpen,
  Camera,
  HandHeart,
  Shield,
  BadgeCheck,
  Crown,
  Gem,
  HeartHandshake,
  Mountain,
  Medal,
  CalendarClock,
} from "lucide-react";
import { useGratitude } from "@/contexts/GratitudeContext";
import { useAchievements, ACHIEVEMENTS } from "@/hooks/useAchievements";
import { StreakBadge } from "@/components/StreakBadge";
import { ShareStreakCard } from "@/components/ShareStreakCard";
import { ShareAchievementCard } from "@/components/ShareAchievementCard";
import { JourneyTimeline } from "@/components/JourneyTimeline";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export default function AchievementsPage() {
  const { entries, streak } = useGratitude();
  const { 
    achievements, 
    getAchievementProgress, 
    activateStreakShield, 
    isStreakShieldAvailable,
    getTotalPoints,
    getLevel 
  } = useAchievements();

  const totalPoints = getTotalPoints();
  const level = getLevel();
  const unlockedCount = achievements.length;
  const totalCount = ACHIEVEMENTS.length;
  const progressPercent = (unlockedCount / totalCount) * 100;
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'milestone' | 'consistency' | 'special' | 'community'>('all');
  const [selectedAchievementId, setSelectedAchievementId] = useState<string | null>(null);

  // Points to next level
  const levelThresholds = [0, 30, 60, 100, 150, 200, 250, 300, 400, 500];
  const currentLevelPoints = levelThresholds[level - 1] || 0;
  const nextLevelPoints = levelThresholds[level] || 500;
  const pointsToNext = nextLevelPoints - totalPoints;
  const levelProgress = ((totalPoints - currentLevelPoints) / (nextLevelPoints - currentLevelPoints)) * 100;

  const iconByAchievementId = {
    first_entry: Sparkles,
    week_warrior: Flame,
    month_master: CalendarClock,
    century_club: Medal,
    year_faithful: Trophy,
    early_bird: Sunrise,
    night_owl: Moon,
    category_explorer: Compass,
    scripture_scholar: BookOpen,
    photo_journalist: Camera,
    prayer_warrior: HandHeart,
    answered_prayers: BadgeCheck,
    streak_starter: Flame,
    streak_keeper: Shield,
    streak_champion: Crown,
    consistency_king: Crown,
    gratitude_guru: Gem,
    reflection_master: Star,
    family_connector: HeartHandshake,
    season_survivor: Mountain,
  } as const;

  const tierCardStyles = {
    bronze: 'from-amber-100 to-orange-100 border-amber-300/50',
    silver: 'from-slate-100 to-zinc-100 border-slate-300/50',
    gold: 'from-yellow-100 to-amber-100 border-yellow-300/50',
    platinum: 'from-fuchsia-100 to-violet-100 border-violet-300/50',
  } as const;

  const tierBadgeStyles = {
    bronze: 'bg-amber-600 text-white',
    silver: 'bg-slate-600 text-white',
    gold: 'bg-amber-500 text-white',
    platinum: 'bg-violet-600 text-white',
  } as const;

  const achievementRows = ACHIEVEMENTS.map((achievement) => {
    const unlocked = achievements.find((a) => a.achievementId === achievement.id);
    const progress = getAchievementProgress(achievement.id, entries, streak.currentStreak);
    const requirement = achievement.requirement;
    const progressPercentValue = Math.min((progress / Math.max(requirement, 1)) * 100, 100);
    return {
      achievement,
      unlocked,
      progress,
      requirement,
      progressPercentValue,
    };
  });

  const visibleAchievements = selectedCategory === 'all'
    ? achievementRows
    : achievementRows.filter((row) => row.achievement.category === selectedCategory);

  const selectedAchievement = achievementRows.find((row) => row.achievement.id === selectedAchievementId) || null;

  const categoryIcons = {
    milestone: <Target className="w-4 h-4" />,
    consistency: <Flame className="w-4 h-4" />,
    special: <Star className="w-4 h-4" />,
    community: <Users className="w-4 h-4" />,
  };

  const categoryLabels = {
    milestone: 'Milestones',
    consistency: 'Consistency',
    special: 'Special',
    community: 'Community',
  };

  return (
    <div className="min-h-full">
      {/* Header */}
      <header className="bg-gradient-to-b from-accent/5 to-transparent px-4 py-8 md:py-12">
        <div className="max-w-2xl mx-auto text-center space-y-2">
          <Trophy className="w-8 h-8 text-accent mx-auto mb-2" />
          <h1 className="text-2xl md:text-3xl font-display font-bold">
            <span className="gold-text">Achievements</span>
          </h1>
          <p className="text-muted-foreground">
            Track your gratitude journey milestones
          </p>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 pb-8 space-y-6">
        {/* Level & Points Card */}
        <section className="parchment-bg rounded-xl p-6 border border-border/30">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="flex items-center gap-2">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-accent to-amber-500 flex items-center justify-center text-white font-bold text-lg">
                  {level}
                </div>
                <div>
                  <p className="font-display font-semibold">Level {level}</p>
                  <p className="text-sm text-muted-foreground">{totalPoints} total points</p>
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <StreakBadge
                currentStreak={streak.currentStreak}
                longestStreak={streak.longestStreak}
                streakShieldAvailable={isStreakShieldAvailable()}
                onUseShield={activateStreakShield}
                showShield
                size="lg"
              />
              <ShareStreakCard 
                currentStreak={streak.currentStreak} 
                longestStreak={streak.longestStreak}
                trigger={
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <Share2 className="w-4 h-4" />
                  </Button>
                }
              />
            </div>
          </div>

          {/* Level progress */}
          <div className="space-y-1">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Progress to Level {level + 1}</span>
              <span className="font-medium">{pointsToNext} points to go</span>
            </div>
            <Progress value={levelProgress} className="h-2" />
          </div>
        </section>

        {/* Achievement Progress Overview */}
        <section className="parchment-bg rounded-xl p-6 border border-border/30">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-accent" />
              Your Progress
            </h2>
            <span className="text-sm text-muted-foreground">
              {unlockedCount}/{totalCount} unlocked
            </span>
          </div>
          
          <Progress value={progressPercent} className="h-3 mb-4" />

          {/* Quick stats */}
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="p-3 rounded-lg bg-muted/30">
              <p className="text-2xl font-bold text-accent">{entries.length}</p>
              <p className="text-xs text-muted-foreground">Entries</p>
            </div>
            <div className="p-3 rounded-lg bg-muted/30">
              <p className="text-2xl font-bold text-accent">{streak.currentStreak}</p>
              <p className="text-xs text-muted-foreground">Day Streak</p>
            </div>
            <div className="p-3 rounded-lg bg-muted/30">
              <p className="text-2xl font-bold text-accent">{unlockedCount}</p>
              <p className="text-xs text-muted-foreground">Badges</p>
            </div>
          </div>
        </section>

        {/* Achievements by Category */}
        <Tabs value={selectedCategory} onValueChange={(value) => setSelectedCategory(value as typeof selectedCategory)} className="w-full">
          <TabsList className="w-full justify-start gap-1 overflow-x-auto whitespace-nowrap h-auto p-1">
            <TabsTrigger value="all" className="shrink-0 gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              All
            </TabsTrigger>
            <TabsTrigger value="milestone" className="shrink-0 gap-1.5">
              <Target className="w-3.5 h-3.5" />
              Milestones
            </TabsTrigger>
            <TabsTrigger value="consistency" className="shrink-0 gap-1.5">
              <Flame className="w-3.5 h-3.5" />
              Consistency
            </TabsTrigger>
            <TabsTrigger value="special" className="shrink-0 gap-1.5">
              <Star className="w-3.5 h-3.5" />
              Special
            </TabsTrigger>
            <TabsTrigger value="community" className="shrink-0 gap-1.5">
              <Users className="w-3.5 h-3.5" />
              Community
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <section className="parchment-bg rounded-xl p-5 border border-border/30">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold flex items-center gap-2">
              {selectedCategory === 'all' ? <Sparkles className="w-5 h-5 text-accent" /> : categoryIcons[selectedCategory]}
              {selectedCategory === 'all' ? 'All Achievements' : categoryLabels[selectedCategory]}
            </h2>
            <span className="text-xs text-muted-foreground">Tap any card for details</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {visibleAchievements.map(({ achievement, unlocked, progress, requirement, progressPercentValue }) => {
              const Icon = iconByAchievementId[achievement.id] || Trophy;
              const tier = achievement.tier || 'bronze';

              return (
                <button
                  key={achievement.id}
                  onClick={() => setSelectedAchievementId(achievement.id)}
                  className={cn(
                    'text-left rounded-xl border p-4 transition-all duration-300',
                    'hover:shadow-md hover:-translate-y-0.5',
                    unlocked
                      ? `bg-gradient-to-br ${tierCardStyles[tier]}`
                      : 'bg-card/60 border-border/50 opacity-95',
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={cn(
                        'w-11 h-11 rounded-xl flex items-center justify-center border shrink-0',
                        unlocked ? 'bg-background/70 border-border/50' : 'bg-muted/60 border-border/40'
                      )}>
                        <Icon className={cn('w-5 h-5', unlocked ? 'text-accent' : 'text-muted-foreground')} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold leading-tight truncate">{achievement.name}</p>
                        <p className="text-xs text-muted-foreground truncate">{achievement.description}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className={cn('text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wide', tierBadgeStyles[tier])}>
                        {tier}
                      </span>
                      {unlocked ? (
                        <CheckCircle2 className="w-4 h-4 text-green-600" />
                      ) : (
                        <Lock className="w-4 h-4 text-muted-foreground" />
                      )}
                    </div>
                  </div>

                  <div className="mt-3 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>{unlocked ? 'Unlocked' : 'Progress'}</span>
                      <span>{Math.min(progress, requirement)}/{requirement}</span>
                    </div>
                    <Progress value={progressPercentValue} className="h-1.5" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Journey Timeline */}
        <section className="parchment-bg rounded-xl p-6 border border-border/30">
          <h2 className="font-display text-lg font-semibold flex items-center gap-2 mb-4">
            <ChevronRight className="w-5 h-5 text-accent" />
            Your Journey
          </h2>
          
          <JourneyTimeline 
            entries={entries} 
            achievements={achievements}
            currentStreak={streak.currentStreak}
          />
        </section>

        <Dialog open={!!selectedAchievement} onOpenChange={(open) => { if (!open) setSelectedAchievementId(null); }}>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            {selectedAchievement && (() => {
              const { achievement, unlocked, progress, requirement, progressPercentValue } = selectedAchievement;
              const Icon = iconByAchievementId[achievement.id] || Trophy;
              const tier = achievement.tier || 'bronze';

              return (
                <>
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-3">
                      <div className={cn('w-12 h-12 rounded-xl border flex items-center justify-center', unlocked ? 'bg-accent/10 border-accent/30' : 'bg-muted/60 border-border/40')}>
                        <Icon className={cn('w-6 h-6', unlocked ? 'text-accent' : 'text-muted-foreground')} />
                      </div>
                      <div>
                        <p className="text-lg font-display font-semibold">{achievement.name}</p>
                        <p className="text-xs text-muted-foreground font-normal">{achievement.description}</p>
                      </div>
                    </DialogTitle>
                  </DialogHeader>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className={cn('text-[11px] px-2 py-0.5 rounded-full uppercase tracking-wide', tierBadgeStyles[tier])}>{tier}</span>
                      <span className={cn('text-xs font-medium', unlocked ? 'text-green-600' : 'text-muted-foreground')}>
                        {unlocked ? 'Unlocked' : 'Locked'}
                      </span>
                    </div>

                    <div className="rounded-lg border border-border/40 bg-muted/20 p-3">
                      <div className="flex items-center justify-between text-xs mb-2">
                        <span>Progress</span>
                        <span>{Math.min(progress, requirement)}/{requirement}</span>
                      </div>
                      <Progress value={progressPercentValue} className="h-2" />
                    </div>

                    {unlocked ? (
                      <div className="rounded-lg border border-green-300/40 bg-green-50/60 p-3">
                        <p className="text-sm font-medium text-green-700">Achievement complete</p>
                        <p className="text-xs text-green-700/80 mt-1">
                          Unlocked on {new Date(unlocked.unlockedAt).toLocaleDateString()}
                        </p>
                      </div>
                    ) : (
                      <div className="rounded-lg border border-border/40 bg-card/50 p-3 text-xs text-muted-foreground">
                        Keep journaling and building streak consistency to unlock this achievement.
                      </div>
                    )}

                    {unlocked && (
                      <ShareAchievementCard
                        achievement={achievement}
                        userAchievement={unlocked}
                        trigger={
                          <Button variant="default" className="w-full gap-2">
                            <Share2 className="w-4 h-4" />
                            Share Achievement
                          </Button>
                        }
                      />
                    )}
                  </div>
                </>
              );
            })()}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
