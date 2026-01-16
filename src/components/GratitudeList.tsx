import { format } from "date-fns";
import { cn } from "@/lib/utils";

export interface GratitudeItem {
  id: string;
  text: string;
  date: Date;
}

interface GratitudeListProps {
  items: GratitudeItem[];
  className?: string;
}

export function GratitudeList({ items, className }: GratitudeListProps) {
  if (items.length === 0) {
    return (
      <div className={cn("text-center py-8", className)}>
        <p className="text-muted-foreground italic">
          No gratitudes yet. Start marking your staff with thankfulness.
        </p>
      </div>
    );
  }

  return (
    <div className={cn("space-y-3", className)}>
      {items.map((item, index) => (
        <div
          key={item.id}
          className="parchment-bg rounded-lg p-4 card-glow border border-border/30 animate-mark-appear"
          style={{ animationDelay: `${index * 0.05}s` }}
        >
          <div className="flex items-start gap-3">
            {/* Mark indicator */}
            <div className="staff-mark h-full min-h-[40px] mt-1 animate-glow-pulse" />
            
            <div className="flex-1">
              <p className="text-foreground leading-relaxed">{item.text}</p>
              <p className="text-xs text-muted-foreground mt-2">
                {format(item.date, "EEEE, MMMM d, yyyy 'at' h:mm a")}
              </p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
