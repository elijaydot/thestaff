import { format } from "date-fns";
import { Send, Sparkles, Share2, Plus, X, Check, Tags, BookOpen, Music, FileText, HandHeart, ExternalLink, CalendarDays, UserCircle2, Trophy, Flame, Asterisk } from "lucide-react";
import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScriptureInput } from "@/components/ScriptureInput";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { VerseOfTheDay } from "@/components/VerseOfTheDay";
import { ScriptureSuggestionsList } from "@/components/ScriptureSuggestionsList";
import { PhotoUpload } from "@/components/PhotoUpload";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { PrayerToggle } from "@/components/PrayerToggle";
import { StreakBadge } from "@/components/StreakBadge";
import { ShareEntryCard } from "@/components/ShareEntryCard";
import { MilestoneCelebration } from "@/components/MilestoneCelebration";
import { LiveVoiceRecorder } from "@/components/VoiceRecorder";
import { DailyPrompt } from "@/components/prompts/DailyPrompt";
import { AudioMemoRecorder } from "@/components/audio/AudioMemoRecorder";
import { useGratitude } from "@/contexts/GratitudeContext";
import { useAchievements, STREAK_MILESTONES, ENTRY_MILESTONES } from "@/hooks/useAchievements";
import { useCustomCategories } from "@/hooks/useCustomCategories";
import { getRandomEncouragement } from "@/data/verses";
import { GratitudeCategory } from "@/types/gratitude";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useNativeHaptics } from "@/hooks/useNativeHaptics";
import { useGratitudeVerseSuggestions } from "@/hooks/useGratitudeVerseSuggestions";
import { useAuth } from "@/contexts/AuthContext";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { supabase } from "@/integrations/supabase/client";

const PRESET_CATEGORIES_LIST: GratitudeCategory[] = [
  'Provision', 'Healing', 'Deliverance', 'Calling', 'Victory',
  'Relationships', 'Spiritual Growth', 'Answered Prayer', 'Beauty in Creation', 'Other'
];

