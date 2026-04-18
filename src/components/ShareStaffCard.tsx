import { useCallback, useState } from "react";
import { Share2, Copy, Check } from "lucide-react";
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

  const shareUrl = "https://thestaffjournal.app";

  const getCurrentStaffImage = useCallback(async (): Promise<{ nativePath?: string; webFile?: File }> => {
    const storedImage = localStorage.getItem('current_staff_image');
    if (!storedImage) return {};

    if (storedImage.startsWith('data:image/')) {
      const [meta, data] = storedImage.split(',');
      if (!meta || !data) return {};
      const mimeMatch = /data:(.*?);base64/.exec(meta);
      const mime = mimeMatch?.[1] || 'image/png';

      const binary = atob(data);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
      }

      return {
        webFile: new File([bytes], 'staff-card.png', { type: mime }),
      };
    }

    if (storedImage.startsWith('file://') || storedImage.startsWith('content://') || storedImage.startsWith('/')) {
      return { nativePath: storedImage };
    }

    return {};
  }, []);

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

    const attachment = await getCurrentStaffImage();
    const result = await share({
      title: "My Staff of Gratitude",
      text: "Come see my staff of gratitude on The Staff Journal.",
      url: shareUrl,
      files: attachment.nativePath ? [attachment.nativePath] : undefined,
      webFiles: attachment.webFile ? [attachment.webFile] : undefined,
    });
    if (result) {
      setOpen(false);
    }
  }, [getCurrentStaffImage, shareUrl, share]);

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
            <Button onClick={nativeShare} className="flex-1 gap-2">
              <Share2 className="w-4 h-4" />
              Share
            </Button>

            <Button onClick={copyLink} variant="secondary" className="gap-2">
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
