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
const STAFF_PATH = `
  M 100 760
  L 100 300

  C 100 260, 100 240, 110 220
  C 120 200, 140 190, 160 200
  C 175 208, 185 225, 185 245
  C 185 270, 170 290, 150 300
  C 130 310, 110 305, 100 290

  C 92 278, 90 265, 92 250
  C 95 230, 98 220, 100 210

  C 102 200, 104 195, 106 190
  C 110 180, 115 175, 120 170
  C 130 160, 145 155, 160 158
  C 180 162, 195 175, 202 195
  C 210 220, 200 245, 180 265
  C 165 280, 145 288, 125 285
  C 115 283, 108 278, 102 270

  C 98 265, 96 260, 95 255
  C 94 250, 94 245, 95 240

  C 96 235, 98 230, 100 225

  C 102 220, 104 215, 106 210
  C 108 205, 109 200, 110 195

  C 112 185, 112 175, 110 165
  C 108 155, 104 148, 98 142
  C 92 136, 84 132, 75 130
  C 60 127, 45 130, 33 140
  C 20 150, 12 165, 10 182
  C 8 200, 12 218, 22 233
  C 35 252, 55 265, 78 268
  C 92 270, 105 268, 116 262
  C 126 257, 134 249, 140 240

  C 145 232, 148 225, 150 218
  C 152 210, 153 202, 152 195

  C 150 180, 145 170, 135 162
  C 125 154, 112 150, 100 150

  C 90 150, 80 152, 72 156
  C 64 160, 58 166, 54 173
  C 50 180, 48 188, 48 196
  C 48 205, 50 213, 55 220
  C 60 228, 68 234, 78 238
  C 88 242, 100 243, 112 240
  C 124 237, 135 230, 143 220
  C 152 210, 158 197, 160 182
  C 162 168, 160 155, 154 144
  C 148 133, 138 125, 126 120
  C 114 115, 100 114, 86 116
  C 72 118, 60 124, 50 133
  C 40 142, 33 154, 30 168
  C 27 182, 28 197, 34 210
  C 40 223, 50 234, 63 242
  C 76 250, 92 254, 108 252
  C 124 250, 138 243, 150 232
  C 162 221, 171 206, 175 190
  C 179 174, 178 158, 172 144
  C 166 130, 155 118, 140 110
  C 125 102, 108 98, 90 100
  C 72 102, 56 110, 43 122
  C 30 134, 21 150, 18 168
  C 15 186, 18 205, 27 222
  C 36 239, 50 253, 68 262
  C 86 271, 108 274, 128 270
  C 148 266, 166 255, 180 240
  C 194 225, 203 206, 206 186
  C 209 166, 206 146, 198 128
  C 190 110, 176 95, 158 85
  C 140 75, 120 70, 100 72

  L 100 60
  L 100 40
  L 100 20
  L 100 0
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
