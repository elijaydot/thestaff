import { PresetCategory } from "@/types/gratitude";
import { 
  Gift, 
  Users, 
  Heart, 
  Sparkles, 
  CheckCircle, 
  Leaf, 
  Briefcase,
  TrendingUp,
  Coffee,
  Building2,
  Smile,
  MoreHorizontal,
  Tag,
  LucideIcon
} from "lucide-react";

export interface CategoryConfig {
  value: PresetCategory;
  icon: LucideIcon;
  color: string;
  bgClass: string;
}

export const PRESET_CATEGORIES: CategoryConfig[] = [
  { 
    value: "Provision", 
    icon: Gift, 
    color: "#f59e0b",
    bgClass: "bg-amber-500/20 text-amber-700 dark:text-amber-400 border-amber-500/30" 
  },
  { 
    value: "Relationships", 
    icon: Users, 
    color: "#f43f5e",
    bgClass: "bg-rose-500/20 text-rose-700 dark:text-rose-400 border-rose-500/30" 
  },
  { 
    value: "Health", 
    icon: Heart, 
    color: "#22c55e",
    bgClass: "bg-green-500/20 text-green-700 dark:text-green-400 border-green-500/30" 
  },
  { 
    value: "Spiritual Growth", 
    icon: Sparkles, 
    color: "#a855f7",
    bgClass: "bg-purple-500/20 text-purple-700 dark:text-purple-400 border-purple-500/30" 
  },
  { 
    value: "Answered Prayer", 
    icon: CheckCircle, 
    color: "#3b82f6",
    bgClass: "bg-blue-500/20 text-blue-700 dark:text-blue-400 border-blue-500/30" 
  },
  { 
    value: "Nature & Creation", 
    icon: Leaf, 
    color: "#10b981",
    bgClass: "bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border-emerald-500/30" 
  },
  { 
    value: "Work & Purpose", 
    icon: Briefcase, 
    color: "#6366f1",
    bgClass: "bg-indigo-500/20 text-indigo-700 dark:text-indigo-400 border-indigo-500/30" 
  },
  { 
    value: "Personal Growth", 
    icon: TrendingUp, 
    color: "#ec4899",
    bgClass: "bg-pink-500/20 text-pink-700 dark:text-pink-400 border-pink-500/30" 
  },
  { 
    value: "Simple Joys", 
    icon: Coffee, 
    color: "#f97316",
    bgClass: "bg-orange-500/20 text-orange-700 dark:text-orange-400 border-orange-500/30" 
  },
  { 
    value: "Community", 
    icon: Building2, 
    color: "#14b8a6",
    bgClass: "bg-teal-500/20 text-teal-700 dark:text-teal-400 border-teal-500/30" 
  },
  { 
    value: "Self-Care", 
    icon: Smile, 
    color: "#8b5cf6",
    bgClass: "bg-violet-500/20 text-violet-700 dark:text-violet-400 border-violet-500/30" 
  },
  { 
    value: "Other", 
    icon: MoreHorizontal, 
    color: "#6b7280",
    bgClass: "bg-gray-500/20 text-gray-700 dark:text-gray-400 border-gray-500/30" 
  },
];

// Color options for custom categories
export const CUSTOM_CATEGORY_COLORS = [
  { name: "slate", hex: "#64748b", bgClass: "bg-slate-500/20 text-slate-700 dark:text-slate-400 border-slate-500/30" },
  { name: "red", hex: "#ef4444", bgClass: "bg-red-500/20 text-red-700 dark:text-red-400 border-red-500/30" },
  { name: "orange", hex: "#f97316", bgClass: "bg-orange-500/20 text-orange-700 dark:text-orange-400 border-orange-500/30" },
  { name: "amber", hex: "#f59e0b", bgClass: "bg-amber-500/20 text-amber-700 dark:text-amber-400 border-amber-500/30" },
  { name: "yellow", hex: "#eab308", bgClass: "bg-yellow-500/20 text-yellow-700 dark:text-yellow-400 border-yellow-500/30" },
  { name: "lime", hex: "#84cc16", bgClass: "bg-lime-500/20 text-lime-700 dark:text-lime-400 border-lime-500/30" },
  { name: "green", hex: "#22c55e", bgClass: "bg-green-500/20 text-green-700 dark:text-green-400 border-green-500/30" },
  { name: "emerald", hex: "#10b981", bgClass: "bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border-emerald-500/30" },
  { name: "teal", hex: "#14b8a6", bgClass: "bg-teal-500/20 text-teal-700 dark:text-teal-400 border-teal-500/30" },
  { name: "cyan", hex: "#06b6d4", bgClass: "bg-cyan-500/20 text-cyan-700 dark:text-cyan-400 border-cyan-500/30" },
  { name: "sky", hex: "#0ea5e9", bgClass: "bg-sky-500/20 text-sky-700 dark:text-sky-400 border-sky-500/30" },
  { name: "blue", hex: "#3b82f6", bgClass: "bg-blue-500/20 text-blue-700 dark:text-blue-400 border-blue-500/30" },
  { name: "indigo", hex: "#6366f1", bgClass: "bg-indigo-500/20 text-indigo-700 dark:text-indigo-400 border-indigo-500/30" },
  { name: "violet", hex: "#8b5cf6", bgClass: "bg-violet-500/20 text-violet-700 dark:text-violet-400 border-violet-500/30" },
  { name: "purple", hex: "#a855f7", bgClass: "bg-purple-500/20 text-purple-700 dark:text-purple-400 border-purple-500/30" },
  { name: "fuchsia", hex: "#d946ef", bgClass: "bg-fuchsia-500/20 text-fuchsia-700 dark:text-fuchsia-400 border-fuchsia-500/30" },
  { name: "pink", hex: "#ec4899", bgClass: "bg-pink-500/20 text-pink-700 dark:text-pink-400 border-pink-500/30" },
  { name: "rose", hex: "#f43f5e", bgClass: "bg-rose-500/20 text-rose-700 dark:text-rose-400 border-rose-500/30" },
];

// Get category color by name (for both preset and custom)
export function getCategoryColor(categoryName: string): string {
  const preset = PRESET_CATEGORIES.find(c => c.value === categoryName);
  if (preset) return preset.color;
  
  // For custom categories, try to match by color name stored
  const customColor = CUSTOM_CATEGORY_COLORS.find(c => c.name === categoryName);
  if (customColor) return customColor.hex;
  
  return "#6b7280"; // default gray
}

// Get category bg class by name
export function getCategoryBgClass(categoryName: string, customColor?: string): string {
  const preset = PRESET_CATEGORIES.find(c => c.value === categoryName);
  if (preset) return preset.bgClass;
  
  if (customColor) {
    const colorConfig = CUSTOM_CATEGORY_COLORS.find(c => c.name === customColor);
    if (colorConfig) return colorConfig.bgClass;
  }
  
  return "bg-gray-500/20 text-gray-700 dark:text-gray-400 border-gray-500/30";
}

// Get icon component for a category
export function getCategoryIcon(categoryName: string): LucideIcon {
  const preset = PRESET_CATEGORIES.find(c => c.value === categoryName);
  if (preset) return preset.icon;
  return Tag;
}
