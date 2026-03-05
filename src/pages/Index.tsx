import { useState, useMemo, useEffect } from "react";
import { GratitudeEntry } from "@/components/GratitudeEntry";
import { GratitudeList, GratitudeItem } from "@/components/GratitudeList";
import { TimePeriodTabs } from "@/components/TimePeriodTabs";
import { isToday, isThisWeek, isThisMonth, isThisYear } from "date-fns";
import heroPastoral from "@/assets/hero-pastoral.jpg";
import staffLogoImage from "@/assets/staff-logo.png";
import { Target, Share2, Edit2, Check, X, Trophy } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useNativeShare } from "@/hooks/useNativeShare";
import { GoalCelebration, CelebrationType } from "@/components/GoalCelebration";

const Index = () => {
  const [gratitudes, setGratitudes] = useState<GratitudeItem[]>([
    {
      id: "1",
      text: "Grateful for the morning sunrise and the peace it brought to my heart.",
      date: new Date(),
    },
    {
      id: "2", 
      text: "Thankful for my family's health and the laughter we shared at dinner.",
      date: new Date(Date.now() - 86400000),
    },
    {
      id: "3",
      text: "Blessed by a stranger's kindness today - a small act that meant so much.",
      date: new Date(Date.now() - 172800000),
    },
  ]);

  const { toast } = useToast();
  const { share } = useNativeShare();
  
  // Goal State
  const [dailyGoal, setDailyGoal] = useState(() => {
    const saved = localStorage.getItem('gratitudeDailyGoal');
    return saved ? parseInt(saved, 10) : 3;
  });
  const [isEditingGoal, setIsEditingGoal] = useState(false);
  const [tempGoal, setTempGoal] = useState(dailyGoal);

  const [showGoalCelebration, setShowGoalCelebration] = useState(false);
  const [celebrationType] = useState<CelebrationType>(() => 
    (localStorage.getItem('gratitudeGoalAnimation') as CelebrationType) || 'confetti'
  );

  useEffect(() => {
    localStorage.setItem('gratitudeDailyGoal', dailyGoal.toString());
  }, [dailyGoal]);

  const handleAddGratitude = (text: string) => {
    const newGratitude: GratitudeItem = {
      id: Date.now().toString(),
      text,
      date: new Date(),
    };
    
    setGratitudes((prev) => {
      const newGratitudes = [newGratitude, ...prev];
      const todayCount = newGratitudes.filter((g) => isToday(g.date)).length;
      
      if (todayCount === dailyGoal) {
        if (celebrationType !== 'none') {
          setShowGoalCelebration(true);
        }
        toast({
          title: "Daily Goal Reached! 🎉",
          description: `You've recorded ${dailyGoal} gratitude entries today. Keep it up!`,
        });
      }
      
      return newGratitudes;
    });
  };

  const saveGoal = () => {
    if (tempGoal > 0) {
      setDailyGoal(tempGoal);
      setIsEditingGoal(false);
      toast({ title: "Goal updated", description: `Daily goal set to ${tempGoal} entries.` });
    }
  };

  const handleShareProgress = () => {
    const todayCount = counts.daily;
    share({
      title: 'My Gratitude Progress',
      text: `I've recorded ${todayCount}/${dailyGoal} gratitude entries today on The Staff!`,
      url: window.location.href
    });
  };

  const counts = useMemo(() => {
    return {
      daily: gratitudes.filter((g) => isToday(g.date)).length,
      weekly: gratitudes.filter((g) => isThisWeek(g.date)).length,
      monthly: gratitudes.filter((g) => isThisMonth(g.date)).length,
      yearly: gratitudes.filter((g) => isThisYear(g.date)).length,
    };
  }, [gratitudes]);

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <header className="relative overflow-hidden">
        {/* Background Image */}
        <div className="absolute inset-0">
          <img
            src={heroPastoral}
            alt="Pastoral landscape"
            className="w-full h-full object-cover opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-background/60 via-background/80 to-background" />
        </div>

        {/* Hero Content */}
        <div className="relative z-10 container mx-auto px-4 py-12 md:py-20">
          <div className="flex flex-col items-center text-center space-y-8">
            {/* Logo - Encapsulated and Enhanced */}
            <div className="relative animate-float" style={{'--float-offset': '-8px'} as React.CSSProperties}>
              {/* Pulsing glow */}
              <div className="absolute -inset-3 bg-amber-400/10 rounded-full blur-2xl animate-pulse opacity-60"></div>
              {/* Main logo container */}
              <div className="relative w-32 h-32 md:w-40 md:h-40 bg-gradient-to-br from-background via-background/80 to-background/50 rounded-full flex items-center justify-center shadow-2xl border border-white/5 p-2">
                <img 
                  src={staffLogoImage} 
                  alt="The Staff" 
              className="h-24 md:h-28 object-contain drop-shadow-lg"
              />
              </div>
            </div>

            {/* Title */}
            <div className="space-y-2">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-display font-bold tracking-wide">
                <span className="gold-text">THE STAFF</span>
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground font-body max-w-md mx-auto">
                A shepherd's journal of gratitude
              </p>
            </div>

            {/* Scripture */}
            <blockquote className="max-w-lg mx-auto text-center">
              <p className="text-base md:text-lg italic text-foreground/80">
                "Your rod and your staff, they comfort me."
              </p>
              <cite className="text-sm text-muted-foreground mt-1 block">
                — Psalm 23:4
              </cite>
            </blockquote>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 md:py-12">
        <div className="grid lg:grid-cols-2 gap-8 lg:gap-12">
          {/* Left Column - Entry & Staff View */}
          <div className="space-y-8">
            {/* Daily Goal Section */}
            <section className="parchment-bg rounded-xl p-6 card-glow border border-border/30">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Target className="w-5 h-5 text-accent" />
                  <h2 className="font-display text-lg font-semibold">Daily Goal</h2>
                </div>
                <div className="flex items-center gap-2">
                  {!isEditingGoal && (
                    <button 
                      onClick={handleShareProgress}
                      className="p-2 hover:bg-accent/10 rounded-full transition-colors text-muted-foreground hover:text-accent"
                      title="Share Progress"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                  )}
                  <button 
                    onClick={() => setIsEditingGoal(!isEditingGoal)}
                    className="p-2 hover:bg-accent/10 rounded-full transition-colors text-muted-foreground hover:text-accent"
                  >
                    {isEditingGoal ? <X className="w-4 h-4" /> : <Edit2 className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {isEditingGoal ? (
                <div className="flex items-center gap-4 animate-in fade-in slide-in-from-top-2">
                  <input 
                    type="number" 
                    min="1" 
                    max="50"
                    value={tempGoal}
                    onChange={(e) => setTempGoal(parseInt(e.target.value) || 0)}
                    className="w-20 p-2 rounded border border-border bg-background text-center font-display font-bold"
                  />
                  <button onClick={saveGoal} className="p-2 bg-accent text-white rounded-full hover:bg-accent/90">
                    <Check className="w-4 h-4" />
                  </button>
                  <span className="text-sm text-muted-foreground">entries per day</span>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-end justify-between text-sm">
                    <span className="text-muted-foreground">Progress</span>
                    <span className="font-bold text-foreground">{counts.daily} / {dailyGoal}</span>
                  </div>
                  <div className="h-3 w-full bg-muted/30 rounded-full overflow-hidden border border-border/20">
                    <div 
                      className="h-full bg-accent transition-all duration-1000 ease-out rounded-full relative"
                      style={{ width: `${Math.min((counts.daily / dailyGoal) * 100, 100)}%` }}
                    >
                      {counts.daily >= dailyGoal && (
                        <div className="absolute inset-0 bg-white/20 animate-pulse" />
                      )}
                    </div>
                  </div>
                  {counts.daily >= dailyGoal && (
                    <p className="text-xs text-accent flex items-center gap-1 animate-in fade-in">
                      <Trophy className="w-3 h-3" /> Goal reached! Great job.
                    </p>
                  )}
                </div>
              )}
            </section>

            {/* Gratitude Entry Card */}
            <section className="parchment-bg rounded-xl p-6 card-glow border border-border/30">
              <GratitudeEntry onSubmit={handleAddGratitude} />
            </section>

            {/* Staff Visualization */}
            <section className="parchment-bg rounded-xl p-6 card-glow border border-border/30">
              <h2 className="font-display text-xl font-semibold mb-6 text-center">
                Your Staff of Gratitude
              </h2>
              <TimePeriodTabs
                dailyCount={counts.daily}
                weeklyCount={counts.weekly}
                monthlyCount={counts.monthly}
                yearlyCount={counts.yearly}
              />
            </section>
          </div>

          {/* Right Column - Gratitude List */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold">
                Recent Blessings
              </h2>
              <span className="text-sm text-muted-foreground">
                {gratitudes.length} total marks
              </span>
            </div>
            <GratitudeList items={gratitudes} />
          </section>
        </div>
      </main>

      <GoalCelebration 
        isOpen={showGoalCelebration} 
        onClose={() => setShowGoalCelebration(false)}
        type={celebrationType}
      />

      {/* Footer */}
      <footer className="border-t border-border/30 mt-12">
        <div className="container mx-auto px-4 py-6 text-center">
          <p className="text-sm text-muted-foreground">
            Count your blessings, name them one by one.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
