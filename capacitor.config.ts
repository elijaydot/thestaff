import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.thestaffjournal.app',
  appName: 'TheStaff',
  webDir: 'dist',
  // No server.url = app loads from local dist/ bundle (required for Play Store)
  // For development hot-reload, temporarily add:
  // server: { url: 'http://<your-ip>:5173', cleartext: true },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      launchAutoHide: true,
      launchFadeOutDuration: 500,
      backgroundColor: '#1a1510',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#1a1510',
      overlaysWebView: true,
    },
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert'],
    },
    Keyboard: {
      resize: 'body',
      resizeOnFullScreen: true,
    },
    GoogleAuth: {
      // Web Client ID from Google Cloud Console (used by both Android & iOS for ID tokens
      // that Supabase will accept). Set to your real Web client ID before building.
      scopes: ['profile', 'email'],
      serverClientId: process.env.VITE_GOOGLE_WEB_CLIENT_ID ?? process.env.GOOGLE_WEB_CLIENT_ID ?? '',
      forceCodeForRefreshToken: false,
    },
  },
};

export default config;
