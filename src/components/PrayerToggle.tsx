import { cn } from "@/lib/utils";
import { HandHeart } from "lucide-react";

interface PrayerToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  className?: string;
  compact?: boolean;
}

export function PrayerToggle({ checked, onChange, className, compact = false }: PrayerToggleProps) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      aria-pressed={checked}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border text-xs font-medium transition-all duration-200 whitespace-nowrap",
        compact ? "min-h-[40px] px-3" : "min-h-[44px] px-3.5",
        checked
          ? "bg-brand-gold/15 border-brand-gold/45 text-foreground shadow-sm font-semibold"
          : "bg-background/70 border-border/60 text-muted-foreground hover:border-brand-gold/40 hover:text-foreground",
        className
      )}
    >
      <HandHeart className={cn("w-3.5 h-3.5 shrink-0", checked ? "text-brand-gold animate-pulse" : "text-muted-foreground")} />
      <span>
        {compact
          ? "Prayer"
          : (checked ? "Prayer Request" : "Mark as Prayer Request")}
      </span>
      {checked && (
        <span className="h-1.5 w-1.5 rounded-full bg-brand-gold shrink-0" aria-hidden="true" />
      )}
    </button>
  );
}
