import { useMemo, useState } from 'react';
import { BookOpen, Heart, Lightbulb, RefreshCw, Sparkles } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Button } from '@/components/ui/button';
import {
  DEEP_PROMPTS,
  DAILY_PROMPTS,
  SCRIPTURE_PROMPTS,
  WEEKLY_PROMPTS,
  getDeepPrompt,
  getScripturePrompt,
  getTodayPrompt,
  getWeeklyPrompt,
  type JournalingPrompt,
} from '@/data/prompts';
import { cn } from '@/lib/utils';
import type { GuidedReflectionProps, ReflectionCategory, SDUIAction } from '@/types/sdui';
import type { SDUIBlockCallbacks } from '../SDUIRenderer';

interface GuidedReflectionBlockComponentProps {
  props: GuidedReflectionProps;
  onAction: (action?: SDUIAction) => Promise<void>;
  callbacks?: SDUIBlockCallbacks;
}

const CATEGORY_META: Record<
  ReflectionCategory,
  {
    label: string;
    icon: typeof Lightbulb;
    pool: JournalingPrompt[];
    getDefault: () => JournalingPrompt;
  }
> = {
  daily: {
    label: 'Daily',
    icon: Lightbulb,
    pool: DAILY_PROMPTS,
    getDefault: getTodayPrompt,
  },
  weekly: {
    label: 'Weekly',
    icon: Heart,
    pool: WEEKLY_PROMPTS,
    getDefault: getWeeklyPrompt,
  },
  deep: {
    label: 'Deep',
    icon: BookOpen,
    pool: DEEP_PROMPTS,
    getDefault: getDeepPrompt,
  },
  scripture: {
    label: 'Verse',
    icon: Sparkles,
    pool: SCRIPTURE_PROMPTS,
    getDefault: getScripturePrompt,
  },
};

const triggerLightHaptic = async () => {
  if (!Capacitor.isNativePlatform()) return;
  await Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
};

export function GuidedReflectionBlockSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="surface-panel p-5 min-h-[214px] flex flex-col justify-between gap-4"
    >
      <div className="flex items-center gap-2">
        <div className="h-3.5 w-32 rounded-full bg-muted/70 animate-pulse" />
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        <div className="h-10 rounded-full bg-muted/70 animate-pulse" />
        <div className="h-10 rounded-full bg-muted/60 animate-pulse" />
        <div className="h-10 rounded-full bg-muted/50 animate-pulse" />
        <div className="h-10 rounded-full bg-muted/50 animate-pulse" />
      </div>
      <div className="space-y-2">
        <div className="h-4 w-full rounded-md bg-muted/70 animate-pulse" />
        <div className="h-4 w-4/5 rounded-md bg-muted/55 animate-pulse" />
      </div>
      <div className="flex items-center gap-2.5">
        <div className="h-11 flex-1 rounded-full bg-muted/70 animate-pulse" />
        <div className="h-11 w-11 rounded-full bg-muted/60 animate-pulse" />
      </div>
    </div>
  );
}

