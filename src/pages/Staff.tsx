import { useMemo, useState } from "react";
import { Flame, Heart, Calendar, Tag, TrendingUp } from "lucide-react";
import { format, startOfWeek, startOfMonth, startOfYear, subDays } from "date-fns";
import { useGratitude } from "@/contexts/GratitudeContext";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

type TimeView = 'daily' | 'weekly' | 'monthly' | 'yearly' | 'all';

interface MetricCardProps {
  icon: typeof Flame;
  title: string;
  value: string | number;
  subtitle: string;
  highlight?: boolean;
}

function MetricCard({ icon: Icon, title, value, subtitle, highlight }: MetricCardProps) {
  return (
    <div className={cn(
      "p-4 rounded-xl border transition-all duration-300",
      highlight 
        ? "bg-accent/10 border-accent/30 card-glow" 
        : "bg-muted/30 border-border/30"
    )}>
      <div className="flex items-start gap-3">
        <div className={cn(
          "p-2 rounded-full",
          highlight ? "bg-accent/20" : "bg-muted"
        )}>
          <Icon className={cn("w-4 h-4", highlight ? "text-accent" : "text-muted-foreground")} />
        </div>
        <div className="flex-1">
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className={cn("text-2xl font-display font-bold", highlight && "gold-text")}>
            {value}
          </p>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </div>
      </div>
    </div>
  );
}

export default function StaffPage() {
  const { entries, streak, getEntriesCount, getCategoryStats } = useGratitude();
  const [timeView, setTimeView] = useState<TimeView>('monthly');
  
  const counts = useMemo(() => getEntriesCount(), [getEntriesCount]);
  const categoryStats = useMemo(() => getCategoryStats(), [getCategoryStats]);
  
  // Find top category
  const topCategory = useMemo(() => {
    const sorted = Object.entries(categoryStats)
      .filter(([_, count]) => count > 0)
      .sort((a, b) => b[1] - a[1]);
    return sorted[0] || ['None', 0];
  }, [categoryStats]);
  
  // Get marks for current view
  const viewMarks = useMemo(() => {
    const now = new Date();
    
    switch (timeView) {
      case 'daily':
        return entries.filter(e => e.date === format(now, 'yyyy-MM-dd'));
      case 'weekly':
        const weekStart = startOfWeek(now);
        return entries.filter(e => new Date(e.date) >= weekStart);
      case 'monthly':
        const monthStart = startOfMonth(now);
        return entries.filter(e => new Date(e.date) >= monthStart);
      case 'yearly':
        const yearStart = startOfYear(now);
        return entries.filter(e => new Date(e.date) >= yearStart);
      case 'all':
      default:
        return entries;
    }
  }, [entries, timeView]);
  
  const viewLabels: Record<TimeView, string> = {
    daily: 'Today',
    weekly: 'This Week',
    monthly: 'This Month',
    yearly: 'This Year',
    all: 'All Time'
  };

  return (
    <div className="min-h-full">
      {/* Header */}
      <header className="bg-gradient-to-b from-accent/5 to-transparent px-4 py-8 md:py-12">
        <div className="max-w-4xl mx-auto text-center space-y-2">
          <TrendingUp className="w-8 h-8 text-accent mx-auto mb-2" />
          <h1 className="text-2xl md:text-3xl font-display font-bold">
            Your Staff of <span className="gold-text">Gratitude</span>
          </h1>
          <p className="text-muted-foreground">
            Each mark represents a moment of thanksgiving
          </p>
        </div>
      </header>
      
      <div className="max-w-4xl mx-auto px-4 pb-8 space-y-8">
        {/* Time View Tabs */}
        <Tabs value={timeView} onValueChange={(v) => setTimeView(v as TimeView)}>
          <TabsList className="grid grid-cols-5 w-full">
            <TabsTrigger value="daily">Daily</TabsTrigger>
            <TabsTrigger value="weekly">Weekly</TabsTrigger>
            <TabsTrigger value="monthly">Monthly</TabsTrigger>
            <TabsTrigger value="yearly">Yearly</TabsTrigger>
            <TabsTrigger value="all">All</TabsTrigger>
          </TabsList>
          
          <TabsContent value={timeView} className="mt-6">
            {/* Staff Visualization */}
            <div className="parchment-bg rounded-xl p-6 card-glow border border-border/30">
              <div className="flex flex-col items-center gap-6">
                {/* Visual Staff with Marks */}
                <div className="relative w-full max-w-md">
                  {/* Staff body */}
                  <div className="staff-body h-12 w-full relative overflow-hidden rounded-full">
                    {/* Decorative curved end (left) */}
                    <div className="absolute -left-4 top-1/2 -translate-y-1/2 w-10 h-16 rounded-l-full staff-body" />
                    
                    {/* Marks container */}
                    <div className="absolute inset-0 flex items-center justify-start px-6 gap-1">
                      {viewMarks.slice(0, 50).map((entry, i) => (
                        <div
                          key={entry.id}
                          className="staff-mark w-2 h-6 animate-mark-appear cursor-pointer"
                          style={{ animationDelay: `${i * 0.02}s` }}
                          title={`${format(new Date(entry.date), 'MMM d')}: ${entry.content.slice(0, 50)}...`}
                        />
                      ))}
                      {viewMarks.length > 50 && (
                        <span className="text-xs text-white/70 ml-2">+{viewMarks.length - 50}</span>
                      )}
                    </div>
                  </div>
                </div>
                
                {/* Count Display */}
                <div className="text-center">
                  <p className="text-5xl font-display font-bold gold-text">{viewMarks.length}</p>
                  <p className="text-muted-foreground">{viewLabels[timeView]}</p>
                </div>
                
                {/* Empty state */}
                {viewMarks.length === 0 && (
                  <p className="text-center text-muted-foreground italic">
                    No entries yet for this period. Begin your journey of gratitude!
                  </p>
                )}
              </div>
            </div>
          </TabsContent>
        </Tabs>
        
        {/* Metrics Grid */}
        <div className="grid grid-cols-2 gap-4">
          <MetricCard
            icon={Flame}
            title="Current Streak"
            value={streak.currentStreak}
            subtitle={streak.currentStreak > 0 ? "days in a row" : "Start today!"}
            highlight={streak.currentStreak >= 7}
          />
          <MetricCard
            icon={Heart}
            title="Total Gratitudes"
            value={counts.total}
            subtitle="lifetime entries"
          />
          <MetricCard
            icon={Calendar}
            title="This Month"
            value={counts.monthly}
            subtitle={`${Math.round((counts.monthly / new Date().getDate()) * 100)}% completion`}
          />
          <MetricCard
            icon={Tag}
            title="Top Category"
            value={topCategory[0]}
            subtitle={Number(topCategory[1]) > 0 ? `${topCategory[1]} entries` : "No entries yet"}
          />
        </div>
        
        {/* Longest Streak */}
        {Number(streak.longestStreak) > streak.currentStreak && Number(streak.longestStreak) > 0 && (
          <div className="text-center py-4">
            <p className="text-sm text-muted-foreground">
              🏆 Longest streak: <span className="font-medium text-foreground">{streak.longestStreak} days</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
