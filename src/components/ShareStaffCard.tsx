import { useCallback, useState } from "react";
import { Share2, Copy, Check, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useNativeShare } from "@/hooks/useNativeShare";
import { saveBlobFile } from "@/lib/fileSave";
import { platform } from "@/lib/platform";

const SHARE_TEXT_POOL = [
  'Start your own Staff of Gratitude on The Staff Journal',
  'Create your own Staff of Gratitude - your story starts here',
  'Your gratitude deserves a place - create your staff today',
  'Start your own Staff of Gratitude today',
  'Make it personal. Create your Staff of Gratitude',
  'Your story, your gratitude. Start your staff',
  'Build your own Staff of Gratitude and make it yours',
];

/**
 * Minimal share action used on the Staff page header.
 *
 * Note: Vercel builds on Linux are case-sensitive. The Staff page imports
 * `@/components/ShareStaffCard`, so this file must exist with this exact name.
 */
export function ShareStaffCard({ trigger }: { trigger?: React.ReactNode }) {
  const { toast } = useToast();
  const { share } = useNativeShare();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [sharing, setSharing] = useState(false);

  const shareUrl = "https://thestaffjournal.app";

  const pickRandomShareText = useCallback(() => {
    const index = Math.floor(Math.random() * SHARE_TEXT_POOL.length);
    return SHARE_TEXT_POOL[index];
  }, []);

  const captureVisibleStaffSvg = useCallback(async (): Promise<Blob | null> => {
    const svg = document.querySelector('svg[data-share-staff-svg="true"]') as SVGSVGElement | null;
    if (!svg) return null;

    const serializer = new XMLSerializer();
    const svgMarkup = serializer.serializeToString(svg);
    const encodedSvg = btoa(unescape(encodeURIComponent(svgMarkup)));
    const svgDataUrl = `data:image/svg+xml;base64,${encodedSvg}`;

    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Failed to load generated SVG image.'));
      img.src = svgDataUrl;
    });

    const width = Math.max(1, Math.round(svg.clientWidth || 240));
    const height = Math.max(1, Math.round(svg.clientHeight || 800));
    const footerHeight = 110;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height + footerHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, width, height + footerHeight);
    ctx.drawImage(image, 0, 0, width, height);

    // Footer branding keeps exported shares identifiable even from fallback capture.
    const footerGradient = ctx.createLinearGradient(0, height, width, height + footerHeight);
    footerGradient.addColorStop(0, '#0f172a');
    footerGradient.addColorStop(1, '#111827');
    ctx.fillStyle = footerGradient;
    ctx.fillRect(0, height, width, footerHeight);
    ctx.strokeStyle = '#fbbf24';
    ctx.globalAlpha = 0.25;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(24, height + 14);
    ctx.lineTo(width - 24, height + 14);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('The Staff Journal', width / 2, height + 38);
    ctx.fillStyle = '#93c5fd';
    ctx.font = '13px sans-serif';
    ctx.fillText(shareUrl, width / 2, height + 66);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '12px sans-serif';
    ctx.fillText('Start your own Staff of Gratitude', width / 2, height + 90);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((value) => resolve(value), 'image/png', 0.95);
    });

    if (!blob) return null;

    try {
      const readerResult = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(reader.error || new Error('Failed to serialize staff image.'));
        reader.readAsDataURL(blob);
      });
      if (readerResult.startsWith('data:image/')) {
        localStorage.setItem('current_staff_image', readerResult);
      }
    } catch {
      // Ignore cache write failures and still return the in-memory image.
    }

    return blob;
  }, [shareUrl]);

  const getCurrentStaffImageBlob = useCallback(async (): Promise<Blob | null> => {
    const storedImage = localStorage.getItem('current_staff_image');
    if (!storedImage) {
      return await captureVisibleStaffSvg();
    }

    if (storedImage.startsWith('data:image/')) {
      const [meta, data] = storedImage.split(',');
      if (!meta || !data) return null;
      const mimeMatch = /data:(.*?);base64/.exec(meta);
      const mime = mimeMatch?.[1] || 'image/png';

      const binary = atob(data);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
      }

      return new Blob([bytes], { type: mime });
    }

    if (/^https?:\/\//i.test(storedImage)) {
      const response = await fetch(storedImage);
      if (!response.ok) return await captureVisibleStaffSvg();
      return await response.blob();
    }

    return await captureVisibleStaffSvg();
  }, [captureVisibleStaffSvg]);

  const getCurrentStaffImage = useCallback(async (): Promise<{ nativePath?: string; webFile?: File; blob?: Blob }> => {
    const storedImage = localStorage.getItem('current_staff_image');
    const blob = await getCurrentStaffImageBlob();

    if (platform.isNative && blob) {
      try {
        const { Filesystem, Directory } = await import('@capacitor/filesystem');
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            const result = String(reader.result || '');
            const encoded = result.includes(',') ? result.split(',')[1] : result;
            if (!encoded) {
              reject(new Error('Unable to encode staff image.'));
              return;
            }
            resolve(encoded);
          };
          reader.onerror = () => reject(reader.error || new Error('FileReader failed'));
          reader.readAsDataURL(blob);
        });

        const path = `share-temp/staff-${Date.now()}.png`;
        const writeResult = await Filesystem.writeFile({
          path,
          data: base64,
          directory: Directory.Cache,
          recursive: true,
        });

        return { nativePath: writeResult.uri, blob };
      } catch {
        return { blob };
      }
    }

    if (blob) {
      return {
        blob,
        webFile: new File([blob], 'staff-card.png', { type: blob.type || 'image/png' }),
      };
    }

    if (storedImage && (storedImage.startsWith('file://') || storedImage.startsWith('content://') || storedImage.startsWith('/'))) {
      return { nativePath: storedImage };
    }

    return {};
  }, [getCurrentStaffImageBlob]);

  const copyLink = useCallback(async () => {
    try {
      if (!shareUrl) return;
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast({
        title: "Link copied",
        description: "Share it with a friend.",
      });
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast({
        title: "Could not copy",
        description: "Your browser blocked clipboard access.",
        variant: "destructive",
      });
    }
  }, [shareUrl, toast]);

  const nativeShare = useCallback(async () => {
    if (!shareUrl) return;

    setSharing(true);
    try {
      const attachment = await getCurrentStaffImage();
      const result = await share({
        title: "My Staff of Gratitude",
        text: pickRandomShareText(),
        url: shareUrl,
        files: attachment.nativePath ? [attachment.nativePath] : undefined,
        webFiles: attachment.webFile ? [attachment.webFile] : undefined,
      });
      if (result) {
        setOpen(false);
      }
    } finally {
      setSharing(false);
    }
  }, [getCurrentStaffImage, pickRandomShareText, shareUrl, share]);

  const downloadCurrentImage = useCallback(async () => {
    setDownloading(true);
    try {
      const attachment = await getCurrentStaffImage();
      const blob = attachment.blob || await getCurrentStaffImageBlob();
      if (!blob) {
        toast({
          title: 'Image unavailable',
          description: 'Generate your staff image first before downloading.',
          variant: 'destructive',
        });
        return;
      }

      await saveBlobFile(blob, `staff-card-${Date.now()}.png`, {
        title: 'Staff of Gratitude',
        dialogTitle: 'Save your staff image',
        mimeType: blob.type || 'image/png',
        preferShare: platform.isNative,
      });

      toast({
        title: 'Image ready',
        description: 'Your current staff image has been prepared for download/sharing.',
      });
    } catch {
      toast({
        title: 'Download failed',
        description: 'Could not prepare the staff image.',
        variant: 'destructive',
      });
    } finally {
      setDownloading(false);
    }
  }, [getCurrentStaffImage, getCurrentStaffImageBlob, toast]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button variant="secondary" size="sm" className="gap-2">
            <Share2 className="w-4 h-4" />
            Share
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Share your staff</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Share this page with someone to encourage them.
          </p>

          <div className="flex gap-2">
            <Button onClick={nativeShare} className="flex-1 gap-2" disabled={sharing}>
              <Share2 className="w-4 h-4" />
              {sharing ? 'Sharing...' : 'Share'}
            </Button>

            <Button onClick={copyLink} variant="secondary" className="gap-2">
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>

          <Button onClick={downloadCurrentImage} variant="outline" className="w-full gap-2" disabled={downloading}>
            <Download className="w-4 h-4" />
            {downloading ? 'Preparing image...' : 'Download Current Staff Image'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
