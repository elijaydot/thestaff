import { useMemo, useState } from "react";
import { format } from "date-fns";
import staffImage from "@/assets/staff-logo.png";
import { GratitudeEntry, GratitudeCategory } from "@/types/gratitude";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { BookOpen, Calendar, Tag } from "lucide-react";

interface StaffVisualizationProps {
  entries: GratitudeEntry[];
  maxMarks?: number;
  className?: string;
}

// Category color mapping using semantic tokens
const categoryColors: Record<GratitudeCategory, string> = {
  'Provision': 'bg-amber-500',
  'Relationships': 'bg-rose-400',
  'Health': 'bg-emerald-400',
  'Spiritual Growth': 'bg-violet-400',
  'Answered Prayer': 'bg-sky-400',
  'Beauty in Creation': 'bg-lime-400',
  'Other': 'bg-accent',
};

export function StaffVisualization({ entries, maxMarks = 100, className }: StaffVisualizationProps) {
  const [selectedEntry, setSelectedEntry] = useState<GratitudeEntry | null>(null);
  
  // Sort entries chronologically (oldest first) and generate positions
  // Bottom = oldest, Top = newest
  const markPositions = useMemo(() => {
    const sortedEntries = [...entries].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
    const displayEntries = sortedEntries.slice(-maxMarks); // Take the most recent maxMarks
    
    // Staff shaft runs from ~85% (bottom) to ~18% (top) of height (avoiding the crook)
    const shaftBottomPercent = 85;
    const shaftTopPercent = 22;
    const shaftRange = shaftBottomPercent - shaftTopPercent;
    
    return displayEntries.map((entry, index) => {
      // Distribute marks evenly along the shaft (bottom to top = oldest to newest)
      const totalMarks = displayEntries.length;
      const position = totalMarks === 1 
        ? shaftBottomPercent - (shaftRange / 2) // Center single mark
        : shaftBottomPercent - (index / (totalMarks - 1)) * shaftRange;
      
      // Alternate slight left/right offset for visual interest
      const horizontalOffset = (index % 3 === 0 ? -6 : index % 3 === 1 ? 0 : 6);
      
      // Determine if this is the most recent entry
      const isNewest = index === displayEntries.length - 1;
      
      // Get primary category color
      const primaryCategory = entry.categories?.[0] || 'Other';
      const markerColor = categoryColors[primaryCategory as GratitudeCategory] || categoryColors['Other'];
      
      return {
        entry,
        top: `${position}%`,
        left: `calc(50% + ${horizontalOffset}px)`,
        isNewest,
        markerColor,
        index,
      };
    });
  }, [entries, maxMarks]);

  const remainingCount = Math.max(0, entries.length - maxMarks);
  const progressPercent = entries.length > 0 ? Math.min((entries.length / 365) * 100, 100) : 0;

  return (
    <TooltipProvider delayDuration={200}>
      <div className={cn("relative w-full flex flex-col items-center", className)}>
        {/* Staff Container - Responsive */}
        <div 
          className="relative w-[120px] h-[350px] sm:w-[140px] sm:h-[420px] md:w-[160px] md:h-[480px] lg:w-[180px] lg:h-[540px]"
        >
          {/* Staff Image */}
          <img 
            src={staffImage} 
            alt="Shepherd's Staff" 
            className="absolute inset-0 w-full h-full object-contain drop-shadow-lg pointer-events-none select-none"
          />
          
          {/* Markers on the staff */}
          {markPositions.map(({ entry, top, left, isNewest, markerColor, index }) => (
            <Tooltip key={entry.id}>
              <TooltipTrigger asChild>
                <button
                  onClick={() => setSelectedEntry(entry)}
                  className={cn(
                    "absolute w-3 h-3 sm:w-3.5 sm:h-3.5 md:w-4 md:h-4 rounded-full",
                    "transform -translate-x-1/2 -translate-y-1/2",
                    "cursor-pointer transition-all duration-300 ease-out",
                    "hover:scale-150 hover:z-20",
                    "focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2",
                    "animate-mark-appear",
                    markerColor,
                    isNewest 
                      ? "ring-2 ring-gold-glow shadow-[0_0_12px_hsl(var(--gold-glow))] animate-glow-pulse z-10" 
                      : "shadow-md hover:shadow-lg"
                  )}
                  style={{ 
                    top, 
                    left,
                    animationDelay: `${index * 0.03}s`,
                  }}
                  aria-label={`View entry from ${format(new Date(entry.date), 'MMM d, yyyy')}`}
                />
              </TooltipTrigger>
              <TooltipContent 
                side="right" 
                className="max-w-[200px] sm:max-w-[250px] p-3 bg-card/95 backdrop-blur-sm"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Calendar className="w-3 h-3" />
                    <span>{format(new Date(entry.date), 'MMMM d, yyyy')}</span>
                  </div>
                  <p className="text-sm font-medium line-clamp-3">
                    {entry.content}
                  </p>
                  {entry.categories && entry.categories.length > 0 && (
                    <div className="flex items-center gap-1 flex-wrap pt-1">
                      <Tag className="w-3 h-3 text-muted-foreground" />
                      {entry.categories.slice(0, 2).map((cat) => (
                        <span 
                          key={cat} 
                          className="text-xs px-1.5 py-0.5 rounded bg-muted text-muted-foreground"
                        >
                          {cat}
                        </span>
                      ))}
                    </div>
                  )}
                  <p className="text-xs text-muted-foreground italic pt-1">
                    Click to view full entry
                  </p>
                </div>
              </TooltipContent>
            </Tooltip>
          ))}
        </div>
        
        {/* Count Display */}
        <div className="text-center mt-6 space-y-2">
          <p className="text-4xl sm:text-5xl font-display font-bold gold-text">{entries.length}</p>
          <p className="text-sm text-muted-foreground">
            {entries.length === 1 ? 'mark' : 'marks'} on your staff
          </p>
          
          {/* Progress indicator */}
          {entries.length > 0 && (
            <div className="flex flex-col items-center gap-1 pt-2">
              <div className="w-32 h-1.5 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-accent to-gold-glow transition-all duration-500"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                {Math.round(progressPercent)}% to yearly goal (365)
              </p>
            </div>
          )}
          
          {remainingCount > 0 && (
            <p className="text-xs text-muted-foreground">
              (showing {maxMarks} of {entries.length})
            </p>
          )}
        </div>
        
        {/* Entry Detail Dialog */}
        <Dialog open={!!selectedEntry} onOpenChange={(open) => !open && setSelectedEntry(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-accent" />
                Gratitude Entry
              </DialogTitle>
            </DialogHeader>
            
            {selectedEntry && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Calendar className="w-4 h-4" />
                  <span>{format(new Date(selectedEntry.date), 'EEEE, MMMM d, yyyy')}</span>
                </div>
                
                <p className="text-foreground leading-relaxed">
                  {selectedEntry.content}
                </p>
                
                {selectedEntry.categories && selectedEntry.categories.length > 0 && (
                  <div className="flex items-center gap-2 flex-wrap">
                    <Tag className="w-4 h-4 text-muted-foreground" />
                    {selectedEntry.categories.map((cat) => (
                      <span 
                        key={cat} 
                        className="text-xs px-2 py-1 rounded-full bg-accent/10 text-accent border border-accent/20"
                      >
                        {cat}
                      </span>
                    ))}
                  </div>
                )}
                
                {selectedEntry.scripture && (
                  <blockquote className="border-l-2 border-accent pl-3 italic text-muted-foreground">
                    {selectedEntry.scripture.reference}
                  </blockquote>
                )}
                
                {selectedEntry.isPrayerRequest && (
                  <div className={cn(
                    "flex items-center gap-2 text-sm px-3 py-2 rounded-lg",
                    selectedEntry.isAnswered 
                      ? "bg-emerald-500/10 text-emerald-600" 
                      : "bg-amber-500/10 text-amber-600"
                  )}>
                    {selectedEntry.isAnswered ? '✓ Answered Prayer' : '🙏 Prayer Request'}
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  );
}
