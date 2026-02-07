import { useState, useCallback, useRef } from "react";
import { Share2, Download, Twitter, Facebook, Copy, Check, Sparkles, Image } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { GratitudeEntry, GratitudeCategory } from "@/types/gratitude";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface ShareEntryCardProps {
  entry: GratitudeEntry;
  trigger?: React.ReactNode;
}

const CARD_THEMES = [
  { id: 'warm', name: 'Warm', bg: 'from-amber-50 to-orange-100', darkBg: 'from-amber-900 to-orange-900', text: 'text-amber-900', accent: 'text-amber-600', canvasBg: '#fef3c7', canvasText: '#78350f', canvasAccent: '#d97706' },
  { id: 'forest', name: 'Forest', bg: 'from-emerald-50 to-teal-100', darkBg: 'from-emerald-900 to-teal-900', text: 'text-emerald-900', accent: 'text-emerald-600', canvasBg: '#d1fae5', canvasText: '#064e3b', canvasAccent: '#059669' },
  { id: 'ocean', name: 'Ocean', bg: 'from-blue-50 to-cyan-100', darkBg: 'from-blue-900 to-cyan-900', text: 'text-blue-900', accent: 'text-blue-600', canvasBg: '#dbeafe', canvasText: '#1e3a8a', canvasAccent: '#2563eb' },
  { id: 'sunset', name: 'Sunset', bg: 'from-rose-50 to-pink-100', darkBg: 'from-rose-900 to-pink-900', text: 'text-rose-900', accent: 'text-rose-600', canvasBg: '#ffe4e6', canvasText: '#881337', canvasAccent: '#e11d48' },
  { id: 'lavender', name: 'Lavender', bg: 'from-purple-50 to-violet-100', darkBg: 'from-purple-900 to-violet-900', text: 'text-purple-900', accent: 'text-purple-600', canvasBg: '#f3e8ff', canvasText: '#581c87', canvasAccent: '#9333ea' },
  { id: 'night', name: 'Night', bg: 'from-slate-800 to-gray-900', darkBg: 'from-slate-800 to-gray-900', text: 'text-slate-100', accent: 'text-amber-400', canvasBg: '#1e293b', canvasText: '#f1f5f9', canvasAccent: '#fbbf24' },
];

const categoryEmojis: Record<string, string> = {
  'Provision': '🌾',
  'Relationships': '💕',
  'Health': '💚',
  'Spiritual Growth': '✨',
  'Answered Prayer': '🙏',
  'Nature & Creation': '🌿',
  'Work & Purpose': '💼',
  'Personal Growth': '🌱',
  'Simple Joys': '☀️',
  'Community': '🤝',
  'Self-Care': '🧘',
  'Other': '💫',
};

