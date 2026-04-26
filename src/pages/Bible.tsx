import { useEffect, useMemo, useState } from "react";
import { BibleReader } from "@youversion/platform-react-ui";
import { useVersions } from "@youversion/platform-react-hooks";
import { BookOpen, Settings2, Type, Columns, Eye, EyeOff, KeyRound } from "lucide-react";
import { useGratitude } from "@/contexts/GratitudeContext";
import { normalizePreferredBibleVersion } from "@/lib/bibleVersions";
import { resolveYouVersionVersionId } from "@/lib/youVersion";
import { isYouVersionEnabled } from "@/lib/youVersionConfig";
import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";

const BIBLE_READER_STATE_KEY = "bible_reader_state_v1";

const YV_LANGUAGE_OPTIONS = [
  { value: "en*", label: "English" },
  { value: "es*", label: "Spanish" },
  { value: "fr*", label: "French" },
  { value: "pt*", label: "Portuguese" },
  { value: "de*", label: "German" },
  { value: "it*", label: "Italian" },
  { value: "tl*", label: "Tagalog" },
  { value: "id*", label: "Indonesian" },
  { value: "sw*", label: "Swahili" },
  { value: "hi*", label: "Hindi" },
  { value: "ar*", label: "Arabic" },
] as const;

type BibleReaderState = {
  book: string;
  chapter: string;
  language: string;
  versionId: number;
  fontSize: number;
  lineHeight: number;
  showVerseNumbers: boolean;
};

