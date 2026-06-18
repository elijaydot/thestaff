import { useState, useCallback, useRef } from "react";
import { Share2, Download, Twitter, Facebook, Copy, Check, Sparkles, Image } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { GratitudeEntry, GratitudeCategory } from "@/types/gratitude";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useNativeShare } from "@/hooks/useNativeShare";
import { useNativeHaptics } from "@/hooks/useNativeHaptics";
import { saveBlobFile } from "@/lib/fileSave";
import { platform } from "@/lib/platform";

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

const STAFF_URL = 'https://thestaffjournal.app';

export function ShareEntryCard({ entry, trigger }: ShareEntryCardProps) {
  const { toast } = useToast();
  const { share } = useNativeShare();
  const { impact } = useNativeHaptics();
  const [open, setOpen] = useState(false);
  const [selectedTheme, setSelectedTheme] = useState(CARD_THEMES[0]);
  const [copied, setCopied] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [sharingMedia, setSharingMedia] = useState(false);
  const [includeMediaInShare, setIncludeMediaInShare] = useState(!!entry.photo || !!entry.audioUrl);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const formatDate = (dateStr: string) => {
    return format(new Date(dateStr), 'MMMM d, yyyy');
  };

  /** Wrap text into lines that fit within maxWidth, returns all lines (no truncation). */
  const wrapText = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] => {
    const words = text.split(' ');
    const lines: string[] = [];
    let currentLine = '';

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
    return lines;
  };

  const generateCardImage = useCallback(async (): Promise<Blob | null> => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const width = 600;
    const padding = 50;
    const lineHeight = 36;

    // Measure content height dynamically
    ctx.font = 'italic 24px Georgia, serif';
    const contentLines = wrapText(ctx, entry.content, width - padding * 2);
    const contentHeight = contentLines.length * lineHeight;

    // Calculate total canvas height based on content
    const headerHeight = 100; // emojis + quote mark
    const footerHeight = 200; // scripture + divider + date + branding
    const height = Math.max(500, headerHeight + contentHeight + footerHeight + 60);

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
    ctx.strokeStyle = selectedTheme.canvasAccent + '40';
    ctx.lineWidth = 1;
    ctx.strokeRect(30, 30, width - 60, height - 60);

    // Category emojis at top
    ctx.font = '32px serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = selectedTheme.canvasAccent;
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(STAFF_URL, width / 2, 50);

    ctx.font = '32px serif';
    ctx.fillStyle = selectedTheme.canvasText;
    const emojis = entry.categories.map(c => categoryEmojis[c]).join(' ');
    ctx.fillText(emojis || '✨', width / 2, 80);

    // Quote marks
    ctx.font = 'bold 80px Georgia, serif';
    ctx.fillStyle = selectedTheme.canvasAccent + '30';
    ctx.textAlign = 'left';
    ctx.fillText('"', padding, 180);

    // Main content — render ALL lines (no truncation)
    ctx.font = 'italic 24px Georgia, serif';
    ctx.fillStyle = selectedTheme.canvasText;
    ctx.textAlign = 'center';

    const startY = 220;
    contentLines.forEach((line, i) => {
      ctx.fillText(line, width / 2, startY + i * lineHeight);
    });

    // Closing quote
    ctx.font = 'bold 80px Georgia, serif';
    ctx.fillStyle = selectedTheme.canvasAccent + '30';
    ctx.textAlign = 'right';
    ctx.fillText('"', width - padding, startY + contentLines.length * lineHeight + 40);

    // Scripture reference if exists
    let scriptureOffset = 0;
    if (entry.scripture?.reference) {
      scriptureOffset = 80;
      ctx.font = 'bold 18px Georgia, serif';
      ctx.fillStyle = selectedTheme.canvasAccent;
      ctx.textAlign = 'center';
      ctx.fillText(`— ${entry.scripture.reference}`, width / 2, startY + contentLines.length * lineHeight + 80);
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
    impact('light');
    try {
      const blob = await generateCardImage();
      if (!blob) throw new Error('Failed to generate image');

      await saveBlobFile(blob, `gratitude-${entry.date}.png`, {
        title: 'Gratitude Entry',
        dialogTitle: 'Save gratitude image',
        mimeType: 'image/png',
        preferShare: platform.isNative,
      });
      toast({ title: "Image saved! 📸" });
    } catch (error) {
      console.error('Error generating image:', error);
      toast({ title: "Couldn't generate image", description: "Try copying the text instead.", variant: "destructive" });
    } finally {
      setGenerating(false);
    }
  }, [generateCardImage, entry.date, toast, impact]);

  const copyToClipboard = async () => {
    const mediaLines: string[] = [];
    if (entry.audioUrl) mediaLines.push(`Voice memo: ${entry.audioUrl}`);
    if (entry.photo && /^https?:\/\//i.test(entry.photo)) mediaLines.push(`Photo: ${entry.photo}`);
    const text = `${STAFF_URL}\n\n"${entry.content}"\n\n— ${formatDate(entry.date)}${mediaLines.length ? `\n\n${mediaLines.join('\n')}` : ''}\n\n#Gratitude #TheStaff`;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    impact('light');
    toast({ title: "Copied to clipboard!" });
    setTimeout(() => setCopied(false), 2000);
  };

  const shareToTwitter = () => {
    const truncated = entry.content.length > 200 ? entry.content.substring(0, 200).trim() + '...' : entry.content;
    const text = `"${truncated}"\n\n#Gratitude #Thankful`;
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  const shareToFacebook = () => {
    const url = `https://www.facebook.com/sharer/sharer.php?quote=${encodeURIComponent(entry.content)}`;
    window.open(url, '_blank');
  };

  const getMediaTargets = useCallback(() => {
    const targets: Array<{ url: string; fileName: string; fallbackType: string }> = [];
    if (entry.photo) {
      const ext = entry.photo.startsWith('data:image/png') ? 'png' : 'jpg';
      targets.push({
        url: entry.photo,
        fileName: `entry-photo-${entry.date}.${ext}`,
        fallbackType: entry.photo.startsWith('data:image/') ? 'image/jpeg' : 'image/jpeg',
      });
    }
    if (entry.audioUrl) {
      const ext = entry.audioUrl.includes('.m4a') || entry.audioUrl.includes('.mp4') ? 'm4a' : entry.audioUrl.includes('.mp3') ? 'mp3' : 'webm';
      const mime = ext === 'm4a' ? 'audio/mp4' : ext === 'mp3' ? 'audio/mpeg' : 'audio/webm';
      targets.push({
        url: entry.audioUrl,
        fileName: `voice-memo-${entry.date}.${ext}`,
        fallbackType: mime,
      });
    }
    return targets;
  }, [entry.audioUrl, entry.date, entry.photo]);

  const toBase64 = async (blob: Blob): Promise<string> => {
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = String(reader.result || '');
        const base64 = result.includes(',') ? result.split(',')[1] : result;
        if (!base64) {
          reject(new Error('Failed to encode media')); 
          return;
        }
        resolve(base64);
      };
      reader.onerror = () => reject(reader.error || new Error('FileReader failed'));
      reader.readAsDataURL(blob);
    });
  };

  const prepareWebFiles = useCallback(async () => {
    const mediaTargets = getMediaTargets();
    const files: File[] = [];
    let failedCount = 0;

    for (const target of mediaTargets) {
      try {
        const response = await fetch(target.url);
        if (!response.ok) throw new Error('Fetch failed');
        const blob = await response.blob();
        files.push(new File([blob], target.fileName, { type: blob.type || target.fallbackType }));
      } catch {
        failedCount += 1;
      }
    }

    return { files, failedCount };
  }, [getMediaTargets]);

  const prepareNativeFiles = useCallback(async () => {
    if (!platform.isNative || !platform.isPluginAvailable('Filesystem')) {
      return { files: [] as string[], failedCount: 0 };
    }

    const { Filesystem, Directory } = await import('@capacitor/filesystem');
    const mediaTargets = getMediaTargets();
    const files: string[] = [];
    let failedCount = 0;

    for (let i = 0; i < mediaTargets.length; i += 1) {
      const target = mediaTargets[i];
      try {
        const response = await fetch(target.url);
        if (!response.ok) throw new Error('Fetch failed');
        const blob = await response.blob();
        const base64 = await toBase64(blob);
        const safeName = target.fileName.replace(/[^a-zA-Z0-9._-]/g, '-');
        const path = `share-temp/${Date.now()}-${i}-${safeName}`;
        const writeResult = await Filesystem.writeFile({
          path,
          data: base64,
          directory: Directory.Cache,
          recursive: true,
        });
        files.push(writeResult.uri);
      } catch {
        failedCount += 1;
      }
    }

    return { files, failedCount };
  }, [getMediaTargets]);

  const buildShareText = () => {
    const mediaLinks: string[] = [];
    if (entry.photo && /^https?:\/\//i.test(entry.photo)) mediaLinks.push(`Photo: ${entry.photo}`);
    if (entry.audioUrl) mediaLinks.push(`Voice memo: ${entry.audioUrl}`);
    const mediaSection = mediaLinks.length ? `\n\n${mediaLinks.join('\n')}` : '';
    return `${STAFF_URL}\n\n"${entry.content}"\n\n— ${formatDate(entry.date)}${mediaSection}`;
  };

  const handleNativeShare = async () => {
    impact('medium');
    setSharingMedia(true);
    try {
      const text = buildShareText();
      const shouldIncludeMedia = includeMediaInShare && (entry.photo || entry.audioUrl);

      if (shouldIncludeMedia) {
        if (platform.isNative) {
          const { files, failedCount } = await prepareNativeFiles();
          if (files.length > 0) {
            await share({
              title: 'My Gratitude',
              text,
              files,
              dialogTitle: 'Share entry with media',
            });
            if (failedCount > 0) {
              toast({
                title: 'Some media could not be attached',
                description: 'Entry was shared with available attachments.',
              });
            }
            return;
          }
        } else {
          const { files, failedCount } = await prepareWebFiles();
          if (files.length > 0) {
            const sharedWithFiles = await share({
              title: 'My Gratitude',
              text,
              webFiles: files,
              dialogTitle: 'Share entry with media',
            });
            if (sharedWithFiles) {
              if (failedCount > 0) {
                toast({
                  title: 'Some media could not be attached',
                  description: 'Entry was shared with available attachments.',
                });
              }
              return;
            }
          }
        }
      }

      await share({
        title: 'My Gratitude',
        text,
        url: entry.audioUrl || (entry.photo && /^https?:\/\//i.test(entry.photo) ? entry.photo : undefined),
      });
    } finally {
      setSharingMedia(false);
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
          <DialogDescription>Choose a theme and share your gratitude entry.</DialogDescription>
        </DialogHeader>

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
            "rounded-xl p-6 space-y-4 transition-all bg-gradient-to-br border-2 max-h-80 overflow-y-auto",
            selectedTheme.bg,
            "border-current/10"
          )}
        >
          <p className={cn("text-xs text-center font-medium", selectedTheme.accent)}>{STAFF_URL}</p>
          <div className={cn("h-1 rounded-full mx-auto w-16", selectedTheme.accent, "bg-current opacity-50")} />
          {entry.categories.length > 0 && (
            <div className="flex flex-wrap gap-1.5 justify-center">
              {entry.categories.map((cat) => (
                <span key={cat} className={cn("text-xl", selectedTheme.accent)}>
                  {categoryEmojis[cat]}
                </span>
              ))}
            </div>
          )}
          <blockquote className={cn("text-lg font-serif italic leading-relaxed text-center", selectedTheme.text)}>
            "{entry.content}"
          </blockquote>
          {entry.scripture?.reference && (
            <p className={cn("text-sm font-medium text-center", selectedTheme.accent)}>
              — {entry.scripture.reference}
            </p>
          )}
          <div className={cn("flex items-center justify-between pt-4 border-t border-current/10", selectedTheme.text)}>
            <span className="text-xs opacity-70">{formatDate(entry.date)}</span>
            <span className="text-xs font-semibold opacity-50">THE STAFF</span>
          </div>
        </div>

        {(entry.photo || entry.audioUrl) && (
          <div className="rounded-lg border border-border/60 p-3 space-y-2">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={includeMediaInShare}
                onCheckedChange={(checked) => setIncludeMediaInShare(checked === true)}
              />
              <span>Include attached media in share</span>
            </label>
            <p className="text-xs text-muted-foreground">
              Includes attached {entry.photo ? 'photo' : ''}{entry.photo && entry.audioUrl ? ' and ' : ''}{entry.audioUrl ? 'voice memo' : ''} when supported by the share target.
            </p>
          </div>
        )}

        {/* Share Actions */}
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

        <div className="flex gap-2">
          <Button variant="outline" className="flex-1 gap-2" onClick={shareToTwitter}>
            <Twitter className="w-4 h-4" />
            Twitter
          </Button>
          <Button variant="outline" className="flex-1 gap-2" onClick={shareToFacebook}>
            <Facebook className="w-4 h-4" />
            Facebook
          </Button>
          <Button variant="outline" className="flex-1 gap-2" onClick={handleNativeShare} disabled={sharingMedia}>
            <Share2 className="w-4 h-4" />
            {sharingMedia ? 'Sharing...' : 'More'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
