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
        "inline-flex min-h-[44px] items-center gap-2 px-3.5 rounded-full border text-xs font-semibold transition-all duration-200 whitespace-nowrap",
        checked
          ? "bg-gold-glow/18 border-accent/45 text-foreground shadow-sm"
          : "bg-background/65 border-border/60 text-muted-foreground hover:border-accent/40 hover:text-foreground",
        className
      )}
    >
      <HandHeart className={cn("w-4 h-4 shrink-0", checked ? "text-accent animate-pulse" : "text-muted-foreground")} />
      <span>
        {compact
          ? (checked ? "Prayer" : "Prayer Request")
          : (checked ? "Prayer Request" : "Mark as Prayer Request")}
      </span>
      {checked && (
        <span className="h-2 w-2 rounded-full bg-gold-glow shrink-0" aria-hidden="true" />
      )}
    </button>
  );
}
