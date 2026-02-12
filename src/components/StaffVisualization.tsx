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

// Category color mapping using more vibrant, saturated HSL values for better visibility
const categoryColors: Record<GratitudeCategory, { fill: string; glow: string }> = {
  'Provision': { fill: 'hsl(43, 100%, 50%)', glow: 'hsl(43, 100%, 65%)' },          // Bright gold/amber
  'Healing': { fill: 'hsl(145, 80%, 45%)', glow: 'hsl(145, 80%, 60%)' },             // Rich emerald
  'Deliverance': { fill: 'hsl(200, 90%, 50%)', glow: 'hsl(200, 90%, 70%)' },         // Bright Sky Blue
  'Calling': { fill: 'hsl(260, 80%, 60%)', glow: 'hsl(260, 80%, 75%)' },             // Royal Purple
  'Victory': { fill: 'hsl(0, 90%, 60%)', glow: 'hsl(0, 100%, 75%)' },                // Victory Red
  'Relationships': { fill: 'hsl(340, 100%, 60%)', glow: 'hsl(340, 100%, 75%)' },    // Vibrant rose
  'Health': { fill: 'hsl(145, 80%, 45%)', glow: 'hsl(145, 80%, 60%)' },             // Rich emerald
  'Spiritual Growth': { fill: 'hsl(280, 85%, 60%)', glow: 'hsl(280, 85%, 75%)' },   // Vibrant purple
  'Answered Prayer': { fill: 'hsl(210, 100%, 55%)', glow: 'hsl(210, 100%, 70%)' },  // Bright blue
  'Beauty in Creation': { fill: 'hsl(95, 75%, 50%)', glow: 'hsl(95, 75%, 65%)' },   // Lime green
  'Other': { fill: 'hsl(38, 85%, 55%)', glow: 'hsl(38, 90%, 70%)' },                // Warm gold
};

// The main staff path (vertical shaft with curved crook at top)
// Redesigned to be a classic, ancient Shepherd's Crook
// const STAFF_PATH = "M 280 980 L 280 320 C 280 50 560 50 560 320 C 560 450 440 450 400 380";
// const STAFF_PATH = "M 280 980 L 280 320 C 280 50 560 50 560 320 C 560 450 480 480 440 420";
// const STAFF_PATH = "M 280 980 L 280 320 C 280 100 400 100 400 320 C 400 380 360 380 340 340"; very wrong
const STAFF_PATH = "M 280 980 L 280 320 C 280 120 380 120 380 320 C 380 360 360 380 340 360 C 320 340 320 300 340 280";




