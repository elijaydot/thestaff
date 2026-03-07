import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, 
  TrendingUp, 
  Calendar, 
  HandHeart, 
  BookOpen,
  Gift,
  ChevronRight,
  Loader2,
  Star,
  Award,
  PartyPopper
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { useSmartFeatures } from '@/contexts/SmartFeaturesContext';
import { cn } from '@/lib/utils';

interface WrappedData {
  year: number;
  totalEntries: number;
  daysWithEntries: number;
  consistencyRate: number;
  longestStreak: number;
  topCategories: Array<{ name: string; count: number; percentage: number }>;
  monthlyBreakdown: Array<{ month: number; name: string; count: number }>;
  bestMonth: { month: number; name: string; count: number };
  prayers: { total: number; answered: number; answerRate: number };
  topWords: Array<{ word: string; count: number }>;
  aiSummary: string;
  message?: string;
}

interface AnnualWrappedProps {
  className?: string;
}

export function AnnualWrapped({ className }: AnnualWrappedProps) {
  const { toast } = useToast();
  const { isEnabled } = useSmartFeatures();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<WrappedData | null>(null);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);
  
  const currentYear = new Date().getFullYear();

  const fetchWrapped = useCallback(async () => {
    setLoading(true);
    try {
      const { data: result, error } = await supabase.functions.invoke('annual-wrapped', {
        body: { year: currentYear },
      });

      if (error) {
        console.error('Edge function error:', error);
        throw error;
      }
      
      if (result?.error) {
        throw new Error(result.error);
      }
      
      if (result?.totalEntries === 0) {
        toast({
          title: "No entries yet",
          description: result.message || "Start journaling to see your annual summary!",
        });
        return;
      }
      
      setData(result);
      setIsExpanded(true);
    } catch (err) {
      console.error('Error fetching wrapped:', err);
      toast({
        title: "Couldn't load your wrapped",
        description: err instanceof Error ? err.message : "Please sign in and try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [currentYear, toast]);

  const slides = data ? [
    { id: 'intro', component: <IntroSlide data={data} /> },
    { id: 'entries', component: <EntriesSlide data={data} /> },
    { id: 'categories', component: <CategoriesSlide data={data} /> },
    { id: 'streak', component: <StreakSlide data={data} /> },
    { id: 'prayers', component: <PrayersSlide data={data} /> },
    { id: 'summary', component: <SummarySlide data={data} /> },
  ] : [];

  const nextSlide = () => {
    if (currentSlide < slides.length - 1) {
      setCurrentSlide(prev => prev + 1);
    } else {
      setIsExpanded(false);
      setCurrentSlide(0);
    }
  };

  const prevSlide = () => {
    if (currentSlide > 0) {
      setCurrentSlide(prev => prev - 1);
    }
  };

  if (!isEnabled) return null;

  if (!isExpanded) {
    return (
      <motion.button
        onClick={fetchWrapped}
        disabled={loading}
        className={cn(
          "w-full p-6 rounded-xl border transition-all duration-300",
          "bg-gradient-to-br from-purple-500/10 via-pink-500/10 to-orange-500/10",
          "border-purple-500/30 hover:border-purple-500/50",
          "flex items-center justify-between group",
          className
        )}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
      >
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
            <Gift className="w-6 h-6 text-white" />
          </div>
          <div className="text-left">
            <h3 className="font-display text-lg font-bold">
              Your {currentYear} Wrapped
            </h3>
            <p className="text-sm text-muted-foreground">
              See your year of gratitude in review
            </p>
          </div>
        </div>
        
        {loading ? (
          <Loader2 className="w-6 h-6 animate-spin text-purple-500" />
        ) : (
          <ChevronRight className="w-6 h-6 text-muted-foreground group-hover:text-purple-500 transition-colors" />
        )}
      </motion.button>
    );
  }

  return (
    <AnimatePresence mode="wait">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        className={cn(
          "fixed inset-0 z-[100] bg-background/95 backdrop-blur-sm",
          "flex flex-col items-center justify-center p-4"
        )}
        onClick={(e) => {
          // Tap left half = prev, right half = next (like Instagram stories)
          const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect();
          const x = e.clientX - rect.left;
          if (x < rect.width / 3) {
            prevSlide();
          } else if (x > rect.width * 2 / 3) {
            nextSlide();
          }
        }}
      >
        {/* Progress indicator */}
        <div className="absolute top-4 left-4 right-4 flex gap-1 z-10">
          {slides.map((_, i) => (
            <div
              key={i}
              className={cn(
                "h-1 flex-1 rounded-full transition-all duration-300",
                i <= currentSlide ? "bg-purple-500" : "bg-muted"
              )}
            />
          ))}
        </div>

        {/* Close button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            setIsExpanded(false);
            setCurrentSlide(0);
          }}
          className="absolute top-8 right-4 z-20 text-muted-foreground hover:text-foreground p-2"
        >
          ✕
        </button>

        {/* Slide content */}
        <div className="w-full max-w-md" onClick={(e) => e.stopPropagation()}>
          <AnimatePresence mode="wait">
            <motion.div
              key={currentSlide}
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              transition={{ duration: 0.3 }}
            >
              {slides[currentSlide]?.component}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Navigation buttons */}
        <div className="absolute bottom-8 flex gap-4 z-20">
          {currentSlide > 0 && (
            <Button variant="outline" onClick={(e) => { e.stopPropagation(); prevSlide(); }}>
              Back
            </Button>
          )}
          <Button onClick={(e) => { e.stopPropagation(); nextSlide(); }} className="gap-2">
            {currentSlide === slides.length - 1 ? 'Done' : 'Next'}
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

// Slide components
function IntroSlide({ data }: { data: WrappedData }) {
  return (
    <div className="text-center space-y-6">
      <motion.div
        animate={{ rotate: [0, 10, -10, 0] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <Sparkles className="w-16 h-16 text-purple-500 mx-auto" />
      </motion.div>
      
      <div className="space-y-2">
        <h2 className="font-display text-3xl font-bold">
          Your {data.year} Wrapped
        </h2>
        <p className="text-muted-foreground">
          A year of counting your blessings
        </p>
      </div>
    </div>
  );
}

function EntriesSlide({ data }: { data: WrappedData }) {
  return (
    <div className="text-center space-y-6">
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", delay: 0.2 }}
        className="space-y-2"
      >
        <p className="text-7xl font-display font-bold gold-text">
          {data.totalEntries}
        </p>
        <p className="text-xl text-muted-foreground">gratitudes recorded</p>
      </motion.div>
      
      <div className="grid grid-cols-2 gap-4 mt-8">
        <div className="p-4 rounded-xl bg-accent/10 border border-accent/20">
          <Calendar className="w-6 h-6 text-accent mx-auto mb-2" />
          <p className="text-2xl font-bold">{data.daysWithEntries}</p>
          <p className="text-xs text-muted-foreground">days journaled</p>
        </div>
        <div className="p-4 rounded-xl bg-green-500/10 border border-green-500/20">
          <TrendingUp className="w-6 h-6 text-green-500 mx-auto mb-2" />
          <p className="text-2xl font-bold">{data.consistencyRate}%</p>
          <p className="text-xs text-muted-foreground">consistency</p>
        </div>
      </div>
    </div>
  );
}

function CategoriesSlide({ data }: { data: WrappedData }) {
  return (
    <div className="space-y-6">
      <div className="text-center">
        <BookOpen className="w-12 h-12 text-purple-500 mx-auto mb-2" />
        <h3 className="font-display text-2xl font-bold">Your Themes</h3>
        <p className="text-sm text-muted-foreground">What you were grateful for</p>
      </div>
      
      <div className="space-y-3">
        {data.topCategories.map((cat, i) => (
          <motion.div
            key={cat.name}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.1 }}
            className="flex items-center gap-3"
          >
            <span className="text-2xl">
              {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '✨'}
            </span>
            <div className="flex-1">
              <div className="flex justify-between text-sm mb-1">
                <span className="font-medium">{cat.name}</span>
                <span className="text-muted-foreground">{cat.percentage}%</span>
              </div>
              <Progress value={cat.percentage} className="h-2" />
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function StreakSlide({ data }: { data: WrappedData }) {
  return (
    <div className="text-center space-y-6">
      <motion.div
        animate={{ scale: [1, 1.1, 1] }}
        transition={{ duration: 1, repeat: Infinity }}
      >
        <Award className="w-16 h-16 text-orange-500 mx-auto" />
      </motion.div>
      
      <div className="space-y-2">
        <p className="text-6xl font-display font-bold text-orange-500">
          {data.longestStreak}
        </p>
        <p className="text-xl text-muted-foreground">day longest streak</p>
      </div>
      
      <div className="p-4 rounded-xl bg-orange-500/10 border border-orange-500/20">
        <p className="text-sm text-muted-foreground">Best month</p>
        <p className="text-xl font-bold">{data.bestMonth.name}</p>
        <p className="text-sm text-muted-foreground">
          with {data.bestMonth.count} entries
        </p>
      </div>
    </div>
  );
}

function PrayersSlide({ data }: { data: WrappedData }) {
  if (data.prayers.total === 0) {
    return (
      <div className="text-center space-y-4">
        <HandHeart className="w-12 h-12 text-accent mx-auto" />
        <p className="text-muted-foreground">No prayers tracked this year</p>
        <p className="text-sm">Start tracking prayers next year!</p>
      </div>
    );
  }
  
  return (
    <div className="text-center space-y-6">
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring" }}
      >
        <HandHeart className="w-16 h-16 text-purple-500 mx-auto" />
      </motion.div>
      
      <div className="space-y-2">
        <p className="text-5xl font-display font-bold text-purple-500">
          {data.prayers.answered}
        </p>
        <p className="text-xl">prayers answered</p>
        <p className="text-muted-foreground">
          out of {data.prayers.total} total prayers
        </p>
      </div>
      
      {data.prayers.answered > 0 && (
        <motion.div
          className="flex justify-center gap-1"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          {Array.from({ length: Math.min(data.prayers.answered, 5) }).map((_, i) => (
            <motion.div
              key={i}
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.5 + i * 0.1 }}
            >
              <Star className="w-6 h-6 text-yellow-500 fill-yellow-500" />
            </motion.div>
          ))}
        </motion.div>
      )}
    </div>
  );
}

function SummarySlide({ data }: { data: WrappedData }) {
  return (
    <div className="text-center space-y-6">
      <motion.div
        animate={{ y: [0, -10, 0] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <PartyPopper className="w-16 h-16 text-accent mx-auto" />
      </motion.div>
      
      <div className="space-y-4">
        <h3 className="font-display text-2xl font-bold">
          What a Year! 🎉
        </h3>
        
        {data.aiSummary ? (
          <p className="text-muted-foreground leading-relaxed italic">
            "{data.aiSummary}"
          </p>
        ) : (
          <p className="text-muted-foreground">
            You recorded {data.totalEntries} gratitudes across {data.daysWithEntries} days.
            Your faithfulness in counting blessings is beautiful!
          </p>
        )}
      </div>
      
      <p className="text-sm text-muted-foreground italic">
        "Give thanks to the Lord, for he is good; his love endures forever."
        <br />— Psalm 107:1
      </p>
    </div>
  );
}
