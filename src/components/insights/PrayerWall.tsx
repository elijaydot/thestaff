import { useMemo } from "react";
import { GratitudeEntry } from "@/types/gratitude";
import { cn } from "@/lib/utils";
import { Scroll, CheckCircle2 } from "lucide-react";

interface PrayerWallProps {
  entries: GratitudeEntry[];
}

export function PrayerWall({ entries }: PrayerWallProps) {
  const prayerEntries = useMemo(() => {
    return entries
      .filter(e => e.isPrayerRequest)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 12); // Show recent 12
  }, [entries]);

  if (prayerEntries.length === 0) {
    return (
      <div className="h-64 flex flex-col items-center justify-center text-muted-foreground border border-dashed border-border/50 rounded-xl bg-muted/10">
        <Scroll className="w-12 h-12 mb-2 opacity-50" />
        <p>Add a prayer request to build your wall</p>
      </div>
    );
  }

  return (
    <div className="relative min-h-[320px] w-full rounded-xl border border-border/30 bg-gradient-to-b from-stone-50/50 to-stone-100/50 dark:from-stone-900/20 dark:to-stone-950/20 p-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
        {prayerEntries.map((entry, index) => {
          const isAnswered = entry.isAnswered;
          const delay = index * 100;

          return (
            <div
              key={entry.id}
              className={cn(
                "group relative aspect-[4/3] p-3 rounded-lg border shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md cursor-default animate-in fade-in slide-in-from-bottom-4",
                isAnswered 
                  ? "bg-amber-50 border-amber-200/60 dark:bg-amber-950/30 dark:border-amber-800/50" 
                  : "bg-white border-stone-200 dark:bg-stone-900 dark:border-stone-800"
              )}
              style={{ animationDelay: `${delay}ms`, animationFillMode: 'both' }}
            >
              {/* Pin visual at top */}
              <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-stone-300 dark:bg-stone-600 shadow-sm z-10" />

              <div className="h-full flex flex-col items-center justify-center text-center gap-2">
                {isAnswered ? (
                  <CheckCircle2 className="w-6 h-6 text-amber-500" />
                ) : (
                  <Scroll className="w-6 h-6 text-stone-400" />
                )}
                <p className="text-[10px] text-muted-foreground line-clamp-3 italic leading-relaxed">
                  "{entry.content}"
                </p>
              </div>

              {/* Hover Tooltip */}
              <div className="absolute inset-0 bg-popover text-popover-foreground p-3 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-center border border-border shadow-xl z-20 pointer-events-none">
                <span className={cn("text-[10px] font-bold uppercase tracking-wider mb-1", isAnswered ? "text-amber-500" : "text-stone-500")}>
                  {isAnswered ? "Answered" : "Request"}
                </span>
                <p className="text-xs line-clamp-4">{entry.content}</p>
                <span className="text-[9px] text-muted-foreground mt-2">
                  {new Date(entry.date).toLocaleDateString()}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}