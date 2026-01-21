import { useMemo, useState } from "react";
import { parseISO, startOfMonth, subMonths, format } from "date-fns";
import { Palette, BarChart3, TrendingUp } from "lucide-react";
import { GratitudeEntry, GratitudeCategory } from "@/types/gratitude";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, LineChart, Line } from "recharts";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { WordCloud } from "./WordCloud";
import { cn } from "@/lib/utils";

interface GratitudeThemesProps {
  entries: GratitudeEntry[];
  getCategoryStats: () => Record<GratitudeCategory, number>;
}

const CATEGORY_COLORS: Record<GratitudeCategory, string> = {
  Provision: "#f59e0b",
  Relationships: "#f43f5e",
  Health: "#22c55e",
  "Spiritual Growth": "#a855f7",
  "Answered Prayer": "#3b82f6",
  "Beauty in Creation": "#10b981",
  Other: "#6b7280",
};

export function GratitudeThemes({ entries, getCategoryStats }: GratitudeThemesProps) {
  const [activeTab, setActiveTab] = useState("pie");

  const categoryStats = useMemo(() => getCategoryStats(), [getCategoryStats]);
  
  const pieData = useMemo(() => {
    return Object.entries(categoryStats)
      .filter(([_, count]) => count > 0)
      .map(([name, value]) => ({
        name,
        value,
        color: CATEGORY_COLORS[name as GratitudeCategory],
      }))
      .sort((a, b) => b.value - a.value);
  }, [categoryStats]);

  const barData = useMemo(() => {
    return Object.entries(categoryStats)
      .map(([name, value]) => ({
        name: name.length > 12 ? name.slice(0, 10) + "..." : name,
        fullName: name,
        count: value,
        fill: CATEGORY_COLORS[name as GratitudeCategory],
      }))
      .filter((d) => d.count > 0)
      .sort((a, b) => b.count - a.count);
  }, [categoryStats]);

  // Category trends over time (last 6 months)
  const trendData = useMemo(() => {
    const now = new Date();
    const months: { name: string; [key: string]: number | string }[] = [];

    for (let i = 5; i >= 0; i--) {
      const monthStart = startOfMonth(subMonths(now, i));
      const monthEnd = startOfMonth(subMonths(now, i - 1));
      
      const monthEntries = entries.filter((e) => {
        const date = parseISO(e.date);
        return date >= monthStart && date < monthEnd;
      });

      const monthData: { name: string; [key: string]: number | string } = {
        name: format(monthStart, "MMM"),
      };

      Object.keys(CATEGORY_COLORS).forEach((cat) => {
        monthData[cat] = monthEntries.filter((e) => 
          e.categories.includes(cat as GratitudeCategory)
        ).length;
      });

      months.push(monthData);
    }

    return months;
  }, [entries]);

  // Day of week stats
  const dayOfWeekStats = useMemo(() => {
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const counts = [0, 0, 0, 0, 0, 0, 0];

    entries.forEach((entry) => {
      const day = parseISO(entry.date).getDay();
      counts[day]++;
    });

    const maxCount = Math.max(...counts);
    const mostActiveDay = counts.indexOf(maxCount);

    return { days, counts, mostActiveDay, maxCount };
  }, [entries]);

  if (entries.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        Start recording gratitudes to see your themes
      </div>
    );
  }

  return (
    <section className="parchment-bg rounded-xl p-6 card-glow border border-border/30 space-y-6">
      <h2 className="font-display text-lg font-semibold flex items-center gap-2">
        <Palette className="w-5 h-5 text-accent" />
        Gratitude Themes
      </h2>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="pie" className="gap-1.5">
            <Palette className="w-3.5 h-3.5" />
            Categories
          </TabsTrigger>
          <TabsTrigger value="words" className="gap-1.5">
            <BarChart3 className="w-3.5 h-3.5" />
            Words
          </TabsTrigger>
          <TabsTrigger value="trends" className="gap-1.5">
            <TrendingUp className="w-3.5 h-3.5" />
            Trends
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pie" className="mt-6">
          {pieData.length > 0 ? (
            <div className="space-y-4">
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
                      formatter={(value: number) => [`${value} entries`, "Count"]}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Top Categories */}
              <div className="space-y-2">
                {pieData.slice(0, 3).map((cat, idx) => (
                  <div key={cat.name} className="flex items-center gap-3">
                    <span className="text-lg font-bold text-muted-foreground w-6">
                      #{idx + 1}
                    </span>
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="flex-1">{cat.name}</span>
                    <span className="font-medium">{cat.value}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              Add categories to your entries to see breakdown
            </div>
          )}
        </TabsContent>

        <TabsContent value="words" className="mt-6">
          <WordCloud entries={entries} maxWords={25} />
        </TabsContent>

        <TabsContent value="trends" className="mt-6 space-y-6">
          {/* Category trends over time */}
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                />
                {pieData.slice(0, 4).map((cat) => (
                  <Line
                    key={cat.name}
                    type="monotone"
                    dataKey={cat.name}
                    stroke={cat.color}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Most Active Day */}
          <div className="p-4 rounded-lg bg-muted/30 border border-border/30 text-center">
            {dayOfWeekStats.maxCount > 0 ? (
              <>
                <p className="text-sm text-muted-foreground mb-1">
                  You're most grateful on
                </p>
                <p className="text-xl font-display font-bold text-accent">
                  {dayOfWeekStats.days[dayOfWeekStats.mostActiveDay]}s
                </p>
              </>
            ) : (
              <p className="text-muted-foreground">
                Add more entries to discover patterns
              </p>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </section>
  );
}
