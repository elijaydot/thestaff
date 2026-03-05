import { useMemo } from "react";
import { format, parseISO, startOfMonth, endOfMonth, subMonths } from "date-fns";
import { Heart, Sparkles, TrendingUp, Calendar, Award, HandHeart, Share2, Clock, BarChart3, Palette } from "lucide-react";
import { useGratitude } from "@/contexts/GratitudeContext";
import { useNavigate } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  OnThisDayCard,
  LookingBackCard,
  MonthlyReflection,
  SeasonsAnalysis,
  GratitudeThemes,
} from "@/components/reflect";
import { useNativeShare } from "@/hooks/useNativeShare";

export default function ReflectPage() {
  const { 
    entries, 
    getCategoryStats, 
    getPrayerRequests, 
    getAnsweredPrayers,
    addEntry 
  } = useGratitude();
  const navigate = useNavigate();
  const { share } = useNativeShare();

  // Consistency score (entries per day this month)
  const consistencyData = useMemo(() => {
    const now = new Date();
    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);

    const daysWithEntries = new Set(
      entries
        .filter((e) => {
          const date = parseISO(e.date);
          return date >= monthStart && date <= monthEnd;
        })
        .map((e) => e.date)
    );

    const currentDay = now.getDate();
    const consistency = currentDay > 0 ? Math.round((daysWithEntries.size / currentDay) * 100) : 0;

    return {
      daysWithEntries: daysWithEntries.size,
      totalDays: currentDay,
      percentage: consistency,
    };
  }, [entries]);

  // Prayer stats
  const prayerStats = useMemo(() => {
    const prayers = getPrayerRequests();
    const answered = getAnsweredPrayers();
    return {
      total: prayers.length,
      answered: answered.length,
      percentage: prayers.length > 0 ? Math.round((answered.length / prayers.length) * 100) : 0,
    };
  }, [getPrayerRequests, getAnsweredPrayers]);

  // Monthly trend data (last 6 months)
  const monthlyTrend = useMemo(() => {
    const now = new Date();
    const months = [];

    for (let i = 5; i >= 0; i--) {
      const monthStart = startOfMonth(subMonths(now, i));
      const monthEnd = endOfMonth(monthStart);
      const monthEntries = entries.filter((e) => {
        const date = parseISO(e.date);
        return date >= monthStart && date <= monthEnd;
      });

      months.push({
        name: format(monthStart, "MMM"),
        entries: monthEntries.length,
      });
    }

    return months;
  }, [entries]);

  const handleSaveReflection = (content: string) => {
    addEntry(
      `📝 Monthly Reflection: ${content}`,
      ["Spiritual Growth"],
      undefined,
      undefined,
      false
    );
  };

  const handleShareConsistency = () => {
    share({
      title: 'My Gratitude Consistency',
      text: `I've been ${consistencyData.percentage}% consistent with my gratitude journaling this month on The Staff!`,
      url: window.location.href
    });
  };

  return (
    <div className="min-h-full">
      {/* Header */}
      <header className="bg-gradient-to-b from-accent/5 to-transparent px-4 py-8 md:py-12">
        <div className="max-w-4xl mx-auto text-center space-y-2">
          <Heart className="w-8 h-8 text-accent mx-auto mb-2" />
          <h1 className="text-2xl md:text-3xl font-display font-bold">
            <span className="gold-text">Reflect</span> on Your Journey
          </h1>
          <p className="text-muted-foreground">
            Discover patterns and remember God's faithfulness
          </p>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 pb-8 space-y-8">
        {entries.length === 0 ? (
          <div className="text-center py-16">
            <Sparkles className="w-12 h-12 text-accent/50 mx-auto mb-4" />
            <p className="text-muted-foreground text-lg">
              Start recording gratitudes to unlock reflections
            </p>
          </div>
        ) : (
          <>
            <Tabs defaultValue="memories" className="w-full">
              <TabsList className="grid w-full grid-cols-4 mb-6">
                <TabsTrigger value="memories" className="text-xs gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Memories</span>
                </TabsTrigger>
                <TabsTrigger value="stats" className="text-xs gap-1">
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Stats</span>
                </TabsTrigger>
                <TabsTrigger value="themes" className="text-xs gap-1">
                  <Palette className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Themes</span>
                </TabsTrigger>
                <TabsTrigger value="seasons" className="text-xs gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Seasons</span>
                </TabsTrigger>
              </TabsList>

              {/* Memories Tab */}
              <TabsContent value="memories" className="space-y-6 mt-0">
                <OnThisDayCard entries={entries} />
                <LookingBackCard entries={entries} />
              </TabsContent>

              {/* Stats Tab */}
              <TabsContent value="stats" className="space-y-6 mt-0">
                {/* Stats Overview Cards */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="parchment-bg rounded-xl p-4 border border-border/30 text-center relative group">
                    <button 
                      onClick={handleShareConsistency}
                      className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-accent"
                    >
                      <Share2 className="w-3 h-3" />
                    </button>
                    <Calendar className="w-5 h-5 text-accent mx-auto mb-2" />
                    <p className="text-2xl font-display font-bold">{consistencyData.percentage}%</p>
                    <p className="text-xs text-muted-foreground">This month's consistency</p>
                  </div>
                  <div className="parchment-bg rounded-xl p-4 border border-border/30 text-center">
                    <TrendingUp className="w-5 h-5 text-accent mx-auto mb-2" />
                    <p className="text-2xl font-display font-bold">{entries.length}</p>
                    <p className="text-xs text-muted-foreground">Total gratitudes</p>
                  </div>
                  <button
                    onClick={() => navigate("/prayers")}
                    className="parchment-bg rounded-xl p-4 border border-border/30 text-center hover:border-accent/50 transition-colors"
                  >
                    <Award className="w-5 h-5 text-accent mx-auto mb-2" />
                    <p className="text-2xl font-display font-bold">{prayerStats.answered}</p>
                    <p className="text-xs text-muted-foreground">Answered prayers</p>
                  </button>
                  <button
                    onClick={() => navigate("/prayers")}
                    className="parchment-bg rounded-xl p-4 border border-border/30 text-center hover:border-accent/50 transition-colors"
                  >
                    <HandHeart className="w-5 h-5 text-accent mx-auto mb-2" />
                    <p className="text-2xl font-display font-bold">{prayerStats.percentage}%</p>
                    <p className="text-xs text-muted-foreground">Prayer answer rate</p>
                  </button>
                </div>

                {/* Monthly Reflection */}
                <MonthlyReflection 
                  entries={entries} 
                  onSaveReflection={handleSaveReflection}
                />
              </TabsContent>

              {/* Themes Tab */}
              <TabsContent value="themes" className="space-y-6 mt-0">
                <GratitudeThemes 
                  entries={entries} 
                  getCategoryStats={getCategoryStats}
                />
              </TabsContent>

              {/* Seasons Tab */}
              <TabsContent value="seasons" className="space-y-6 mt-0">
                <SeasonsAnalysis entries={entries} />
              </TabsContent>
            </Tabs>
          </>
        )}
      </div>
    </div>
  );
}
