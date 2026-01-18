import { useMemo, useState, useRef, useEffect } from "react";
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

interface StaffVisualizationProps {
  entries: GratitudeEntry[];
  maxMarks?: number;
  className?: string;
}

// Category color mapping using HSL values for SVG
const categoryColors: Record<GratitudeCategory, { fill: string; glow: string }> = {
  'Provision': { fill: 'hsl(43, 96%, 56%)', glow: 'hsl(43, 96%, 70%)' },
  'Relationships': { fill: 'hsl(350, 80%, 65%)', glow: 'hsl(350, 80%, 75%)' },
  'Health': { fill: 'hsl(152, 60%, 50%)', glow: 'hsl(152, 60%, 65%)' },
  'Spiritual Growth': { fill: 'hsl(270, 60%, 60%)', glow: 'hsl(270, 60%, 75%)' },
  'Answered Prayer': { fill: 'hsl(200, 80%, 55%)', glow: 'hsl(200, 80%, 70%)' },
  'Beauty in Creation': { fill: 'hsl(80, 60%, 50%)', glow: 'hsl(80, 60%, 65%)' },
  'Other': { fill: 'hsl(38, 70%, 50%)', glow: 'hsl(38, 80%, 65%)' },
};

// SVG path that traces the shepherd's staff - matching the traditional curved crook design
// The crook has a pronounced curve that loops back toward the shaft
const STAFF_PATH = `
  M 60 390
  L 60 120
  C 60 60, 60 30, 100 25
  C 140 20, 160 40, 160 80
  C 160 120, 130 140, 100 130
  C 80 124, 70 110, 75 95
`;

