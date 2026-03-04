import { useCallback } from 'react';
import { platform } from '@/lib/platform';
import { useToast } from '@/hooks/use-toast';

/**
 * Platform-aware camera hook.
 * Uses @capacitor/camera on native, falls back to file input on web.
 */
export function useNativeCamera() {
  const { toast } = useToast();

  const takePhoto = useCallback(async (): Promise<string | null> => {
    if (platform.isNative && platform.isPluginAvailable('Camera')) {
      try {
        const { Camera, CameraResultType, CameraSource } = await import('@capacitor/camera');

        const image = await Camera.getPhoto({
          quality: 80,
          allowEditing: false,
          resultType: CameraResultType.DataUrl,
          source: CameraSource.Prompt, // Let user choose camera or gallery
          width: 800,
          height: 800,
          correctOrientation: true,
        });

        return image.dataUrl || null;
      } catch (error: any) {
        // User cancelled — not an error
        if (error?.message?.includes('cancelled') || error?.message?.includes('canceled')) {
          return null;
        }
        console.error('Camera error:', error);
        toast({
          title: 'Camera error',
          description: 'Could not access camera. Please check permissions.',
          variant: 'destructive',
        });
        return null;
      }
    }

    // Web fallback — trigger file input (handled by the component)
    return null;
  }, [toast]);

  const pickFromGallery = useCallback(async (): Promise<string | null> => {
    if (platform.isNative && platform.isPluginAvailable('Camera')) {
      try {
        const { Camera, CameraResultType, CameraSource } = await import('@capacitor/camera');

        const image = await Camera.getPhoto({
          quality: 80,
          allowEditing: false,
          resultType: CameraResultType.DataUrl,
          source: CameraSource.Photos,
          width: 800,
          height: 800,
          correctOrientation: true,
        });

        return image.dataUrl || null;
      } catch (error: any) {
        if (error?.message?.includes('cancelled') || error?.message?.includes('canceled')) {
          return null;
        }
        console.error('Gallery error:', error);
        return null;
      }
    }

    return null;
  }, []);

  return {
    takePhoto,
    pickFromGallery,
    isNativeCamera: platform.isNative && platform.isPluginAvailable('Camera'),
  };
}
