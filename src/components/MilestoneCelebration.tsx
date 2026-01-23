import { useEffect, useState, useCallback } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Sparkles, Share2, X } from "lucide-react";

interface MilestoneCelebrationProps {
  milestone: number;
  type: 'streak' | 'entries';
  isOpen: boolean;
  onClose: () => void;
}

const milestoneMessages: Record<number, { title: string; message: string; emoji: string }> = {
  7: { title: "Week Warrior!", emoji: "⚔️", message: "You've journaled for 7 days straight! Your consistency is inspiring." },
  14: { title: "Fortnight Fighter!", emoji: "🛡️", message: "Two weeks of gratitude! You're building a powerful habit." },
  30: { title: "Month Master!", emoji: "👑", message: "A full month of thankfulness! You're transforming your mindset." },
  60: { title: "Double Month!", emoji: "🌟", message: "60 days of gratitude! Your faithfulness is remarkable." },
  100: { title: "Century Club!", emoji: "💯", message: "100 days! You've joined an elite group of grateful hearts." },
  180: { title: "Half Year Hero!", emoji: "🦸", message: "Six months of daily gratitude! You're an inspiration." },
  365: { title: "Year of Faithfulness!", emoji: "🏆", message: "365 days! A full year of counting your blessings. Incredible!" },
};

const entryMessages: Record<number, { title: string; message: string; emoji: string }> = {
  10: { title: "Double Digits!", emoji: "🔟", message: "10 gratitudes recorded! You're building a treasure chest of blessings." },
  25: { title: "Quarter Century!", emoji: "✨", message: "25 entries! Your gratitude journal is growing beautifully." },
  50: { title: "Half Century!", emoji: "🌺", message: "50 moments of thankfulness captured forever!" },
  100: { title: "Century Club!", emoji: "💯", message: "100 gratitudes! That's 100 reasons to smile." },
  250: { title: "Gratitude Expert!", emoji: "📚", message: "250 entries! You see blessings everywhere." },
  500: { title: "Gratitude Guru!", emoji: "🧘", message: "500 gratitudes! Your heart overflows with thankfulness." },
  1000: { title: "Gratitude Legend!", emoji: "👑", message: "1000 entries! You've built a monument of blessings." },
};

// Simple CSS confetti animation component
function ConfettiPiece({ delay, left }: { delay: number; left: number }) {
  const colors = ['#FFD700', '#FFA500', '#FF6347', '#9B59B6', '#3498DB', '#2ECC71'];
  const color = colors[Math.floor(Math.random() * colors.length)];
  
  return (
    <div
      className="absolute w-2 h-2 rounded-sm animate-confetti"
      style={{
        left: `${left}%`,
        backgroundColor: color,
        animationDelay: `${delay}ms`,
        top: '-10px',
      }}
    />
  );
}

export function MilestoneCelebration({ milestone, type, isOpen, onClose }: MilestoneCelebrationProps) {
  const [showConfetti, setShowConfetti] = useState(false);
  
  const messages = type === 'streak' ? milestoneMessages : entryMessages;
  const data = messages[milestone] || { 
    title: `${milestone} ${type === 'streak' ? 'Day Streak' : 'Entries'}!`, 
    emoji: "🎉", 
    message: "Amazing achievement! Keep going!" 
  };

  useEffect(() => {
    if (isOpen) {
      setShowConfetti(true);
      const timer = setTimeout(() => setShowConfetti(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  return (
    <Dialog open={isOpen} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-sm text-center border-accent/50 overflow-hidden">
        {/* CSS Confetti */}
        {showConfetti && (
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            {Array.from({ length: 30 }).map((_, i) => (
              <ConfettiPiece 
                key={i} 
                delay={i * 100} 
                left={Math.random() * 100} 
              />
            ))}
          </div>
        )}

        <button
          onClick={onClose}
          className="absolute right-4 top-4 text-muted-foreground hover:text-foreground z-10"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="py-6 space-y-4 relative z-10">
          {/* Animated emoji */}
          <div className="text-6xl animate-bounce">
            {data.emoji}
          </div>

          {/* Title with sparkle effect */}
          <div className="space-y-1">
            <div className="flex items-center justify-center gap-2">
              <Sparkles className="w-5 h-5 text-yellow-500 animate-pulse" />
              <h2 className="text-2xl font-display font-bold gold-text">
                {data.title}
              </h2>
              <Sparkles className="w-5 h-5 text-yellow-500 animate-pulse" />
            </div>
            
            <p className="text-lg font-medium text-accent">
              {milestone} {type === 'streak' ? 'Day Streak' : 'Gratitudes'}
            </p>
          </div>

          {/* Message */}
          <p className="text-muted-foreground">
            {data.message}
          </p>

          {/* Scripture */}
          <blockquote className="text-sm italic text-muted-foreground border-l-2 border-accent/30 pl-3 text-left">
            "His mercies are new every morning; great is Your faithfulness."
            <footer className="text-xs mt-1">— Lamentations 3:23</footer>
          </blockquote>

          {/* Actions */}
          <div className="flex gap-2 pt-2">
            <Button variant="outline" className="flex-1 gap-2" onClick={onClose}>
              Continue
            </Button>
            <Button variant="outline" className="gap-2">
              <Share2 className="w-4 h-4" />
              Share
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
