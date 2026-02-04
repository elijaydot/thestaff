import { useState, useCallback, useRef } from "react";
import { Share2, Download, Copy, Check, Sparkles, Image, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface ShareStreakCardProps {
  currentStreak: number;
  longestStreak: number;
  trigger?: React.ReactNode;
}

const CARD_THEMES = [
  { id: 'fire', name: 'Fire', bg: '#fef3c7', accent: '#ea580c', text: '#78350f', border: '#f97316' },
  { id: 'gold', name: 'Gold', bg: '#fffbeb', accent: '#d97706', text: '#78350f', border: '#fbbf24' },
  { id: 'night', name: 'Night', bg: '#1e293b', accent: '#f97316', text: '#f1f5f9', border: '#fb923c' },
  { id: 'purple', name: 'Royal', bg: '#faf5ff', accent: '#9333ea', text: '#581c87', border: '#a855f7' },
];

export function ShareStreakCard({ currentStreak, longestStreak, trigger }: ShareStreakCardProps) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [selectedTheme, setSelectedTheme] = useState(CARD_THEMES[0]);
  const [copied, setCopied] = useState(false);
  const [generating, setGenerating] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const generateCardImage = useCallback(async (): Promise<Blob | null> => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const width = 600;
    const height = 400;
    canvas.width = width;
    canvas.height = height;

    // Background
    ctx.fillStyle = selectedTheme.bg;
    ctx.fillRect(0, 0, width, height);

    // Decorative border
    ctx.strokeStyle = selectedTheme.border;
    ctx.lineWidth = 6;
    ctx.strokeRect(15, 15, width - 30, height - 30);

    // Flame emoji
    ctx.font = '80px serif';
    ctx.textAlign = 'center';
    ctx.fillText('🔥', width / 2, 100);

    // Streak number
    ctx.font = 'bold 72px Georgia, serif';
    ctx.fillStyle = selectedTheme.accent;
    ctx.fillText(`${currentStreak}`, width / 2, 180);

    // Days label
    ctx.font = '24px sans-serif';
    ctx.fillStyle = selectedTheme.text;
    ctx.fillText(`day${currentStreak !== 1 ? 's' : ''} streak`, width / 2, 215);

    // Longest streak
    ctx.font = '16px sans-serif';
    ctx.fillStyle = selectedTheme.text + 'aa';
    ctx.fillText(`🏆 Longest: ${longestStreak} days`, width / 2, 260);

    // Date
    ctx.font = 'italic 14px sans-serif';
    ctx.fillStyle = selectedTheme.accent;
    ctx.fillText(format(new Date(), 'MMMM d, yyyy'), width / 2, 295);

    // Divider
    ctx.beginPath();
    ctx.moveTo(100, height - 80);
    ctx.lineTo(width - 100, height - 80);
    ctx.strokeStyle = selectedTheme.accent + '40';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Branding
    ctx.font = 'bold 20px Cinzel, Georgia, serif';
    ctx.fillStyle = selectedTheme.accent;
    ctx.fillText('THE STAFF', width / 2, height - 45);

    ctx.font = '12px sans-serif';
    ctx.fillStyle = selectedTheme.text + '80';
    ctx.fillText('Gratitude Journal', width / 2, height - 25);

    return new Promise((resolve) => {
      canvas.toBlob(resolve, 'image/png', 1.0);
    });
  }, [currentStreak, longestStreak, selectedTheme]);

  const downloadAsImage = useCallback(async () => {
    setGenerating(true);
    try {
      const blob = await generateCardImage();
      if (!blob) throw new Error('Failed to generate image');

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = `streak-${currentStreak}-days.png`;
      link.href = url;
      link.click();
      URL.revokeObjectURL(url);
      toast({ title: "Streak card saved! 🔥" });
    } catch {
      toast({ title: "Couldn't generate image", variant: "destructive" });
    } finally {
      setGenerating(false);
    }
  }, [generateCardImage, currentStreak, toast]);

  const copyToClipboard = async () => {
    const text = `🔥 ${currentStreak}-day gratitude streak!\n\n🏆 Longest streak: ${longestStreak} days\n\n#TheStaff #GratitudeStreak #Consistency`;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    toast({ title: "Copied to clipboard!" });
    setTimeout(() => setCopied(false), 2000);
  };

  const nativeShare = async () => {
    if (navigator.share) {
      try {
        const blob = await generateCardImage();
        if (blob && navigator.canShare && navigator.canShare({ files: [new File([blob], 'streak.png', { type: 'image/png' })] })) {
          await navigator.share({
            title: `${currentStreak}-day Gratitude Streak`,
            text: `I'm on a ${currentStreak}-day gratitude streak! 🔥`,
            files: [new File([blob], 'streak.png', { type: 'image/png' })]
          });
        } else {
          await navigator.share({
            title: `${currentStreak}-day Gratitude Streak`,
            text: `🔥 I'm on a ${currentStreak}-day gratitude streak!\n🏆 Longest: ${longestStreak} days`,
          });
        }
      } catch {
        // User cancelled
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="ghost" size="sm" className="gap-1.5">
            <Share2 className="w-4 h-4" />
            Share
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Flame className="w-5 h-5 text-orange-500" />
            Share Your Streak
          </DialogTitle>
        </DialogHeader>

        <canvas ref={canvasRef} style={{ display: 'none' }} />

        {/* Theme Selector */}
        <div className="flex gap-2 overflow-x-auto pb-2">
          {CARD_THEMES.map((theme) => (
            <button
              key={theme.id}
              onClick={() => setSelectedTheme(theme)}
              className={cn(
                "w-8 h-8 rounded-full border-2 transition-all flex-shrink-0",
                selectedTheme.id === theme.id
                  ? "border-accent ring-2 ring-accent/30"
                  : "border-transparent hover:scale-110"
              )}
              style={{ backgroundColor: theme.bg }}
              title={theme.name}
            />
          ))}
        </div>

        {/* Preview */}
        <div
          className="rounded-xl p-6 space-y-3 text-center border-2"
          style={{ 
            backgroundColor: selectedTheme.bg, 
            color: selectedTheme.text,
            borderColor: selectedTheme.border
          }}
        >
          <div className="text-5xl">🔥</div>
          <div>
            <span className="text-5xl font-display font-bold" style={{ color: selectedTheme.accent }}>
              {currentStreak}
            </span>
            <p className="text-lg">day{currentStreak !== 1 ? 's' : ''} streak</p>
          </div>
          <p className="text-sm opacity-80">🏆 Longest: {longestStreak} days</p>
          <p className="text-xs font-medium" style={{ color: selectedTheme.accent }}>
            {format(new Date(), 'MMMM d, yyyy')}
          </p>
          <div className="pt-3 border-t" style={{ borderColor: selectedTheme.accent + '40' }}>
            <p className="text-xs font-bold" style={{ color: selectedTheme.accent }}>THE STAFF</p>
            <p className="text-xs opacity-60">Gratitude Journal</p>
          </div>
        </div>

        {/* Actions */}
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" className="gap-2" onClick={downloadAsImage} disabled={generating}>
            {generating ? <Sparkles className="w-4 h-4 animate-spin" /> : <Image className="w-4 h-4" />}
            {generating ? 'Creating...' : 'Save Image'}
          </Button>
          <Button variant="outline" className="gap-2" onClick={copyToClipboard}>
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied!' : 'Copy Text'}
          </Button>
        </div>

        {navigator.share && (
          <Button variant="default" className="w-full gap-2" onClick={nativeShare}>
            <Share2 className="w-4 h-4" />
            Share Streak
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
}
