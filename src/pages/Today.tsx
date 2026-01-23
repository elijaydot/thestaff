import { format } from "date-fns";
import { Heart, Send, Sparkles } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { CategorySelector } from "@/components/CategorySelector";
import { ScriptureInput } from "@/components/ScriptureInput";
import { VerseOfTheDay } from "@/components/VerseOfTheDay";
import { PhotoUpload } from "@/components/PhotoUpload";
import { PrayerToggle } from "@/components/PrayerToggle";
import { useGratitude } from "@/contexts/GratitudeContext";
import { getRandomEncouragement } from "@/data/verses";
import { GratitudeCategory } from "@/types/gratitude";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

export default function TodayPage() {
  const { addEntry, getTodayEntries, streak } = useGratitude();
  const { toast } = useToast();
  
  const [content, setContent] = useState("");
  const [categories, setCategories] = useState<GratitudeCategory[]>([]);
  const [scripture, setScripture] = useState("");
  const [photo, setPhoto] = useState<string | undefined>();
  const [isPrayerRequest, setIsPrayerRequest] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const draftTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  const todayEntries = getTodayEntries();
  const today = format(new Date(), "EEEE, MMMM d, yyyy");
  
  // Auto-save draft immediately on every change (debounced to 500ms)
  useEffect(() => {
    if (content || categories.length > 0 || scripture || photo || isPrayerRequest) {
      draftTimeoutRef.current = setTimeout(() => {
        localStorage.setItem('gratitude_draft', JSON.stringify({
          content,
          categories,
          scripture,
          photo,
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
  }, [content, categories, scripture, photo, isPrayerRequest]);
  
  // Also save immediately when user leaves/closes the page
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (content || categories.length > 0 || scripture || photo || isPrayerRequest) {
        localStorage.setItem('gratitude_draft', JSON.stringify({
          content,
          categories,
          scripture,
          photo,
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
  }, [content, categories, scripture, photo, isPrayerRequest]);
  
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
          setIsPrayerRequest(parsed.isPrayerRequest || false);
        }
      } catch {
        // Ignore parse errors
      }
    }
  }, []);
  
  const handleSubmit = () => {
    if (!content.trim()) return;
    
    setIsSubmitting(true);
    
    // Clear draft
    localStorage.removeItem('gratitude_draft');
    
    // Add entry
    addEntry(
      content.trim(),
      categories.length > 0 ? categories : ['Other'],
      scripture.trim() ? { reference: scripture.trim() } : undefined,
      photo,
      isPrayerRequest
    );
    
    // Show success
    setTimeout(() => {
      setIsSubmitting(false);
      setShowSuccess(true);
      setContent("");
      setCategories([]);
      setScripture("");
      setPhoto(undefined);
      setIsPrayerRequest(false);
      
      toast({
        title: "Thanks be to God! ✨",
        description: getRandomEncouragement(),
      });
      
      setTimeout(() => setShowSuccess(false), 2000);
    }, 300);
  };

  return (
    <div className="min-h-full">
      {/* Header */}
      <header className="bg-gradient-to-b from-accent/5 to-transparent px-4 py-8 md:py-12">
        <div className="max-w-2xl mx-auto text-center space-y-2">
          <p className="text-sm font-medium text-muted-foreground">{today}</p>
          <h1 className="text-2xl md:text-3xl font-display font-bold">
            What are you <span className="gold-text">grateful</span> for today?
          </h1>
          {todayEntries.length > 0 && (
            <p className="text-sm text-accent flex items-center justify-center gap-1">
              <Sparkles className="w-4 h-4" />
              {todayEntries.length} blessing{todayEntries.length !== 1 ? 's' : ''} recorded today
            </p>
          )}
        </div>
      </header>
      
      {/* Main Content */}
      <div className="max-w-2xl mx-auto px-4 pb-8 space-y-6">
        {/* Verse of the Day */}
        <VerseOfTheDay />
        
        {/* Entry Form */}
        <div className="parchment-bg rounded-xl p-6 card-glow border border-border/30 space-y-6">
          <div className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-accent" />
            <h2 className="font-display text-lg font-medium">Record Your Gratitude</h2>
          </div>
          
          {/* Main Textarea */}
          <div className="relative">
            <Textarea
              ref={textareaRef}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Today I am thankful for..."
              className={cn(
                "min-h-[160px] resize-none font-body text-base leading-relaxed",
                "parchment-bg border-border/50 focus:border-accent focus:ring-accent/20",
                "transition-all duration-300"
              )}
            />
            <div className="absolute bottom-2 right-2 text-xs text-muted-foreground">
              {content.length} characters
            </div>
          </div>
          
          {/* Categories */}
          <CategorySelector 
            selected={categories}
            onChange={setCategories}
          />
          
          {/* Scripture Reference */}
          <ScriptureInput
            value={scripture}
            onChange={setScripture}
          />
          
          {/* Photo Upload & Prayer Toggle */}
          <div className="flex flex-wrap items-center gap-4">
            <PhotoUpload value={photo} onChange={setPhoto} />
            <PrayerToggle checked={isPrayerRequest} onChange={setIsPrayerRequest} />
          </div>
          
          {/* Submit Button */}
          <div className="flex justify-end">
            <Button
              onClick={handleSubmit}
              disabled={!content.trim() || isSubmitting}
              size="lg"
              className={cn(
                "gap-2 transition-all duration-300",
                showSuccess && "bg-green-600 hover:bg-green-600"
              )}
            >
              {isSubmitting ? (
                <>
                  <span className="animate-spin">✦</span>
                  Giving Thanks...
                </>
              ) : showSuccess ? (
                <>
                  <Sparkles className="w-4 h-4" />
                  Amen!
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Give Thanks
                </>
              )}
            </Button>
          </div>
        </div>
        
        {/* Streak Display */}
        {streak.currentStreak > 0 && (
          <div className="text-center py-4">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent/10 border border-accent/20">
              <span className="text-accent">🔥</span>
              <span className="font-medium text-sm">
                {streak.currentStreak} day{streak.currentStreak !== 1 ? 's' : ''} of gratitude
              </span>
            </div>
          </div>
        )}
        
        {/* Today's Entries Preview */}
        {todayEntries.length > 0 && (
          <div className="space-y-3">
            <h3 className="font-display text-lg font-medium">Today's Blessings</h3>
            <div className="space-y-2">
              {todayEntries.slice(0, 3).map((entry) => (
                <div
                  key={entry.id}
                  className="p-4 rounded-lg bg-muted/30 border border-border/30"
                >
                  <p className="text-sm line-clamp-2">{entry.content}</p>
                  {entry.categories.length > 0 && (
                    <div className="flex gap-1 mt-2">
                      {entry.categories.slice(0, 2).map((cat) => (
                        <span
                          key={cat}
                          className="text-xs px-2 py-0.5 rounded-full bg-accent/10 text-accent"
                        >
                          {cat}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {todayEntries.length > 3 && (
                <p className="text-sm text-muted-foreground text-center">
                  +{todayEntries.length - 3} more entries
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
