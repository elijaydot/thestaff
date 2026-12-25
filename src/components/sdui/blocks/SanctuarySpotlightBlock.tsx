import { ArrowUpRight, BookOpen, Compass, Flame, HandHeart, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { cn } from '@/lib/utils';
import type { SDUIAction, SanctuarySpotlightProps } from '@/types/sdui';

interface SanctuarySpotlightBlockComponentProps {
  props: SanctuarySpotlightProps;
  onAction: (action?: SDUIAction) => Promise<void>;
}

const ICON_MAP = {
  flame: Flame,
  sparkles: Sparkles,
  heart: HandHeart,
  book: BookOpen,
  compass: Compass,
} as const;

const TONE_SURFACE_MAP = {
  parchment: 'surface-panel-parchment',
  gold: 'surface-panel-gold',
  sage: 'surface-panel-sage',
  wood: 'surface-panel-wood',
} as const;

const TONE_ICON_MAP = {
  parchment: 'border-staff-wood/20 bg-staff-wood/10 text-staff-wood',
  gold: 'border-accent/35 bg-accent/15 text-accent',
  sage: 'border-border/70 bg-background/75 text-staff-wood',
  wood: 'border-staff-wood/30 bg-staff-wood/15 text-staff-wood',
} as const;

const triggerLightHaptic = async () => {
  if (!Capacitor.isNativePlatform()) return;
  await Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
};

export function SanctuarySpotlightBlockSkeleton({
  hasImage = false,
}: {
  hasImage?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className="surface-panel-sage overflow-hidden flex flex-col"
    >
      {hasImage && <div className="aspect-[16/9] w-full bg-muted/60 animate-pulse" />}
      <div className="p-5 space-y-3.5 min-h-[156px]">
        <div className="flex items-center justify-between gap-2">
          <div className="h-3.5 w-24 rounded-full bg-muted/70 animate-pulse" />
          <div className="h-5 w-16 rounded-full bg-muted/60 animate-pulse" />
        </div>
        <div className="h-5 w-3/4 rounded-md bg-muted/70 animate-pulse" />
        <div className="h-4 w-full rounded-md bg-muted/55 animate-pulse" />
        <div className="h-11 w-36 rounded-full bg-muted/70 animate-pulse mt-1" />
      </div>
    </div>
  );
}

export function SanctuarySpotlightBlock({
  props,
  onAction,
}: SanctuarySpotlightBlockComponentProps) {
  const Icon = ICON_MAP[props.icon] || Sparkles;
  const surfaceClass = TONE_SURFACE_MAP[props.tone] || TONE_SURFACE_MAP.sage;
  const iconClass = TONE_ICON_MAP[props.tone] || TONE_ICON_MAP.sage;

  const handlePress = async () => {
    await triggerLightHaptic();
    await onAction(props.action);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 380, damping: 30, delay: 0.08 }}
      whileTap={{ scale: 0.985 }}
    >
      <button
        type="button"
        onClick={handlePress}
        className={cn(
          'group w-full text-left overflow-hidden flex flex-col transition-all duration-300',
          'hover:border-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
          surfaceClass
        )}
      >
        {props.imageUrl && (
          <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-border/50 bg-muted/40">
            <img
              src={props.imageUrl}
              alt={props.title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          </div>
        )}

        <div className="p-5 flex flex-col gap-3 min-h-[156px]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={cn(
                  'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border',
                  iconClass
                )}
              >
                <Icon className="h-3.5 w-3.5" />
              </span>
              <span className="truncate text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                {props.eyebrow}
              </span>
            </div>

            {props.badgeLabel && (
              <span className="shrink-0 rounded-full border border-accent/30 bg-accent/12 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-accent">
                {props.badgeLabel}
              </span>
            )}
          </div>

          <div className="space-y-1.5">
            <h3 className="font-display text-lg font-bold tracking-tight text-foreground group-hover:text-accent transition-colors">
              {props.title}
            </h3>
            <p className="text-sm leading-relaxed text-muted-foreground max-w-[65ch]">
              {props.description}
            </p>
          </div>

          <div className="pt-1 mt-auto">
            <span className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-border/70 bg-background/80 px-4 text-xs font-semibold text-foreground group-hover:bg-primary group-hover:text-primary-foreground group-hover:border-primary transition-colors">
              {props.ctaLabel}
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </span>
          </div>
        </div>
      </button>
    </motion.div>
  );
}
