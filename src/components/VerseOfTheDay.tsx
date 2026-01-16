import { useMemo } from "react";
import { BookOpen } from "lucide-react";
import { getVerseOfTheDay } from "@/data/verses";
import { cn } from "@/lib/utils";

interface VerseOfTheDayProps {
  className?: string;
}

export function VerseOfTheDay({ className }: VerseOfTheDayProps) {
  const verse = useMemo(() => getVerseOfTheDay(), []);

  return (
    <div className={cn("parchment-bg rounded-xl p-6 card-glow border border-border/30", className)}>
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-full bg-accent/10">
          <BookOpen className="w-5 h-5 text-accent" />
        </div>
        <div className="flex-1">
          <p className="text-sm font-medium text-muted-foreground mb-2">Verse of the Day</p>
          <blockquote className="space-y-2">
            <p className="text-base md:text-lg leading-relaxed italic text-foreground/90">
              "{verse.text}"
            </p>
            <cite className="text-sm text-accent font-medium block">
              — {verse.reference}
            </cite>
          </blockquote>
        </div>
      </div>
    </div>
  );
}
