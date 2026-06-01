import { useCallback } from 'react';
import { platform } from '@/lib/platform';

type ImpactStyle = 'heavy' | 'medium' | 'light';

/**
 * Platform-aware haptic feedback hook.
 * Uses @capacitor/haptics on native, no-ops on web.
 */
export function useNativeHaptics() {
  const isIosSimulator =
    platform.isIOS && typeof navigator !== 'undefined' && /simulator/i.test(navigator.userAgent);

  const impact = useCallback(async (style: ImpactStyle = 'medium') => {
    if (!platform.isNative || !platform.isPluginAvailable('Haptics') || isIosSimulator) return;

    try {
      const { Haptics, ImpactStyle } = await import('@capacitor/haptics');
      const styleMap: Record<string, typeof ImpactStyle[keyof typeof ImpactStyle]> = {
        heavy: ImpactStyle.Heavy,
        medium: ImpactStyle.Medium,
        light: ImpactStyle.Light,
      };
      await Haptics.impact({ style: styleMap[style] || ImpactStyle.Medium });
    } catch {
      // Silently fail — haptics are non-critical
    }
    }, [isIosSimulator]);

  const notification = useCallback(async (type: 'success' | 'warning' | 'error' = 'success') => {
    if (!platform.isNative || !platform.isPluginAvailable('Haptics') || isIosSimulator) return;

    try {
      const { Haptics, NotificationType } = await import('@capacitor/haptics');
      const typeMap: Record<string, typeof NotificationType[keyof typeof NotificationType]> = {
        success: NotificationType.Success,
        warning: NotificationType.Warning,
        error: NotificationType.Error,
      };
      await Haptics.notification({ type: typeMap[type] || NotificationType.Success });
    } catch {}
    }, [isIosSimulator]);

  const selectionChanged = useCallback(async () => {
    if (!platform.isNative || !platform.isPluginAvailable('Haptics') || isIosSimulator) return;

    try {
      const { Haptics } = await import('@capacitor/haptics');
      await Haptics.selectionChanged();
    } catch {}
    }, [isIosSimulator]);

  const vibrate = useCallback(async (duration: number = 300) => {
    if (!platform.isNative || !platform.isPluginAvailable('Haptics') || isIosSimulator) return;

    try {
      const { Haptics } = await import('@capacitor/haptics');
      await Haptics.vibrate({ duration });
    } catch {}
  }, [isIosSimulator]);

  return {
    impact,
    notification,
    selectionChanged,
    vibrate,
    isAvailable: platform.isNative && platform.isPluginAvailable('Haptics') && !isIosSimulator,
  };
}
