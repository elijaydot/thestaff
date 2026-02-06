import { GratitudeCategory, CustomCategory } from "@/types/gratitude";
import { cn } from "@/lib/utils";
import { PRESET_CATEGORIES, getCategoryBgClass, CUSTOM_CATEGORY_COLORS } from "@/lib/categories";
import { Tag } from "lucide-react";

interface CategorySelectorProps {
  selected: GratitudeCategory[];
  onChange: (categories: GratitudeCategory[]) => void;
  customCategories?: CustomCategory[];
  className?: string;
}

export function CategorySelector({ 
  selected, 
  onChange, 
  customCategories = [],
  className 
}: CategorySelectorProps) {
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
        {/* Preset categories */}
        {PRESET_CATEGORIES.map(({ value, icon: Icon, bgClass }) => {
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
                  ? cn(bgClass, "border-2") 
                  : "bg-muted/50 text-muted-foreground border-border hover:bg-muted"
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{value}</span>
            </button>
          );
        })}
        
        {/* Custom categories */}
        {customCategories.map((cat) => {
          const isSelected = selected.includes(cat.name);
          const colorConfig = CUSTOM_CATEGORY_COLORS.find(c => c.name === cat.color);
          const bgClass = colorConfig?.bgClass || "bg-gray-500/20 text-gray-700 dark:text-gray-400 border-gray-500/30";
          
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => toggleCategory(cat.name)}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium",
                "border transition-all duration-200",
                isSelected 
                  ? cn(bgClass, "border-2") 
                  : "bg-muted/50 text-muted-foreground border-border hover:bg-muted"
              )}
            >
              <Tag className="w-3.5 h-3.5" />
              <span>{cat.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
