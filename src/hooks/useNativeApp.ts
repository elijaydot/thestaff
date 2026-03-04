import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { platform } from '@/lib/platform';

/**
 * Core native app lifecycle hook.
 * Handles:
 * - Android back button navigation
 * - App state changes (foreground/background)
 * - Status bar theming
 * - Keyboard behavior
 * - Splash screen dismissal
 */
export function useNativeApp() {
  const navigate = useNavigate();

  useEffect(() => {
    if (!platform.isNative) return;

    const cleanups: Array<() => void> = [];

    // === Android Back Button ===
    const setupBackButton = async () => {
      const { App } = await import('@capacitor/app');
      const listener = await App.addListener('backButton', ({ canGoBack }) => {
        if (canGoBack) {
          window.history.back();
        } else {
          App.exitApp();
        }
      });
      cleanups.push(() => listener.remove());
    };

    // === Status Bar ===
    const setupStatusBar = async () => {
      if (!platform.isPluginAvailable('StatusBar')) return;
      const { StatusBar, Style } = await import('@capacitor/status-bar');

      // Check current theme
      const isDark = document.documentElement.classList.contains('dark');
      await StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light });

      if (platform.isAndroid) {
        await StatusBar.setBackgroundColor({
          color: isDark ? '#1a1510' : '#f7f3ee',
        });
        await StatusBar.setOverlaysWebView({ overlay: true });
      }

      // Watch for theme changes
      const observer = new MutationObserver(() => {
        const nowDark = document.documentElement.classList.contains('dark');
        StatusBar.setStyle({ style: nowDark ? Style.Dark : Style.Light });
        if (platform.isAndroid) {
          StatusBar.setBackgroundColor({
            color: nowDark ? '#1a1510' : '#f7f3ee',
          });
        }
      });
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class'],
      });
      cleanups.push(() => observer.disconnect());
    };

    // === Keyboard ===
    const setupKeyboard = async () => {
      if (!platform.isPluginAvailable('Keyboard')) return;
      const { Keyboard } = await import('@capacitor/keyboard');

      const showListener = await Keyboard.addListener('keyboardWillShow', (info) => {
        document.documentElement.style.setProperty(
          '--keyboard-height',
          `${info.keyboardHeight}px`
        );
        document.body.classList.add('keyboard-open');
      });

      const hideListener = await Keyboard.addListener('keyboardWillHide', () => {
        document.documentElement.style.setProperty('--keyboard-height', '0px');
        document.body.classList.remove('keyboard-open');
      });

      cleanups.push(() => {
        showListener.remove();
        hideListener.remove();
      });
    };

    // === Splash Screen ===
    const hideSplash = async () => {
      if (!platform.isPluginAvailable('SplashScreen')) return;
      const { SplashScreen } = await import('@capacitor/splash-screen');
      await SplashScreen.hide();
    };

    // === Deep Links ===
    const setupDeepLinks = async () => {
      const { App } = await import('@capacitor/app');
      const listener = await App.addListener('appUrlOpen', ({ url }) => {
        // Handle deep links — extract the path from the URL
        try {
          const parsedUrl = new URL(url);
          const path = parsedUrl.pathname + parsedUrl.search + parsedUrl.hash;
          if (path) {
            navigate(path);
          }
        } catch {
          console.warn('Could not parse deep link URL:', url);
        }
      });
      cleanups.push(() => listener.remove());
    };

    // Initialize all
    setupBackButton();
    setupStatusBar();
    setupKeyboard();
    hideSplash();
    setupDeepLinks();

    return () => {
      cleanups.forEach((fn) => fn());
    };
  }, [navigate]);
}