export default function TodayPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const isQuickAdd = searchParams.get('quick') === 'true';
  const { addEntry, getTodayEntries, streak, entries, settings } = useGratitude();
  const { user, signOut } = useAuth();
  const { checkAndUnlockAchievements, isStreakShieldAvailable, activateStreakShield, getStreakShieldStatus } = useAchievements();
  const { customCategories } = useCustomCategories();
  const { toast } = useToast();
  const { impact, notification: hapticNotification } = useNativeHaptics();
  
  const [content, setContent] = useState("");
  const [categories, setCategories] = useState<GratitudeCategory[]>([]);
  const [scripture, setScripture] = useState("");
  const [photo, setPhoto] = useState<string | undefined>();
  const [isPrayerRequest, setIsPrayerRequest] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | undefined>();
  const [showSuccess, setShowSuccess] = useState(false);
  const [milestoneData, setMilestoneData] = useState<{
    milestone: number;
    type: 'streak' | 'entries';
    isOpen: boolean;
  } | null>(null);
  const [showStreakOverlay, setShowStreakOverlay] = useState(false);
  const [showProfileOverlay, setShowProfileOverlay] = useState(false);
  const [isHoldingMysteryRestore, setIsHoldingMysteryRestore] = useState(false);
  const [mysteryRestoreProgress, setMysteryRestoreProgress] = useState(0);
  const [showWorshipPrompt, setShowWorshipPrompt] = useState(false);
  const [worshipType, setWorshipType] = useState<'hymn' | 'prayer' | null>(null);
  const [profileDisplayName, setProfileDisplayName] = useState<string | null>(null);
  const [profileAvatarUrl, setProfileAvatarUrl] = useState<string | null>(null);
  const preferredVersion = settings.scripture.preferredVersion;
  const verseSuggestions = useGratitudeVerseSuggestions(content, 3, preferredVersion);
  
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const draftTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const mysteryRestoreHoldRef = useRef<number | null>(null);
  const mysteryRestoreIntervalRef = useRef<number | null>(null);
  const mysteryRestoreHalfPulseRef = useRef(false);
  
  const todayEntries = getTodayEntries();
  const streakShieldStatus = getStreakShieldStatus?.() || {
    canUse: false,
    mode: null as 'protect_today' | 'restore_48h' | null,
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
    (profileAvatarUrl.startsWith('http://') ||
      profileAvatarUrl.startsWith('https://') ||
      profileAvatarUrl.startsWith('data:image/'));
  const profileInitials = profileName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((value) => value[0]?.toUpperCase())
    .join("") || "TS";
  const profileAvatarFallback = profileAvatarIsImage ? profileInitials : (profileAvatarUrl || profileInitials);
  
  // Auto-save draft immediately on every change (debounced to 500ms)
  useEffect(() => {
    if (content || categories.length > 0 || scripture || photo || audioUrl || isPrayerRequest) {
      draftTimeoutRef.current = setTimeout(() => {
        localStorage.setItem('gratitude_draft', JSON.stringify({
          content,
          categories,
          scripture,
          photo,
          audioUrl,
          isPrayerRequest,
          savedAt: Date.now()
        }));
      }, 500); // Save after 500ms of inactivity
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
        void impact('light');
      }
    }, 16);
    mysteryRestoreHoldRef.current = window.setTimeout(() => {
      void impact('medium');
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
        localStorage.setItem('gratitude_draft', JSON.stringify({
          content,
          categories,
          scripture,
          photo,
          audioUrl,
          isPrayerRequest,
          savedAt: Date.now()
        }));
      }
    };
    
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pagehide', handleBeforeUnload);
    
    // Also save on visibility change (when app goes to background on mobile)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        handleBeforeUnload();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pagehide', handleBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [content, categories, scripture, photo, audioUrl, isPrayerRequest]);
  
  // Load draft on mount
  useEffect(() => {
    const draft = localStorage.getItem('gratitude_draft');
    if (draft) {
      try {
        const parsed = JSON.parse(draft);
        // Only restore if draft is less than 24 hours old
        if (Date.now() - parsed.savedAt < 86400000) {
          setContent(parsed.content || "");
          setCategories(parsed.categories || []);
          setScripture(parsed.scripture || "");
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
        .from('profiles')
        .select('display_name, avatar_url')
        .eq('id', user.id)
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
        textareaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 300);
    }
  }, [isQuickAdd]);
  
  const allCategories = useMemo(() => {
    const custom = customCategories.map(c => c.name as GratitudeCategory);
    return [...new Set([...PRESET_CATEGORIES_LIST, ...custom])];
  }, [customCategories]);

  const handleCategoryToggle = (category: GratitudeCategory) => {
    setCategories(prev => {
      const isSelected = prev.includes(category);
      if (isSelected) {
        return prev.filter(c => c !== category);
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
    const audio = new Audio('/sounds/carving.mp3');
    audio.volume = 0.6;
    audio.play().catch(() => { /* Audio blocked */ });
  };

  const handleSubmit = async () => {
    if (!content.trim()) return;
    
    setIsSubmitting(true);
    
    // Haptic feedback on submission
    impact('medium');
    
    // Clear draft
    localStorage.removeItem('gratitude_draft');

    // Play sound effect
    playCarvingSound();
    
    // Add entry
    addEntry(
      content.trim(),
      categories.length > 0 ? categories : ['Other'],
      scripture.trim() ? { reference: scripture.trim() } : undefined,
      photo,
      isPrayerRequest,
      audioUrl
    );
    
    // Check for achievements and milestones
    const newEntryCount = entries.length + 1;
    const newStreak = streak.currentStreak + (streak.lastEntryDate !== format(new Date(), 'yyyy-MM-dd') ? 1 : 0);
    
    // Check for milestone celebrations
    const streakMilestone = STREAK_MILESTONES.find(m => m === newStreak);
    const entryMilestone = ENTRY_MILESTONES.find(m => m === newEntryCount);
    
    if (streakMilestone) {
      setTimeout(() => {
        hapticNotification('success');
        setMilestoneData({ milestone: streakMilestone, type: 'streak', isOpen: true });
      }, 500);
    } else if (entryMilestone) {
      setTimeout(() => {
        hapticNotification('success');
        setMilestoneData({ milestone: entryMilestone, type: 'entries', isOpen: true });
      }, 500);
    }
    
    // Check achievements
    setTimeout(() => {
      checkAndUnlockAchievements([...entries, {
        id: 'temp',
        date: format(new Date(), 'yyyy-MM-dd'),
        timestamp: Date.now(),
        content: content.trim(),
        categories: categories.length > 0 ? categories : ['Other'],
        scripture: scripture.trim() ? { reference: scripture.trim(), book: '', chapter: 0, verse: 0 } : undefined,
        photo,
        audioUrl,
        isPrayerRequest,
        isAnswered: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }], newStreak);
    }, 1000);
    
    // Show success
    setTimeout(() => {
      setIsSubmitting(false);
      setShowSuccess(true);
      setContent("");
      setCategories([]);
      setScripture("");
      setPhoto(undefined);
      setAudioUrl(undefined);
      setIsPrayerRequest(false);
      
      toast({
        title: "Thanks be to God! ✨",
        description: getRandomEncouragement(),
      });

      // Clear quick-add mode after successful submission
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

  return (
    <div className="page-shell pb-24">
      {/* Header */}
      <header className="page-hero">
        <div className="page-hero-inner max-w-7xl">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="text-center lg:text-left">
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-[0.18em]">{today}</p>
            <h1 className="page-title mt-1.5 text-foreground tracking-tight">
              What are you <span className="gold-text">grateful</span> for?
            </h1>
            <p className="page-subtitle mt-2">Capture one clear remembrance before the day closes.</p>
          </div>

          <div className="flex items-center justify-center lg:justify-end gap-2">
            <Button
              variant="outline"
              className="rounded-full h-10 px-3 border-border/60 bg-background/80 backdrop-blur-sm hover:bg-background"
              onClick={() => setShowStreakOverlay(true)}
              aria-label="Open streak calendar overlay"
            >
              <Flame className="w-4 h-4 text-orange-500" />
              <span className="text-sm font-semibold">{streak.currentStreak} day{streak.currentStreak === 1 ? "" : "s"}</span>
            </Button>

            <Button
              variant="outline"
              className="rounded-full h-10 px-2.5 border-border/60 bg-background/80 backdrop-blur-sm hover:bg-background"
              onClick={() => setShowProfileOverlay(true)}
              aria-label="Open profile overlay"
            >
              <Avatar className="h-6 w-6 border border-border/60">
                {profileAvatarIsImage ? <AvatarImage src={profileAvatarUrl || undefined} alt={profileName} /> : null}
                <AvatarFallback className="text-[11px] bg-accent/10 text-accent font-semibold">{profileAvatarFallback}</AvatarFallback>
              </Avatar>
              <UserCircle2 className="w-4 h-4 ml-1 text-muted-foreground" />
            </Button>
          </div>
        </div>
        </div>
      </header>
      
      {/* Main Content - Reordered for Focus */}
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8 items-start">
        
          {/* Left Column: Entry Form & History */}
          <div className="lg:col-span-8 space-y-8">
            {/* 1. Entry Form - The Main Stage */}
            <div className="relative group">
          {/* Subtle ambient glow */}
          <div className="absolute -inset-1 bg-gradient-to-r from-accent/10 via-amber-500/5 to-transparent rounded-3xl blur-xl opacity-40 group-hover:opacity-60 transition duration-1000"></div>
          
          <div className="relative surface-panel rounded-2xl p-5 md:p-7 transition-all duration-300 hover:shadow-[0_18px_42px_-16px_hsl(var(--foreground)/0.24)]">
            <div className="space-y-4">
               {/* Textarea - Clean & Open */}
               <Textarea
                 ref={textareaRef}
                 value={content}
                 onChange={(e) => setContent(e.target.value)}
                 placeholder="I am thankful for..."
                 className={cn(
                   "min-h-[100px] resize-none font-body text-base leading-relaxed bg-transparent border-0 focus-visible:ring-0 p-0 placeholder:text-muted-foreground/40",
                 )}
               />
               
               {/* Divider */}
               <div className="h-px bg-border/30 w-full" />

               {/* Controls & Tools */}
               <div className="flex flex-col gap-5">
                  {content.trim().length >= 8 && verseSuggestions.length > 0 && (
                    <div className="rounded-lg border border-accent/20 bg-accent/5 p-3">
                      <p className="text-xs font-medium text-accent mb-2">Scripture suggestions</p>
                      <ScriptureSuggestionsList
                        suggestions={verseSuggestions}
                        preferredVersion={preferredVersion}
                        onSelect={setScripture}
                      />
                    </div>
                  )}

                   {/* Top Row: Categories & Scripture */}
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                     <div className="space-y-2.5">
                        <label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5 ml-1">
                          <Tags className="w-3.5 h-3.5" />
                          Categories <span className="text-[10px] opacity-70">(max 3)</span>
                        </label>
                        <div className="flex items-center gap-2 flex-wrap min-h-[40px] content-start">
                          {categories.map(cat => (
                            <button 
                              key={cat}
                              onClick={() => handleCategoryToggle(cat)}
                              className="flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-full bg-accent/10 text-accent border border-accent/20 hover:bg-accent/20 transition-colors animate-in fade-in zoom-in duration-200"
                            >
                              {cat}
                              <X className="w-3 h-3" />
                            </button>
                          ))}

                          {categories.length < 3 && (
                            <Popover>
                              <PopoverTrigger asChild>
                                <Button variant="outline" size="icon" className="w-8 h-8 rounded-full border-dashed border-muted-foreground/30 hover:border-accent/50 hover:text-accent hover:bg-accent/5">
                                  <Plus className="w-4 h-4" />
                                </Button>
                              </PopoverTrigger>
                              <PopoverContent className="w-64 p-1" align="start">
                                <div className="flex flex-col gap-0.5 max-h-60 overflow-y-auto p-1">
                                  {allCategories.map(cat => (
                                    <button
                                      key={cat}
                                      onClick={() => handleCategoryToggle(cat)}
                                      className={cn(
                                        "w-full text-left px-3 py-2 text-sm rounded-md flex items-center justify-between transition-colors",
                                        categories.includes(cat) 
                                          ? "bg-accent/10 text-accent font-medium" 
                                          : "hover:bg-muted text-foreground/80"
                                      )}
                                      disabled={categories.includes(cat)}
                                    >
                                      {cat}
                                      {categories.includes(cat) && <Check className="w-4 h-4" />}
                                    </button>
                                  ))}
                                </div>
                              </PopoverContent>
                            </Popover>
                          )}
                        </div>
                     </div>
                     <div className="space-y-2.5">
                        <label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5 ml-1">
                          <BookOpen className="w-3.5 h-3.5" />
                          Scripture Reference
                        </label>
                        <ScriptureInput
                          value={scripture}
                          onChange={setScripture}
                          preferredVersion={preferredVersion}
                        />
                     </div>
                  </div>

                  {/* Bottom Row: Media, Prayer, Submit */}
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-border/30">
                     <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                        <div className="flex items-center gap-1 p-1 bg-muted/30 rounded-lg border border-border/30">
                           <PhotoUpload value={photo} onChange={setPhoto} />
                           <LiveVoiceRecorder 
                             onTranscript={(text) => setContent(prev => prev ? `${prev} ${text}` : text)} 
                           />
                           <AudioMemoRecorder 
                             onAudioSaved={(url) => setAudioUrl(url)}
                             existingUrl={audioUrl}
                             onRemove={() => setAudioUrl(undefined)}
                           />
                        </div>
                        <PrayerToggle checked={isPrayerRequest} onChange={setIsPrayerRequest} className="h-9" />
                     </div>

                     <Button
                       onClick={handleSubmit}
                       disabled={!content.trim() || isSubmitting}
                       className={cn(
                         "gap-2 transition-all duration-300 rounded-full px-8 w-full sm:w-auto font-medium",
                         "bg-gradient-to-r from-accent via-amber-500/90 to-amber-500/75 hover:from-accent/90 hover:to-amber-500/70 text-accent-foreground",
                         "shadow-[0_4px_14px_-3px_hsl(var(--accent)/0.5)] hover:shadow-[0_6px_20px_-3px_hsl(var(--accent)/0.6)]",
                         showSuccess && "from-green-600 to-green-500 hover:from-green-600 hover:to-green-500 shadow-green-600/30"
                       )}
                     >
                       {isSubmitting ? (
                         <span className="animate-spin">✦</span>
                       ) : showSuccess ? (
                         <Check className="w-4 h-4" />
                       ) : (
                         <Send className="w-4 h-4" />
                       )}
                       {isSubmitting ? "Carving..." : showSuccess ? "Marked" : "Carve a Remembrance"}
                     </Button>
                  </div>
               </div>
            </div>
          </div>
        </div>

            {/* 4. Recent Entries */}
            {todayEntries.length > 0 && (
              <div className="space-y-4 pt-6 border-t border-border/30">
                <div className="flex items-center justify-between px-1">
                   <h3 className="font-body text-lg font-semibold">Today's Blessings</h3>
                   <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-accent/10 text-accent">
                     {todayEntries.length}
                   </span>
                </div>
                <div className="grid gap-3">
                  {todayEntries.slice(0, 3).map((entry) => (
                    <div
                      key={entry.id}
                      className="group p-4 rounded-xl bg-card/65 hover:bg-card border border-border/40 hover:border-accent/20 transition-all duration-300"
                    >
                      <p className="text-sm leading-relaxed text-foreground/90 font-body">{entry.content}</p>
                      <div className="flex items-center justify-between mt-3">
                        <div className="flex gap-2">
                          {entry.categories.slice(0, 2).map((cat) => (
                            <span
                              key={cat}
                              className="text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground group-hover:bg-accent/5 group-hover:text-accent transition-colors"
                            >
                              {cat}
                            </span>
                          ))}
                        </div>
                        <ShareEntryCard entry={entry} trigger={
                          <Button variant="ghost" size="sm" className="h-6 gap-1 text-[10px] text-muted-foreground hover:text-foreground">
                            <Share2 className="w-3 h-3" />
                            Share
                          </Button>
                        } />
                      </div>
                    </div>
                  ))}
                  {todayEntries.length > 3 && (
                    <Button variant="ghost" className="w-full text-xs text-muted-foreground hover:text-accent">
                      View all {todayEntries.length} entries
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>
        
          {/* Right Column: Inspiration & Streak */}
          <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-6">
            
            {/* 3. Inspiration - Secondary (Grid layout) */}
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-1">
               <div className="space-y-2 flex flex-col">
                  <div className="flex items-center gap-1.5 pl-1">
                    <BookOpen className="w-3.5 h-3.5 text-amber-500" />
                    <h3 className="text-[10px] font-bold text-amber-600/90 dark:text-amber-500/90 uppercase tracking-widest">Daily Verse</h3>
                  </div>
                  <div className="flex-1 relative group/verse">
                     <div className="absolute -inset-0.5 bg-gradient-to-br from-amber-500/15 to-transparent rounded-xl blur-sm -z-10 opacity-60 group-hover/verse:opacity-100 transition duration-700" />
                     <VerseOfTheDay />
                  </div>
               </div>
               <div className="space-y-2 flex flex-col">
                  <div className="flex-1 flex items-center gap-1.5 pl-1">
                    <Sparkles className="w-3.5 h-3.5 text-accent" />
                    <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Reflection Prompt</h3>
                  </div>
                  <div className="flex-1">
                     <DailyPrompt onUsePrompt={(text) => setContent(prev => prev ? `${prev}\n\n${text}` : text)} />
                  </div>
               </div>
            </div>
            
          </div>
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

      <Dialog open={showStreakOverlay} onOpenChange={setShowStreakOverlay}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-accent" />
              Streak Calendar
            </DialogTitle>
            <DialogDescription>
              Tap a day to review your consistency. Highlighted days are days you were active.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-border/50 bg-muted/30 p-3 text-center">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Current</p>
                <p className="text-xl font-bold text-orange-500">{streak.currentStreak}</p>
              </div>
              <div className="rounded-xl border border-border/50 bg-muted/30 p-3 text-center">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Longest</p>
                <p className="text-xl font-bold text-accent">{streak.longestStreak}</p>
              </div>
              <div className="rounded-xl border border-border/50 bg-muted/30 p-3 text-center">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Active Days</p>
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
                  active: "bg-accent/20 text-accent font-semibold",
                }}
              />
            </div>

            <div className="rounded-lg border border-border/50 bg-muted/20 p-3">
              <div className="flex items-center justify-between gap-3">
                <StreakBadge
                  currentStreak={streak.currentStreak}
                  longestStreak={streak.longestStreak}
                  streakShieldAvailable={isStreakShieldAvailable()}
                  onUseShield={activateStreakShield}
                  showShield
                />
                {streakShieldStatus.canUse && streakShieldStatus.mode === 'restore_48h' && (
                  <div className="relative">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "pointer-events-none absolute -inset-0.5 rounded-full",
                        isHoldingMysteryRestore ? "opacity-100" : "opacity-0"
                      )}
                      style={{
                        background: `conic-gradient(from 270deg, rgba(56, 189, 248, 0.95) ${mysteryRestoreProgress * 360}deg, rgba(148, 163, 184, 0.2) 0deg)`,
                        WebkitMask: 'radial-gradient(farthest-side, transparent calc(100% - 2px), #000 0)',
                        mask: 'radial-gradient(farthest-side, transparent calc(100% - 2px), #000 0)',
                        transition: 'opacity 120ms ease',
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

      <Dialog open={showProfileOverlay} onOpenChange={setShowProfileOverlay}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display flex items-center gap-2">
              <UserCircle2 className="w-5 h-5 text-accent" />
              Profile
            </DialogTitle>
            <DialogDescription>Manage your identity and account access.</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="rounded-xl border border-border/50 bg-card/80 p-4 flex items-center gap-3">
              <Avatar className="h-11 w-11 border border-border/60">
                {profileAvatarIsImage ? <AvatarImage src={profileAvatarUrl || undefined} alt={profileName} /> : null}
                <AvatarFallback className="bg-accent/10 text-accent font-semibold">{profileAvatarFallback}</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="font-semibold leading-tight truncate">{profileName}</p>
                <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-border/50 bg-muted/25 p-3 text-center">
                <p className="text-[11px] text-muted-foreground uppercase tracking-wider">Entries</p>
                <p className="text-lg font-semibold">{entries.length}</p>
              </div>
              <div className="rounded-lg border border-border/50 bg-muted/25 p-3 text-center">
                <p className="text-[11px] text-muted-foreground uppercase tracking-wider">Best Streak</p>
                <p className="text-lg font-semibold flex items-center justify-center gap-1">
                  <Trophy className="w-4 h-4 text-amber-500" />
                  {streak.longestStreak}
                </p>
              </div>
            </div>
          </div>

          <DialogFooter className="sm:justify-between gap-2">
            <Button variant="outline" className="w-full sm:w-auto" onClick={() => setShowProfileOverlay(false)}>
              Close
            </Button>
            <Button
              variant="destructive"
              className="w-full sm:w-auto"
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
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-center font-display text-xl">Respond in Worship</DialogTitle>
            <DialogDescription className="text-center">
              "True worship comes from remembering who God is."
            </DialogDescription>
          </DialogHeader>
          
          {!worshipType ? (
            <div className="grid gap-3 py-4">
              <Button variant="outline" className="h-auto py-4 justify-start gap-4" onClick={() => window.open('https://open.spotify.com/search/worship', '_blank')}>
                <div className="p-2 bg-green-100 text-green-600 rounded-full dark:bg-green-900/30">
                  <Music className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <div className="font-medium">Listen to Worship</div>
                  <div className="text-xs text-muted-foreground">Open Spotify playlist</div>
                </div>
                <ExternalLink className="w-4 h-4 ml-auto text-muted-foreground" />
              </Button>

              <Button variant="outline" className="h-auto py-4 justify-start gap-4" onClick={() => setWorshipType('hymn')}>
                <div className="p-2 bg-blue-100 text-blue-600 rounded-full dark:bg-blue-900/30">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <div className="font-medium">Read a Hymn</div>
                  <div className="text-xs text-muted-foreground">Reflect on lyrics</div>
                </div>
              </Button>

              <Button variant="outline" className="h-auto py-4 justify-start gap-4" onClick={() => setWorshipType('prayer')}>
                <div className="p-2 bg-amber-100 text-amber-600 rounded-full dark:bg-amber-900/30">
                  <HandHeart className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <div className="font-medium">Prayer of Thanks</div>
                  <div className="text-xs text-muted-foreground">Guided prayer</div>
                </div>
              </Button>
            </div>
          ) : (
            <div className="py-4 space-y-4 animate-in fade-in slide-in-from-right-4">
               {worshipType === 'hymn' && (
                 <div className="space-y-2 text-center">
                    <h3 className="font-display font-bold text-lg">Great is Thy Faithfulness</h3>
                    <p className="text-sm text-muted-foreground italic whitespace-pre-line leading-relaxed">
                      "Great is Thy faithfulness, O God my Father,{'\n'}
                      There is no shadow of turning with Thee;{'\n'}
                      Thou changest not, Thy compassions, they fail not{'\n'}
                      As Thou hast been Thou forever wilt be."
                    </p>
                 </div>
               )}
               {worshipType === 'prayer' && (
                 <div className="space-y-2 text-center">
                    <h3 className="font-display font-bold text-lg">A Prayer of Thanks</h3>
                    <p className="text-sm text-muted-foreground italic leading-relaxed">
                      "Father, thank You for Your constant presence. Help me to remember Your goodness in every season. Tune my heart to sing Your grace and let my life be a living sacrifice of worship. Amen."
                    </p>
                 </div>
               )}
               <Button variant="ghost" onClick={() => setWorshipType(null)} className="w-full">Back</Button>
            </div>
          )}
          <DialogFooter className="sm:justify-center">
            <Button variant="ghost" onClick={() => setShowWorshipPrompt(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
