import { format } from "date-fns";
import {
  Send,
  Share2,
  Plus,
  X,
  Check,
  Tags,
  BookOpen,
  Music,
  FileText,
  HandHeart,
  ExternalLink,
  CalendarDays,
  UserCircle2,
  Trophy,
  Flame,
  Asterisk,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  Mic,
  Clock,
} from "lucide-react";
import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScriptureInput } from "@/components/ScriptureInput";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { ScriptureSuggestionsList } from "@/components/ScriptureSuggestionsList";
import { PhotoUpload } from "@/components/PhotoUpload";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { PrayerToggle } from "@/components/PrayerToggle";
import { StreakBadge } from "@/components/StreakBadge";
import { ShareEntryCard } from "@/components/ShareEntryCard";
import { MilestoneCelebration } from "@/components/MilestoneCelebration";
import { LiveVoiceRecorder } from "@/components/VoiceRecorder";
import { AudioMemoRecorder } from "@/components/audio/AudioMemoRecorder";
import { SDUIRenderer, type SDUIBlockCallbacks } from "@/components/sdui/SDUIRenderer";
import { useGratitude } from "@/contexts/GratitudeContext";
import { useAchievements, STREAK_MILESTONES, ENTRY_MILESTONES } from "@/hooks/useAchievements";
import { useCustomCategories } from "@/hooks/useCustomCategories";
import { getRandomEncouragement } from "@/data/verses";
import type { GratitudeCategory } from "@/types/gratitude";
import type { SDUIScreen } from "@/types/sdui";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useNativeHaptics } from "@/hooks/useNativeHaptics";
import { useGratitudeVerseSuggestions } from "@/hooks/useGratitudeVerseSuggestions";
import { useAuth } from "@/contexts/AuthContext";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { supabase } from "@/integrations/supabase/client";

const PRESET_CATEGORIES_LIST: GratitudeCategory[] = [
  "Provision",
  "Healing",
  "Deliverance",
  "Calling",
  "Victory",
  "Relationships",
  "Spiritual Growth",
  "Answered Prayer",
  "Beauty in Creation",
  "Other",
];

// Offline-first typed SDUI fallback layouts so Today renders immediately on boot
const TODAY_RIGHT_RAIL_FALLBACK: SDUIScreen = {
  screenId: "today_right_rail",
  version: 1,
  ttlSeconds: 300,
  blocks: [
    {
      id: "fallback-verse-hero-desktop",
      component: "DAILY_VERSE_HERO",
      minAppVersion: "1.0.0",
      props: {
        eyebrow: "Verse of the Day",
        variant: "gold",
        showReflectButton: true,
        showReadChapterButton: true,
        readChapterRoute: "/bible",
      },
    },
    {
      id: "fallback-reflection-desktop",
      component: "GUIDED_REFLECTION_PROMPT",
      minAppVersion: "1.0.0",
      props: {
        eyebrow: "Guided Reflection",
        defaultCategory: "daily",
        allowedCategories: ["daily", "weekly", "deep", "scripture"],
        ctaLabel: "Use This Prompt",
      },
    },
    {
      id: "fallback-spotlight-desktop",
      component: "SANCTUARY_SPOTLIGHT_BANNER",
      minAppVersion: "1.0.0",
      props: {
        eyebrow: "Sanctuary Spotlight",
        title: "Build a Rhythm of Thanksgiving",
        description:
          "Join a guided challenge room and carve daily remembrances alongside your community.",
        ctaLabel: "Explore Challenges",
        tone: "sage",
        icon: "flame",
        badgeLabel: "Community",
        action: { type: "NAVIGATE", route: "/challenges" },
      },
    },
  ],
};

const TODAY_MOBILE_TOP_FALLBACK: SDUIScreen = {
  screenId: "today_mobile_top",
  version: 1,
  ttlSeconds: 300,
  blocks: [
    {
      id: "fallback-verse-hero-mobile",
      component: "DAILY_VERSE_HERO",
      minAppVersion: "1.0.0",
      props: {
        eyebrow: "Verse of the Day",
        variant: "parchment",
        showReflectButton: true,
        showReadChapterButton: true,
        readChapterRoute: "/bible",
      },
    },
  ],
};

const TODAY_MOBILE_BOTTOM_FALLBACK: SDUIScreen = {
  screenId: "today_mobile_bottom",
  version: 1,
  ttlSeconds: 300,
  blocks: [
    {
      id: "fallback-reflection-mobile",
      component: "GUIDED_REFLECTION_PROMPT",
      minAppVersion: "1.0.0",
      props: {
        eyebrow: "Guided Reflection",
        defaultCategory: "daily",
        allowedCategories: ["daily", "weekly", "deep", "scripture"],
        ctaLabel: "Use This Prompt",
      },
    },
    {
      id: "fallback-spotlight-mobile",
      component: "SANCTUARY_SPOTLIGHT_BANNER",
      minAppVersion: "1.0.0",
      props: {
        eyebrow: "Answered Prayers",
        title: "Revisit God's Faithfulness",
        description:
          "Pause to look back at the prayers you lifted up and celebrate every answered moment.",
        ctaLabel: "Open Prayer Wall",
        tone: "wood",
        icon: "heart",
        badgeLabel: "Sanctuary",
        action: { type: "NAVIGATE", route: "/prayers" },
      },
    },
  ],
};

function formatEntryTime(isoString?: string, timestamp?: number): string | null {
  try {
    const date = isoString ? new Date(isoString) : timestamp ? new Date(timestamp) : null;
    if (!date || Number.isNaN(date.getTime())) return null;
    return format(date, "h:mm a");
  } catch {
    return null;
  }
}

