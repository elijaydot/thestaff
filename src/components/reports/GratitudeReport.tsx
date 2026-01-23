import { useMemo, useState } from "react";
import { 
  FileText, 
  Calendar, 
  TrendingUp, 
  Trophy, 
  HandHeart,
  ChevronDown,
  ChevronUp,
  Download
} from "lucide-react";
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, parseISO, subWeeks, subMonths } from "date-fns";
import { GratitudeEntry, GratitudeCategory } from "@/types/gratitude";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface GratitudeReportProps {
  entries: GratitudeEntry[];
  type: 'weekly' | 'monthly';
  onExport?: () => void;
}

interface ReportData {
  period: string;
  dateRange: string;
  totalEntries: number;
  uniqueDays: number;
  topCategories: { category: GratitudeCategory; count: number }[];
  prayerRequests: number;
  answeredPrayers: number;
  entriesWithScripture: number;
  entriesWithPhotos: number;
  averageEntriesPerDay: number;
  highlights: GratitudeEntry[];
}

export function GratitudeReport({ entries, type, onExport }: GratitudeReportProps) {
  const [expanded, setExpanded] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState(0); // 0 = current, 1 = previous, etc.

  const reportData = useMemo((): ReportData => {
    const now = new Date();
    let startDate: Date;
    let endDate: Date;
    let periodLabel: string;

    if (type === 'weekly') {
      startDate = startOfWeek(subWeeks(now, selectedPeriod), { weekStartsOn: 0 });
      endDate = endOfWeek(subWeeks(now, selectedPeriod), { weekStartsOn: 0 });
      periodLabel = selectedPeriod === 0 ? 'This Week' : selectedPeriod === 1 ? 'Last Week' : `${selectedPeriod} Weeks Ago`;
    } else {
      startDate = startOfMonth(subMonths(now, selectedPeriod));
      endDate = endOfMonth(subMonths(now, selectedPeriod));
      periodLabel = selectedPeriod === 0 ? 'This Month' : format(startDate, 'MMMM yyyy');
    }

    const filteredEntries = entries.filter(e => {
      const entryDate = parseISO(e.date);
      return entryDate >= startDate && entryDate <= endDate;
    });

    const uniqueDays = new Set(filteredEntries.map(e => e.date)).size;
    const daysInPeriod = type === 'weekly' ? 7 : Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));

    // Category stats
    const categoryStats: Record<string, number> = {};
    filteredEntries.forEach(e => {
      e.categories.forEach(cat => {
        categoryStats[cat] = (categoryStats[cat] || 0) + 1;
      });
    });
    
    const topCategories = Object.entries(categoryStats)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([category, count]) => ({ category: category as GratitudeCategory, count }));

    // Highlights (entries with scripture or photos)
    const highlights = filteredEntries
      .filter(e => e.scripture || e.photo)
      .slice(0, 3);

    return {
      period: periodLabel,
      dateRange: `${format(startDate, 'MMM d')} - ${format(endDate, 'MMM d, yyyy')}`,
      totalEntries: filteredEntries.length,
      uniqueDays,
      topCategories,
      prayerRequests: filteredEntries.filter(e => e.isPrayerRequest).length,
      answeredPrayers: filteredEntries.filter(e => e.isAnswered).length,
      entriesWithScripture: filteredEntries.filter(e => e.scripture).length,
      entriesWithPhotos: filteredEntries.filter(e => e.photo).length,
      averageEntriesPerDay: uniqueDays > 0 ? Math.round((filteredEntries.length / uniqueDays) * 10) / 10 : 0,
      highlights,
    };
  }, [entries, type, selectedPeriod]);

  const completionRate = useMemo(() => {
    const daysInPeriod = type === 'weekly' ? 7 : 30;
    return Math.round((reportData.uniqueDays / daysInPeriod) * 100);
  }, [reportData.uniqueDays, type]);

  return (
    <div className="parchment-bg rounded-xl border border-border/30 overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full px-4 py-3 flex items-center justify-between border-b border-border/30 bg-accent/5 hover:bg-accent/10 transition-colors"
      >
        <div className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-accent" />
          <div className="text-left">
            <h3 className="font-display font-semibold">
              {type === 'weekly' ? 'Weekly' : 'Monthly'} Report
            </h3>
            <p className="text-xs text-muted-foreground">{reportData.dateRange}</p>
          </div>
        </div>
        {expanded ? (
          <ChevronUp className="w-5 h-5 text-muted-foreground" />
        ) : (
          <ChevronDown className="w-5 h-5 text-muted-foreground" />
        )}
      </button>

      {expanded && (
        <div className="p-4 space-y-4">
          {/* Period Selector */}
          <div className="flex gap-2 overflow-x-auto pb-2">
            {[0, 1, 2, 3].map((period) => {
              const label = type === 'weekly'
                ? period === 0 ? 'This Week' : period === 1 ? 'Last Week' : `${period}w ago`
                : period === 0 ? 'This Month' : format(subMonths(new Date(), period), 'MMM');
              
              return (
                <button
                  key={period}
                  onClick={() => setSelectedPeriod(period)}
                  className={cn(
                    "px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors",
                    selectedPeriod === period
                      ? "bg-accent text-accent-foreground"
                      : "bg-muted/50 text-muted-foreground hover:bg-muted"
                  )}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-background/50 rounded-lg p-3 text-center">
              <Calendar className="w-4 h-4 mx-auto mb-1 text-accent" />
              <p className="font-display text-xl font-bold">{reportData.totalEntries}</p>
              <p className="text-[10px] text-muted-foreground">Entries</p>
            </div>
            <div className="bg-background/50 rounded-lg p-3 text-center">
              <TrendingUp className="w-4 h-4 mx-auto mb-1 text-accent" />
              <p className="font-display text-xl font-bold">{completionRate}%</p>
              <p className="text-[10px] text-muted-foreground">Consistency</p>
            </div>
            <div className="bg-background/50 rounded-lg p-3 text-center">
              <HandHeart className="w-4 h-4 mx-auto mb-1 text-accent" />
              <p className="font-display text-xl font-bold">{reportData.prayerRequests}</p>
              <p className="text-[10px] text-muted-foreground">Prayers</p>
            </div>
            <div className="bg-background/50 rounded-lg p-3 text-center">
              <Trophy className="w-4 h-4 mx-auto mb-1 text-accent" />
              <p className="font-display text-xl font-bold">{reportData.answeredPrayers}</p>
              <p className="text-[10px] text-muted-foreground">Answered</p>
            </div>
          </div>

          {/* Top Categories */}
          {reportData.topCategories.length > 0 && (
            <div>
              <h4 className="text-sm font-medium mb-2">Top Categories</h4>
              <div className="space-y-2">
                {reportData.topCategories.map(({ category, count }) => {
                  const maxCount = reportData.topCategories[0]?.count || 1;
                  const percentage = (count / maxCount) * 100;
                  
                  return (
                    <div key={category} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span>{category}</span>
                        <span className="text-muted-foreground">{count}</span>
                      </div>
                      <div className="h-2 bg-muted/50 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-accent rounded-full transition-all duration-500"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quick Stats */}
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div className="bg-muted/30 rounded-lg p-2">
              <p className="font-semibold">{reportData.uniqueDays}</p>
              <p className="text-muted-foreground">Active Days</p>
            </div>
            <div className="bg-muted/30 rounded-lg p-2">
              <p className="font-semibold">{reportData.entriesWithScripture}</p>
              <p className="text-muted-foreground">With Scripture</p>
            </div>
            <div className="bg-muted/30 rounded-lg p-2">
              <p className="font-semibold">{reportData.averageEntriesPerDay}</p>
              <p className="text-muted-foreground">Avg/Day</p>
            </div>
          </div>

          {/* Export Button */}
          {onExport && (
            <Button 
              variant="outline" 
              size="sm" 
              className="w-full gap-2"
              onClick={onExport}
            >
              <Download className="w-4 h-4" />
              Export Report
            </Button>
          )}

          {/* Empty State */}
          {reportData.totalEntries === 0 && (
            <div className="text-center py-4 text-muted-foreground text-sm">
              No entries for this period
            </div>
          )}
        </div>
      )}
    </div>
  );
}
