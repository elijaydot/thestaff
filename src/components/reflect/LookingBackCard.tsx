import { useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import { Heart, Shuffle, Quote } from "lucide-react";
import { GratitudeEntry } from "@/types/gratitude";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface LookingBackCardProps {
  entries: GratitudeEntry[];
}

export function LookingBackCard({ entries }: LookingBackCardProps) {
  const [randomEntryIndex, setRandomEntryIndex] = useState(() => 
    Math.floor(Math.random() * Math.max(1, entries.length))
  );
  const [isShuffling, setIsShuffling] = useState(false);

  const randomEntry = useMemo(() => {
    if (entries.length === 0) return null;
    return entries[randomEntryIndex % entries.length];
  }, [entries, randomEntryIndex]);

  const shuffleRandom = () => {
    setIsShuffling(true);
    setTimeout(() => {
      setRandomEntryIndex((prev) => {
        const newIndex = (prev + 1 + Math.floor(Math.random() * Math.max(1, entries.length - 1))) % entries.length;
        return newIndex;
      });
      setIsShuffling(false);
    }, 300);
  };

  if (!randomEntry) return null;

  const daysAgo = Math.floor(
    (Date.now() - parseISO(randomEntry.date).getTime()) / (1000 * 60 * 60 * 24)
  );

  return (
    <section className="parchment-bg rounded-xl p-6 card-glow border border-border/30">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display text-lg font-semibold flex items-center gap-2">
          <Heart className="w-5 h-5 text-accent" />
          Looking Back
        </h2>
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={shuffleRandom}
          disabled={isShuffling}
          className={cn(isShuffling && "animate-pulse")}
        >
          <Shuffle className={cn("w-4 h-4 mr-1", isShuffling && "animate-spin")} />
          Shuffle
        </Button>
      </div>

      <div className={cn(
        "p-5 rounded-lg bg-muted/30 border border-border/30 transition-opacity duration-300",
        isShuffling && "opacity-50"
      )}>
        <div className="flex items-start gap-3">
          <Quote className="w-6 h-6 text-accent/40 flex-shrink-0 mt-1" />
          <div className="flex-1">
            <p className="text-sm text-muted-foreground mb-2">
              {format(parseISO(randomEntry.date), "EEEE, MMMM d, yyyy")}
              {daysAgo > 0 && (
                <span className="ml-2 text-accent/70">
                  ({daysAgo} {daysAgo === 1 ? "day" : "days"} ago)
                </span>
              )}
            </p>
            <p className="text-foreground leading-relaxed text-lg italic">
              "{randomEntry.content}"
            </p>
            {randomEntry.scripture && (
              <p className="text-sm text-accent mt-3">
                📖 {randomEntry.scripture.reference}
              </p>
            )}
            {randomEntry.categories.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {randomEntry.categories.map((cat) => (
                  <span
                    key={cat}
                    className="text-xs px-2 py-1 rounded-full bg-accent/10 text-accent"
                  >
                    {cat}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
