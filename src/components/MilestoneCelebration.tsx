import { useEffect, useState, useCallback, useRef } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Sparkles, Share2, X, Download } from "lucide-react";
import { useNativeShare } from "@/hooks/useNativeShare";
import { useNativeHaptics } from "@/hooks/useNativeHaptics";
import { useToast } from "@/hooks/use-toast";
import { saveBlobFile } from "@/lib/fileSave";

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
  const [sharing, setSharing] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { share } = useNativeShare();
  const { impact } = useNativeHaptics();
  const { toast } = useToast();
  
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

  const generateImage = useCallback(async (): Promise<Blob | null> => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const w = 600, h = 400;
    canvas.width = w;
    canvas.height = h;

    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#1e293b');
    bg.addColorStop(1, '#0f172a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Gold accent bar
    const gold = ctx.createLinearGradient(0, 0, w, 0);
    gold.addColorStop(0, '#ffd700');
    gold.addColorStop(0.5, '#daa520');
    gold.addColorStop(1, '#ffd700');
    ctx.fillStyle = gold;
    ctx.fillRect(0, 0, w, 6);

    // Border
    ctx.strokeStyle = '#ffd70050';
    ctx.lineWidth = 2;
    ctx.strokeRect(15, 15, w - 30, h - 30);

    // Emoji
    ctx.font = '64px serif';
    ctx.textAlign = 'center';
    ctx.fillText(data.emoji, w / 2, 100);

    // Title
    ctx.font = 'bold 28px Georgia, serif';
    ctx.fillStyle = '#ffd700';
    ctx.fillText(data.title, w / 2, 155);

    // Milestone number
    ctx.font = 'bold 20px sans-serif';
    ctx.fillStyle = '#f1f5f9';
    ctx.fillText(`${milestone} ${type === 'streak' ? 'Day Streak' : 'Gratitudes'}`, w / 2, 190);

    // Message (word-wrap)
    ctx.font = '15px sans-serif';
    ctx.fillStyle = '#94a3b8';
    const words = data.message.split(' ');
    let line = '';
    let y = 230;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > w - 80 && line) {
        ctx.fillText(line, w / 2, y);
        line = word;
        y += 22;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, w / 2, y);

    // Divider
    ctx.beginPath();
    ctx.moveTo(150, h - 70);
    ctx.lineTo(w - 150, h - 70);
    ctx.strokeStyle = '#ffd70040';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Branding
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillStyle = '#ffd700';
    ctx.fillText('THE STAFF', w / 2, h - 40);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#64748b';
    ctx.fillText('Gratitude Journal • thestaffjournal.app', w / 2, h - 20);

    return new Promise((resolve) => canvas.toBlob(resolve, 'image/png', 1.0));
  }, [milestone, type, data]);

  const handleShare = useCallback(async () => {
    setSharing(true);
    impact('medium');
    try {
      const blob = await generateImage();
      const shareText = `${data.emoji} ${data.title}\n\n${milestone} ${type === 'streak' ? 'Day Streak' : 'Gratitudes'}!\n\n${data.message}\n\nStart your gratitude journey: https://thestaffjournal.app`;

      if (blob) {
        const file = new File([blob], `milestone-${milestone}.png`, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({ title: data.title, text: shareText, files: [file] });
            return;
          } catch (err) {
            if ((err as Error).name === 'AbortError') return;
          }
        }
      }

      await share({
        title: data.title,
        text: shareText,
        url: 'https://thestaffjournal.app',
        dialogTitle: 'Share Milestone',
      });
    } catch {
      toast({ title: "Couldn't share", variant: "destructive" });
    } finally {
      setSharing(false);
    }
  }, [generateImage, share, impact, toast, data, milestone, type]);

  const handleDownload = useCallback(async () => {
    impact('light');
    try {
      const blob = await generateImage();
      if (!blob) throw new Error('Failed to generate image');
      await saveBlobFile(blob, `milestone-${milestone}.png`, {
        title: 'Milestone',
        dialogTitle: 'Save milestone image',
        mimeType: 'image/png',
      });
      toast({ title: "Image saved!" });
    } catch {
      toast({ title: "Download failed", variant: "destructive" });
    }
  }, [generateImage, milestone, impact, toast]);

  return (
    <Dialog open={isOpen} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-sm text-center border-accent/50 overflow-hidden">
        {showConfetti && (
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            {Array.from({ length: 30 }).map((_, i) => (
              <ConfettiPiece key={i} delay={i * 100} left={Math.random() * 100} />
            ))}
          </div>
        )}

        <canvas ref={canvasRef} style={{ display: 'none' }} />

        <button
          onClick={onClose}
          className="absolute right-4 top-4 text-muted-foreground hover:text-foreground z-10"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="py-6 space-y-4 relative z-10">
          <div className="text-6xl animate-bounce">{data.emoji}</div>

          <div className="space-y-1">
            <div className="flex items-center justify-center gap-2">
              <Sparkles className="w-5 h-5 text-yellow-500 animate-pulse" />
              <h2 className="text-2xl font-display font-bold gold-text">{data.title}</h2>
              <Sparkles className="w-5 h-5 text-yellow-500 animate-pulse" />
            </div>
            <p className="text-lg font-medium text-accent">
              {milestone} {type === 'streak' ? 'Day Streak' : 'Gratitudes'}
            </p>
          </div>

          <p className="text-muted-foreground">{data.message}</p>

          <blockquote className="text-sm italic text-muted-foreground border-l-2 border-accent/30 pl-3 text-left">
            "His mercies are new every morning; great is Your faithfulness."
            <footer className="text-xs mt-1">— Lamentations 3:23</footer>
          </blockquote>

          <div className="flex gap-2 pt-2">
            <Button variant="outline" className="flex-1" onClick={onClose}>
              Continue
            </Button>
            <Button variant="outline" className="gap-2" onClick={handleDownload}>
              <Download className="w-4 h-4" />
            </Button>
            <Button variant="default" className="gap-2" onClick={handleShare} disabled={sharing}>
              <Share2 className="w-4 h-4" />
              {sharing ? '...' : 'Share'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