export function GuidedReflectionBlock({
  props,
  callbacks,
}: GuidedReflectionBlockComponentProps) {
  const categories = useMemo<ReflectionCategory[]>(() => {
    const allowed = props.allowedCategories?.length
      ? props.allowedCategories
      : (['daily', 'weekly', 'deep', 'scripture'] as ReflectionCategory[]);
    return Array.from(new Set(allowed));
  }, [props.allowedCategories]);

  const initialCategory = categories.includes(props.defaultCategory)
    ? props.defaultCategory
    : categories[0];

  const getPoolForCategory = (category: ReflectionCategory): JournalingPrompt[] => {
    const serverPrompts = (props.customPrompts || []).filter((p) => p.category === category);
    if (serverPrompts.length > 0) return serverPrompts;
    return CATEGORY_META[category].pool;
  };

  const getInitialPrompt = (category: ReflectionCategory): JournalingPrompt => {
    const serverPrompts = (props.customPrompts || []).filter((p) => p.category === category);
    if (serverPrompts.length > 0) return serverPrompts[0];
    return CATEGORY_META[category].getDefault();
  };

  const [activeCategory, setActiveCategory] = useState<ReflectionCategory>(initialCategory);
  const [prompt, setPrompt] = useState<JournalingPrompt>(() => getInitialPrompt(initialCategory));
  const [shuffleTick, setShuffleTick] = useState(0);

  const pickNextPrompt = (category: ReflectionCategory, currentId?: string): JournalingPrompt => {
    const pool = getPoolForCategory(category);
    if (pool.length <= 1) return pool[0] || CATEGORY_META[category].getDefault();
    const candidates = pool.filter((item) => item.id !== currentId);
    const index = Math.floor(Math.random() * candidates.length);
    return candidates[index];
  };

  const handleCategoryChange = async (category: ReflectionCategory) => {
    await triggerLightHaptic();
    setActiveCategory(category);
    setPrompt(getInitialPrompt(category));
  };

  const handleShuffle = async () => {
    await triggerLightHaptic();
    setShuffleTick((tick) => tick + 1);
    setPrompt(pickNextPrompt(activeCategory, prompt.id));
  };

  const handleUsePrompt = async () => {
    await triggerLightHaptic();
    if (callbacks?.onUsePrompt) {
      callbacks.onUsePrompt(prompt.text);
    } else {
      window.dispatchEvent(
        new CustomEvent('thestaff:use-prompt', { detail: { text: prompt.text } })
      );
    }
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 380, damping: 30, delay: 0.04 }}
      className="surface-panel p-5 min-h-[214px] flex flex-col justify-between gap-4"
    >
      {/* Eyebrow */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-brand-gold/30 bg-brand-gold/12 text-brand-gold">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <span className="truncate text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            {props.eyebrow}
          </span>
        </div>
      </div>

      {/* Equal 4-Column Category Grid (fits 360px–430px viewports with zero clipping) */}
      <div
        className={cn(
          'grid gap-1.5',
          categories.length === 1 && 'grid-cols-1',
          categories.length === 2 && 'grid-cols-2',
          categories.length === 3 && 'grid-cols-3',
          categories.length >= 4 && 'grid-cols-4'
        )}
        role="tablist"
        aria-label="Reflection prompt categories"
      >
        {categories.map((cat) => {
          const meta = CATEGORY_META[cat];
          const Icon = meta.icon;
          const isActive = activeCategory === cat;

          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleCategoryChange(cat)}
              className={cn(
                'inline-flex min-h-[40px] w-full items-center justify-center gap-1 rounded-full px-2 text-xs font-medium whitespace-nowrap border transition-all duration-200',
                isActive
                  ? 'border-primary bg-primary text-primary-foreground shadow-sm font-semibold'
                  : 'border-border/60 bg-background/65 text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
              )}
            >
              <Icon className="h-3.5 w-3.5 shrink-0 hidden sm:inline-block" />
              <span className="truncate">{meta.label}</span>
            </button>
          );
        })}
      </div>

      {/* Prompt Copy */}
      <div className="min-h-[56px] flex items-center">
        <AnimatePresence mode="wait">
          <motion.p
            key={`${activeCategory}-${prompt.id}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="font-display text-[0.98rem] font-medium leading-relaxed text-foreground/95 max-w-[65ch]"
          >
            {prompt.text}
          </motion.p>
        </AnimatePresence>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2.5 pt-0.5">
        <motion.div whileTap={{ scale: 0.97 }} className="flex-1">
          <Button
            type="button"
            onClick={handleUsePrompt}
            className="w-full min-h-[44px] rounded-full gap-2 text-xs font-semibold tracking-wide bg-secondary text-secondary-foreground border border-border/60 hover:bg-primary hover:text-primary-foreground hover:border-primary transition-colors"
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            {props.ctaLabel}
          </Button>
        </motion.div>

        <motion.div whileTap={{ scale: 0.94 }}>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={handleShuffle}
            aria-label="Shuffle reflection prompt"
            className="h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 rounded-full border-border/70 bg-background/70 hover:bg-background text-foreground/80 hover:text-brand-gold"
          >
            <motion.span
              key={shuffleTick}
              initial={{ rotate: -120 }}
              animate={{ rotate: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 22 }}
              className="inline-flex"
            >
              <RefreshCw className="h-4 w-4" />
            </motion.span>
          </Button>
        </motion.div>
      </div>
    </motion.section>
  );
}
