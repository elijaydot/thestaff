import { useMemo, useState, useEffect, useRef } from "react";
import { Flame, Heart, Calendar, Tag, CheckCircle2 } from "lucide-react";
import { format, startOfWeek, startOfMonth, startOfYear } from "date-fns";
import { useGratitude } from "@/contexts/GratitudeContext";
import { StaffVisualization } from "@/components/StaffVisualization";
import { cn } from "@/lib/utils";
import { ShareStaffCard } from "@/components/ShareStaffCard";
import { GratitudeEntry } from "@/types/gratitude";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

type TimeView = 'daily' | 'weekly' | 'monthly' | 'yearly' | 'all';

// Capacities per tab
const TAB_CAPACITY: Record<TimeView, number> = {
  daily: 40,
  weekly: 70,
  monthly: 70,
  yearly: 70,
  all: 70,
};

// Whether rollover is enabled per tab
const TAB_ROLLOVER: Record<TimeView, boolean> = {
  daily: false,
  weekly: true,
  monthly: true,
  yearly: true,
  all: true,
};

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

/** Sort entries chronologically oldest-first, tie-break by createdAt */
function sortEntries(entries: GratitudeEntry[]): GratitudeEntry[] {
  return [...entries].sort((a, b) => {
    const d = new Date(a.date).getTime() - new Date(b.date).getTime();
    if (d !== 0) return d;
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });
}

/** Chunk a sorted array into groups of `size` */
function chunkEntries(entries: GratitudeEntry[], size: number): GratitudeEntry[][] {
  if (entries.length === 0) return [];
  const chunks: GratitudeEntry[][] = [];
  for (let i = 0; i < entries.length; i += size) {
    chunks.push(entries.slice(i, i + size));
  }
  return chunks;
}

const viewLabels: Record<TimeView, string> = {
  daily: 'Today',
  weekly: 'This Week',
  monthly: 'This Month',
  yearly: 'This Year',
  all: 'All Time'
};

const periodNoun: Record<TimeView, string> = {
  daily: 'today',
  weekly: 'this week',
  monthly: 'this month',
  yearly: 'this year',
  all: 'all time',
};

