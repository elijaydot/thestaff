import { BookOpen, Feather, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Button } from '@/components/ui/button';
import { useDailyVerse } from '@/hooks/useDailyVerse';
import { useGratitude } from '@/contexts/GratitudeContext';
import { normalizePreferredBibleVersion } from '@/lib/bibleVersions';
import { cn } from '@/lib/utils';
import type { DailyVerseHeroProps, SDUIAction } from '@/types/sdui';
import type { SDUIBlockCallbacks } from '../SDUIRenderer';

interface DailyVerseHeroBlockComponentProps {
  props: DailyVerseHeroProps;
  onAction: (action?: SDUIAction) => Promise<void>;
  callbacks?: SDUIBlockCallbacks;
}

const triggerLightHaptic = async () => {
  if (!Capacitor.isNativePlatform()) return;
  await Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
};

export function DailyVerseHeroBlockSkeleton({
  variant = 'parchment',
}: {
  variant?: 'parchment' | 'gold';
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'relative overflow-hidden p-5 md:p-6 min-h-[228px] flex flex-col justify-between gap-5',
        variant === 'gold' ? 'surface-panel-gold' : 'surface-panel-parchment'
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="h-3.5 w-28 rounded-full bg-muted/70 animate-pulse" />
        <div className="h-6 w-14 rounded-full bg-muted/70 animate-pulse" />
      </div>
      <div className="space-y-2.5">
        <div className="h-5 w-full rounded-md bg-muted/70 animate-pulse" />
        <div className="h-5 w-11/12 rounded-md bg-muted/60 animate-pulse" />
        <div className="h-4 w-32 rounded-md bg-muted/50 animate-pulse mt-3" />
      </div>
      <div className="flex items-center gap-2.5 pt-1">
        <div className="h-11 flex-1 rounded-full bg-muted/70 animate-pulse" />
        <div className="h-11 flex-1 rounded-full bg-muted/55 animate-pulse" />
      </div>
    </div>
  );
}

export function DailyVerseHeroBlock({
  props,
  onAction,
  callbacks,
}: DailyVerseHeroBlockComponentProps) {
  const { settings } = useGratitude();
  const preferredVersion = normalizePreferredBibleVersion(settings.scripture?.preferredVersion);

  // Always call the live YouVersion-backed hook unconditionally
  const { data: liveVerse, isLoading } = useDailyVerse(preferredVersion);

  const hasOverride = Boolean(props.overrideVerse?.text && props.overrideVerse?.reference);
  const displayReference = hasOverride ? props.overrideVerse!.reference : liveVerse?.reference;
  const displayText = hasOverride ? props.overrideVerse!.text : liveVerse?.text;
  const displayVersion = hasOverride
    ? props.overrideVerse!.version || preferredVersion
    : preferredVersion;
  const displayEyebrow = hasOverride && props.overrideVerse?.label
    ? props.overrideVerse.label
    : props.eyebrow;

  const isGold = props.variant === 'gold';

  if (!hasOverride && isLoading) {
    return <DailyVerseHeroBlockSkeleton variant={props.variant} />;
  }

  const handleReflect = async () => {
    await triggerLightHaptic();
    if (!displayReference) return;

    if (callbacks?.onReflectVerse) {
      callbacks.onReflectVerse(displayReference);
    } else {
      window.dispatchEvent(
        new CustomEvent('thestaff:reflect-verse', { detail: { reference: displayReference } })
      );
    }
  };

  const handleReadChapter = async () => {
    await triggerLightHaptic();
    await onAction({
      type: 'NAVIGATE',
      route: props.readChapterRoute || '/bible',
    });
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
      className={cn(
        'relative overflow-hidden p-5 md:p-6 min-h-[228px] flex flex-col justify-between gap-5',
        isGold
          ? 'surface-panel-gold'
          : 'surface-panel-parchment bg-gradient-to-br from-card via-card to-brand-gold/10'
      )}
    >
      {/* Subtle decorative left editorial bar */}
      <span
        aria-hidden="true"
        className={cn(
          'absolute left-0 top-5 bottom-5 w-1 rounded-r-full',
          isGold ? 'bg-brand-gold' : 'bg-staff-wood/65'
        )}
      />

      {/* Ambient warm parchment-to-gold corner wash */}
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute -top-12 -right-12 h-40 w-40 rounded-full blur-3xl',
          isGold ? 'bg-brand-gold-soft/22' : 'bg-brand-gold/12'
        )}
      />

      {/* Eyebrow + Warm Gold Version pill */}
      <div className="relative flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={cn(
              'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border',
              isGold
                ? 'border-brand-gold/35 bg-brand-gold/12 text-brand-gold'
                : 'border-staff-wood/20 bg-staff-wood/10 text-staff-wood'
            )}
          >
            {hasOverride ? <Sparkles className="h-3.5 w-3.5" /> : <BookOpen className="h-3.5 w-3.5" />}
          </span>
          <span className="truncate text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            {displayEyebrow}
          </span>
        </div>

        <span className="shrink-0 rounded-full border border-brand-gold/35 bg-brand-gold/12 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-brand-gold">
          {displayVersion}
        </span>
      </div>

      {/* Scripture Quote */}
      <blockquote className="relative space-y-3 max-w-[65ch]">
        <p className="font-display text-lg sm:text-xl font-medium leading-relaxed tracking-[-0.01em] text-foreground">
          “{displayText || 'His steadfast love endures forever.'}”
        </p>
        {displayReference && (
          <footer className="flex items-center gap-2">
            <span className="h-px w-6 bg-brand-gold/60" aria-hidden="true" />
            <cite className="not-italic text-sm font-semibold tracking-tight text-brand-gold">
              {displayReference}
            </cite>
          </footer>
        )}
      </blockquote>

      {/* Balanced 44px Actions */}
      {(props.showReflectButton || props.showReadChapterButton) && (
        <div className="relative flex flex-col sm:flex-row gap-2.5 pt-1">
          {props.showReflectButton && (
            <motion.div whileTap={{ scale: 0.97 }} className="flex-1">
              <Button
                type="button"
                onClick={handleReflect}
                disabled={!displayReference}
                className="w-full min-h-[44px] rounded-full gap-2 text-xs font-semibold tracking-wide bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm border-0"
              >
                <Feather className="h-4 w-4 shrink-0" />
                Reflect on Verse
              </Button>
            </motion.div>
          )}

          {props.showReadChapterButton && (
            <motion.div whileTap={{ scale: 0.97 }} className="flex-1">
              <Button
                type="button"
                variant="outline"
                onClick={handleReadChapter}
                className="w-full min-h-[44px] rounded-full gap-2 text-xs font-semibold tracking-wide border-border/70 bg-background/80 hover:bg-background text-foreground"
              >
                <BookOpen className="h-4 w-4 shrink-0 text-brand-gold" />
                Read Chapter
              </Button>
            </motion.div>
          )}
        </div>
      )}
    </motion.article>
  );
}
