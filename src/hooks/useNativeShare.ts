import { useCallback } from 'react';
import { platform } from '@/lib/platform';
import { useToast } from '@/hooks/use-toast';

interface ShareOptions {
  title?: string;
  text?: string;
  url?: string;
  files?: string[];
  webFiles?: File[];
  dialogTitle?: string;
}

/**
 * Platform-aware share hook.
 * Uses @capacitor/share on native, Web Share API / clipboard on web.
 */
export function useNativeShare() {
  const { toast } = useToast();

  const share = useCallback(async (options: ShareOptions): Promise<boolean> => {
    // Native share
    if (platform.isNative && platform.isPluginAvailable('Share')) {
      try {
        const { Share } = await import('@capacitor/share');
        await Share.share({
          title: options.title,
          text: options.text,
          url: options.url,
          files: options.files,
          dialogTitle: options.dialogTitle || 'Share',
        });
        return true;
      } catch (error: any) {
        // User dismissed share sheet — not an error
        if (error?.message?.includes('cancelled') || error?.message?.includes('canceled')) {
          return false;
        }
        console.error('Native share error:', error);
      }
    }

    // Web Share API fallback
    if (navigator.share) {
      const data: ShareData = {
        title: options.title,
        text: options.text,
        url: options.url,
      };
      if (options.webFiles?.length) {
        data.files = options.webFiles;
      }
      const canShareData = typeof navigator.canShare === 'function'
        ? navigator.canShare(data)
        : !options.webFiles?.length;

      if (canShareData) {
        try {
          await navigator.share(data);
          return true;
        } catch (error) {
          if ((error as Error).name !== 'AbortError') {
            console.error('Web share failed:', error);
          }
          return false;
        }
      }
    }

    // Clipboard fallback
    try {
      const textToCopy = [options.title, options.text, options.url]
        .filter(Boolean)
        .join('\n');
      await navigator.clipboard.writeText(textToCopy.trim());
      toast({
        title: 'Copied to clipboard',
        description: 'Link copied since sharing isn\'t supported.',
      });
      return true;
    } catch {
      toast({
        title: 'Error sharing',
        description: 'Could not share or copy to clipboard.',
        variant: 'destructive',
      });
      return false;
    }
  }, [toast]);

  return { share };
}