export default function BiblePage() {
  const sdkEnabled = isYouVersionEnabled();
  const { settings } = useGratitude();
  const preferredVersion = normalizePreferredBibleVersion(settings.scripture.preferredVersion);
  const [language, setLanguage] = useState<string>("en*");
  const { versions } = useVersions(language, undefined, { enabled: sdkEnabled });

  const resolvedVersionId = useMemo(() => {
    return resolveYouVersionVersionId(versions?.data as any[] | undefined, preferredVersion);
  }, [preferredVersion, versions]);

  const readerBackground = useMemo<"light" | "dark">(() => {
    if (settings.appearance.theme === "dark") return "dark";
    if (settings.appearance.theme === "light") return "light";
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }, [settings.appearance.theme]);

  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);

  const [book, setBook] = useState<string>("PSA");
  const [chapter, setChapter] = useState<string>("23");
  const [versionId, setVersionId] = useState<number>(resolvedVersionId);
  const [fontSize, setFontSize] = useState<number>(18);
  const [lineHeight, setLineHeight] = useState<number>(1.7);
  const [showVerseNumbers, setShowVerseNumbers] = useState<boolean>(true);

  useEffect(() => {
    function onOnline() {
      setIsOnline(true);
    }

    function onOffline() {
      setIsOnline(false);
    }

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(BIBLE_READER_STATE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as Partial<BibleReaderState>;

      if (saved.book) setBook(saved.book);
      if (saved.chapter) setChapter(saved.chapter);
      if (saved.language) setLanguage(saved.language);
      if (typeof saved.versionId === "number") setVersionId(saved.versionId);
      if (typeof saved.fontSize === "number") setFontSize(saved.fontSize);
      if (typeof saved.lineHeight === "number") setLineHeight(saved.lineHeight);
      if (typeof saved.showVerseNumbers === "boolean") setShowVerseNumbers(saved.showVerseNumbers);
    } catch {
      // Ignore malformed state and continue with defaults.
    }
  }, []);

  useEffect(() => {
    setVersionId(resolvedVersionId);
  }, [resolvedVersionId]);

  useEffect(() => {
    const state: BibleReaderState = {
      book,
      chapter,
      language,
      versionId,
      fontSize,
      lineHeight,
      showVerseNumbers,
    };
    localStorage.setItem(BIBLE_READER_STATE_KEY, JSON.stringify(state));
  }, [book, chapter, language, versionId, fontSize, lineHeight, showVerseNumbers]);

  if (!sdkEnabled) {
    return (
      <div className="min-h-full p-4 md:p-8">
        <section className="max-w-4xl mx-auto rounded-3xl border border-border/50 bg-card/70 backdrop-blur-md shadow-xl overflow-hidden">
          <div className="px-6 md:px-8 py-6 bg-gradient-to-br from-amber-500/15 via-orange-500/10 to-transparent border-b border-border/40">
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground font-semibold">In-App Bible</p>
            <h1 className="mt-2 text-2xl md:text-3xl font-display font-bold flex items-center gap-2">
              <BookOpen className="w-6 h-6 text-accent" />
              Bible Reader Setup Needed
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Add your YouVersion app key to unlock the full in-app Bible reader experience.
            </p>
          </div>

          <div className="p-6 md:p-8 space-y-4">
            <div className="rounded-xl border border-border/40 bg-background/50 p-4">
              <p className="text-sm font-medium flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-accent" />
                Required env variable
              </p>
              <p className="text-sm text-muted-foreground mt-2">VITE_YV_APP_KEY=your_youversion_app_key</p>
            </div>

            <ol className="list-decimal list-inside space-y-2 text-sm text-foreground/90">
              <li>Create or update your local .env file at the project root.</li>
              <li>Add your YouVersion app key as VITE_YV_APP_KEY.</li>
              <li>Restart the dev/build process so Vite picks up the new env value.</li>
            </ol>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="min-h-full p-2 md:p-5 bg-[radial-gradient(circle_at_10%_10%,hsl(var(--accent)/0.1),transparent_35%),radial-gradient(circle_at_90%_90%,hsl(var(--accent)/0.08),transparent_40%)]">
      <div className="max-w-6xl mx-auto space-y-4">
        {!isOnline && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300 shadow-sm">
            You are offline. Bible content may not refresh until your connection is restored.
          </div>
        )}

        <section className="rounded-3xl border border-border/50 bg-card/92 backdrop-blur-md shadow-[0_20px_70px_-36px_hsl(var(--foreground)/0.45)] overflow-hidden">
          <div className="px-4 md:px-6 py-5 border-b border-border/40 bg-gradient-to-r from-amber-500/20 via-amber-500/8 to-transparent">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.23em] text-muted-foreground font-semibold">Read and Study</p>
                <h1 className="font-display text-2xl md:text-3xl font-bold flex items-center gap-2 mt-1 tracking-tight">
                  <BookOpen className="w-6 h-6 text-accent" />
                  Holy Bible
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Badge icon={Settings2} label="YouVersion Reader" />
                <Badge icon={Type} label={`Font ${fontSize}px`} />
                <Badge icon={Columns} label={`Line ${lineHeight.toFixed(1)}`} />
              </div>
            </div>
          </div>

          <div className="px-4 md:px-6 py-3 border-b border-border/40 bg-background/75 backdrop-blur-sm">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
              <label className="flex items-center justify-between gap-3 text-sm rounded-xl border border-border/50 bg-muted/20 px-3 py-2.5">
                <span className="text-muted-foreground text-xs uppercase tracking-wider">Language</span>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="h-8 rounded-md border border-border/60 bg-background px-2 text-xs"
                  aria-label="Bible language"
                >
                  {YV_LANGUAGE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex items-center justify-between gap-3 text-sm rounded-xl border border-border/50 bg-muted/20 px-3 py-2.5">
                <span className="text-muted-foreground text-xs uppercase tracking-wider">Font Size</span>
                <input
                  type="range"
                  min={14}
                  max={26}
                  step={1}
                  value={fontSize}
                  onChange={(e) => setFontSize(Number(e.target.value))}
                  className="w-28 md:w-32"
                />
              </label>

              <label className="flex items-center justify-between gap-3 text-sm rounded-xl border border-border/50 bg-muted/20 px-3 py-2.5">
                <span className="text-muted-foreground text-xs uppercase tracking-wider">Line Height</span>
                <input
                  type="range"
                  min={1.3}
                  max={2.2}
                  step={0.1}
                  value={lineHeight}
                  onChange={(e) => setLineHeight(Number(e.target.value))}
                  className="w-28 md:w-32"
                />
              </label>

              <label className="inline-flex items-center justify-between gap-2 text-sm rounded-xl border border-border/50 bg-muted/20 px-3 py-2.5">
                <Switch checked={showVerseNumbers} onCheckedChange={setShowVerseNumbers} />
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  {showVerseNumbers ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  Verse Numbers
                </span>
              </label>
            </div>
          </div>

          <BibleReader.Root
            book={book as any}
            chapter={chapter}
            versionId={versionId}
            onBookChange={(next) => setBook(String(next))}
            onChapterChange={(next) => setChapter(String(next))}
            onVersionChange={setVersionId}
            fontSize={fontSize}
            lineHeight={lineHeight}
            showVerseNumbers={showVerseNumbers}
            background={readerBackground}
          >
            <div className="grid grid-rows-[auto,1fr,auto] min-h-[70vh] bg-background/92">
              <BibleReader.Toolbar border="bottom" />

              <div className={cn("px-3 md:px-5 py-4 overflow-y-auto", "bg-[radial-gradient(circle_at_15%_15%,hsl(var(--accent)/0.08),transparent_38%),radial-gradient(circle_at_85%_75%,hsl(var(--accent)/0.05),transparent_44%)]")}>
                <div className="mx-auto max-w-3xl rounded-2xl border border-border/50 bg-background/96 shadow-[0_16px_40px_-24px_hsl(var(--foreground)/0.35)] p-4 md:p-6">
                  <BibleReader.Content />
                </div>
              </div>

              <BibleReader.Toolbar border="top" />
            </div>
          </BibleReader.Root>
        </section>
      </div>
    </div>
  );
}

function Badge({ icon: Icon, label }: { icon: typeof Settings2; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border/40 bg-background/70 px-2.5 py-1 text-muted-foreground">
      <Icon className="w-3.5 h-3.5" />
      {label}
    </span>
  );
}