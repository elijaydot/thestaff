import { useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';

export function useWebShare() {
  const { toast } = useToast();
  
  const share = useCallback(async (data: ShareData) => {
    // Try native share first
    if (navigator.share && navigator.canShare && navigator.canShare(data)) {
      try {
        await navigator.share(data);
        return true;
      } catch (error) {
        if ((error as Error).name !== 'AbortError') {
          console.error('Share failed:', error);
        }
        return false;
      }
    } 
    
    // Fallback to clipboard
    try {
      const textToCopy = `${data.title ? data.title + '\n' : ''}${data.text || ''}\n${data.url || ''}`;
      await navigator.clipboard.writeText(textToCopy.trim());
      toast({ title: "Copied to clipboard", description: "Link copied since sharing isn't supported." });
      return true;
    } catch (err) {
       toast({ title: "Error sharing", description: "Could not share or copy to clipboard.", variant: "destructive" });
       return false;
    }
  }, [toast]);

  return { share };
}