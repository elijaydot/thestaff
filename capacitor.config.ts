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
    // Google sign-in is handled via the Lovable OAuth broker opened in the
    // system browser (@capacitor/browser). The broker redirects back to our
    // verified Android App Link / iOS Universal Link (https://thestaff.lovable.app/~oauth)
    // which the OS routes back into the app. No native Google SDK plugin needed.
  },
};

export default config;
