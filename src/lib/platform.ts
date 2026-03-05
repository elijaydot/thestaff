/**
 * Platform detection utilities for Capacitor native vs web.
 * Safely handles environments where @capacitor/core may not initialize properly.
 */

let isNative = false;
let currentPlatform: 'ios' | 'android' | 'web' = 'web';
let checkPlugin: (name: string) => boolean = () => false;

try {
  // Dynamic require avoided — use the global Capacitor object if available
  // @capacitor/core sets window.Capacitor in native shells
  if (typeof window !== 'undefined' && (window as any).Capacitor) {
    const cap = (window as any).Capacitor;
    isNative = cap.isNativePlatform?.() ?? false;
    currentPlatform = (cap.getPlatform?.() ?? 'web') as 'ios' | 'android' | 'web';
    checkPlugin = (name: string) => cap.isPluginAvailable?.(name) ?? false;
  }
} catch {
  // Fallback to web defaults
}

export const platform = {
  isNative,
  isWeb: !isNative,
  os: currentPlatform,
  isIOS: currentPlatform === 'ios',
  isAndroid: currentPlatform === 'android',
  isPluginAvailable: checkPlugin,
};
