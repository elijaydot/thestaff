import { useMemo, useState } from "react";
import { Book } from "lucide-react";
import { usePassage, useVersions } from "@youversion/platform-react-hooks";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { toUsfmReference } from "@/lib/usfm";
import { resolveYouVersionVersionId } from "@/lib/youVersion";
import { BibleVersion } from "@/types/gratitude";

interface ScriptureInputProps {
  value: string;
  onChange: (value: string) => void;
  preferredVersion?: BibleVersion;
  className?: string;
}

export function ScriptureInput({ value, onChange, preferredVersion = "ESV", className }: ScriptureInputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const sdkEnabled = Boolean(import.meta.env.VITE_YV_APP_KEY);
  
  // Basic validation for scripture format - supports ranges and comma-separated references
  const isValidFormat = !value || /^(\d?\s?[A-Za-z]+)\s+\d+:\d+(-\d+)?(,\s*(\d?\s?[A-Za-z]+\s+)?\d+:\d+(-\d+)?)*$/.test(value.trim());

  return (
    <div className={cn("space-y-2", className)}>
      <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
        <Book className="w-4 h-4" />
        Tag with a Bible verse (optional)
      </label>
      <div className="relative">
        <Input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder="e.g., Psalm 23:1"
          className={cn(
            "transition-all duration-200",
            !isValidFormat && value && "border-destructive focus:ring-destructive"
          )}
        />
        {isFocused && (
          <p className="text-xs text-muted-foreground mt-1">
            Format: Book Chapter:Verse (e.g., John 3:16, Matthew 28:18-20, Psalm 23:1, 46:1)
          </p>
        )}
        {!isValidFormat && value && (
          <p className="text-xs text-destructive mt-1">
            Please use the format: Book Chapter:Verse
          </p>
        )}
        {sdkEnabled && value.trim() && isValidFormat && (
          <ScripturePreview reference={value} preferredVersion={preferredVersion} />
        )}
      </div>
    </div>
  );
}

function ScripturePreview({ reference, preferredVersion }: { reference: string; preferredVersion: BibleVersion }) {
  const usfm = useMemo(() => toUsfmReference(reference), [reference]);
  const { versions } = useVersions("en*");

  const resolvedVersionId = useMemo(() => {
    return resolveYouVersionVersionId(versions?.data as any[] | undefined, preferredVersion);
  }, [preferredVersion, versions]);

  const { passage, loading, error } = usePassage({
    versionId: resolvedVersionId,
    usfm: usfm || "GEN.1.1",
    format: "text",
    include_headings: false,
    include_notes: false,
    options: {
      enabled: Boolean(usfm),
    },
  });

  if (!usfm) {
    return null;
  }

  if (loading) {
    return <p className="text-xs text-muted-foreground mt-2">Loading scripture preview...</p>;
  }

  if (error || !passage?.content) {
    return <p className="text-xs text-muted-foreground mt-2">Scripture preview unavailable for this reference.</p>;
  }

  return (
    <div className="mt-2 rounded-md border border-accent/20 bg-accent/5 p-2">
      <p className="text-xs text-foreground line-clamp-3">{passage.content}</p>
      <p className="text-[10px] text-muted-foreground mt-1">Scripture content provided by the YouVersion Bible API.</p>
    </div>
  );
}
