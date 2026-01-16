import { GratitudeCategory } from "@/types/gratitude";
import { cn } from "@/lib/utils";
import { 
  Gift, 
  Users, 
  Heart, 
  Sparkles, 
  CheckCircle, 
  Leaf, 
  MoreHorizontal 
} from "lucide-react";

interface CategorySelectorProps {
  selected: GratitudeCategory[];
  onChange: (categories: GratitudeCategory[]) => void;
  className?: string;
}

const CATEGORIES: { value: GratitudeCategory; icon: typeof Gift; color: string }[] = [
  { value: "Provision", icon: Gift, color: "bg-amber-500/20 text-amber-700 dark:text-amber-400 border-amber-500/30" },
  { value: "Relationships", icon: Users, color: "bg-rose-500/20 text-rose-700 dark:text-rose-400 border-rose-500/30" },
  { value: "Health", icon: Heart, color: "bg-green-500/20 text-green-700 dark:text-green-400 border-green-500/30" },
  { value: "Spiritual Growth", icon: Sparkles, color: "bg-purple-500/20 text-purple-700 dark:text-purple-400 border-purple-500/30" },
  { value: "Answered Prayer", icon: CheckCircle, color: "bg-blue-500/20 text-blue-700 dark:text-blue-400 border-blue-500/30" },
  { value: "Beauty in Creation", icon: Leaf, color: "bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border-emerald-500/30" },
  { value: "Other", icon: MoreHorizontal, color: "bg-gray-500/20 text-gray-700 dark:text-gray-400 border-gray-500/30" },
];

export function CategorySelector({ selected, onChange, className }: CategorySelectorProps) {
  const toggleCategory = (category: GratitudeCategory) => {
    if (selected.includes(category)) {
      onChange(selected.filter(c => c !== category));
    } else {
      onChange([...selected, category]);
    }
  };

  return (
    <div className={cn("space-y-2", className)}>
      <label className="text-sm font-medium text-muted-foreground">
        Categories (optional)
      </label>
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map(({ value, icon: Icon, color }) => {
          const isSelected = selected.includes(value);
          
          return (
            <button
              key={value}
              type="button"
              onClick={() => toggleCategory(value)}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium",
                "border transition-all duration-200",
                isSelected 
                  ? cn(color, "border-2") 
                  : "bg-muted/50 text-muted-foreground border-border hover:bg-muted"
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{value}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
