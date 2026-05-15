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
      const listener = await App.addListener('appUrlOpen', async ({ url }) => {
        try {
          const parsedUrl = new URL(url);

          // OAuth callback from Lovable broker:
          //   https://thestaff.lovable.app/~oauth#access_token=...&refresh_token=...&state=...
          // or thestaff://oauth-callback#... (custom scheme fallback)
          const isOAuthCallback =
            parsedUrl.pathname === '/~oauth' ||
            parsedUrl.host === 'oauth-callback' ||
            parsedUrl.pathname.startsWith('/~oauth');

          if (isOAuthCallback) {
            // Tokens are in the hash fragment after Lovable broker redirect
            const hash = parsedUrl.hash.startsWith('#')
              ? parsedUrl.hash.substring(1)
              : parsedUrl.hash;
            const params = new URLSearchParams(hash || parsedUrl.search.replace(/^\?/, ''));
            const access_token = params.get('access_token');
            const refresh_token = params.get('refresh_token');
            const errorDescription = params.get('error_description') || params.get('error');

            // Validate state if we set one
            try {
              const expectedState = sessionStorage.getItem('lovable_oauth_state');
              const returnedState = params.get('state');
              if (expectedState && returnedState && expectedState !== returnedState) {
                console.warn('OAuth state mismatch — ignoring callback');
              } else {
                sessionStorage.removeItem('lovable_oauth_state');
              }
            } catch {
              // sessionStorage not available
            }

            // Close the in-app browser regardless of outcome
            try {
              const { Browser } = await import('@capacitor/browser');
              await Browser.close();
            } catch {
              // browser plugin may not be open
            }

            if (access_token && refresh_token) {
              const { supabase } = await import('@/integrations/supabase/client');
              const { error } = await supabase.auth.setSession({
                access_token,
                refresh_token,
              });
              if (error) {
                console.error('Failed to set Supabase session from OAuth callback:', error);
              } else {
                navigate('/');
              }
            } else if (errorDescription) {
              console.error('OAuth error from Lovable broker:', errorDescription);
            }
            return;
          }

          // Generic deep link → navigate to the path inside the app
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
