import { useMemo } from "react";
import { GratitudeEntry } from "@/types/gratitude";
import { cn } from "@/lib/utils";
import { Flower, Sprout, Sun } from "lucide-react";

interface GratitudeGardenProps {
  entries: GratitudeEntry[];
}

const CATEGORY_COLORS: Record<string, string> = {
  provision: "text-amber-500",
  health: "text-red-400",
  relationships: "text-pink-400",
  spiritual: "text-purple-400",
  nature: "text-green-500",
  work: "text-blue-400",
  creativity: "text-orange-400",
  learning: "text-yellow-500",
  other: "text-teal-400",
};

export function GratitudeGarden({ entries }: GratitudeGardenProps) {
  // Take last 15 entries to keep the garden manageable and visually pleasing
  const recentEntries = useMemo(() => {
    return [...entries]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 15)
      .reverse(); // Grow from left to right
  }, [entries]);

  if (entries.length === 0) {
    return (
      <div className="h-64 flex flex-col items-center justify-center text-muted-foreground border border-dashed border-border/50 rounded-xl bg-muted/10">
        <Sprout className="w-12 h-12 mb-2 opacity-50" />
        <p>Plant your first gratitude seed</p>
      </div>
    );
  }

  return (
    <div className="relative h-80 w-full overflow-hidden rounded-xl border border-border/30 bg-gradient-to-b from-sky-100/30 to-green-50/30 dark:from-sky-900/10 dark:to-green-900/10 p-6">
      {/* Sun */}
      <div className="absolute top-4 right-4 animate-pulse">
        <Sun className="w-12 h-12 text-yellow-400/80" />
      </div>

      {/* Garden Floor */}
      <div className="absolute bottom-0 left-0 right-0 h-4 bg-green-800/10 dark:bg-green-900/20" />

      {/* Flowers */}
      <div className="absolute bottom-4 left-0 right-0 flex items-end justify-around px-4 h-full">
        {recentEntries.map((entry, index) => {
          // Determine color based on first category or default
          const category = entry.categories[0]?.toLowerCase() || 'other';
          const colorClass = CATEGORY_COLORS[category] || "text-pink-400";
          
          // Randomize height slightly based on content length and index
          const height = 30 + (index % 3) * 10 + Math.min(entry.content.length / 5, 40);
          const delay = index * 100;

          return (
            <div
              key={entry.id}
              className="group relative flex flex-col items-center justify-end transition-all duration-500 hover:scale-110 cursor-pointer"
              style={{ 
                height: `${height}%`,
                animationDelay: `${delay}ms`
              }}
            >
              {/* Flower Head */}
              <Flower 
                className={cn(
                  "w-8 h-8 transition-transform duration-300 animate-in zoom-in",
                  colorClass
                )} 
                strokeWidth={1.5}
              />
              
              {/* Stem */}
              <div className="w-0.5 bg-green-600/40 dark:bg-green-500/40 flex-1 rounded-full" />
              
               {/* Tooltip - improved positioning */}
               <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity bg-popover text-popover-foreground text-xs p-3 rounded-lg shadow-xl max-w-[200px] min-w-[160px] pointer-events-none z-20 border border-border">
                 <p className="font-medium mb-1.5 text-accent text-[11px]">{new Date(entry.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</p>
                 <p className="text-[11px] leading-relaxed break-words whitespace-normal">{entry.content}</p>
                 <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-popover border-r border-b border-border rotate-45" />
               </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}