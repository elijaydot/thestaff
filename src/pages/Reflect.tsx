import { useMemo } from "react";
import { format, parseISO, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, subMonths } from "date-fns";
import { Heart, Shuffle, Sparkles, TrendingUp, Calendar, Award } from "lucide-react";
import { useState } from "react";
import { useGratitude } from "@/contexts/GratitudeContext";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { GratitudeCategory } from "@/types/gratitude";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip, AreaChart, Area, XAxis, YAxis, CartesianGrid, BarChart, Bar } from "recharts";

const CATEGORY_COLORS: Record<GratitudeCategory, string> = {
  'Provision': '#f59e0b',
  'Relationships': '#f43f5e',
  'Health': '#22c55e',
  'Spiritual Growth': '#a855f7',
  'Answered Prayer': '#3b82f6',
  'Beauty in Creation': '#10b981',
  'Other': '#6b7280',
};

export default function ReflectPage() {
  const { entries, getCategoryStats, getPrayerRequests, getAnsweredPrayers } = useGratitude();
  
  const [randomEntryIndex, setRandomEntryIndex] = useState(0);
  
  // Get "On this day" entries from previous years
  const onThisDayEntries = useMemo(() => {
    const today = new Date();
    return entries.filter(entry => {
      const entryDate = parseISO(entry.date);
      return (
        entryDate.getMonth() === today.getMonth() &&
        entryDate.getDate() === today.getDate() &&
        entryDate.getFullYear() !== today.getFullYear()
      );
    });
  }, [entries]);
  
  // Get a random past entry
  const randomEntry = useMemo(() => {
    if (entries.length === 0) return null;
    return entries[randomEntryIndex % entries.length];
  }, [entries, randomEntryIndex]);
  
  const shuffleRandom = () => {
    setRandomEntryIndex(prev => (prev + 1 + Math.floor(Math.random() * Math.max(1, entries.length - 1))) % entries.length);
  };
  
  // Category stats for pie chart
  const categoryStats = useMemo(() => getCategoryStats(), [getCategoryStats]);
  const pieData = useMemo(() => {
    return Object.entries(categoryStats)
      .filter(([_, count]) => count > 0)
      .map(([name, value]) => ({
        name,
        value,
        color: CATEGORY_COLORS[name as GratitudeCategory],
      }));
  }, [categoryStats]);
  
  // Activity by day of week
  const dayOfWeekStats = useMemo(() => {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const counts = [0, 0, 0, 0, 0, 0, 0];
    
    entries.forEach(entry => {
      const day = parseISO(entry.date).getDay();
      counts[day]++;
    });
    
    const maxCount = Math.max(...counts);
    const mostActiveDay = counts.indexOf(maxCount);
    
    return { days, counts, mostActiveDay, maxCount };
  }, [entries]);
  
  // Monthly trend data (last 6 months)
  const monthlyTrend = useMemo(() => {
    const now = new Date();
    const months = [];
    
    for (let i = 5; i >= 0; i--) {
      const monthStart = startOfMonth(subMonths(now, i));
      const monthEnd = endOfMonth(monthStart);
      const monthEntries = entries.filter(e => {
        const date = parseISO(e.date);
        return date >= monthStart && date <= monthEnd;
      });
      
      months.push({
        name: format(monthStart, 'MMM'),
        entries: monthEntries.length,
      });
    }
    
    return months;
  }, [entries]);
  
  // Consistency score (entries per day this month)
  const consistencyData = useMemo(() => {
    const now = new Date();
    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);
    const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
    
    const daysWithEntries = new Set(
      entries
        .filter(e => isSameMonth(parseISO(e.date), now))
        .map(e => e.date)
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
            {/* On This Day */}
            {onThisDayEntries.length > 0 && (
              <section className="parchment-bg rounded-xl p-6 card-glow border border-border/30">
                <h2 className="font-display text-lg font-semibold mb-4 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-accent" />
                  On This Day
                </h2>
                <div className="space-y-4">
                  {onThisDayEntries.map((entry) => (
                    <div key={entry.id} className="p-4 rounded-lg bg-accent/5 border border-accent/20">
                      <p className="text-sm text-accent font-medium mb-2">
                        {format(parseISO(entry.date), 'MMMM d, yyyy')}
                      </p>
                      <p className="text-foreground">{entry.content}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}
            
            {/* Random Memory */}
            <section className="parchment-bg rounded-xl p-6 card-glow border border-border/30">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-lg font-semibold flex items-center gap-2">
                  <Heart className="w-5 h-5 text-accent" />
                  Looking Back
                </h2>
                <Button variant="ghost" size="sm" onClick={shuffleRandom}>
                  <Shuffle className="w-4 h-4 mr-1" />
                  Shuffle
                </Button>
              </div>
              
              {randomEntry && (
                <div className="p-4 rounded-lg bg-muted/30 border border-border/30">
                  <p className="text-sm text-muted-foreground mb-2">
                    {format(parseISO(randomEntry.date), 'EEEE, MMMM d, yyyy')}
                  </p>
                  <p className="text-foreground leading-relaxed">{randomEntry.content}</p>
                  {randomEntry.scripture && (
                    <p className="text-sm text-accent mt-2 italic">
                      📖 {randomEntry.scripture.reference}
                    </p>
                  )}
                </div>
              )}
            </section>
            
            {/* Category Breakdown */}
            {pieData.length > 0 && (
              <section className="parchment-bg rounded-xl p-6 card-glow border border-border/30">
                <h2 className="font-display text-lg font-semibold mb-4">
                  Gratitude Themes
                </h2>
                
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={2}
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip 
                        formatter={(value: number) => [`${value} entries`, 'Count']}
                      />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </section>
            )}
            
            {/* Stats Overview Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="parchment-bg rounded-xl p-4 border border-border/30 text-center">
                <Calendar className="w-5 h-5 text-accent mx-auto mb-2" />
                <p className="text-2xl font-display font-bold">{consistencyData.percentage}%</p>
                <p className="text-xs text-muted-foreground">This month's consistency</p>
              </div>
              <div className="parchment-bg rounded-xl p-4 border border-border/30 text-center">
                <TrendingUp className="w-5 h-5 text-accent mx-auto mb-2" />
                <p className="text-2xl font-display font-bold">{entries.length}</p>
                <p className="text-xs text-muted-foreground">Total gratitudes</p>
              </div>
              <div className="parchment-bg rounded-xl p-4 border border-border/30 text-center">
                <Award className="w-5 h-5 text-accent mx-auto mb-2" />
                <p className="text-2xl font-display font-bold">{prayerStats.answered}</p>
                <p className="text-xs text-muted-foreground">Answered prayers</p>
              </div>
              <div className="parchment-bg rounded-xl p-4 border border-border/30 text-center">
                <Sparkles className="w-5 h-5 text-accent mx-auto mb-2" />
                <p className="text-2xl font-display font-bold">{prayerStats.percentage}%</p>
                <p className="text-xs text-muted-foreground">Prayer answer rate</p>
              </div>
            </div>
            
            {/* Monthly Trend Chart */}
            {monthlyTrend.some(m => m.entries > 0) && (
              <section className="parchment-bg rounded-xl p-6 card-glow border border-border/30">
                <h2 className="font-display text-lg font-semibold mb-4 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-accent" />
                  Your Journey (Last 6 Months)
                </h2>
                
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={monthlyTrend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                      <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--card))', 
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px'
                        }}
                        formatter={(value: number) => [`${value} entries`, 'Gratitudes']}
                      />
                      <Area 
                        type="monotone" 
                        dataKey="entries" 
                        stroke="hsl(var(--accent))" 
                        fill="hsl(var(--accent) / 0.2)" 
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </section>
            )}
            
            {/* Most Active Day */}
            <section className="parchment-bg rounded-xl p-6 card-glow border border-border/30">
              <h2 className="font-display text-lg font-semibold mb-4">
                Gratitude by Day
              </h2>
              
              <div className="space-y-2">
                {dayOfWeekStats.days.map((day, index) => {
                  const count = dayOfWeekStats.counts[index];
                  const isActive = index === dayOfWeekStats.mostActiveDay && count > 0;
                  const percentage = dayOfWeekStats.maxCount > 0 
                    ? (count / dayOfWeekStats.maxCount) * 100 
                    : 0;
                  
                  return (
                    <div key={day} className="flex items-center gap-3">
                      <span className={cn(
                        "w-20 text-sm",
                        isActive ? "font-medium text-accent" : "text-muted-foreground"
                      )}>
                        {day.slice(0, 3)}
                      </span>
                      <div className="flex-1 h-6 bg-muted/30 rounded-full overflow-hidden">
                        <div 
                          className={cn(
                            "h-full rounded-full transition-all duration-500",
                            isActive ? "bg-accent" : "bg-accent/50"
                          )}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <span className="w-8 text-sm text-right text-muted-foreground">
                        {count}
                      </span>
                    </div>
                  );
                })}
              </div>
              
              {dayOfWeekStats.maxCount > 0 && (
                <p className="text-sm text-muted-foreground mt-4 text-center">
                  You're most grateful on <span className="text-accent font-medium">{dayOfWeekStats.days[dayOfWeekStats.mostActiveDay]}s</span>!
                </p>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
