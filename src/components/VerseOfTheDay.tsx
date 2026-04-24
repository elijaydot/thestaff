import { useMemo } from "react";
import { BookOpen } from "lucide-react";
import { getVerseOfTheDay, BibleVersion } from "@/data/verses";
import { VerseOfTheDay as YouVersionVerseOfTheDay } from "@youversion/platform-react-ui";
import { useVersions } from "@youversion/platform-react-hooks";
import { cn } from "@/lib/utils";
import { useGratitude } from "@/contexts/GratitudeContext";
import { normalizePreferredBibleVersion } from "@/lib/bibleVersions";
import { resolveYouVersionVersionId } from "@/lib/youVersion";

interface VerseOfTheDayProps {
  className?: string;
}

export function VerseOfTheDay({ className }: VerseOfTheDayProps) {
  const { settings } = useGratitude();
  const preferredVersion = normalizePreferredBibleVersion(settings.scripture?.preferredVersion);
  const sdkEnabled = Boolean(import.meta.env.VITE_YV_APP_KEY);

  const verse = useMemo(() => getVerseOfTheDay(preferredVersion as BibleVersion), [preferredVersion]);

  if (sdkEnabled) {
    return <SDKVerseOfTheDay className={className} preferredVersion={preferredVersion} />;
  }

  return (
    <div className={cn("parchment-bg rounded-xl p-6 card-glow border border-border/30", className)}>
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-full bg-accent/10">
          <BookOpen className="w-5 h-5 text-accent" />
        </div>
        <div className="flex-1">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-muted-foreground">Verse of the Day</p>
            <span className="text-xs px-2 py-0.5 rounded-full bg-accent/10 text-accent font-medium">
              {verse.version}
            </span>
          </div>
          <blockquote className="space-y-2">
            <p className="text-base md:text-lg leading-relaxed italic text-foreground/90">
              "{verse.text}"
            </p>
            <cite className="text-sm text-accent font-medium block">
              — {verse.reference}
            </cite>
          </blockquote>
        </div>
      </div>
    </div>
  );
}

function SDKVerseOfTheDay({ className, preferredVersion }: { className?: string; preferredVersion: BibleVersion }) {
  const { versions, loading, error } = useVersions("en*");

  const resolvedVersionId = useMemo(() => {
    return resolveYouVersionVersionId(versions?.data as any[] | undefined, preferredVersion);
  }, [preferredVersion, versions]);

  if (loading) {
    return (
      <div className={cn("parchment-bg rounded-xl p-6 card-glow border border-border/30", className)}>
        <p className="text-sm text-muted-foreground">Loading Verse of the Day...</p>
      </div>
    );
  }

  if (error) {
    const fallback = getVerseOfTheDay(preferredVersion);
    return (
      <div className={cn("parchment-bg rounded-xl p-6 card-glow border border-border/30", className)}>
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-full bg-accent/10">
            <BookOpen className="w-5 h-5 text-accent" />
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-muted-foreground">Verse of the Day</p>
              <span className="text-xs px-2 py-0.5 rounded-full bg-accent/10 text-accent font-medium">
                {fallback.version}
              </span>
            </div>
            <blockquote className="space-y-2">
              <p className="text-base md:text-lg leading-relaxed italic text-foreground/90">
                "{fallback.text}"
              </p>
              <cite className="text-sm text-accent font-medium block">— {fallback.reference}</cite>
            </blockquote>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("parchment-bg rounded-xl p-3 card-glow border border-border/30", className)}>
      <YouVersionVerseOfTheDay
        versionId={resolvedVersionId}
        showBibleAppAttribution={true}
        showShareButton={false}
        showSunIcon={true}
      />
    </div>
  );
}