export default function TodayPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const isQuickAdd =
    searchParams.get("quick") === "true" || searchParams.get("quickAdd") === "true";
  const { addEntry, getTodayEntries, streak, entries, settings } = useGratitude();
  const { user, signOut } = useAuth();
  const {
    checkAndUnlockAchievements,
    isStreakShieldAvailable,
    activateStreakShield,
    getStreakShieldStatus,
  } = useAchievements();
  const { customCategories } = useCustomCategories();
  const { toast } = useToast();
  const { impact, notification: hapticNotification } = useNativeHaptics();

  const [content, setContent] = useState("");
  const [categories, setCategories] = useState<GratitudeCategory[]>([]);
  const [scripture, setScripture] = useState("");
  const [showScriptureDrawer, setShowScriptureDrawer] = useState(false);
  const [photo, setPhoto] = useState<string | undefined>();
  const [isPrayerRequest, setIsPrayerRequest] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | undefined>();
  const [showSuccess, setShowSuccess] = useState(false);
  const [showAllTodayEntries, setShowAllTodayEntries] = useState(false);
  const [milestoneData, setMilestoneData] = useState<{
    milestone: number;
    type: "streak" | "entries";
    isOpen: boolean;
  } | null>(null);
  const [showStreakOverlay, setShowStreakOverlay] = useState(false);
  const [showProfileOverlay, setShowProfileOverlay] = useState(false);
  const [isHoldingMysteryRestore, setIsHoldingMysteryRestore] = useState(false);
  const [mysteryRestoreProgress, setMysteryRestoreProgress] = useState(0);
  const [showWorshipPrompt, setShowWorshipPrompt] = useState(false);
  const [worshipType, setWorshipType] = useState<"hymn" | "prayer" | null>(null);
  const [profileDisplayName, setProfileDisplayName] = useState<string | null>(null);
  const [profileAvatarUrl, setProfileAvatarUrl] = useState<string | null>(null);
  const preferredVersion = settings.scripture.preferredVersion;
  const verseSuggestions = useGratitudeVerseSuggestions(content, 3, preferredVersion);

  const composerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const draftTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const mysteryRestoreHoldRef = useRef<number | null>(null);
  const mysteryRestoreIntervalRef = useRef<number | null>(null);
  const mysteryRestoreHalfPulseRef = useRef(false);

  const todayEntries = getTodayEntries();
  const visibleTodayEntries = showAllTodayEntries ? todayEntries : todayEntries.slice(0, 3);
  const streakShieldStatus = getStreakShieldStatus?.() || {
    canUse: false,
    mode: null as "protect_today" | "restore_48h" | null,
    protectedDate: null,
    hoursLeft: null,
    reason: null,
  };
  const today = format(new Date(), "EEEE, MMMM d, yyyy");
  const activeDates = useMemo(() => {
    const unique = [...new Set(entries.map((entry) => entry.date))];
    return unique.map((date) => new Date(`${date}T12:00:00`));
  }, [entries]);
  const profileName =
    profileDisplayName ||
    (user?.user_metadata?.display_name as string | undefined) ||
    user?.email?.split("@")[0] ||
    "Shepherd";
  const profileAvatarIsImage =
    !!profileAvatarUrl &&
    (profileAvatarUrl.startsWith("http://") ||
      profileAvatarUrl.startsWith("https://") ||
      profileAvatarUrl.startsWith("data:image/"));
  const profileInitials =
    profileName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((value) => value[0]?.toUpperCase())
      .join("") || "TS";
  const profileAvatarFallback = profileAvatarIsImage
    ? profileInitials
    : profileAvatarUrl || profileInitials;

  const focusComposer = useCallback(() => {
    composerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => {
      textareaRef.current?.focus();
    }, 220);
  }, []);

  const handleReflectVerse = useCallback(
    (reference: string) => {
      setScripture(reference);
      setShowScriptureDrawer(true);
      focusComposer();
      toast({
        title: "Scripture attached",
        description: `Reflecting on ${reference}.`,
      });
    },
    [focusComposer, toast]
  );

  const handleUsePrompt = useCallback(
    (text: string) => {
      setContent((prev) => (prev ? `${prev}\n\n${text}` : text));
      focusComposer();
    },
    [focusComposer]
  );

  const sduiCallbacks = useMemo<SDUIBlockCallbacks>(
    () => ({
      onReflectVerse: handleReflectVerse,
      onUsePrompt: handleUsePrompt,
    }),
    [handleReflectVerse, handleUsePrompt]
  );

  // Fallback listeners in case SDUI blocks emit events without callbacks
  useEffect(() => {
    const onReflectEvent = (event: Event) => {
      const reference = (event as CustomEvent<{ reference?: string }>).detail?.reference;
      if (reference) handleReflectVerse(reference);
    };
    const onPromptEvent = (event: Event) => {
      const text = (event as CustomEvent<{ text?: string }>).detail?.text;
      if (text) handleUsePrompt(text);
    };
    window.addEventListener("thestaff:reflect-verse", onReflectEvent);
    window.addEventListener("thestaff:use-prompt", onPromptEvent);
    return () => {
      window.removeEventListener("thestaff:reflect-verse", onReflectEvent);
      window.removeEventListener("thestaff:use-prompt", onPromptEvent);
    };
  }, [handleReflectVerse, handleUsePrompt]);

  // Auto-save draft immediately on every change (debounced to 500ms)
  useEffect(() => {
    if (content || categories.length > 0 || scripture || photo || audioUrl || isPrayerRequest) {
      draftTimeoutRef.current = setTimeout(() => {
        localStorage.setItem(
          "gratitude_draft",
          JSON.stringify({
            content,
            categories,
            scripture,
            photo,
            audioUrl,
            isPrayerRequest,
            savedAt: Date.now(),
          })
        );
      }, 500);
    }

    return () => {
      if (draftTimeoutRef.current) {
        clearTimeout(draftTimeoutRef.current);
      }
    };
  }, [content, categories, scripture, photo, audioUrl, isPrayerRequest]);

  const clearMysteryRestoreHold = useCallback(() => {
    if (mysteryRestoreHoldRef.current !== null) {
      window.clearTimeout(mysteryRestoreHoldRef.current);
      mysteryRestoreHoldRef.current = null;
    }
    if (mysteryRestoreIntervalRef.current !== null) {
      window.clearInterval(mysteryRestoreIntervalRef.current);
      mysteryRestoreIntervalRef.current = null;
    }
    setIsHoldingMysteryRestore(false);
    setMysteryRestoreProgress(0);
    mysteryRestoreHalfPulseRef.current = false;
  }, []);

  const startMysteryRestoreHold = useCallback(() => {
    clearMysteryRestoreHold();
    setIsHoldingMysteryRestore(true);
    const startedAt = performance.now();
    mysteryRestoreIntervalRef.current = window.setInterval(() => {
      const elapsed = performance.now() - startedAt;
      const progress = Math.min(1, elapsed / 1000);
      setMysteryRestoreProgress(progress);
      if (progress >= 0.5 && !mysteryRestoreHalfPulseRef.current) {
        mysteryRestoreHalfPulseRef.current = true;
        void impact("light");
      }
    }, 16);
    mysteryRestoreHoldRef.current = window.setTimeout(() => {
      void impact("medium");
      void activateStreakShield();
      if (mysteryRestoreIntervalRef.current !== null) {
        window.clearInterval(mysteryRestoreIntervalRef.current);
        mysteryRestoreIntervalRef.current = null;
      }
      setIsHoldingMysteryRestore(false);
      setMysteryRestoreProgress(0);
      mysteryRestoreHoldRef.current = null;
    }, 1000);
  }, [clearMysteryRestoreHold, impact, activateStreakShield]);

  useEffect(() => {
    return () => {
      clearMysteryRestoreHold();
    };
  }, [clearMysteryRestoreHold]);

  // Also save immediately when user leaves/closes the page
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (content || categories.length > 0 || scripture || photo || audioUrl || isPrayerRequest) {
        localStorage.setItem(
          "gratitude_draft",
          JSON.stringify({
            content,
            categories,
            scripture,
            photo,
            audioUrl,
            isPrayerRequest,
            savedAt: Date.now(),
          })
        );
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("pagehide", handleBeforeUnload);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        handleBeforeUnload();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("pagehide", handleBeforeUnload);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [content, categories, scripture, photo, audioUrl, isPrayerRequest]);

  // Load draft on mount
  useEffect(() => {
    const draft = localStorage.getItem("gratitude_draft");
    if (draft) {
      try {
        const parsed = JSON.parse(draft);
        if (Date.now() - parsed.savedAt < 86400000) {
          setContent(parsed.content || "");
          setCategories(parsed.categories || []);
          setScripture(parsed.scripture || "");
          if (parsed.scripture) setShowScriptureDrawer(true);
          setPhoto(parsed.photo);
          setAudioUrl(parsed.audioUrl);
          setIsPrayerRequest(parsed.isPrayerRequest || false);
        }
      } catch {
        // Ignore parse errors
      }
    }
  }, []);

  useEffect(() => {
    const loadProfile = async () => {
      if (!user?.id) {
        setProfileDisplayName(null);
        setProfileAvatarUrl(null);
        return;
      }

      const { data } = await supabase
        .from("profiles")
        .select("display_name, avatar_url")
        .eq("id", user.id)
        .single();

      setProfileDisplayName(data?.display_name || null);
      setProfileAvatarUrl(data?.avatar_url || null);
    };

    loadProfile();
  }, [user?.id]);

  // Quick-add mode: auto-focus textarea and scroll to it
  useEffect(() => {
    if (isQuickAdd && textareaRef.current) {
      setTimeout(() => {
        textareaRef.current?.focus();
        textareaRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 300);
    }
  }, [isQuickAdd]);

  const allCategories = useMemo(() => {
    const custom = customCategories.map((c) => c.name as GratitudeCategory);
    return [...new Set([...PRESET_CATEGORIES_LIST, ...custom])];
  }, [customCategories]);

  const handleCategoryToggle = (category: GratitudeCategory) => {
    void impact("light");
    setCategories((prev) => {
      const isSelected = prev.includes(category);
      if (isSelected) {
        return prev.filter((c) => c !== category);
      }
      if (prev.length >= 3) {
        toast({
          title: "Limit Reached",
          description: "You can select up to 3 categories.",
        });
        return prev;
      }
      return [...prev, category];
    });
  };

  const playCarvingSound = () => {
    const audio = new Audio("/sounds/carving.mp3");
    audio.volume = 0.6;
    audio.play().catch(() => {
      /* Audio blocked */
    });
  };

  const handleSubmit = async () => {
    if (!content.trim()) return;

    setIsSubmitting(true);

    // Haptic feedback on submission
    impact("medium");

    // Clear draft
    localStorage.removeItem("gratitude_draft");

    // Play sound effect
    playCarvingSound();

    // Add entry
    addEntry(
      content.trim(),
      categories.length > 0 ? categories : ["Other"],
      scripture.trim() ? { reference: scripture.trim() } : undefined,
      photo,
      isPrayerRequest,
      audioUrl
    );

    // Check for achievements and milestones
    const newEntryCount = entries.length + 1;
    const newStreak =
      streak.currentStreak + (streak.lastEntryDate !== format(new Date(), "yyyy-MM-dd") ? 1 : 0);

    // Check for milestone celebrations
    const streakMilestone = STREAK_MILESTONES.find((m) => m === newStreak);
    const entryMilestone = ENTRY_MILESTONES.find((m) => m === newEntryCount);

    if (streakMilestone) {
      setTimeout(() => {
        hapticNotification("success");
        setMilestoneData({ milestone: streakMilestone, type: "streak", isOpen: true });
      }, 500);
    } else if (entryMilestone) {
      setTimeout(() => {
        hapticNotification("success");
        setMilestoneData({ milestone: entryMilestone, type: "entries", isOpen: true });
      }, 500);
    }

    // Check achievements
    setTimeout(() => {
      checkAndUnlockAchievements(
        [
          ...entries,
          {
            id: "temp",
            date: format(new Date(), "yyyy-MM-dd"),
            timestamp: Date.now(),
            content: content.trim(),
            categories: categories.length > 0 ? categories : ["Other"],
            scripture: scripture.trim()
              ? { reference: scripture.trim(), book: "", chapter: 0, verse: 0 }
              : undefined,
            photo,
            audioUrl,
            isPrayerRequest,
            isAnswered: false,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        ],
        newStreak
      );
    }, 1000);

    // Show success
    setTimeout(() => {
      setIsSubmitting(false);
      setShowSuccess(true);
      setContent("");
      setCategories([]);
      setScripture("");
      setShowScriptureDrawer(false);
      setPhoto(undefined);
      setAudioUrl(undefined);
      setIsPrayerRequest(false);

      toast({
        title: "Thanks be to God! ✨",
        description: getRandomEncouragement(),
      });

      if (isQuickAdd) {
        setSearchParams({}, { replace: true });
      }

      setTimeout(() => {
        setShowSuccess(false);
        if (!streakMilestone && !entryMilestone) {
          setShowWorshipPrompt(true);
        }
      }, 2000);
    }, 300);
  };

  const hasActiveMeta =
    categories.length > 0 || Boolean(scripture.trim()) || Boolean(photo);

  return (
    <div className="page-shell pb-8 lg:pb-12">
      {/* Editorial Sanctuary Header */}
      <header className="page-hero pt-5 pb-4 lg:pt-8 lg:pb-6">
        <div className="page-hero-inner max-w-7xl">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="text-center lg:text-left">
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-[0.2em]">
                {today}
              </p>
              <h1 className="page-title mt-1.5 text-staff-wood dark:text-foreground tracking-tight">
                What are you{" "}
                <span className="italic font-semibold text-brand-gold">grateful</span> for?
              </h1>
              <p className="page-subtitle mt-2 max-w-[65ch] mx-auto lg:mx-0">
                Capture one clear remembrance before the day closes.
              </p>
            </div>

            {/* Desktop only — mobile displays Streak & Avatar in the sticky AppLayout header */}
            <div className="hidden lg:flex items-center justify-end gap-2.5">
              <Button
                variant="outline"
                className="min-h-[44px] rounded-full px-4 gap-2 border-border/60 bg-card/80 backdrop-blur-sm hover:bg-card hover:border-brand-gold/40 shadow-sm"
                onClick={() => {
                  void impact("light");
                  setShowStreakOverlay(true);
                }}
                aria-label="Open streak calendar overlay"
              >
                <Flame className="w-4 h-4 text-brand-gold" />
                <span className="text-sm font-semibold">
                  {streak.currentStreak} day{streak.currentStreak === 1 ? "" : "s"}
                </span>
              </Button>

              <Button
                variant="outline"
                className="min-h-[44px] rounded-full pl-2 pr-3 gap-2 border-border/60 bg-card/80 backdrop-blur-sm hover:bg-card hover:border-brand-gold/40 shadow-sm"
                onClick={() => {
                  void impact("light");
                  setShowProfileOverlay(true);
                }}
                aria-label="Open profile overlay"
              >
                <Avatar className="h-7 w-7 border border-border/60">
                  {profileAvatarIsImage ? (
                    <AvatarImage src={profileAvatarUrl || undefined} alt={profileName} />
                  ) : null}
                  <AvatarFallback className="text-[11px] bg-brand-gold/15 text-brand-gold font-semibold">
                    {profileAvatarFallback}
                  </AvatarFallback>
                </Avatar>
                <UserCircle2 className="w-4 h-4 text-muted-foreground" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content — Asymmetric 12-Column Editorial Grid on Desktop, Single-Column Flow on Mobile */}
      <div className="max-w-7xl mx-auto px-4 md:px-6 space-y-6">
        {/* Mobile Top SDUI Slot (Daily Verse Hero) */}
        <div className="lg:hidden">
          <SDUIRenderer
            screenKey="today_mobile_top"
            fallbackLayout={TODAY_MOBILE_TOP_FALLBACK}
            callbacks={sduiCallbacks}
            className="space-y-4"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8 items-start">
          {/* Left Column (7 cols on desktop): Sacred Capture Composer + Today's Blessings */}
          <div className="lg:col-span-7 space-y-8">
            {/* 1. Streamlined Gratitude Composer (Client-Core Component) */}
            <motion.section
              ref={composerRef}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
              className="relative group"
            >
              {/* Soft warm parchment aura */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-1 rounded-[1.4rem] bg-gradient-to-br from-brand-gold/12 via-brand-gold-soft/6 to-transparent blur-xl opacity-50 group-focus-within:opacity-85 transition-opacity duration-500"
              />

              <div className="relative surface-panel overflow-hidden transition-all duration-300 group-focus-within:border-brand-gold/45">
                {/* Main Writing Canvas */}
                <div className="p-5 md:p-6 pb-4 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                      Sacred Capture
                    </span>
                    {isPrayerRequest && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-gold/35 bg-brand-gold/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-brand-gold">
                        <HandHeart className="h-3 w-3" />
                        Prayer Request
                      </span>
                    )}
                  </div>

                  <Textarea
                    ref={textareaRef}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="I am thankful for..."
                    className="min-h-[120px] resize-none font-body text-[1rem] md:text-[1.05rem] leading-relaxed bg-transparent border-0 focus-visible:ring-0 focus-visible:ring-offset-0 p-0 placeholder:text-muted-foreground/45"
                  />

                  {/* Live Scripture Suggestions (preserved) */}
                  <AnimatePresence>
                    {content.trim().length >= 8 && verseSuggestions.length > 0 && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="rounded-xl border border-brand-gold/25 bg-brand-gold/6 p-3">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-gold mb-2">
                            Scripture suggestions
                          </p>
                          <ScriptureSuggestionsList
                            suggestions={verseSuggestions}
                            preferredVersion={preferredVersion}
                            onSelect={(ref) => {
                              setScripture(ref);
                              setShowScriptureDrawer(true);
                            }}
                          />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Compact Selected Metadata / Attachments Preview Strip */}
                  <AnimatePresence>
                    {hasActiveMeta && (
                      <motion.div
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        className="flex flex-wrap items-center gap-2 pt-1"
                      >
                        {categories.map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => handleCategoryToggle(cat)}
                            className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-brand-gold/30 bg-brand-gold/10 px-3 py-1 text-xs font-medium text-brand-gold hover:bg-brand-gold/20 transition-colors"
                          >
                            {cat}
                            <X className="w-3 h-3" />
                          </button>
                        ))}

                        {scripture.trim() && (
                          <div className="inline-flex min-h-[32px] items-center gap-1 rounded-full border border-staff-wood/25 bg-staff-wood/10 pl-3 pr-1.5 py-1 text-xs font-medium text-staff-wood">
                            <button
                              type="button"
                              onClick={() => setShowScriptureDrawer(true)}
                              className="inline-flex items-center gap-1.5 hover:underline underline-offset-2"
                            >
                              <BookOpen className="w-3 h-3 shrink-0" />
                              <span>{scripture.trim()}</span>
                            </button>
                            <button
                              type="button"
                              aria-label="Remove scripture reference"
                              onClick={() => setScripture("")}
                              className="inline-flex h-5 w-5 items-center justify-center rounded-full hover:bg-staff-wood/20 transition-colors"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        )}

                        {photo && (
                          <div className="relative inline-block">
                            <img
                              src={photo}
                              alt="Attached remembrance photo"
                              className="h-14 w-14 rounded-xl object-cover border border-border/60 shadow-sm"
                            />
                            <button
                              type="button"
                              onClick={() => setPhoto(undefined)}
                              aria-label="Remove attached photo"
                              className="absolute -top-1.5 -right-1.5 h-6 w-6 flex items-center justify-center rounded-full bg-destructive text-destructive-foreground shadow-md hover:bg-destructive/90 transition-colors"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Progressive Disclosure: Scripture Reference Input */}
                  <AnimatePresence initial={false}>
                    {showScriptureDrawer && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="rounded-xl border border-border/60 bg-background/60 p-3.5 mt-1">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                              Attach Scripture
                            </span>
                            <button
                              type="button"
                              onClick={() => setShowScriptureDrawer(false)}
                              aria-label="Collapse scripture input"
                              className="inline-flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                            >
                              <ChevronUp className="h-4 w-4" />
                            </button>
                          </div>
                          <ScriptureInput
                            value={scripture}
                            onChange={setScripture}
                            preferredVersion={preferredVersion}
                          />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Compact Action Dock Toolbar */}
                <div className="border-t border-border/50 bg-parchment/60 dark:bg-muted/25 px-4 py-3.5 md:px-6 flex flex-col gap-3">
                  {/* Intentional, Uniform Action Pills (min-h-[40px] px-3 text-xs) */}
                  <div className="flex flex-wrap items-center gap-2">
                    {/* 1. + Category Popover (max 3) */}
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          className={cn(
                            "min-h-[40px] h-10 rounded-full px-3 gap-1.5 text-xs font-medium border transition-all",
                            categories.length > 0
                              ? "border-brand-gold/45 bg-brand-gold/12 text-foreground hover:bg-brand-gold/20 font-semibold"
                              : "border-border/60 bg-background/70 text-muted-foreground hover:border-brand-gold/40 hover:text-foreground"
                          )}
                        >
                          {categories.length > 0 ? (
                            <Tags className="w-3.5 h-3.5 text-brand-gold shrink-0" />
                          ) : (
                            <Plus className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>Category</span>
                          {categories.length > 0 && (
                            <span className="ml-0.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-gold text-primary-foreground px-1 text-[10px] font-bold">
                              {categories.length}
                            </span>
                          )}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-64 p-1.5 rounded-2xl border-border/60" align="start">
                        <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground border-b border-border/40 mb-1">
                          Categories (max 3)
                        </div>
                        <div className="flex flex-col gap-0.5 max-h-60 overflow-y-auto p-0.5">
                          {allCategories.map((cat) => {
                            const selected = categories.includes(cat);
                            return (
                              <button
                                key={cat}
                                type="button"
                                onClick={() => handleCategoryToggle(cat)}
                                className={cn(
                                  "w-full text-left px-3 min-h-[40px] text-sm rounded-xl flex items-center justify-between transition-colors",
                                  selected
                                    ? "bg-brand-gold/12 text-brand-gold font-semibold"
                                    : "hover:bg-muted text-foreground/85"
                                )}
                              >
                                <span>{cat}</span>
                                {selected && <Check className="w-4 h-4 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      </PopoverContent>
                    </Popover>

                    {/* 2. Scripture Toggle */}
                    <Button
                      type="button"
                      variant="outline"
                      aria-expanded={showScriptureDrawer}
                      onClick={() => {
                        void impact("light");
                        setShowScriptureDrawer((open) => !open);
                      }}
                      className={cn(
                        "min-h-[40px] h-10 rounded-full px-3 gap-1.5 text-xs font-medium border transition-all",
                        showScriptureDrawer || scripture.trim()
                          ? "border-brand-gold/45 bg-brand-gold/12 text-foreground hover:bg-brand-gold/20 font-semibold"
                          : "border-border/60 bg-background/70 text-muted-foreground hover:border-brand-gold/40 hover:text-foreground"
                      )}
                    >
                      <BookOpen
                        className={cn(
                          "w-3.5 h-3.5 shrink-0",
                          (showScriptureDrawer || scripture.trim()) && "text-brand-gold"
                        )}
                      />
                      <span>Scripture</span>
                      {scripture.trim() && (
                        <span
                          className="h-1.5 w-1.5 rounded-full bg-brand-gold shrink-0"
                          aria-label="Scripture attached"
                        />
                      )}
                    </Button>

                    {/* 3. Photo */}
                    <PhotoUpload value={photo} onChange={setPhoto} compact hidePreview />

                    {/* 4. Voice (Memo + Dictate, uniform pill styling) */}
                    <AudioMemoRecorder
                      onAudioSaved={(url) => setAudioUrl(url)}
                      existingUrl={audioUrl}
                      onRemove={() => setAudioUrl(undefined)}
                      compact
                    />
                    <LiveVoiceRecorder
                      compact
                      onTranscript={(text) =>
                        setContent((prev) => (prev ? `${prev} ${text}` : text))
                      }
                    />

                    {/* 5. Prayer Request Toggle Pill */}
                    <PrayerToggle
                      checked={isPrayerRequest}
                      onChange={(checked) => {
                        void impact("light");
                        setIsPrayerRequest(checked);
                      }}
                      compact
                    />
                  </div>

                  {/* Primary CTA Row — solid rich wood-brown */}
                  <div className="flex items-center justify-end pt-1">
                    <motion.div
                      whileTap={{ scale: 0.97 }}
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      className="w-full sm:w-auto"
                    >
                      <Button
                        type="button"
                        onClick={handleSubmit}
                        disabled={!content.trim() || isSubmitting}
                        className={cn(
                          "w-full sm:w-auto min-h-[46px] px-7 rounded-full gap-2.5 text-sm font-semibold tracking-wide transition-all duration-200 border-0",
                          showSuccess
                            ? "cta-carve-success"
                            : "bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm",
                          "disabled:opacity-55 disabled:shadow-none"
                        )}
                      >
                        {isSubmitting ? (
                          <span className="animate-spin">✦</span>
                        ) : showSuccess ? (
                          <Check className="w-4 h-4" />
                        ) : (
                          <Send className="w-4 h-4" />
                        )}
                        {isSubmitting
                          ? "Carving..."
                          : showSuccess
                            ? "Marked"
                            : "Carve a Remembrance"}
                      </Button>
                    </motion.div>
                  </div>
                </div>
              </div>
            </motion.section>

            {/* 2. Today's Blessings — Keepsake Cards */}
            {todayEntries.length > 0 && (
              <section className="space-y-4 pt-2">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2.5">
                    <h2 className="font-display text-xl font-bold tracking-tight text-staff-wood dark:text-foreground">
                      Today's Blessings
                    </h2>
                    <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-full border border-brand-gold/30 bg-brand-gold/12 px-2 text-xs font-bold text-brand-gold">
                      {todayEntries.length}
                    </span>
                  </div>
                </div>

                <div className="grid gap-3.5">
                  <AnimatePresence initial={false}>
                    {visibleTodayEntries.map((entry, idx) => {
                      const entryTime = formatEntryTime(entry.createdAt, entry.timestamp);
                      return (
                        <motion.article
                          key={entry.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{
                            type: "spring",
                            stiffness: 380,
                            damping: 30,
                            delay: Math.min(idx * 0.04, 0.16),
                          }}
                          className="keepsake-card group p-5 pl-6"
                        >
                          {/* Subtle Left Accent Bar */}
                          <span
                            aria-hidden="true"
                            className={cn(
                              "absolute left-0 top-3.5 bottom-3.5 w-1 rounded-r-full transition-all duration-300",
                              entry.isPrayerRequest
                                ? "bg-brand-gold shadow-[0_0_10px_hsl(var(--brand-gold)/0.45)]"
                                : "bg-staff-wood/70 group-hover:bg-staff-wood"
                            )}
                          />

                          {/* Entry Header Badges */}
                          {(entry.isPrayerRequest || entryTime || entry.photo || entry.audioUrl) && (
                            <div className="flex flex-wrap items-center gap-2 mb-2.5">
                              {entry.isPrayerRequest && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-brand-gold/35 bg-brand-gold/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-gold">
                                  <HandHeart className="w-3 h-3" />
                                  Prayer Request
                                </span>
                              )}
                              {entryTime && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                                  <Clock className="w-3 h-3" />
                                  {entryTime}
                                </span>
                              )}
                              {entry.photo && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-secondary/70 px-2 py-0.5 text-[10px] font-medium text-secondary-foreground">
                                  <ImageIcon className="w-3 h-3" />
                                  Photo
                                </span>
                              )}
                              {entry.audioUrl && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-secondary/70 px-2 py-0.5 text-[10px] font-medium text-secondary-foreground">
                                  <Mic className="w-3 h-3" />
                                  Memo
                                </span>
                              )}
                            </div>
                          )}

                          {/* Keepsake Body Copy */}
                          <p className="text-[0.95rem] leading-relaxed text-foreground font-body max-w-[65ch]">
                            {entry.content}
                          </p>

                          {/* Footer: Categories, Scripture Pill & Share Action */}
                          <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-3 border-t border-border/45">
                            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                              {entry.categories.slice(0, 3).map((cat) => (
                                <span
                                  key={cat}
                                  className="text-[11px] font-medium px-2.5 py-1 rounded-full border border-border/50 bg-secondary/65 text-secondary-foreground"
                                >
                                  {cat}
                                </span>
                              ))}

                              {entry.scripture?.reference && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full border border-brand-gold/30 bg-brand-gold/10 text-brand-gold">
                                  <BookOpen className="w-3 h-3 shrink-0" />
                                  {entry.scripture.reference}
                                </span>
                              )}
                            </div>

                            <ShareEntryCard
                              entry={entry}
                              trigger={
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="min-h-[44px] px-3.5 rounded-full gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-secondary/70"
                                >
                                  <Share2 className="w-3.5 h-3.5" />
                                  Share
                                </Button>
                              }
                            />
                          </div>
                        </motion.article>
                      );
                    })}
                  </AnimatePresence>

                  {todayEntries.length > 3 && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        void impact("light");
                        setShowAllTodayEntries((prev) => !prev);
                      }}
                      className="w-full min-h-[44px] rounded-full gap-1.5 text-xs font-semibold border-border/60 bg-card/70 hover:bg-card text-muted-foreground hover:text-foreground"
                    >
                      {showAllTodayEntries ? (
                        <>
                          Show fewer entries
                          <ChevronUp className="w-4 h-4" />
                        </>
                      ) : (
                        <>
                          View all {todayEntries.length} entries
                          <ChevronDown className="w-4 h-4" />
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </section>
            )}

            {/* Mobile Bottom SDUI Slot (Guided Reflection + Spotlight) */}
            <div className="lg:hidden pt-2">
              <SDUIRenderer
                screenKey="today_mobile_bottom"
                fallbackLayout={TODAY_MOBILE_BOTTOM_FALLBACK}
                callbacks={sduiCallbacks}
                className="space-y-4"
              />
            </div>
          </div>

          {/* Right Column (5 cols on desktop): Server-Driven Editorial Rail */}
          <aside className="hidden lg:block lg:col-span-5 lg:sticky lg:top-6">
            <SDUIRenderer
              screenKey="today_right_rail"
              fallbackLayout={TODAY_RIGHT_RAIL_FALLBACK}
              callbacks={sduiCallbacks}
              className="space-y-5"
            />
          </aside>
        </div>
      </div>

      {/* Milestone Celebration */}
      {milestoneData && (
        <MilestoneCelebration
          milestone={milestoneData.milestone}
          type={milestoneData.type}
          isOpen={milestoneData.isOpen}
          onClose={() => setMilestoneData(null)}
        />
      )}

      {/* Streak Calendar Overlay */}
      <Dialog open={showStreakOverlay} onOpenChange={setShowStreakOverlay}>
        <DialogContent className="sm:max-w-lg rounded-2xl border-border/60">
          <DialogHeader>
            <DialogTitle className="font-display flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-brand-gold" />
              Streak Calendar
            </DialogTitle>
            <DialogDescription>
              Tap a day to review your consistency. Highlighted days are days you were active.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-border/50 bg-parchment/70 dark:bg-muted/30 p-3 text-center">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Current</p>
                <p className="text-xl font-bold text-brand-gold">{streak.currentStreak}</p>
              </div>
              <div className="rounded-xl border border-border/50 bg-parchment/70 dark:bg-muted/30 p-3 text-center">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Longest</p>
                <p className="text-xl font-bold text-staff-wood dark:text-foreground">
                  {streak.longestStreak}
                </p>
              </div>
              <div className="rounded-xl border border-border/50 bg-parchment/70 dark:bg-muted/30 p-3 text-center">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  Active Days
                </p>
                <p className="text-xl font-bold">{activeDates.length}</p>
              </div>
            </div>

            <div className="rounded-xl border border-border/50 bg-card/80 p-2">
              <Calendar
                mode="single"
                className="w-full"
                modifiers={{
                  active: activeDates,
                }}
                modifiersClassNames={{
                  active: "bg-brand-gold/20 text-brand-gold font-semibold",
                }}
              />
            </div>

            <div className="rounded-xl border border-border/50 bg-muted/20 p-3">
              <div className="flex items-center justify-between gap-3">
                <StreakBadge
                  currentStreak={streak.currentStreak}
                  longestStreak={streak.longestStreak}
                  streakShieldAvailable={isStreakShieldAvailable()}
                  onUseShield={activateStreakShield}
                  showShield
                />
                {streakShieldStatus.canUse && streakShieldStatus.mode === "restore_48h" && (
                  <div className="relative">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "pointer-events-none absolute -inset-0.5 rounded-full",
                        isHoldingMysteryRestore ? "opacity-100" : "opacity-0"
                      )}
                      style={{
                        background: `conic-gradient(from 270deg, hsl(var(--brand-gold)) ${mysteryRestoreProgress * 360}deg, hsl(var(--muted-foreground) / 0.2) 0deg)`,
                        WebkitMask:
                          "radial-gradient(farthest-side, transparent calc(100% - 2px), hsl(var(--foreground)) 0)",
                        mask: "radial-gradient(farthest-side, transparent calc(100% - 2px), hsl(var(--foreground)) 0)",
                        transition: "opacity 120ms ease",
                      }}
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      onPointerDown={startMysteryRestoreHold}
                      onPointerUp={clearMysteryRestoreHold}
                      onPointerLeave={clearMysteryRestoreHold}
                      onPointerCancel={clearMysteryRestoreHold}
                      aria-label="Special streak action"
                      className={cn(
                        "h-7 w-7 rounded-full text-muted-foreground/30 hover:text-muted-foreground/70",
                        isHoldingMysteryRestore && "text-muted-foreground/80"
                      )}
                    >
                      <Asterisk className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Profile Overlay */}
      <Dialog open={showProfileOverlay} onOpenChange={setShowProfileOverlay}>
        <DialogContent className="sm:max-w-md rounded-2xl border-border/60">
          <DialogHeader>
            <DialogTitle className="font-display flex items-center gap-2">
              <UserCircle2 className="w-5 h-5 text-brand-gold" />
              Profile
            </DialogTitle>
            <DialogDescription>Manage your identity and account access.</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="rounded-xl border border-border/50 bg-parchment/70 dark:bg-card/80 p-4 flex items-center gap-3">
              <Avatar className="h-11 w-11 border border-border/60">
                {profileAvatarIsImage ? (
                  <AvatarImage src={profileAvatarUrl || undefined} alt={profileName} />
                ) : null}
                <AvatarFallback className="bg-brand-gold/15 text-brand-gold font-semibold">
                  {profileAvatarFallback}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="font-semibold leading-tight truncate">{profileName}</p>
                <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-border/50 bg-muted/25 p-3 text-center">
                <p className="text-[11px] text-muted-foreground uppercase tracking-wider">
                  Entries
                </p>
                <p className="text-lg font-semibold">{entries.length}</p>
              </div>
              <div className="rounded-xl border border-border/50 bg-muted/25 p-3 text-center">
                <p className="text-[11px] text-muted-foreground uppercase tracking-wider">
                  Best Streak
                </p>
                <p className="text-lg font-semibold flex items-center justify-center gap-1">
                  <Trophy className="w-4 h-4 text-brand-gold" />
                  {streak.longestStreak}
                </p>
              </div>
            </div>
          </div>

          <DialogFooter className="sm:justify-between gap-2">
            <Button
              variant="outline"
              className="w-full sm:w-auto min-h-[44px] rounded-full"
              onClick={() => setShowProfileOverlay(false)}
            >
              Close
            </Button>
            <Button
              variant="destructive"
              className="w-full sm:w-auto min-h-[44px] rounded-full"
              onClick={async () => {
                await signOut();
                setShowProfileOverlay(false);
              }}
            >
              Sign Out
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Worship Prompt Dialog */}
      <Dialog open={showWorshipPrompt} onOpenChange={setShowWorshipPrompt}>
        <DialogContent className="sm:max-w-md rounded-2xl border-border/60">
          <DialogHeader>
            <DialogTitle className="text-center font-display text-xl">
              Respond in Worship
            </DialogTitle>
            <DialogDescription className="text-center">
              "True worship comes from remembering who God is."
            </DialogDescription>
          </DialogHeader>

          {!worshipType ? (
            <div className="grid gap-3 py-4">
              <Button
                variant="outline"
                className="h-auto min-h-[56px] py-3.5 justify-start gap-4 rounded-xl border-border/60"
                onClick={() => window.open("https://open.spotify.com/search/worship", "_blank")}
              >
                <div className="p-2.5 bg-secondary text-secondary-foreground rounded-full">
                  <Music className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <div className="font-semibold">Listen to Worship</div>
                  <div className="text-xs text-muted-foreground">Open Spotify playlist</div>
                </div>
                <ExternalLink className="w-4 h-4 ml-auto text-muted-foreground" />
              </Button>

              <Button
                variant="outline"
                className="h-auto min-h-[56px] py-3.5 justify-start gap-4 rounded-xl border-border/60"
                onClick={() => setWorshipType("hymn")}
              >
                <div className="p-2.5 bg-staff-wood/12 text-staff-wood rounded-full">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <div className="font-semibold">Read a Hymn</div>
                  <div className="text-xs text-muted-foreground">Reflect on lyrics</div>
                </div>
              </Button>

              <Button
                variant="outline"
                className="h-auto min-h-[56px] py-3.5 justify-start gap-4 rounded-xl border-border/60"
                onClick={() => setWorshipType("prayer")}
              >
                <div className="p-2.5 bg-brand-gold/15 text-brand-gold rounded-full">
                  <HandHeart className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <div className="font-semibold">Prayer of Thanks</div>
                  <div className="text-xs text-muted-foreground">Guided prayer</div>
                </div>
              </Button>
            </div>
          ) : (
            <div className="py-4 space-y-4 animate-in fade-in slide-in-from-right-4">
              {worshipType === "hymn" && (
                <div className="space-y-2 text-center">
                  <h3 className="font-display font-bold text-lg">Great is Thy Faithfulness</h3>
                  <p className="text-sm text-muted-foreground italic whitespace-pre-line leading-relaxed">
                    "Great is Thy faithfulness, O God my Father,{"\n"}
                    There is no shadow of turning with Thee;{"\n"}
                    Thou changest not, Thy compassions, they fail not{"\n"}
                    As Thou hast been Thou forever wilt be."
                  </p>
                </div>
              )}
              {worshipType === "prayer" && (
                <div className="space-y-2 text-center">
                  <h3 className="font-display font-bold text-lg">A Prayer of Thanks</h3>
                  <p className="text-sm text-muted-foreground italic leading-relaxed">
                    "Father, thank You for Your constant presence. Help me to remember Your goodness
                    in every season. Tune my heart to sing Your grace and let my life be a living
                    sacrifice of worship. Amen."
                  </p>
                </div>
              )}
              <Button
                variant="ghost"
                onClick={() => setWorshipType(null)}
                className="w-full min-h-[44px] rounded-full"
              >
                Back
              </Button>
            </div>
          )}
          <DialogFooter className="sm:justify-center">
            <Button
              variant="ghost"
              className="min-h-[44px] rounded-full px-6"
              onClick={() => setShowWorshipPrompt(false)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
