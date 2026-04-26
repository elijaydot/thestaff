import { useState, useCallback, useRef } from "react";
import { Share2, Download, Copy, Check, Sparkles, Image } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Achievement, UserAchievement } from "@/types/gratitude";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useNativeShare } from "@/hooks/useNativeShare";
import { useNativeHaptics } from "@/hooks/useNativeHaptics";
import { saveBlobFile } from "@/lib/fileSave";

interface ShareAchievementCardProps {
  achievement: Achievement;
  userAchievement: UserAchievement;
  trigger?: React.ReactNode;
}

const CARD_THEMES = [
  { id: 'gold', name: 'Gold', bg: '#f8e8d0', text: '#5a3e2b', accent: '#c9a227', border: '#d4af37' },
  { id: 'purple', name: 'Royal', bg: '#e8e0f8', text: '#3b2e5a', accent: '#7c3aed', border: '#8b5cf6' },
  { id: 'forest', name: 'Forest', bg: '#d8f0e0', text: '#1e4a32', accent: '#059669', border: '#10b981' },
  { id: 'ocean', name: 'Ocean', bg: '#dbeafe', text: '#1e3a5f', accent: '#2563eb', border: '#3b82f6' },
  { id: 'night', name: 'Night', bg: '#1e293b', text: '#f1f5f9', accent: '#fbbf24', border: '#f59e0b' },
];

const tierGradients: Record<string, string[]> = {
  bronze: ['#cd7f32', '#b87333', '#cd7f32'],
  silver: ['#c0c0c0', '#a8a8a8', '#c0c0c0'],
  gold: ['#ffd700', '#daa520', '#ffd700'],
  platinum: ['#8b5cf6', '#a78bfa', '#8b5cf6'],
};

