import { Capacitor } from '@capacitor/core';

/**
 * Platform detection utilities for Capacitor native vs web.
 */
export const platform = {
  /** True when running inside a native Capacitor shell (iOS/Android) */
  isNative: Capacitor.isNativePlatform(),

  /** True when running as a web app in a browser */
  isWeb: !Capacitor.isNativePlatform(),

  /** 'ios' | 'android' | 'web' */
  os: Capacitor.getPlatform() as 'ios' | 'android' | 'web',

  /** True on iOS native */
  isIOS: Capacitor.getPlatform() === 'ios',

  /** True on Android native */
  isAndroid: Capacitor.getPlatform() === 'android',

  /** Check if a specific plugin is available */
  isPluginAvailable: (name: string) => Capacitor.isPluginAvailable(name),
};