export function StaffVisualization({ entries, maxMarks = 100, className }: StaffVisualizationProps) {
  const [selectedEntry, setSelectedEntry] = useState<GratitudeEntry | null>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const [pathLength, setPathLength] = useState(0);
  const [markerPositions, setMarkerPositions] = useState<{ x: number; y: number }[]>([]);
  const [animateTrace, setAnimateTrace] = useState(false);

  // Sort entries chronologically (oldest first), using createdAt for same-day ordering
  const sortedEntries = useMemo(() => {
    const sorted = [...entries].sort((a, b) => {
      // First sort by date
      const dateCompare = new Date(a.date).getTime() - new Date(b.date).getTime();
      if (dateCompare !== 0) return dateCompare;
      // Then by createdAt for same-day entries
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });
    return sorted.slice(-maxMarks);
  }, [entries, maxMarks]);

  // Get path length once mounted
  useEffect(() => {
    if (pathRef.current) {
      setPathLength(pathRef.current.getTotalLength());
      setTimeout(() => setAnimateTrace(true), 100);
    }
  }, []);

  // Calculate marker positions along the path
  useEffect(() => {
    if (!pathRef.current || pathLength === 0 || sortedEntries.length === 0) {
      setMarkerPositions([]);
      return;
    }

    const positions = sortedEntries.map((_, index) => {
      // Start from bottom (0) and go to top (pathLength)
      // Leave some margin at both ends
      const startOffset = pathLength * 0.02; // 2% from bottom
      const endOffset = pathLength * 0.95; // 95% of path (near crook end)
      const usableLength = endOffset - startOffset;
      
      // Calculate position based on capacity (maxMarks) rather than just current count
      // This creates the "filling up" effect where notches form the staff shape over time
      const percent = index / Math.max(maxMarks - 1, 1);
      const distance = startOffset + percent * usableLength;
      
      const point = pathRef.current!.getPointAtLength(distance);
      return { x: point.x, y: point.y };
    });

    setMarkerPositions(positions);
  }, [pathLength, sortedEntries, maxMarks]);

  const remainingCount = Math.max(0, entries.length - maxMarks);
  const progressPercent = entries.length > 0 ? Math.min((entries.length / 365) * 100, 100) : 0;

  return (
    <TooltipProvider delayDuration={200}>
      <div className={cn("relative w-full flex flex-col items-center", className)}>
        {/* Staff Container */}
        <div className="relative w-[200px] h-[500px] sm:w-[240px] sm:h-[600px] md:w-[280px] md:h-[700px]">
          {/* SVG Staff with embedded path for marker positioning */}
          <svg 
            viewBox="0 0 666 1000" 
            className="w-full h-full"
            style={{ 
              filter: 'drop-shadow(3px 3px 4px rgba(0,0,0,0.3))'
            }}
          >
            <defs>
              {/* Wood Gradient for the Staff */}
              <linearGradient id="woodGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#5D4037" />
                <stop offset="20%" stopColor="#8D6E63" />
                <stop offset="40%" stopColor="#5D4037" />
                <stop offset="60%" stopColor="#795548" />
                <stop offset="80%" stopColor="#4E342E" />
                <stop offset="100%" stopColor="#3E2723" />
              </linearGradient>
              
              {/* Wood Texture Filter */}
              <filter id="woodTexture">
                <feTurbulence type="fractalNoise" baseFrequency="0.1 0.01" numOctaves="3" result="noise" />
                <feDiffuseLighting lightingColor="#D7CCC8" surfaceScale="2" result="light">
                  <feDistantLight azimuth="45" elevation="60" />
                </feDiffuseLighting>
                <feComposite operator="in" in="light" in2="SourceGraphic" result="composite" />
                <feBlend mode="multiply" in="composite" in2="SourceGraphic" />
              </filter>

              {Object.entries(categoryColors).map(([cat, colors]) => (
                <linearGradient 
                  key={cat} 
                  id={`grad-${cat.replace(/[^a-zA-Z0-9]/g, '-')}`} 
                  x1="0%" y1="0%" x2="100%" y2="0%"
                >
                  <stop offset="0%" stopColor={colors.fill} stopOpacity="0.8" />
                  <stop offset="50%" stopColor={colors.glow} stopOpacity="1" />
                  <stop offset="100%" stopColor={colors.fill} stopOpacity="0.8" />
                </linearGradient>
              ))}
              <style>
                {`@keyframes breathe {
                  0% { opacity: 0.85; filter: brightness(1); }
                  100% { opacity: 1; filter: brightness(1.3) drop-shadow(0 0 1px rgba(255,255,255,0.5)); }
                }`}
              </style>
            </defs>

            {/* The Ancient Staff Rendered Directly */}
            <path
              d={STAFF_PATH}
              fill="none"
              stroke="url(#woodGradient)"
              strokeWidth="45"
              strokeLinecap="round"
              strokeLinejoin="round"
              filter="url(#woodTexture)"
            />
            
            {/* Hidden path for calculating marker positions (ref attached here) */}
            <path
              ref={pathRef}
              d={STAFF_PATH}
              fill="none"
              stroke="transparent"
              strokeWidth="45" // Match visual width for hit area if needed
            />
            
            {/* Animated Trace Path */}
            {pathLength > 0 && (
              <path
                d={STAFF_PATH}
                fill="none"
                stroke="hsl(43, 100%, 50%)"
                strokeWidth="3"
                strokeLinecap="round"
                className="pointer-events-none"
                style={{
                  strokeDasharray: pathLength,
                  strokeDashoffset: animateTrace ? 0 : pathLength,
                  opacity: animateTrace ? 0 : 0.6,
                  transition: 'stroke-dashoffset 2.5s ease-out, opacity 1s ease-out 2s',
                  filter: 'drop-shadow(0 0 4px hsl(43, 100%, 60%))'
                }}
              />
            )}
            
            {/* Markers rendered as glowing gemstones */}
            {markerPositions.map((pos, index) => {
              const entry = sortedEntries[index];
              if (!entry) return null;
              
              const isNewest = index === sortedEntries.length - 1;
              const primaryCategory = entry.categories?.[0] || 'Other';
              const colors = categoryColors[primaryCategory as GratitudeCategory] || categoryColors['Other'];
              
              const gradientId = `grad-${primaryCategory.replace(/[^a-zA-Z0-9]/g, '-')}`;
              const randomDelay = (index * 7919) % 4000;

              // Gemstone dimensions - larger and more prominent
              const gemWidth = isNewest ? 36 : 28;
              const gemHeight = isNewest ? 12 : 8;

              return (
                <Tooltip key={entry.id}>
                  <TooltipTrigger asChild>
                    <g
                      className={cn(
                        "cursor-pointer transition-transform hover:scale-110",
                        isNewest && "staff-notch-new"
                      )}
                      style={{ 
                        animation: isNewest 
                          ? 'notchBurn 1.2s ease-out forwards'
                          : `notchAppear 0.4s ease-out ${index * 0.02}s both`
                      }}
                      onClick={() => setSelectedEntry(entry)}
                    >
                      {/* Outer glow ring */}
                      <ellipse
                        cx={pos.x}
                        cy={pos.y}
                        rx={gemWidth / 2 + 6}
                        ry={gemHeight / 2 + 4}
                        fill={colors.glow}
                        fillOpacity={isNewest ? 0.4 : 0.2}
                        style={{
                          filter: `blur(4px)`,
                          animation: isNewest ? 'none' : `breathe 3s ease-in-out ${randomDelay}ms infinite alternate`
                        }}
                      />
                      
                      {/* Shadow underneath */}
                      <ellipse
                        cx={pos.x + 2}
                        cy={pos.y + 3}
                        rx={gemWidth / 2}
                        ry={gemHeight / 2}
                        fill="rgba(0,0,0,0.3)"
                        style={{ filter: 'blur(2px)' }}
                      />
                      
                      {/* Main gemstone body */}
                      <ellipse
                        cx={pos.x}
                        cy={pos.y}
                        rx={gemWidth / 2}
                        ry={gemHeight / 2}
                        fill={`url(#${gradientId})`}
                        stroke={colors.fill}
                        strokeWidth={1.5}
                        style={{
                          filter: isNewest 
                            ? `drop-shadow(0 0 12px ${colors.glow}) drop-shadow(0 0 6px ${colors.fill})`
                            : `drop-shadow(0 0 4px ${colors.glow})`,
                        }}
                      />
                      
                      {/* Inner highlight (top) */}
                      <ellipse
                        cx={pos.x - gemWidth / 6}
                        cy={pos.y - gemHeight / 4}
                        rx={gemWidth / 4}
                        ry={gemHeight / 4}
                        fill="white"
                        fillOpacity={0.6}
                      />
                      
                      {/* Small sparkle dot */}
                      <circle
                        cx={pos.x - gemWidth / 4}
                        cy={pos.y - gemHeight / 3}
                        r={1.5}
                        fill="white"
                        fillOpacity={0.9}
                      />
                      
                      {/* Bottom reflection */}
                      <ellipse
                        cx={pos.x + gemWidth / 6}
                        cy={pos.y + gemHeight / 4}
                        rx={gemWidth / 5}
                        ry={gemHeight / 5}
                        fill={colors.glow}
                        fillOpacity={0.4}
                      />
                      
                      {/* Animated effects for newest entry */}
                      {isNewest && (
                        <>
                          {/* Pulsing outer ring */}
                          <ellipse
                            cx={pos.x}
                            cy={pos.y}
                            rx={gemWidth / 2 + 4}
                            ry={gemHeight / 2 + 3}
                            fill="none"
                            stroke={colors.glow}
                            strokeWidth="2"
                            opacity="0.6"
                            className="animate-glow-pulse"
                          />
                          {/* Sparkle particles */}
                          <circle
                            cx={pos.x - gemWidth / 2}
                            cy={pos.y - gemHeight}
                            r="2"
                            fill={colors.glow}
                            opacity="0.8"
                            style={{ animation: 'ember 1.5s ease-out infinite' }}
                          />
                          <circle
                            cx={pos.x + gemWidth / 3}
                            cy={pos.y - gemHeight - 4}
                            r="1.5"
                            fill="white"
                            opacity="0.9"
                            style={{ animation: 'ember 1.8s ease-out 0.3s infinite' }}
                          />
                          <circle
                            cx={pos.x + gemWidth / 2}
                            cy={pos.y - gemHeight / 2}
                            r="1"
                            fill={colors.glow}
                            opacity="0.7"
                            style={{ animation: 'ember 2s ease-out 0.6s infinite' }}
                          />
                        </>
                      )}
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

        {/* Category Legend - with larger color indicators */}
        <div className="mt-4 flex flex-wrap justify-center gap-3 max-w-sm">
          {Object.entries(categoryColors).slice(0, 6).map(([category, colors]) => (
            <div key={category} className="flex items-center gap-1.5">
              <span 
                className="w-3.5 h-3.5 rounded-full shadow-sm" 
                style={{ 
                  backgroundColor: colors.fill,
                  boxShadow: `0 0 4px ${colors.glow}`,
                }}
              />
              <span className="text-xs text-muted-foreground font-medium">{category}</span>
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