export function ShareAchievementCard({ achievement, userAchievement, trigger }: ShareAchievementCardProps) {
  const { toast } = useToast();
  const { share } = useNativeShare();
  const { impact } = useNativeHaptics();
  const [open, setOpen] = useState(false);
  const [selectedTheme, setSelectedTheme] = useState(CARD_THEMES[0]);
  const [copied, setCopied] = useState(false);
  const [generating, setGenerating] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const formatDate = (dateStr: string) => format(new Date(dateStr), 'MMMM d, yyyy');

  const generateCardImage = useCallback(async (): Promise<Blob | null> => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const width = 600;
    const height = 400;
    canvas.width = width;
    canvas.height = height;

    const isDark = selectedTheme.id === 'night';
    ctx.fillStyle = selectedTheme.bg;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = selectedTheme.border;
    ctx.lineWidth = 6;
    ctx.strokeRect(15, 15, width - 30, height - 30);
    ctx.strokeStyle = selectedTheme.accent + '40';
    ctx.lineWidth = 2;
    ctx.strokeRect(25, 25, width - 50, height - 50);

    const tier = achievement.tier || 'bronze';
    const tierColors = tierGradients[tier] || tierGradients.bronze;
    const ribbonGradient = ctx.createLinearGradient(0, 0, width, 0);
    ribbonGradient.addColorStop(0, tierColors[0]);
    ribbonGradient.addColorStop(0.5, tierColors[1]);
    ribbonGradient.addColorStop(1, tierColors[2]);
    ctx.fillStyle = ribbonGradient;
    ctx.fillRect(0, 0, width, 8);

    ctx.font = '72px serif';
    ctx.textAlign = 'center';
    ctx.fillText(achievement.icon, width / 2, 110);

    ctx.font = 'bold 28px Georgia, serif';
    ctx.fillStyle = selectedTheme.text;
    ctx.fillText(achievement.name, width / 2, 165);

    ctx.font = '16px sans-serif';
    ctx.fillStyle = selectedTheme.text + (isDark ? 'cc' : 'aa');
    const words = achievement.description.split(' ');
    let line = '';
    let y = 200;
    const maxWidth = width - 80;
    for (const word of words) {
      const testLine = line ? `${line} ${word}` : word;
      if (ctx.measureText(testLine).width > maxWidth && line) {
        ctx.fillText(line, width / 2, y);
        line = word;
        y += 24;
      } else {
        line = testLine;
      }
    }
    if (line) ctx.fillText(line, width / 2, y);

    ctx.font = 'italic 14px sans-serif';
    ctx.fillStyle = selectedTheme.accent;
    ctx.fillText(`Unlocked ${formatDate(userAchievement.unlockedAt)}`, width / 2, y + 50);

    ctx.beginPath();
    ctx.moveTo(100, height - 80);
    ctx.lineTo(width - 100, height - 80);
    ctx.strokeStyle = selectedTheme.accent + '40';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.font = 'bold 20px Cinzel, Georgia, serif';
    ctx.fillStyle = selectedTheme.accent;
    ctx.fillText('THE STAFF', width / 2, height - 45);

    ctx.font = '12px sans-serif';
    ctx.fillStyle = selectedTheme.text + '80';
    ctx.fillText('Gratitude Journal', width / 2, height - 25);

    return new Promise((resolve) => { canvas.toBlob(resolve, 'image/png', 1.0); });
  }, [achievement, userAchievement, selectedTheme]);

  const downloadAsImage = useCallback(async () => {
    setGenerating(true);
    impact('light');
    try {
      const blob = await generateCardImage();
      if (!blob) throw new Error('Failed');
      await saveBlobFile(blob, `achievement-${achievement.id}.png`, {
        title: 'Achievement',
        dialogTitle: 'Save achievement image',
        mimeType: 'image/png',
      });
      toast({ title: "Achievement saved! 🏆" });
    } catch {
      toast({ title: "Couldn't generate image", variant: "destructive" });
    } finally {
      setGenerating(false);
    }
  }, [generateCardImage, achievement.id, toast, impact]);

  const copyToClipboard = async () => {
    const text = `🏆 ${achievement.icon} ${achievement.name}\n\n${achievement.description}\n\nUnlocked on ${formatDate(userAchievement.unlockedAt)}\n\n#TheStaff #GratitudeJourney`;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    impact('light');
    toast({ title: "Copied to clipboard!" });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleNativeShare = async () => {
    impact('medium');
    const blob = await generateCardImage();
    const shareText = `🏆 ${achievement.icon} ${achievement.name}\n\n${achievement.description}\n\nUnlocked on ${formatDate(userAchievement.unlockedAt)}\n\nStart your gratitude journey: https://thestaffjournal.app`;

    // Try sharing with the image file attached
    if (blob) {
      const file = new File([blob], `achievement-${achievement.id}.png`, { type: 'image/png' });
      
      // Web Share API with files
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            title: `${achievement.icon} ${achievement.name}`,
            text: shareText,
            files: [file],
          });
          return;
        } catch (err) {
          if ((err as Error).name === 'AbortError') return;
          // Fall through to text-only share
        }
      }
    }

    // Fallback: text-only share via native/web/clipboard
    await share({
      title: `${achievement.icon} ${achievement.name}`,
      text: shareText,
      url: 'https://thestaffjournal.app',
      dialogTitle: 'Share Achievement',
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <div onClick={(e) => { e.stopPropagation(); setOpen(true); }}>
          {trigger || (
            <Button variant="ghost" size="sm" className="gap-1.5">
              <Share2 className="w-4 h-4" />
              Share
            </Button>
          )}
        </div>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-accent" />
            Share Achievement
          </DialogTitle>
          <DialogDescription>Share your unlocked achievement with others.</DialogDescription>
        </DialogHeader>

        <canvas ref={canvasRef} style={{ display: 'none' }} />

        <div className="flex gap-2 overflow-x-auto pb-2">
          {CARD_THEMES.map((theme) => (
            <button
              key={theme.id}
              onClick={() => setSelectedTheme(theme)}
              className={cn(
                "w-8 h-8 rounded-full border-2 transition-all flex-shrink-0",
                selectedTheme.id === theme.id ? "border-accent ring-2 ring-accent/30" : "border-transparent hover:scale-110"
              )}
              style={{ backgroundColor: theme.bg }}
              title={theme.name}
            />
          ))}
        </div>

        <div
          className="rounded-xl p-6 space-y-4 text-center border-2"
          style={{ backgroundColor: selectedTheme.bg, color: selectedTheme.text, borderColor: selectedTheme.border }}
        >
          <div className="text-5xl">{achievement.icon}</div>
          <h3 className="font-display text-xl font-bold">{achievement.name}</h3>
          <p className="text-sm opacity-80">{achievement.description}</p>
          <p className="text-xs font-medium" style={{ color: selectedTheme.accent }}>
            Unlocked {formatDate(userAchievement.unlockedAt)}
          </p>
          <div className="pt-3 border-t" style={{ borderColor: selectedTheme.accent + '40' }}>
            <p className="text-xs font-bold" style={{ color: selectedTheme.accent }}>THE STAFF</p>
            <p className="text-xs opacity-60">Gratitude Journal</p>
          </div>
        </div>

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

        <Button variant="default" className="w-full gap-2" onClick={handleNativeShare}>
          <Share2 className="w-4 h-4" />
          Share Achievement
        </Button>
      </DialogContent>
    </Dialog>
  );
}
