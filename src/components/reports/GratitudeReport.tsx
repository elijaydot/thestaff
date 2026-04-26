import { useMemo, useState } from "react";
import {
  FileText,
  Calendar,
  TrendingUp,
  TrendingDown,
  Trophy,
  HandHeart,
  ChevronDown,
  ChevronUp,
  Download,
  LayoutGrid,
  List,
  BarChart3,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  BookOpen,
  Camera,
  Flame,
  FileDown,
} from "lucide-react";
import {
  format,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  parseISO,
  subWeeks,
  subMonths,
  eachDayOfInterval,
  isSameDay,
} from "date-fns";
import { GratitudeEntry, GratitudeCategory } from "@/types/gratitude";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { downloadCsv } from "@/lib/csvExport";
import { exportToPdf } from "@/lib/pdfExport";
import { toast } from "sonner";

type ViewMode = "summary" | "detailed" | "chart";

interface GratitudeReportProps {
  entries: GratitudeEntry[];
  type: "weekly" | "monthly";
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
  filteredEntries: GratitudeEntry[];
  daysInPeriod: number;
  dailyBreakdown: { date: Date; count: number }[];
}

interface PreviousPeriodComparison {
  entriesDiff: number;
  uniqueDaysDiff: number;
  prayersDiff: number;
}

function computeReport(
  entries: GratitudeEntry[],
  type: "weekly" | "monthly",
  selectedPeriod: number
): ReportData {
  const now = new Date();
  let startDate: Date;
  let endDate: Date;
  let periodLabel: string;

  if (type === "weekly") {
    startDate = startOfWeek(subWeeks(now, selectedPeriod), { weekStartsOn: 0 });
    endDate = endOfWeek(subWeeks(now, selectedPeriod), { weekStartsOn: 0 });
    periodLabel =
      selectedPeriod === 0
        ? "This Week"
        : selectedPeriod === 1
        ? "Last Week"
        : `${selectedPeriod} Weeks Ago`;
  } else {
    startDate = startOfMonth(subMonths(now, selectedPeriod));
    endDate = endOfMonth(subMonths(now, selectedPeriod));
    periodLabel =
      selectedPeriod === 0 ? "This Month" : format(startDate, "MMMM yyyy");
  }

  const filteredEntries = entries.filter((e) => {
    const entryDate = parseISO(e.date);
    return entryDate >= startDate && entryDate <= endDate;
  });

  const uniqueDays = new Set(filteredEntries.map((e) => e.date)).size;
  const daysInPeriod = type === "weekly" ? 7 : Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;

  const categoryStats: Record<string, number> = {};
  filteredEntries.forEach((e) => {
    e.categories.forEach((cat) => {
      categoryStats[cat] = (categoryStats[cat] || 0) + 1;
    });
  });

  const topCategories = Object.entries(categoryStats)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([category, count]) => ({ category: category as GratitudeCategory, count }));

  const highlights = filteredEntries
    .filter((e) => e.scripture || e.photo)
    .slice(0, 3);

  // Daily breakdown for chart
  const allDays = eachDayOfInterval({ start: startDate, end: endDate > now ? now : endDate });
  const dailyBreakdown = allDays.map((day) => ({
    date: day,
    count: filteredEntries.filter((e) => isSameDay(parseISO(e.date), day)).length,
  }));

  return {
    period: periodLabel,
    dateRange: `${format(startDate, "MMM d")} – ${format(endDate, "MMM d, yyyy")}`,
    totalEntries: filteredEntries.length,
    uniqueDays,
    topCategories,
    prayerRequests: filteredEntries.filter((e) => e.isPrayerRequest).length,
    answeredPrayers: filteredEntries.filter((e) => e.isAnswered).length,
    entriesWithScripture: filteredEntries.filter((e) => e.scripture).length,
    entriesWithPhotos: filteredEntries.filter((e) => e.photo).length,
    averageEntriesPerDay:
      uniqueDays > 0 ? Math.round((filteredEntries.length / uniqueDays) * 10) / 10 : 0,
    highlights,
    filteredEntries,
    daysInPeriod,
    dailyBreakdown,
  };
}

