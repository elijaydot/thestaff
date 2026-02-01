import { useEffect, useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Sparkles, Trophy, PartyPopper } from "lucide-react";

export type CelebrationType = 'confetti' | 'sparkles' | 'simple' | 'none';

interface GoalCelebrationProps {
  isOpen: boolean;
  onClose: () => void;
  type: CelebrationType;
}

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

export function GoalCelebration({ isOpen, onClose, type }: GoalCelebrationProps) {
  const [showParticles, setShowParticles] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setShowParticles(true);
      const timer = setTimeout(() => setShowParticles(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  if (type === 'none') return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-sm text-center border-accent/50 overflow-hidden">
        {type === 'confetti' && showParticles && (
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

        <div className="py-6 space-y-4 relative z-10">
          <div className="flex justify-center">
            {type === 'sparkles' ? (
              <Sparkles className="w-16 h-16 text-accent animate-pulse" />
            ) : (
              <Trophy className="w-16 h-16 text-yellow-500 animate-bounce" />
            )}
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-display font-bold gold-text">
              Daily Goal Reached!
            </h2>
            <p className="text-muted-foreground">
              You've hit your target for today. Well done!
            </p>
          </div>

          <Button onClick={onClose} className="w-full">
            Continue
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}