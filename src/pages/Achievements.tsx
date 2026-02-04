import { useMemo } from "react";
import { Trophy, Flame, Target, Star, Users, Sparkles, ChevronRight, Share2 } from "lucide-react";
import { useGratitude } from "@/contexts/GratitudeContext";
import { useAchievements, ACHIEVEMENTS } from "@/hooks/useAchievements";
import { AchievementBadge } from "@/components/AchievementBadge";
import { StreakBadge } from "@/components/StreakBadge";
import { ShareStreakCard } from "@/components/ShareStreakCard";
import { ShareAchievementCard } from "@/components/ShareAchievementCard";
import { JourneyTimeline } from "@/components/JourneyTimeline";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function AchievementsPage() {
  const { entries, streak } = useGratitude();
  const { 
    achievements, 
    getAchievementProgress, 
    useStreakShield, 
    isStreakShieldAvailable,
    getTotalPoints,
    getLevel 
  } = useAchievements();

  const totalPoints = getTotalPoints();
  const level = getLevel();
  const unlockedCount = achievements.length;
  const totalCount = ACHIEVEMENTS.length;
  const progressPercent = (unlockedCount / totalCount) * 100;

  // Points to next level
  const levelThresholds = [0, 30, 60, 100, 150, 200, 250, 300, 400, 500];
  const currentLevelPoints = levelThresholds[level - 1] || 0;
  const nextLevelPoints = levelThresholds[level] || 500;
  const pointsToNext = nextLevelPoints - totalPoints;
  const levelProgress = ((totalPoints - currentLevelPoints) / (nextLevelPoints - currentLevelPoints)) * 100;

  // Group achievements by category
  const achievementsByCategory = useMemo(() => {
    const categories = {
      milestone: ACHIEVEMENTS.filter(a => a.category === 'milestone'),
      consistency: ACHIEVEMENTS.filter(a => a.category === 'consistency'),
      special: ACHIEVEMENTS.filter(a => a.category === 'special'),
      community: ACHIEVEMENTS.filter(a => a.category === 'community'),
    };
    return categories;
  }, []);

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
                onUseShield={useStreakShield}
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
        <Tabs defaultValue="all" className="w-full">
          <TabsList className="w-full grid grid-cols-5">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="milestone">🎯</TabsTrigger>
            <TabsTrigger value="consistency">🔥</TabsTrigger>
            <TabsTrigger value="special">⭐</TabsTrigger>
            <TabsTrigger value="community">👥</TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="mt-4">
            <div className="parchment-bg rounded-xl p-6 border border-border/30">
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
                {ACHIEVEMENTS.map((achievement) => {
                  const userAchievement = achievements.find(a => a.achievementId === achievement.id);
                  const progress = getAchievementProgress(achievement.id, entries, streak.currentStreak);
                  
                  return (
                    <div key={achievement.id} className="flex flex-col items-center">
                      <AchievementBadge
                        achievement={achievement}
                        userAchievement={userAchievement}
                        progress={progress}
                        showProgress={!userAchievement}
                        size="sm"
                      />
                      {userAchievement && (
                        <ShareAchievementCard
                          achievement={achievement}
                          userAchievement={userAchievement}
                          trigger={
                            <Button variant="ghost" size="sm" className="h-6 text-xs mt-1 px-2 gap-1">
                              <Share2 className="w-3 h-3" />
                              Share
                            </Button>
                          }
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </TabsContent>

          {Object.entries(achievementsByCategory).map(([category, categoryAchievements]) => (
            <TabsContent key={category} value={category} className="mt-4">
              <div className="parchment-bg rounded-xl p-6 border border-border/30">
                <div className="flex items-center gap-2 mb-4">
                  {categoryIcons[category as keyof typeof categoryIcons]}
                  <h3 className="font-semibold">{categoryLabels[category as keyof typeof categoryLabels]}</h3>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {categoryAchievements.map((achievement) => {
                    const userAchievement = achievements.find(a => a.achievementId === achievement.id);
                    const progress = getAchievementProgress(achievement.id, entries, streak.currentStreak);
                    
                    return (
                      <div key={achievement.id} className="flex flex-col items-center p-3 rounded-lg border border-border/20 bg-muted/20">
                        <AchievementBadge
                          achievement={achievement}
                          userAchievement={userAchievement}
                          progress={progress}
                          showProgress
                          size="md"
                        />
                        {userAchievement && (
                          <ShareAchievementCard
                            achievement={achievement}
                            userAchievement={userAchievement}
                            trigger={
                              <Button variant="ghost" size="sm" className="h-7 text-xs mt-2 gap-1">
                                <Share2 className="w-3 h-3" />
                                Share
                              </Button>
                            }
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </TabsContent>
          ))}
        </Tabs>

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
      </div>
    </div>
  );
}