export function ShareEntryCard({ entry, trigger }: ShareEntryCardProps) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [selectedTheme, setSelectedTheme] = useState(CARD_THEMES[0]);
  const [copied, setCopied] = useState(false);
  const [generating, setGenerating] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const formatDate = (dateStr: string) => {
    return format(new Date(dateStr), 'MMMM d, yyyy');
  };

  const truncateContent = (content: string, maxLength = 280) => {
    if (content.length <= maxLength) return content;
    return content.substring(0, maxLength).trim() + '...';
  };

  const generateCardImage = useCallback(async (): Promise<Blob | null> => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const width = 600;
    const height = 800;
    canvas.width = width;
    canvas.height = height;

    // Background gradient
    const isDark = selectedTheme.id === 'night';
    const bgGradient = ctx.createLinearGradient(0, 0, width, height);
    
    if (isDark) {
      bgGradient.addColorStop(0, '#1e293b');
      bgGradient.addColorStop(1, '#0f172a');
    } else {
      bgGradient.addColorStop(0, selectedTheme.canvasBg);
      bgGradient.addColorStop(1, '#ffffff');
    }
    
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, width, height);

    // Decorative border
    ctx.strokeStyle = selectedTheme.canvasAccent;
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 20, width - 40, height - 40);

    // Inner decorative line
    ctx.strokeStyle = selectedTheme.canvasAccent + '40';
    ctx.lineWidth = 1;
    ctx.strokeRect(30, 30, width - 60, height - 60);

    // Category emojis at top
    ctx.font = '32px serif';
    ctx.textAlign = 'center';
    const emojis = entry.categories.map(c => categoryEmojis[c]).join(' ');
    ctx.fillText(emojis || '✨', width / 2, 80);

    // Quote marks
    ctx.font = 'bold 80px Georgia, serif';
    ctx.fillStyle = selectedTheme.canvasAccent + '30';
    ctx.textAlign = 'left';
    ctx.fillText('"', 50, 180);

    // Main content
    ctx.font = 'italic 24px Georgia, serif';
    ctx.fillStyle = selectedTheme.canvasText;
    ctx.textAlign = 'center';
    
    const content = truncateContent(entry.content, 300);
    const words = content.split(' ');
    const lines: string[] = [];
    let currentLine = '';
    const maxWidth = width - 100;

    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      const metrics = ctx.measureText(testLine);
      
      if (metrics.width > maxWidth && currentLine) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    }
    if (currentLine) lines.push(currentLine);

    const lineHeight = 36;
    const startY = 220;
    
    lines.forEach((line, i) => {
      ctx.fillText(line, width / 2, startY + i * lineHeight);
    });

    // Closing quote
    ctx.font = 'bold 80px Georgia, serif';
    ctx.fillStyle = selectedTheme.canvasAccent + '30';
    ctx.textAlign = 'right';
    ctx.fillText('"', width - 50, startY + lines.length * lineHeight + 40);

    // Scripture reference if exists
    if (entry.scripture?.reference) {
      ctx.font = 'bold 18px Georgia, serif';
      ctx.fillStyle = selectedTheme.canvasAccent;
      ctx.textAlign = 'center';
      ctx.fillText(`— ${entry.scripture.reference}`, width / 2, startY + lines.length * lineHeight + 80);
    }

    // Decorative divider
    const dividerY = height - 180;
    ctx.beginPath();
    ctx.moveTo(100, dividerY);
    ctx.lineTo(width - 100, dividerY);
    ctx.strokeStyle = selectedTheme.canvasAccent + '40';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Date
    ctx.font = '16px sans-serif';
    ctx.fillStyle = selectedTheme.canvasText + 'aa';
    ctx.textAlign = 'center';
    ctx.fillText(formatDate(entry.date), width / 2, height - 130);

    // Branding
    ctx.font = 'bold 24px Cinzel, serif';
    ctx.fillStyle = selectedTheme.canvasAccent;
    ctx.fillText('THE STAFF', width / 2, height - 80);

    ctx.font = '14px sans-serif';
    ctx.fillStyle = selectedTheme.canvasText + '80';
    ctx.fillText('Gratitude Journal', width / 2, height - 55);

    return new Promise((resolve) => {
      canvas.toBlob(resolve, 'image/png', 1.0);
    });
  }, [entry, selectedTheme]);

  const downloadAsImage = useCallback(async () => {
    setGenerating(true);
    try {
      const blob = await generateCardImage();
      if (!blob) {
        throw new Error('Failed to generate image');
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = `gratitude-${entry.date}.png`;
      link.href = url;
      link.click();
      URL.revokeObjectURL(url);
      toast({ title: "Image saved! 📸" });
    } catch (error) {
      console.error('Error generating image:', error);
      toast({ 
        title: "Couldn't generate image", 
        description: "Try copying the text instead.",
        variant: "destructive"
      });
    } finally {
      setGenerating(false);
    }
  }, [generateCardImage, entry.date, toast]);

  const copyToClipboard = async () => {
    const text = `"${entry.content}"\n\n— ${formatDate(entry.date)}\n\n#Gratitude #TheStaff`;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    toast({ title: "Copied to clipboard!" });
    setTimeout(() => setCopied(false), 2000);
  };

  const shareToTwitter = () => {
    const text = `"${truncateContent(entry.content, 200)}"\n\n#Gratitude #Thankful`;
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  const shareToFacebook = () => {
    const url = `https://www.facebook.com/sharer/sharer.php?quote=${encodeURIComponent(entry.content)}`;
    window.open(url, '_blank');
  };

  const nativeShare = async () => {
    if (navigator.share) {
      try {
        // Try to share image first
        const blob = await generateCardImage();
        if (blob && navigator.canShare && navigator.canShare({ files: [new File([blob], 'gratitude.png', { type: 'image/png' })] })) {
          await navigator.share({
            title: 'My Gratitude',
            text: `"${entry.content}"\n\n— ${formatDate(entry.date)}`,
            files: [new File([blob], 'gratitude.png', { type: 'image/png' })]
          });
        } else {
          await navigator.share({
            title: 'My Gratitude',
            text: `"${entry.content}"\n\n— ${formatDate(entry.date)}`,
          });
        }
      } catch (error) {
        // User cancelled or share failed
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
            <Sparkles className="w-5 h-5 text-accent" />
            Share Gratitude
          </DialogTitle>
        </DialogHeader>

        {/* Hidden canvas for image generation */}
        <canvas ref={canvasRef} style={{ display: 'none' }} />

        {/* Theme Selector */}
        <div className="flex gap-2 overflow-x-auto pb-2">
          {CARD_THEMES.map((theme) => (
            <button
              key={theme.id}
              onClick={() => setSelectedTheme(theme)}
              className={cn(
                "w-8 h-8 rounded-full border-2 transition-all flex-shrink-0 bg-gradient-to-br",
                theme.bg,
                selectedTheme.id === theme.id
                  ? "border-accent ring-2 ring-accent/30"
                  : "border-transparent hover:scale-110"
              )}
              title={theme.name}
            />
          ))}
        </div>

        {/* Card Preview */}
        <div
          className={cn(
            "rounded-xl p-6 space-y-4 transition-all bg-gradient-to-br border-2",
            selectedTheme.bg,
            "border-current/10"
          )}
        >
          {/* Decorative top border */}
          <div className={cn("h-1 rounded-full mx-auto w-16", selectedTheme.accent, "bg-current opacity-50")} />
          
          {/* Category badges */}
          {entry.categories.length > 0 && (
            <div className="flex flex-wrap gap-1.5 justify-center">
              {entry.categories.map((cat) => (
                <span key={cat} className={cn("text-xl", selectedTheme.accent)}>
                  {categoryEmojis[cat]}
                </span>
              ))}
            </div>
          )}

          {/* Content */}
          <blockquote className={cn("text-lg font-serif italic leading-relaxed text-center", selectedTheme.text)}>
            "{truncateContent(entry.content)}"
          </blockquote>

          {/* Scripture */}
          {entry.scripture?.reference && (
            <p className={cn("text-sm font-medium text-center", selectedTheme.accent)}>
              — {entry.scripture.reference}
            </p>
          )}

          {/* Footer */}
          <div className={cn("flex items-center justify-between pt-4 border-t border-current/10", selectedTheme.text)}>
            <span className="text-xs opacity-70">{formatDate(entry.date)}</span>
            <span className="text-xs font-semibold opacity-50">THE STAFF</span>
          </div>
        </div>

        {/* Share Actions */}
        <div className="grid grid-cols-2 gap-2">
          <Button 
            variant="outline" 
            className="gap-2" 
            onClick={downloadAsImage}
            disabled={generating}
          >
            {generating ? (
              <Sparkles className="w-4 h-4 animate-spin" />
            ) : (
              <Image className="w-4 h-4" />
            )}
            {generating ? 'Creating...' : 'Save Image'}
          </Button>
          <Button variant="outline" className="gap-2" onClick={copyToClipboard}>
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied!' : 'Copy Text'}
          </Button>
        </div>

        <div className="flex gap-2">
          <Button 
            variant="outline" 
            className="flex-1 gap-2"
            onClick={shareToTwitter}
          >
            <Twitter className="w-4 h-4" />
            Twitter
          </Button>
          <Button 
            variant="outline" 
            className="flex-1 gap-2"
            onClick={shareToFacebook}
          >
            <Facebook className="w-4 h-4" />
            Facebook
          </Button>
          {navigator.share && (
            <Button 
              variant="outline" 
              className="flex-1 gap-2"
              onClick={nativeShare}
            >
              <Share2 className="w-4 h-4" />
              More
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}