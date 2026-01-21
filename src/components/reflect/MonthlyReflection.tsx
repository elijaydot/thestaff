import { useState, useMemo } from "react";
import { format, startOfMonth, endOfMonth, parseISO, isLastDayOfMonth, subDays } from "date-fns";
import { BookOpen, MessageSquare, Sparkles, Save, ChevronDown, ChevronUp } from "lucide-react";
import { GratitudeEntry, GratitudeCategory } from "@/types/gratitude";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface MonthlyReflectionProps {
  entries: GratitudeEntry[];
  onSaveReflection?: (content: string) => void;
}

const REFLECTION_PROMPTS = [
  "What theme of gratitude emerged this month?",
  "How did you see God's provision?",
  "What surprised you about your gratitudes?",
  "What moment brought you the most joy?",
  "How has gratitude shaped your perspective?",
];

export function MonthlyReflection({ entries, onSaveReflection }: MonthlyReflectionProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [reflectionText, setReflectionText] = useState("");
  const [currentPromptIndex, setCurrentPromptIndex] = useState(0);

  const now = new Date();
  const isEndOfMonth = isLastDayOfMonth(now) || now.getDate() >= 25;

  const monthStats = useMemo(() => {
    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);
    
    const monthEntries = entries.filter((e) => {
      const date = parseISO(e.date);
      return date >= monthStart && date <= monthEnd;
    });

    // Find most common category
    const categoryCounts: Record<string, number> = {};
    monthEntries.forEach((entry) => {
      entry.categories.forEach((cat) => {
        categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
      });
    });

    const topCategory = Object.entries(categoryCounts)
      .sort(([, a], [, b]) => b - a)[0]?.[0] as GratitudeCategory | undefined;

    // Find most active day
    const dayCounts = [0, 0, 0, 0, 0, 0, 0];
    monthEntries.forEach((entry) => {
      const day = parseISO(entry.date).getDay();
      dayCounts[day]++;
    });
    const mostActiveDay = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][
      dayCounts.indexOf(Math.max(...dayCounts))
    ];

    return {
      totalEntries: monthEntries.length,
      topCategory,
      mostActiveDay,
      prayerRequests: monthEntries.filter((e) => e.isPrayerRequest).length,
      answeredPrayers: monthEntries.filter((e) => e.isPrayerRequest && e.isAnswered).length,
    };
  }, [entries, now]);

  const handleNextPrompt = () => {
    setCurrentPromptIndex((prev) => (prev + 1) % REFLECTION_PROMPTS.length);
  };

  const handleSave = () => {
    if (reflectionText.trim() && onSaveReflection) {
      onSaveReflection(reflectionText);
      setReflectionText("");
    }
  };

  if (!isEndOfMonth && entries.length < 10) return null;

  return (
    <section className="parchment-bg rounded-xl border border-border/30 overflow-hidden">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full p-6 flex items-center justify-between hover:bg-muted/20 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center">
            <BookOpen className="w-5 h-5 text-accent" />
          </div>
          <div className="text-left">
            <h2 className="font-display text-lg font-semibold">
              {format(now, "MMMM")} Reflection
            </h2>
            <p className="text-sm text-muted-foreground">
              {monthStats.totalEntries} gratitudes this month
            </p>
          </div>
        </div>
        {isExpanded ? (
          <ChevronUp className="w-5 h-5 text-muted-foreground" />
        ) : (
          <ChevronDown className="w-5 h-5 text-muted-foreground" />
        )}
      </button>

      {isExpanded && (
        <div className="px-6 pb-6 space-y-6 border-t border-border/30 pt-4">
          {/* Month Summary */}
          <div className="grid grid-cols-2 gap-4">
            {monthStats.topCategory && (
              <div className="p-4 rounded-lg bg-muted/30 border border-border/30">
                <p className="text-sm text-muted-foreground mb-1">Top Theme</p>
                <p className="font-medium text-accent">{monthStats.topCategory}</p>
              </div>
            )}
            <div className="p-4 rounded-lg bg-muted/30 border border-border/30">
              <p className="text-sm text-muted-foreground mb-1">Most Active</p>
              <p className="font-medium">{monthStats.mostActiveDay}s</p>
            </div>
            {monthStats.prayerRequests > 0 && (
              <div className="p-4 rounded-lg bg-muted/30 border border-border/30 col-span-2">
                <p className="text-sm text-muted-foreground mb-1">Prayers</p>
                <p className="font-medium">
                  {monthStats.answeredPrayers} of {monthStats.prayerRequests} answered
                </p>
              </div>
            )}
          </div>

          {/* Guided Reflection */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-medium flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-accent" />
                Guided Reflection
              </h3>
              <Button variant="ghost" size="sm" onClick={handleNextPrompt}>
                <Sparkles className="w-3 h-3 mr-1" />
                New Prompt
              </Button>
            </div>

            <div className="p-4 rounded-lg bg-accent/10 border border-accent/20">
              <p className="text-accent font-medium italic">
                "{REFLECTION_PROMPTS[currentPromptIndex]}"
              </p>
            </div>

            <Textarea
              placeholder="Write your reflection..."
              value={reflectionText}
              onChange={(e) => setReflectionText(e.target.value)}
              className="min-h-[120px] resize-none"
            />

            {onSaveReflection && (
              <Button
                onClick={handleSave}
                disabled={!reflectionText.trim()}
                className="w-full gap-2"
              >
                <Save className="w-4 h-4" />
                Save as Gratitude Entry
              </Button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
