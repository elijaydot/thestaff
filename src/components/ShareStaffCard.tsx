import { useCallback, useMemo, useState } from "react";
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

/**
 * Minimal share action used on the Staff page header.
 *
 * Note: Vercel builds on Linux are case-sensitive. The Staff page imports
 * `@/components/ShareStaffCard`, so this file must exist with this exact name.
 */
export function ShareStaffCard({ trigger }: { trigger?: React.ReactNode }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const shareUrl = useMemo(() => {
    // Prefer the current URL when running in the browser, fallback during SSR/build.
    if (typeof window === "undefined") return "";
    return window.location.href;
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
    try {
      if (!shareUrl) return;
      if (typeof navigator !== "undefined" && "share" in navigator) {
        await (navigator as Navigator & { share: (data: { url: string; title?: string; text?: string }) => Promise<void> }).share({
          title: "My Staff of Gratitude",
          text: "Come see my staff of gratitude",
          url: shareUrl,
        });
        toast({
          title: "Shared",
          description: "Thanks for spreading gratitude.",
        });
        setOpen(false);
        return;
      }

      // Fallback to copy flow
      await copyLink();
      setOpen(false);
    } catch {
      // Swallow abort errors and show a gentle message otherwise.
      toast({
        title: "Share cancelled",
        description: "No worries — you can try again.",
      });
    }
  }, [copyLink, shareUrl, toast]);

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