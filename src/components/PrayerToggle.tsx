import { cn } from "@/lib/utils";
import { HandHeart } from "lucide-react";

interface PrayerToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  className?: string;
}

export function PrayerToggle({ checked, onChange, className }: PrayerToggleProps) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={cn(
        "flex items-center gap-2 px-3 py-2 rounded-lg border transition-all duration-200",
        checked
          ? "bg-accent/10 border-accent/30 text-accent"
          : "bg-muted/30 border-border/30 text-muted-foreground hover:border-accent/30",
        className
      )}
    >
      <HandHeart className={cn("w-4 h-4", checked && "animate-pulse")} />
      <span className="text-sm font-medium">
        {checked ? "Prayer Request" : "Mark as Prayer Request"}
      </span>
    </button>
  );
}
