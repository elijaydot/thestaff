import { useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import { Sparkles, ChevronLeft, ChevronRight } from "lucide-react";
import { GratitudeEntry } from "@/types/gratitude";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface OnThisDayCardProps {
  entries: GratitudeEntry[];
}

export function OnThisDayCard({ entries }: OnThisDayCardProps) {
  const [currentIndex, setCurrentIndex] = useState(0);

  const onThisDayEntries = useMemo(() => {
    const today = new Date();
    return entries.filter(entry => {
      const entryDate = parseISO(entry.date);
      return (
        entryDate.getMonth() === today.getMonth() &&
        entryDate.getDate() === today.getDate() &&
        entryDate.getFullYear() !== today.getFullYear()
      );
    }).sort((a, b) => parseISO(b.date).getTime() - parseISO(a.date).getTime());
  }, [entries]);

  if (onThisDayEntries.length === 0) return null;

  const currentEntry = onThisDayEntries[currentIndex];
  const yearsAgo = new Date().getFullYear() - parseISO(currentEntry.date).getFullYear();

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : onThisDayEntries.length - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev < onThisDayEntries.length - 1 ? prev + 1 : 0));
  };

  return (
    <section className="parchment-bg rounded-xl p-6 card-glow border border-border/30 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-accent/5 to-transparent pointer-events-none" />
      
      <div className="relative">
        <h2 className="font-display text-lg font-semibold mb-4 flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-accent" />
          On This Day
          <span className="text-sm font-normal text-muted-foreground ml-2">
            {yearsAgo} {yearsAgo === 1 ? "year" : "years"} ago
          </span>
        </h2>

        <div className="p-5 rounded-lg bg-accent/10 border border-accent/20 min-h-[120px]">
          <p className="text-sm text-accent font-medium mb-3">
            {format(parseISO(currentEntry.date), "EEEE, MMMM d, yyyy")}
          </p>
          <p className="text-foreground leading-relaxed text-lg">
            "{currentEntry.content}"
          </p>
          {currentEntry.scripture && (
            <p className="text-sm text-accent mt-3 italic">
              📖 {currentEntry.scripture.reference}
            </p>
          )}
          {currentEntry.photo && (
            <img
              src={currentEntry.photo}
              alt="Memory"
              className="mt-3 w-24 h-24 object-cover rounded-lg border border-accent/30"
            />
          )}
        </div>

        {onThisDayEntries.length > 1 && (
          <div className="flex items-center justify-between mt-4">
            <Button variant="ghost" size="sm" onClick={handlePrev}>
              <ChevronLeft className="w-4 h-4 mr-1" />
              Previous
            </Button>
            <span className="text-sm text-muted-foreground">
              {currentIndex + 1} of {onThisDayEntries.length}
            </span>
            <Button variant="ghost" size="sm" onClick={handleNext}>
              Next
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
