import { useMemo, useState } from "react";
import { GratitudeEntry } from "@/types/gratitude";
import { cn } from "@/lib/utils";
import { Flower, Sprout, Sun } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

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
  const [selectedEntry, setSelectedEntry] = useState<GratitudeEntry | null>(null);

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
    <>
    <div className="relative h-80 w-full overflow-visible rounded-xl border border-border/30 bg-gradient-to-b from-sky-100/30 to-green-50/30 dark:from-sky-900/10 dark:to-green-900/10 p-6">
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
              className="relative flex flex-col items-center justify-end transition-all duration-500 hover:scale-110 cursor-pointer"
              style={{ 
                height: `${height}%`,
                animationDelay: `${delay}ms`
              }}
              onClick={() => setSelectedEntry(entry)}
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
            </div>
          );
        })}
      </div>
    </div>

    {/* Entry Detail Dialog */}
    <Dialog open={!!selectedEntry} onOpenChange={(open) => !open && setSelectedEntry(null)}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-accent font-display">
            {selectedEntry && new Date(selectedEntry.date).toLocaleDateString('en-US', { 
              weekday: 'long', 
              month: 'long', 
              day: 'numeric',
              year: 'numeric'
            })}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <p className="text-sm leading-relaxed">{selectedEntry?.content}</p>
          {selectedEntry?.categories && selectedEntry.categories.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {selectedEntry.categories.map((cat) => (
                <span 
                  key={cat} 
                  className="text-xs px-2 py-0.5 rounded-full bg-accent/10 text-accent"
                >
                  {cat}
                </span>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
    </>
  );
}