export function StaffVisualization({ entries, maxMarks = 100, className }: StaffVisualizationProps) {
  const [selectedEntry, setSelectedEntry] = useState<GratitudeEntry | null>(null);
  const [markerPositions, setMarkerPositions] = useState<Array<{ x: number; y: number }>>([]);
  const pathRef = useRef<SVGPathElement>(null);

  // Sort entries chronologically (oldest first)
  const sortedEntries = useMemo(() => {
    const sorted = [...entries].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
    return sorted.slice(-maxMarks);
  }, [entries, maxMarks]);

  // Calculate positions along the path
  useEffect(() => {
    if (!pathRef.current || sortedEntries.length === 0) {
      setMarkerPositions([]);
      return;
    }

    const path = pathRef.current;
    const pathLength = path.getTotalLength();
    
    // Start markers at 5% and end at 85% of path length (avoid very bottom and crook tip)
    const startPercent = 0.05;
    const endPercent = 0.85;
    const usableLength = (endPercent - startPercent) * pathLength;

    const positions = sortedEntries.map((_, index) => {
      const totalMarks = sortedEntries.length;
      // Distribute evenly, oldest at bottom (start), newest at top (end towards crook)
      const percent = totalMarks === 1 
        ? 0.5 
        : index / (totalMarks - 1);
      
      const distanceAlongPath = startPercent * pathLength + percent * usableLength;
      const point = path.getPointAtLength(distanceAlongPath);
      
      return { x: point.x, y: point.y };
    });

    setMarkerPositions(positions);
  }, [sortedEntries]);

  const remainingCount = Math.max(0, entries.length - maxMarks);
  const progressPercent = entries.length > 0 ? Math.min((entries.length / 365) * 100, 100) : 0;

  // Calculate glow intensity based on progress
  const glowIntensity = Math.min(0.3 + (progressPercent / 100) * 0.4, 0.7);

  return (
    <TooltipProvider delayDuration={200}>
      <div className={cn("relative w-full flex flex-col items-center", className)}>
        {/* SVG Staff Container */}
        <div className="relative w-[140px] h-[400px] sm:w-[160px] sm:h-[460px] md:w-[180px] md:h-[520px] lg:w-[200px] lg:h-[580px]">
          <svg 
            viewBox="0 0 180 400" 
            className="w-full h-full"
            style={{ overflow: 'visible' }}
          >
            {/* Definitions for gradients and filters */}
            <defs>
              {/* Wood grain gradient for staff */}
              <linearGradient id="staffWoodGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="hsl(25, 50%, 25%)" />
                <stop offset="30%" stopColor="hsl(30, 45%, 35%)" />
                <stop offset="50%" stopColor="hsl(32, 40%, 42%)" />
                <stop offset="70%" stopColor="hsl(30, 45%, 35%)" />
                <stop offset="100%" stopColor="hsl(25, 50%, 25%)" />
              </linearGradient>
              
              {/* Wood highlight */}
              <linearGradient id="staffHighlight" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="transparent" />
                <stop offset="40%" stopColor="hsla(35, 40%, 60%, 0.3)" />
                <stop offset="60%" stopColor="hsla(35, 40%, 60%, 0.3)" />
                <stop offset="100%" stopColor="transparent" />
              </linearGradient>

              {/* Progress glow effect */}
              <linearGradient id="progressGlow" x1="0%" y1="100%" x2="0%" y2="0%">
                <stop offset="0%" stopColor="hsla(38, 80%, 60%, 0)" />
                <stop offset={`${Math.max(0, progressPercent - 10)}%`} stopColor="hsla(38, 80%, 60%, 0)" />
                <stop offset={`${progressPercent}%`} stopColor={`hsla(38, 80%, 60%, ${glowIntensity})`} />
                <stop offset="100%" stopColor="hsla(38, 80%, 60%, 0.1)" />
              </linearGradient>

              {/* Drop shadow for depth */}
              <filter id="staffShadow" x="-20%" y="-5%" width="140%" height="110%">
                <feDropShadow dx="3" dy="3" stdDeviation="4" floodColor="hsla(25, 30%, 15%, 0.4)" />
              </filter>

              {/* Glow filter for markers */}
              <filter id="markerGlow" x="-100%" y="-100%" width="300%" height="300%">
                <feGaussianBlur stdDeviation="2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>

              {/* Newest marker intense glow */}
              <filter id="newestGlow" x="-200%" y="-200%" width="500%" height="500%">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>

              {/* Carved/inset effect for markers */}
              <filter id="carvedEffect" x="-20%" y="-20%" width="140%" height="140%">
                <feOffset dx="0" dy="1" in="SourceAlpha" result="offset" />
                <feGaussianBlur in="offset" stdDeviation="0.5" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
            </defs>

            {/* Staff shaft - main body */}
            <path
              d={STAFF_PATH}
              fill="none"
              stroke="url(#staffWoodGradient)"
              strokeWidth="18"
              strokeLinecap="round"
              strokeLinejoin="round"
              filter="url(#staffShadow)"
            />

            {/* Staff highlight overlay */}
            <path
              d={STAFF_PATH}
              fill="none"
              stroke="url(#staffHighlight)"
              strokeWidth="16"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Progress glow overlay - travels up as entries increase */}
            <path
              d={STAFF_PATH}
              fill="none"
              stroke="url(#progressGlow)"
              strokeWidth="22"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="transition-all duration-1000"
              style={{ opacity: entries.length > 0 ? 1 : 0 }}
            />

            {/* Hidden path for calculating positions */}
            <path
              ref={pathRef}
              d={STAFF_PATH}
              fill="none"
              stroke="transparent"
              strokeWidth="1"
            />

            {/* Markers placed on the path */}
            {markerPositions.map((pos, index) => {
              const entry = sortedEntries[index];
              if (!entry) return null;
              
              const isNewest = index === sortedEntries.length - 1;
              const primaryCategory = entry.categories?.[0] || 'Other';
              const colors = categoryColors[primaryCategory as GratitudeCategory] || categoryColors['Other'];
              const markerSize = isNewest ? 7 : 5;

              return (
                <Tooltip key={entry.id}>
                  <TooltipTrigger asChild>
                    <g
                      className="cursor-pointer transition-transform duration-200 hover:scale-150"
                      style={{ 
                        transformOrigin: `${pos.x}px ${pos.y}px`,
                        animation: `markAppearSvg 0.5s ease-out ${index * 0.03}s both`
                      }}
                      onClick={() => setSelectedEntry(entry)}
                    >
                      {/* Outer glow ring for newest */}
                      {isNewest && (
                        <circle
                          cx={pos.x}
                          cy={pos.y}
                          r={markerSize + 4}
                          fill="none"
                          stroke={colors.glow}
                          strokeWidth="2"
                          className="animate-glow-pulse"
                          style={{ opacity: 0.6 }}
                        />
                      )}
                      
                      {/* Carved inset shadow */}
                      <circle
                        cx={pos.x}
                        cy={pos.y + 1}
                        r={markerSize}
                        fill="hsla(25, 50%, 15%, 0.5)"
                      />
                      
                      {/* Main marker - looks like a carved bead/gem */}
                      <circle
                        cx={pos.x}
                        cy={pos.y}
                        r={markerSize}
                        fill={colors.fill}
                        filter={isNewest ? "url(#newestGlow)" : "url(#markerGlow)"}
                        style={{
                          mixBlendMode: 'normal',
                        }}
                      />
                      
                      {/* Highlight on marker for 3D effect */}
                      <circle
                        cx={pos.x - markerSize * 0.3}
                        cy={pos.y - markerSize * 0.3}
                        r={markerSize * 0.4}
                        fill="hsla(0, 0%, 100%, 0.4)"
                      />
                    </g>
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
          </svg>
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
