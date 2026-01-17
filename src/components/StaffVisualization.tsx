import { useMemo } from "react";
import { format } from "date-fns";
import staffImage from "@/assets/staff-logo.png";
import { GratitudeEntry } from "@/types/gratitude";
import { cn } from "@/lib/utils";

interface StaffVisualizationProps {
  entries: GratitudeEntry[];
  maxMarks?: number;
  className?: string;
}

export function StaffVisualization({ entries, maxMarks = 100, className }: StaffVisualizationProps) {
  // Generate positions along the staff shaft for marks
  const markPositions = useMemo(() => {
    const displayEntries = entries.slice(0, maxMarks);
    
    // Staff shaft runs roughly from 18% to 92% of height (avoiding the crook)
    const shaftStartPercent = 20;
    const shaftEndPercent = 90;
    const shaftRange = shaftEndPercent - shaftStartPercent;
    
    return displayEntries.map((entry, index) => {
      // Distribute marks evenly along the shaft
      const position = shaftStartPercent + (index / Math.max(displayEntries.length - 1, 1)) * shaftRange;
      // Alternate slight left/right offset for visual interest
      const horizontalOffset = (index % 2 === 0 ? -3 : 3);
      
      return {
        entry,
        top: `${position}%`,
        left: `calc(50% + ${horizontalOffset}px)`,
      };
    });
  }, [entries, maxMarks]);

  const remainingCount = Math.max(0, entries.length - maxMarks);

  return (
    <div className={cn("relative w-full flex flex-col items-center", className)}>
      {/* Staff Container */}
      <div className="relative" style={{ width: '140px', height: '420px' }}>
        {/* Staff Image */}
        <img 
          src={staffImage} 
          alt="Shepherd's Staff" 
          className="absolute inset-0 w-full h-full object-contain drop-shadow-lg"
        />
        
        {/* Marks on the staff */}
        {markPositions.map(({ entry, top, left }, index) => (
          <div
            key={entry.id}
            className="absolute w-4 h-1.5 bg-amber-900/90 rounded-sm shadow-sm transform -translate-x-1/2 animate-mark-appear cursor-pointer hover:bg-amber-600 hover:scale-150 transition-all duration-200"
            style={{ 
              top, 
              left,
              animationDelay: `${index * 0.02}s`,
            }}
            title={`${format(new Date(entry.date), 'MMM d, yyyy')}: ${entry.content.slice(0, 60)}${entry.content.length > 60 ? '...' : ''}`}
          />
        ))}
      </div>
      
      {/* Count Display */}
      <div className="text-center mt-4">
        <p className="text-5xl font-display font-bold gold-text">{entries.length}</p>
        <p className="text-sm text-muted-foreground">
          {entries.length === 1 ? 'mark' : 'marks'} on your staff
        </p>
        {remainingCount > 0 && (
          <p className="text-xs text-muted-foreground mt-1">
            (showing {maxMarks} of {entries.length})
          </p>
        )}
      </div>
    </div>
  );
}
