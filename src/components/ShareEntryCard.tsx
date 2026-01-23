import { useState, useRef, useCallback } from "react";
import { Share2, Download, Twitter, Facebook, Copy, Check, X, Sparkles } from "lucide-react";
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
  { id: 'warm', name: 'Warm', bg: 'bg-gradient-to-br from-amber-50 to-orange-100', text: 'text-amber-900', accent: 'text-amber-600' },
  { id: 'forest', name: 'Forest', bg: 'bg-gradient-to-br from-emerald-50 to-teal-100', text: 'text-emerald-900', accent: 'text-emerald-600' },
  { id: 'ocean', name: 'Ocean', bg: 'bg-gradient-to-br from-blue-50 to-cyan-100', text: 'text-blue-900', accent: 'text-blue-600' },
  { id: 'sunset', name: 'Sunset', bg: 'bg-gradient-to-br from-rose-50 to-pink-100', text: 'text-rose-900', accent: 'text-rose-600' },
  { id: 'lavender', name: 'Lavender', bg: 'bg-gradient-to-br from-purple-50 to-violet-100', text: 'text-purple-900', accent: 'text-purple-600' },
  { id: 'night', name: 'Night', bg: 'bg-gradient-to-br from-slate-800 to-gray-900', text: 'text-slate-100', accent: 'text-amber-400' },
];

const categoryEmojis: Record<GratitudeCategory, string> = {
  'Provision': '🌾',
  'Relationships': '💕',
  'Health': '💚',
  'Spiritual Growth': '✨',
  'Answered Prayer': '🙏',
  'Beauty in Creation': '🌸',
  'Other': '💫',
};

export function ShareEntryCard({ entry, trigger }: ShareEntryCardProps) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [selectedTheme, setSelectedTheme] = useState(CARD_THEMES[0]);
  const [copied, setCopied] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const formatDate = (dateStr: string) => {
    return format(new Date(dateStr), 'MMMM d, yyyy');
  };

  const truncateContent = (content: string, maxLength = 280) => {
    if (content.length <= maxLength) return content;
    return content.substring(0, maxLength).trim() + '...';
  };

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

  const downloadAsImage = useCallback(async () => {
    if (!cardRef.current) return;

    try {
      // Use html2canvas dynamically
      const html2canvas = (await import('html2canvas')).default;
      const canvas = await html2canvas(cardRef.current, {
        scale: 2,
        backgroundColor: null,
        useCORS: true,
      });
      
      const link = document.createElement('a');
      link.download = `gratitude-${entry.date}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      
      toast({ title: "Image downloaded!" });
    } catch (error) {
      toast({ 
        title: "Download failed", 
        description: "Could not generate image",
        variant: "destructive" 
      });
    }
  }, [entry.date, toast]);

  const nativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'My Gratitude',
          text: `"${entry.content}"\n\n— ${formatDate(entry.date)}`,
        });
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

        {/* Theme Selector */}
        <div className="flex gap-2 overflow-x-auto pb-2">
          {CARD_THEMES.map((theme) => (
            <button
              key={theme.id}
              onClick={() => setSelectedTheme(theme)}
              className={cn(
                "w-8 h-8 rounded-full border-2 transition-all flex-shrink-0",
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
          ref={cardRef}
          className={cn(
            "rounded-xl p-6 space-y-4 transition-all",
            selectedTheme.bg
          )}
        >
          {/* Category badges */}
          {entry.categories.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {entry.categories.map((cat) => (
                <span key={cat} className={cn("text-sm", selectedTheme.accent)}>
                  {categoryEmojis[cat]}
                </span>
              ))}
            </div>
          )}

          {/* Content */}
          <blockquote className={cn("text-lg font-serif italic leading-relaxed", selectedTheme.text)}>
            "{truncateContent(entry.content)}"
          </blockquote>

          {/* Scripture */}
          {entry.scripture?.reference && (
            <p className={cn("text-sm font-medium", selectedTheme.accent)}>
              — {entry.scripture.reference}
            </p>
          )}

          {/* Footer */}
          <div className={cn("flex items-center justify-between pt-2 border-t border-current/10", selectedTheme.text)}>
            <span className="text-xs opacity-70">{formatDate(entry.date)}</span>
            <span className="text-xs font-semibold opacity-50">THE STAFF</span>
          </div>
        </div>

        {/* Share Actions */}
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" className="gap-2" onClick={downloadAsImage}>
            <Download className="w-4 h-4" />
            Save Image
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
