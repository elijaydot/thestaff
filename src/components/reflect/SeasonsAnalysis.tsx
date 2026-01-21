import { useMemo } from "react";
import { format, parseISO, startOfMonth, endOfMonth, subMonths, eachMonthOfInterval } from "date-fns";
import { TrendingUp, TrendingDown, Flame, Leaf, Sun, Snowflake, Heart } from "lucide-react";
import { GratitudeEntry } from "@/types/gratitude";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts";
import { cn } from "@/lib/utils";

interface SeasonsAnalysisProps {
  entries: GratitudeEntry[];
}

interface MonthData {
  name: string;
  fullName: string;
  entries: number;
  month: Date;
  season: "abundance" | "steady" | "wilderness";
}

export function SeasonsAnalysis({ entries }: SeasonsAnalysisProps) {
  const monthlyData = useMemo(() => {
    const now = new Date();
    const months = eachMonthOfInterval({
      start: subMonths(startOfMonth(now), 11),
      end: endOfMonth(now),
    });

    const data: MonthData[] = months.map((month) => {
      const monthStart = startOfMonth(month);
      const monthEnd = endOfMonth(month);
      const monthEntries = entries.filter((e) => {
        const date = parseISO(e.date);
        return date >= monthStart && date <= monthEnd;
      });

      return {
        name: format(month, "MMM"),
        fullName: format(month, "MMMM yyyy"),
        entries: monthEntries.length,
        month,
        season: "steady" as const,
      };
    });

    // Calculate average and determine seasons
    const avg = data.reduce((sum, d) => sum + d.entries, 0) / data.length || 1;
    
    return data.map((d) => ({
      ...d,
      season: d.entries >= avg * 1.3 ? "abundance" :
              d.entries <= avg * 0.5 ? "wilderness" : "steady",
    }));
  }, [entries]);

  const analysis = useMemo(() => {
    const abundanceMonths = monthlyData.filter((m) => m.season === "abundance");
    const wildernessMonths = monthlyData.filter((m) => m.season === "wilderness");
    const currentMonth = monthlyData[monthlyData.length - 1];
    const previousMonth = monthlyData[monthlyData.length - 2];
    
    const trend = currentMonth && previousMonth
      ? currentMonth.entries >= previousMonth.entries ? "up" : "down"
      : "steady";

    const avg = monthlyData.reduce((sum, d) => sum + d.entries, 0) / monthlyData.length;

    return {
      abundanceMonths,
      wildernessMonths,
      currentMonth,
      previousMonth,
      trend,
      average: Math.round(avg),
      totalEntries: entries.length,
    };
  }, [monthlyData, entries]);

  const getSeasonIcon = () => {
    const month = new Date().getMonth();
    if (month >= 2 && month <= 4) return <Leaf className="w-5 h-5 text-green-500" />;
    if (month >= 5 && month <= 7) return <Sun className="w-5 h-5 text-yellow-500" />;
    if (month >= 8 && month <= 10) return <Flame className="w-5 h-5 text-orange-500" />;
    return <Snowflake className="w-5 h-5 text-blue-400" />;
  };

  const getEncouragement = () => {
    if (analysis.currentMonth?.season === "wilderness") {
      return {
        message: "Every season has purpose. Even in quiet times, God is at work.",
        verse: "\"He makes me lie down in green pastures.\" — Psalm 23:2",
      };
    }
    if (analysis.currentMonth?.season === "abundance") {
      return {
        message: "You're in a season of abundance! Your gratitude is flourishing.",
        verse: "\"My cup overflows.\" — Psalm 23:5",
      };
    }
    return {
      message: "Steady faithfulness in gratitude shapes the heart.",
      verse: "\"Be steadfast, immovable, always abounding.\" — 1 Cor 15:58",
    };
  };

  const encouragement = getEncouragement();

  return (
    <section className="parchment-bg rounded-xl p-6 card-glow border border-border/30 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold flex items-center gap-2">
          {getSeasonIcon()}
          Seasons Analysis
        </h2>
        <div className="flex items-center gap-2 text-sm">
          {analysis.trend === "up" ? (
            <>
              <TrendingUp className="w-4 h-4 text-green-500" />
              <span className="text-green-500">Growing</span>
            </>
          ) : analysis.trend === "down" ? (
            <>
              <TrendingDown className="w-4 h-4 text-amber-500" />
              <span className="text-amber-500">Slowing</span>
            </>
          ) : (
            <span className="text-muted-foreground">Steady</span>
          )}
        </div>
      </div>

      {/* Timeline Chart */}
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={monthlyData}>
            <defs>
              <linearGradient id="colorEntries" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(var(--accent))" stopOpacity={0.3} />
                <stop offset="95%" stopColor="hsl(var(--accent))" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis 
              dataKey="name" 
              stroke="hsl(var(--muted-foreground))" 
              fontSize={12}
              tickLine={false}
            />
            <YAxis 
              stroke="hsl(var(--muted-foreground))" 
              fontSize={12}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px",
              }}
              formatter={(value: number) => [`${value} entries`, "Gratitudes"]}
              labelFormatter={(label, payload) => {
                const data = payload?.[0]?.payload;
                return data?.fullName || label;
              }}
            />
            <ReferenceLine 
              y={analysis.average} 
              stroke="hsl(var(--accent))" 
              strokeDasharray="5 5"
              strokeOpacity={0.5}
            />
            <Area
              type="monotone"
              dataKey="entries"
              stroke="hsl(var(--accent))"
              fillOpacity={1}
              fill="url(#colorEntries)"
              strokeWidth={2}
              dot={(props) => {
                const { cx, cy, payload } = props;
                if (payload.season === "abundance") {
                  return (
                    <circle cx={cx} cy={cy} r={6} fill="hsl(var(--accent))" stroke="white" strokeWidth={2} />
                  );
                }
                if (payload.season === "wilderness") {
                  return (
                    <circle cx={cx} cy={cy} r={5} fill="hsl(var(--muted))" stroke="hsl(var(--border))" strokeWidth={2} />
                  );
                }
                return <circle cx={cx} cy={cy} r={3} fill="hsl(var(--accent))" />;
              }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Season Legend */}
      <div className="flex justify-center gap-6 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-accent" />
          <span className="text-muted-foreground">Abundance</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-muted border border-border" />
          <span className="text-muted-foreground">Wilderness</span>
        </div>
      </div>

      {/* Encouragement */}
      <div className={cn(
        "p-4 rounded-lg border text-center",
        analysis.currentMonth?.season === "wilderness" 
          ? "bg-amber-500/10 border-amber-500/30"
          : analysis.currentMonth?.season === "abundance"
          ? "bg-green-500/10 border-green-500/30"
          : "bg-muted/30 border-border/30"
      )}>
        <Heart className="w-5 h-5 text-accent mx-auto mb-2" />
        <p className="text-foreground font-medium mb-1">{encouragement.message}</p>
        <p className="text-sm text-muted-foreground italic">{encouragement.verse}</p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="p-3 rounded-lg bg-muted/30">
          <p className="text-xl font-display font-bold">{analysis.average}</p>
          <p className="text-xs text-muted-foreground">Avg/month</p>
        </div>
        <div className="p-3 rounded-lg bg-muted/30">
          <p className="text-xl font-display font-bold text-green-500">
            {analysis.abundanceMonths.length}
          </p>
          <p className="text-xs text-muted-foreground">Abundance months</p>
        </div>
        <div className="p-3 rounded-lg bg-muted/30">
          <p className="text-xl font-display font-bold text-amber-500">
            {analysis.wildernessMonths.length}
          </p>
          <p className="text-xs text-muted-foreground">Quiet months</p>
        </div>
      </div>
    </section>
  );
}