export default function StaffPage() {
  const { entries, streak, getEntriesCount, getCategoryStats } = useGratitude();
  const [timeView, setTimeView] = useState<TimeView>('monthly');
  const [selectedStaffIndex, setSelectedStaffIndex] = useState<number>(0);
  const pillsRef = useRef<HTMLDivElement>(null);
  
  const counts = useMemo(() => getEntriesCount(), [getEntriesCount]);
  const categoryStats = useMemo(() => getCategoryStats(), [getCategoryStats]);
  
  // Find top category
  const topCategory = useMemo(() => {
    const sorted = Object.entries(categoryStats)
      .filter(([_, count]) => count > 0)
      .sort((a, b) => b[1] - a[1]);
    return sorted[0] || ['None', 0];
  }, [categoryStats]);
  
  // Get marks for current view (unsorted, just filtered)
  const viewMarks = useMemo(() => {
    const now = new Date();
    switch (timeView) {
      case 'daily':
        return entries.filter(e => e.date === format(now, 'yyyy-MM-dd'));
      case 'weekly': {
        const weekStart = startOfWeek(now);
        return entries.filter(e => new Date(e.date) >= weekStart);
      }
      case 'monthly': {
        const monthStart = startOfMonth(now);
        return entries.filter(e => new Date(e.date) >= monthStart);
      }
      case 'yearly': {
        const yearStart = startOfYear(now);
        return entries.filter(e => new Date(e.date) >= yearStart);
      }
      case 'all':
      default:
        return entries;
    }
  }, [entries, timeView]);

  // Sorted entries for consistent chunking
  const sortedViewMarks = useMemo(() => sortEntries(viewMarks), [viewMarks]);

  const capacity = TAB_CAPACITY[timeView];
  const rolloverEnabled = TAB_ROLLOVER[timeView];

  // Staff chunks (only meaningful for rollover tabs)
  const staffChunks = useMemo(() => {
    if (!rolloverEnabled) return [sortedViewMarks];
    return chunkEntries(sortedViewMarks, capacity);
  }, [sortedViewMarks, capacity, rolloverEnabled]);

  // Reset selected staff to latest when timeView changes or chunk count changes
  useEffect(() => {
    const lastIndex = Math.max(0, staffChunks.length - 1);
    setSelectedStaffIndex(lastIndex);
  }, [timeView, staffChunks.length]);

  // Clamp selected index if out of bounds
  const safeIndex = Math.min(selectedStaffIndex, Math.max(0, staffChunks.length - 1));

  // What to actually render
  const currentChunk = staffChunks[safeIndex] || [];
  
  // Daily overflow logic
  const isDailyOverflow = timeView === 'daily' && sortedViewMarks.length > capacity;
  const dailyDisplayEntries = useMemo(() => {
    if (timeView !== 'daily') return currentChunk;
    if (sortedViewMarks.length <= capacity) return sortedViewMarks;
    // Show most recent 40
    return sortedViewMarks.slice(-capacity);
  }, [timeView, sortedViewMarks, capacity, currentChunk]);

  const entriesToRender = timeView === 'daily' ? dailyDisplayEntries : currentChunk;
  const showPills = rolloverEnabled && staffChunks.length > 1;
  const usedLegendCategories = useMemo(() => {
    const used = new Set<string>();
    entries.forEach((entry) => {
      entry.categories.forEach((category) => {
        used.add(category);
      });
    });
    return Array.from(used);
  }, [entries]);

  return (
    <div className="min-h-full">
      {/* Header */}
      <header className="bg-gradient-to-b from-accent/5 to-transparent px-4 py-6 md:py-8">
        <div className="max-w-4xl mx-auto space-y-5">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
            <div className="text-center md:text-left space-y-1">
              <h1 className="text-2xl md:text-3xl font-display font-bold">
                Your Staff of <span className="gold-text">Gratitude</span>
              </h1>
              <p className="text-muted-foreground">
                Each mark represents a moment of thanksgiving
              </p>
            </div>
            <div className="flex justify-center md:justify-end">
              <ShareStaffCard />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
        </div>
      </header>
      
      <div className="max-w-4xl mx-auto px-4 pb-8 space-y-8">
        {/* Time View Switcher */}
        <div className="flex justify-center md:justify-end">
          <ToggleGroup
            type="single"
            value={timeView}
            onValueChange={(v) => {
              if (v) setTimeView(v as TimeView);
            }}
            className="bg-muted/40 rounded-lg p-1 border border-border/50"
          >
            <ToggleGroupItem value="daily" aria-label="Daily view" className="px-3">Daily</ToggleGroupItem>
            <ToggleGroupItem value="weekly" aria-label="Weekly view" className="px-3">Weekly</ToggleGroupItem>
            <ToggleGroupItem value="monthly" aria-label="Monthly view" className="px-3">Monthly</ToggleGroupItem>
            <ToggleGroupItem value="yearly" aria-label="Yearly view" className="px-3">Yearly</ToggleGroupItem>
            <ToggleGroupItem value="all" aria-label="All time view" className="px-3">All</ToggleGroupItem>
          </ToggleGroup>
        </div>

        <div className="mt-2">
            {/* Staff Selector Pills */}
            {showPills && (
              <div className="mb-4">
                <p className="text-xs text-muted-foreground text-center mb-2">
                  Staffs {periodNoun[timeView]}
                </p>
                <ScrollArea className="w-full">
                  <div ref={pillsRef} className="flex gap-2 justify-center px-2 pb-2">
                    {staffChunks.map((chunk, i) => {
                      const isFull = chunk.length >= capacity;
                      const isSelected = i === safeIndex;
                      return (
                        <motion.button
                          key={i}
                          onClick={() => setSelectedStaffIndex(i)}
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{
                            opacity: 1,
                            scale: isSelected ? 1.05 : 1,
                          }}
                          transition={{ duration: 0.2, ease: "easeOut" }}
                          whileTap={{ scale: 0.95 }}
                          className={cn(
                            "shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border inline-flex items-center gap-1.5",
                            isSelected
                              ? "bg-accent text-accent-foreground border-accent shadow-md"
                              : "bg-muted/50 text-muted-foreground border-border/50 hover:bg-muted hover:border-border"
                          )}
                        >
                          Staff {i + 1}
                          {isFull ? (
                            <Badge variant="secondary" className="px-1.5 py-0 text-[10px] gap-0.5 bg-accent/20 text-accent-foreground border-0">
                              <CheckCircle2 className="w-3 h-3" />
                              Complete
                            </Badge>
                          ) : (
                            <span className="opacity-60">
                              ({chunk.length}/{capacity})
                            </span>
                          )}
                        </motion.button>
                      );
                    })}
                  </div>
                  <ScrollBar orientation="horizontal" />
                </ScrollArea>
              </div>
            )}

            {/* Staff Visualization */}
            <div className="parchment-bg rounded-xl p-6 card-glow border border-border/30">
              <div className="flex flex-col items-center">
                <p className="text-sm text-muted-foreground mb-4">{viewLabels[timeView]}</p>
                
                {entriesToRender.length > 0 ? (
                  <StaffVisualization entries={entriesToRender} maxMarks={capacity} showLegend={false} legendCategories={usedLegendCategories} />
                ) : (
                  <div className="text-center py-12">
                    {entries.length === 0 ? (
                      <p className="text-muted-foreground text-lg font-serif italic max-w-md mx-auto">
                        "An empty staff is just a life waiting to be filled with God's faithfulness."
                      </p>
                    ) : (
                      <p className="text-muted-foreground italic">
                        No entries yet for this period. Begin your journey of gratitude!
                      </p>
                    )}
                  </div>
                )}

                {/* Daily overflow indicator */}
                {isDailyOverflow && (
                  <p className="text-sm text-muted-foreground mt-3">
                    +{sortedViewMarks.length - capacity} more today
                  </p>
                )}

                {/* Total for period when showing rollover */}
                {showPills && (
                  <p className="text-xs text-muted-foreground mt-2">
                    Total {periodNoun[timeView]}: {sortedViewMarks.length}
                  </p>
                )}
              </div>
            </div>
        </div>
        
        {/* Metrics Grid */}
        <div className="grid grid-cols-2 gap-4">
          <MetricCard
            icon={Flame}
            title="Current Streak"
            value={streak.currentStreak}
            subtitle={streak.currentStreak > 0 ? "days in a row" : "Start today!"}
            highlight={streak.currentStreak >= 7}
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
