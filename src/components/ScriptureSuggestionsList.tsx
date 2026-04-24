import { useEffect, useMemo, useState } from "react";
import { useBibleClient, useVersions } from "@youversion/platform-react-hooks";
import { GratitudeVerseSuggestion } from "@/hooks/useGratitudeVerseSuggestions";
import { BibleVersion } from "@/types/gratitude";
import { toUsfmReference } from "@/lib/usfm";
import { cn } from "@/lib/utils";
import { resolveYouVersionVersionId } from "@/lib/youVersion";

interface ScriptureSuggestionsListProps {
  suggestions: GratitudeVerseSuggestion[];
  preferredVersion: BibleVersion;
  onSelect: (reference: string) => void;
  className?: string;
}

export function ScriptureSuggestionsList({
  suggestions,
  preferredVersion,
  onSelect,
  className,
}: ScriptureSuggestionsListProps) {
  const sdkEnabled = Boolean(import.meta.env.VITE_YV_APP_KEY);

  if (!sdkEnabled) {
    return <SuggestionCards suggestions={suggestions} onSelect={onSelect} className={className} />;
  }

  return (
    <SdkSuggestionCards
      suggestions={suggestions}
      preferredVersion={preferredVersion}
      onSelect={onSelect}
      className={className}
    />
  );
}

function SdkSuggestionCards({
  suggestions,
  preferredVersion,
  onSelect,
  className,
}: ScriptureSuggestionsListProps) {
  const { versions } = useVersions("en*");
  const bibleClient = useBibleClient();
  const [sdkTextByReference, setSdkTextByReference] = useState<Record<string, string>>({});

  const resolvedVersionId = useMemo(() => {
    return resolveYouVersionVersionId(versions?.data as any[] | undefined, preferredVersion);
  }, [preferredVersion, versions]);

  useEffect(() => {
    let active = true;

    async function hydrateSuggestions() {
      if (!suggestions.length) {
        if (active) setSdkTextByReference({});
        return;
      }

      const entries = await Promise.all(
        suggestions.map(async (suggestion) => {
          const usfm = toUsfmReference(suggestion.reference);
          if (!usfm) return [suggestion.reference, suggestion.text] as const;

          try {
            const passage = await bibleClient.getPassage(resolvedVersionId, usfm, "text", false, false);
            const text = passage?.content?.trim() || suggestion.text;
            return [suggestion.reference, text] as const;
          } catch {
            return [suggestion.reference, suggestion.text] as const;
          }
        }),
      );

      if (active) {
        setSdkTextByReference(Object.fromEntries(entries));
      }
    }

    hydrateSuggestions();
    return () => {
      active = false;
    };
  }, [bibleClient, resolvedVersionId, suggestions]);

  const hydratedSuggestions = useMemo(
    () =>
      suggestions.map((suggestion) => ({
        ...suggestion,
        text: sdkTextByReference[suggestion.reference] || suggestion.text,
      })),
    [sdkTextByReference, suggestions],
  );

  return (
    <div className={cn("space-y-2", className)}>
      <SuggestionCards suggestions={hydratedSuggestions} onSelect={onSelect} />
      <p className="text-[10px] text-muted-foreground">
        Scripture content provided by the YouVersion Bible API.
      </p>
    </div>
  );
}

function SuggestionCards({
  suggestions,
  onSelect,
  className,
}: Pick<ScriptureSuggestionsListProps, "suggestions" | "onSelect" | "className">) {
  return (
    <div className={cn("space-y-2", className)}>
      {suggestions.map((suggestion) => (
        <button
          key={suggestion.reference}
          className="w-full text-left rounded-md bg-background/70 border border-border/40 px-3 py-2 hover:border-accent/40 transition-colors"
          onClick={() => onSelect(suggestion.reference)}
          type="button"
        >
          <p className="text-xs font-medium text-foreground">{suggestion.reference}</p>
          <p className="text-xs text-muted-foreground line-clamp-2">{suggestion.text}</p>
        </button>
      ))}
    </div>
  );
}