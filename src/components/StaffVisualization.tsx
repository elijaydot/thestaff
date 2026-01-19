import { useMemo, useState } from "react";
import { format } from "date-fns";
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
import staffSvg from "@/assets/the-staff.svg";

interface StaffVisualizationProps {
  entries: GratitudeEntry[];
  maxMarks?: number;
  className?: string;
}

// Category color mapping using HSL values
const categoryColors: Record<GratitudeCategory, { fill: string; glow: string }> = {
  'Provision': { fill: 'hsl(43, 96%, 56%)', glow: 'hsl(43, 96%, 70%)' },
  'Relationships': { fill: 'hsl(350, 80%, 65%)', glow: 'hsl(350, 80%, 75%)' },
  'Health': { fill: 'hsl(152, 60%, 50%)', glow: 'hsl(152, 60%, 65%)' },
  'Spiritual Growth': { fill: 'hsl(270, 60%, 60%)', glow: 'hsl(270, 60%, 75%)' },
  'Answered Prayer': { fill: 'hsl(200, 80%, 55%)', glow: 'hsl(200, 80%, 70%)' },
  'Beauty in Creation': { fill: 'hsl(80, 60%, 50%)', glow: 'hsl(80, 60%, 65%)' },
  'Other': { fill: 'hsl(38, 70%, 50%)', glow: 'hsl(38, 80%, 65%)' },
};

export function StaffVisualization({ entries, maxMarks = 100, className }: StaffVisualizationProps) {
  const [selectedEntry, setSelectedEntry] = useState<GratitudeEntry | null>(null);

  // Sort entries chronologically (oldest first)
  const sortedEntries = useMemo(() => {
    const sorted = [...entries].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
    return sorted.slice(-maxMarks);
  }, [entries, maxMarks]);

  // Calculate marker positions along the staff shaft (vertical line on the left side of the staff)
  // The staff SVG has its shaft at approximately x=304 and runs from y=1000 (bottom) to about y=100 (top near crook)
  const markerPositions = useMemo(() => {
    if (sortedEntries.length === 0) return [];
    
    // Staff shaft runs from bottom (y ~950) to near the crook (y ~200)
    const startY = 92; // Start from bottom (percentage)
    const endY = 25; // End near the crook (percentage)
    const xPosition = 46; // Approximate x position of staff shaft (percentage)
    
    return sortedEntries.map((_, index) => {
      const totalMarks = sortedEntries.length;
      const percent = totalMarks === 1 ? 0.5 : index / (totalMarks - 1);
      const y = startY - percent * (startY - endY);
      
      return { x: xPosition, y };
    });
  }, [sortedEntries]);

  const remainingCount = Math.max(0, entries.length - maxMarks);
  const progressPercent = entries.length > 0 ? Math.min((entries.length / 365) * 100, 100) : 0;

  return (
    <TooltipProvider delayDuration={200}>
      <div className={cn("relative w-full flex flex-col items-center", className)}>
        {/* Staff Container */}
        <div className="relative w-[200px] h-[500px] sm:w-[240px] sm:h-[600px] md:w-[280px] md:h-[700px]">
          {/* SVG Staff Image */}
          <img 
            src={staffSvg} 
            alt="Shepherd's Staff" 
            className="w-full h-full object-contain"
            style={{ 
              filter: 'drop-shadow(3px 3px 4px rgba(0,0,0,0.3))'
            }}
          />
          
          {/* Markers overlaid on the staff */}
          {markerPositions.map((pos, index) => {
            const entry = sortedEntries[index];
            if (!entry) return null;
            
            const isNewest = index === sortedEntries.length - 1;
            const primaryCategory = entry.categories?.[0] || 'Other';
            const colors = categoryColors[primaryCategory as GratitudeCategory] || categoryColors['Other'];
            const markerSize = isNewest ? 14 : 10;

            return (
              <Tooltip key={entry.id}>
                <TooltipTrigger asChild>
                  <div
                    className="absolute cursor-pointer transition-transform duration-200 hover:scale-150"
                    style={{ 
                      left: `${pos.x}%`,
                      top: `${pos.y}%`,
                      transform: 'translate(-50%, -50%)',
                      animation: `markAppear 0.5s ease-out ${index * 0.03}s both`
                    }}
                    onClick={() => setSelectedEntry(entry)}
                  >
                    {/* Outer glow ring for newest */}
                    {isNewest && (
                      <div
                        className="absolute inset-0 rounded-full animate-glow-pulse"
                        style={{ 
                          width: markerSize + 8,
                          height: markerSize + 8,
                          marginLeft: -4,
                          marginTop: -4,
                          border: `2px solid ${colors.glow}`,
                          opacity: 0.6 
                        }}
                      />
                    )}
                    
                    {/* Main marker */}
                    <div
                      className="rounded-full"
                      style={{
                        width: markerSize,
                        height: markerSize,
                        backgroundColor: colors.fill,
                        boxShadow: isNewest 
                          ? `0 0 12px 4px ${colors.glow}, 0 0 4px 2px ${colors.fill}`
                          : `0 0 6px 2px ${colors.glow}`,
                      }}
                    >
                      {/* Highlight for 3D effect */}
                      <div 
                        className="absolute rounded-full bg-white/40"
                        style={{
                          width: markerSize * 0.4,
                          height: markerSize * 0.4,
                          top: markerSize * 0.15,
                          left: markerSize * 0.15,
                        }}
                      />
                    </div>
                  </div>
                </TooltipTrigger>
                <TooltipContent 
                  side="right" 
                  className="max-w-[200px] sm:max-w-[250px] p-3 bg-card/95 backdrop-blur-sm border-border"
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
            );
          })}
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

        {/* Category Legend */}
        <div className="mt-4 flex flex-wrap justify-center gap-2 max-w-xs">
          {Object.entries(categoryColors).slice(0, 6).map(([category, colors]) => (
            <div key={category} className="flex items-center gap-1">
              <span 
                className="w-2.5 h-2.5 rounded-full" 
                style={{ backgroundColor: colors.fill }}
              />
              <span className="text-xs text-muted-foreground">{category}</span>
            </div>
          ))}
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
