/**
 * Platform detection utilities for Capacitor native vs web.
 * Safely handles environments where @capacitor/core may not initialize properly.
 */

function getCapacitor() {
  try {
    if (typeof window === 'undefined') return null;
    return (window as any).Capacitor || null;
  } catch {
    return null;
  }
}

function getPlatformName(): 'ios' | 'android' | 'web' {
  const cap = getCapacitor();
  if (!cap?.getPlatform) return 'web';
  return (cap.getPlatform() || 'web') as 'ios' | 'android' | 'web';
}

function isNativePlatform(): boolean {
  const cap = getCapacitor();
  return Boolean(cap?.isNativePlatform?.());
}

export const platform = {
  get isNative() {
    return isNativePlatform();
  },
  get isWeb() {
    return !isNativePlatform();
  },
  get os() {
    return getPlatformName();
  },
  get isIOS() {
    return getPlatformName() === 'ios';
  },
  get isAndroid() {
    return getPlatformName() === 'android';
  },
  isPluginAvailable(name: string) {
    const cap = getCapacitor();
    return Boolean(cap?.isPluginAvailable?.(name));
  },
};