function DiffBadge({ value }: { value: number }) {
  if (value === 0) return <Minus className="w-3 h-3 text-muted-foreground" />;
  if (value > 0)
    return (
      <span className="flex items-center gap-0.5 text-[10px] font-medium text-green-600 dark:text-green-400">
        <ArrowUpRight className="w-3 h-3" />+{value}
      </span>
    );
  return (
    <span className="flex items-center gap-0.5 text-[10px] font-medium text-destructive">
      <ArrowDownRight className="w-3 h-3" />{value}
    </span>
  );
}

/* ─── Bar Chart (pure CSS) ─── */
function MiniBarChart({ data }: { data: { date: Date; count: number }[] }) {
  const maxCount = Math.max(...data.map((d) => d.count), 1);
  return (
    <div className="flex items-end gap-[3px] h-28 w-full">
      {data.map((d, i) => {
        const pct = (d.count / maxCount) * 100;
        const isToday = isSameDay(d.date, new Date());
        return (
          <div key={i} className="flex-1 flex flex-col items-center gap-1 min-w-0">
            <div className="w-full relative group">
              {/* Tooltip */}
              <div className="absolute -top-6 left-1/2 -translate-x-1/2 hidden group-hover:block bg-foreground text-background text-[9px] px-1.5 py-0.5 rounded whitespace-nowrap z-10">
                {format(d.date, "EEE d")}: {d.count}
              </div>
              <div
                className={cn(
                  "w-full rounded-t transition-all duration-300",
                  isToday ? "bg-accent" : "bg-accent/50",
                  d.count === 0 && "bg-muted/40"
                )}
                style={{ height: `${Math.max(pct, 4)}%`, minHeight: d.count > 0 ? 6 : 2 }}
              />
            </div>
            {data.length <= 14 && (
              <span className={cn("text-[8px] leading-none", isToday ? "text-accent font-semibold" : "text-muted-foreground")}>
                {format(d.date, "d")}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ─── Summary View ─── */
function SummaryView({
  data,
  comparison,
  completionRate,
}: {
  data: ReportData;
  comparison: PreviousPeriodComparison;
  completionRate: number;
}) {
  return (
    <div className="space-y-4">
      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard icon={Calendar} label="Entries" value={data.totalEntries} diff={comparison.entriesDiff} />
        <StatCard icon={TrendingUp} label="Consistency" value={`${completionRate}%`} diff={comparison.uniqueDaysDiff} diffLabel="days" />
        <StatCard icon={HandHeart} label="Prayers" value={data.prayerRequests} diff={comparison.prayersDiff} />
        <StatCard icon={Trophy} label="Answered" value={data.answeredPrayers} />
      </div>

      {/* Top Categories */}
      {data.topCategories.length > 0 && (
        <div>
          <h4 className="font-body text-sm font-medium mb-2">Top Categories</h4>
          <div className="space-y-2">
            {data.topCategories.map(({ category, count }) => {
              const maxCount = data.topCategories[0]?.count || 1;
              const pct = (count / maxCount) * 100;
              return (
                <div key={category} className="space-y-1">
                  <div className="flex justify-between text-xs font-body">
                    <span>{category}</span>
                    <span className="text-muted-foreground">{count}</span>
                  </div>
                  <div className="h-2 bg-muted/50 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-accent rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Quick Stats Row */}
      <div className="grid grid-cols-3 gap-2 text-center text-xs font-body">
        <div className="bg-muted/30 rounded-lg p-2.5">
          <p className="font-semibold">{data.uniqueDays}</p>
          <p className="text-muted-foreground">Active Days</p>
        </div>
        <div className="bg-muted/30 rounded-lg p-2.5">
          <p className="font-semibold">{data.entriesWithScripture}</p>
          <p className="text-muted-foreground">With Scripture</p>
        </div>
        <div className="bg-muted/30 rounded-lg p-2.5">
          <p className="font-semibold">{data.averageEntriesPerDay}</p>
          <p className="text-muted-foreground">Avg / Day</p>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  diff,
  diffLabel,
}: {
  icon: any;
  label: string;
  value: string | number;
  diff?: number;
  diffLabel?: string;
}) {
  return (
    <div className="bg-background/50 rounded-lg p-3 text-center space-y-1">
      <Icon className="w-4 h-4 mx-auto text-accent" />
      <p className="font-display text-xl font-bold">{value}</p>
      <p className="text-[10px] text-muted-foreground font-body">{label}</p>
      {diff !== undefined && <DiffBadge value={diff} />}
    </div>
  );
}

/* ─── Detailed View ─── */
function DetailedView({ data }: { data: ReportData }) {
  if (data.filteredEntries.length === 0) {
    return (
      <div className="text-center py-6 text-muted-foreground text-sm font-body">
        No entries for this period
      </div>
    );
  }

  return (
    <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
      {data.filteredEntries
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .map((entry) => (
          <div
            key={entry.id}
            className="bg-background/50 rounded-lg p-3 border border-border/20 space-y-1.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-accent font-body">
                {format(parseISO(entry.date), "EEE, MMM d")}
              </span>
              <div className="flex items-center gap-1.5">
                {entry.isPrayerRequest && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-accent/10 text-accent font-body">
                    {entry.isAnswered ? "🙏 Answered" : "🙏 Prayer"}
                  </span>
                )}
                {entry.scripture && <BookOpen className="w-3 h-3 text-accent/70" />}
                {entry.photo && <Camera className="w-3 h-3 text-accent/70" />}
              </div>
            </div>
            <p className="text-sm font-body text-foreground line-clamp-2">{entry.content}</p>
            {entry.categories.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {entry.categories.map((cat) => (
                  <span
                    key={cat}
                    className="text-[10px] px-1.5 py-0.5 rounded-full bg-muted/60 text-muted-foreground font-body"
                  >
                    {cat}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
    </div>
  );
}

/* ─── Chart View ─── */
function ChartView({ data }: { data: ReportData }) {
  const maxDay = data.dailyBreakdown.reduce(
    (best, d) => (d.count > best.count ? d : best),
    data.dailyBreakdown[0] || { date: new Date(), count: 0 }
  );
  const totalPossible = data.daysInPeriod;
  const consistency = totalPossible > 0 ? Math.round((data.uniqueDays / totalPossible) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* Activity Chart */}
      <div>
        <h4 className="font-body text-sm font-medium mb-3">Daily Activity</h4>
        <MiniBarChart data={data.dailyBreakdown} />
      </div>

      {/* Insights */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-background/50 rounded-lg p-3 space-y-1">
          <Flame className="w-4 h-4 text-accent" />
          <p className="text-xs font-body text-muted-foreground">Best Day</p>
          <p className="font-display text-sm font-semibold">
            {maxDay.count > 0 ? format(maxDay.date, "EEE, MMM d") : "—"}
          </p>
          <p className="text-[10px] text-muted-foreground font-body">
            {maxDay.count} {maxDay.count === 1 ? "entry" : "entries"}
          </p>
        </div>
        <div className="bg-background/50 rounded-lg p-3 space-y-1">
          <TrendingUp className="w-4 h-4 text-accent" />
          <p className="text-xs font-body text-muted-foreground">Consistency</p>
          <p className="font-display text-sm font-semibold">{consistency}%</p>
          <p className="text-[10px] text-muted-foreground font-body">
            {data.uniqueDays} / {totalPossible} days
          </p>
        </div>
      </div>

      {/* Category Pie (simple horizontal) */}
      {data.topCategories.length > 0 && (
        <div>
          <h4 className="font-body text-sm font-medium mb-2">Category Distribution</h4>
          <div className="flex h-3 rounded-full overflow-hidden">
            {data.topCategories.map(({ category, count }, i) => {
              const pct = (count / data.totalEntries) * 100;
              const colors = [
                "bg-accent",
                "bg-primary/70",
                "bg-secondary-foreground/40",
                "bg-accent/50",
                "bg-muted-foreground/30",
              ];
              return (
                <div
                  key={category}
                  className={cn(colors[i % colors.length], "transition-all duration-500")}
                  style={{ width: `${pct}%` }}
                  title={`${category}: ${count}`}
                />
              );
            })}
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2">
            {data.topCategories.map(({ category, count }, i) => {
              const dots = ["bg-accent", "bg-primary/70", "bg-secondary-foreground/40", "bg-accent/50", "bg-muted-foreground/30"];
              return (
                <span key={category} className="flex items-center gap-1 text-[10px] text-muted-foreground font-body">
                  <span className={cn("w-2 h-2 rounded-full", dots[i % dots.length])} />
                  {category} ({count})
                </span>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Main Component ─── */
export function GratitudeReport({ entries, type }: GratitudeReportProps) {
  const [expanded, setExpanded] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState(0);
  const [viewMode, setViewMode] = useState<ViewMode>("summary");
  const [exporting, setExporting] = useState(false);

  const reportData = useMemo(
    () => computeReport(entries, type, selectedPeriod),
    [entries, type, selectedPeriod]
  );

  // Previous period comparison
  const comparison = useMemo((): PreviousPeriodComparison => {
    const prev = computeReport(entries, type, selectedPeriod + 1);
    return {
      entriesDiff: reportData.totalEntries - prev.totalEntries,
      uniqueDaysDiff: reportData.uniqueDays - prev.uniqueDays,
      prayersDiff: reportData.prayerRequests - prev.prayerRequests,
    };
  }, [entries, type, selectedPeriod, reportData]);

  const completionRate = useMemo(() => {
    return Math.round((reportData.uniqueDays / reportData.daysInPeriod) * 100);
  }, [reportData]);

  const handleExportCsv = async () => {
    if (reportData.filteredEntries.length === 0) {
      toast.error("No entries to export for this period");
      return;
    }
    try {
      await downloadCsv(reportData.filteredEntries);
      toast.success("CSV exported");
    } catch (error) {
      console.error("CSV export failed", error);
      toast.error("CSV export failed");
    }
  };

  const handleExportPdf = async () => {
    if (reportData.filteredEntries.length === 0) {
      toast.error("No entries to export for this period");
      return;
    }
    setExporting(true);
    try {
      const title = `${type === "weekly" ? "Weekly" : "Monthly"} Report – ${reportData.dateRange}`;
      await exportToPdf(reportData.filteredEntries, title);
      toast.success("PDF exported");
    } catch {
      toast.error("Failed to generate PDF");
    } finally {
      setExporting(false);
    }
  };

  const viewOptions: { mode: ViewMode; icon: any; label: string }[] = [
    { mode: "summary", icon: LayoutGrid, label: "Summary" },
    { mode: "detailed", icon: List, label: "Detailed" },
    { mode: "chart", icon: BarChart3, label: "Chart" },
  ];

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
            <h3 className="font-display font-semibold text-base">
              {type === "weekly" ? "Weekly" : "Monthly"} Report
            </h3>
            <p className="text-xs text-muted-foreground font-body">{reportData.dateRange}</p>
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
          {/* Period Selector + View Switcher */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            {/* Period Pills */}
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {[0, 1, 2, 3].map((period) => {
                const label =
                  type === "weekly"
                    ? period === 0
                      ? "This Week"
                      : period === 1
                      ? "Last Week"
                      : `${period}w ago`
                    : period === 0
                    ? "This Month"
                    : format(subMonths(new Date(), period), "MMM yyyy");

                return (
                  <button
                    key={period}
                    onClick={() => setSelectedPeriod(period)}
                    className={cn(
                      "px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors font-body",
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

            {/* View Mode Switcher */}
            <div className="flex gap-1 bg-muted/40 rounded-lg p-0.5 self-start">
              {viewOptions.map(({ mode, icon: Icon, label }) => (
                <button
                  key={mode}
                  onClick={() => setViewMode(mode)}
                  className={cn(
                    "flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors font-body",
                    viewMode === mode
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                  title={label}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* View Content */}
          {reportData.totalEntries === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm font-body">
              <Calendar className="w-8 h-8 mx-auto mb-2 opacity-40" />
              No entries for this period
            </div>
          ) : (
            <>
              {viewMode === "summary" && (
                <SummaryView data={reportData} comparison={comparison} completionRate={completionRate} />
              )}
              {viewMode === "detailed" && <DetailedView data={reportData} />}
              {viewMode === "chart" && <ChartView data={reportData} />}
            </>
          )}

          {/* Export Buttons */}
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="flex-1 gap-2 font-body"
              onClick={handleExportCsv}
              disabled={reportData.filteredEntries.length === 0}
            >
              <FileDown className="w-4 h-4" />
              Export CSV
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="flex-1 gap-2 font-body"
              onClick={handleExportPdf}
              disabled={reportData.filteredEntries.length === 0 || exporting}
            >
              <Download className="w-4 h-4" />
              {exporting ? "Generating…" : "Export PDF"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
