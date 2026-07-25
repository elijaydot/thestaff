import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { YouVersionProvider } from "@youversion/platform-react-ui";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { GratitudeProvider } from "@/contexts/GratitudeContext";
import { SmartFeaturesProvider } from "@/contexts/SmartFeaturesContext";
import { SmartFeaturesConsent } from "@/components/SmartFeaturesConsent";
import { AppLayout } from "@/components/layout/AppLayout";
import { Suspense, lazy, useEffect, useState, useCallback, useRef } from "react";
import { useNativeApp } from "@/hooks/useNativeApp";
import { useNativePushNotifications } from "@/hooks/useNativePushNotifications";
import { platform } from "@/lib/platform";
import { SplashScreen } from "@/components/SplashScreen";
import AuthPage from "./pages/Auth";
import NotFound from "./pages/NotFound";
import JoinInvitePage from "./pages/JoinInvite";
import { Download, Share2, Smartphone, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

// Lazy load privacy and terms pages
const Privacy = lazy(() => import("./pages/Privacy"));
const Terms = lazy(() => import("./pages/Terms"));

// Lazy load pages to enable code splitting
// Primary pages loaded eagerly
const TodayPage = lazy(() => import("./pages/Today"));

// Secondary pages loaded on demand
const StaffPage = lazy(() => import("./pages/Staff"));
const BiblePage = lazy(() => import("./pages/Bible"));
const EntriesPage = lazy(() => import("./pages/Entries"));
const ReflectPage = lazy(() => import("./pages/Reflect"));
const PrayersPage = lazy(() => import("./pages/Prayers"));
const SettingsPage = lazy(() => import("./pages/Settings"));
const FamilyPage = lazy(() => import("./pages/Family"));
const AchievementsPage = lazy(() => import("./pages/Achievements"));
const InsightsPage = lazy(() => import("./pages/Insights"));
const LettersPage = lazy(() => import("./pages/Letters"));
const BlogPage = lazy(() => import("./pages/Blog"));
const BlogPostPage = lazy(() => import("./pages/BlogPost"));
const ChallengesPage = lazy(() => import("./pages/Challenges"));
const ChallengeDetailPage = lazy(() => import("./pages/ChallengeDetail"));
const AdminPage = lazy(() => import("./pages/Admin"));
const NotificationsPage = lazy(() => import("./pages/Notifications"));

const queryClient = new QueryClient();
const youVersionAppKey = import.meta.env.VITE_YV_APP_KEY;
const MOBILE_INSTALL_GATE_ENABLED =
  import.meta.env.PROD || import.meta.env.VITE_ENABLE_MOBILE_INSTALL_GATE === "true";

const ANDROID_INSTALL_DISMISS_KEY = "android_install_prompt_dismissed";
const MOBILE_INSTALL_GATE_SESSION_KEY = "mobile_install_gate_session_id";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

function isStandaloneMode() {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true;
}

function detectMobileBrowser() {
  if (typeof navigator === "undefined") {
    return { isMobile: false, isIOS: false, isAndroid: false };
  }

  const ua = navigator.userAgent || "";
  // iPadOS desktop mode reports "MacIntel"; touch points disambiguate it from macOS.
  const isIPadDesktopMode =
    navigator.platform === "MacIntel" && typeof navigator.maxTouchPoints === "number" && navigator.maxTouchPoints > 1;
  const isIOS = /iPad|iPhone|iPod/i.test(ua) || isIPadDesktopMode;
  const isAndroid = /Android/i.test(ua);
  const isMobile = isIOS || isAndroid;
  return { isMobile, isIOS, isAndroid };
}

function detectBrowserName() {
  if (typeof navigator === 'undefined') return 'unknown';

  const ua = navigator.userAgent || '';
  if (/Edg\//i.test(ua)) return 'edge';
  if (/CriOS\//i.test(ua)) return 'chrome_ios';
  if (/Chrome\//i.test(ua)) return 'chrome';
  if (/Firefox\//i.test(ua)) return 'firefox';
  if (/SamsungBrowser\//i.test(ua)) return 'samsung_internet';
  if (/Safari\//i.test(ua) && !/Chrome|CriOS|Edg/i.test(ua)) return 'safari';
  return 'other';
}

function getOrCreateInstallGateSessionId() {
  if (typeof window === "undefined") return "unknown";

  try {
    const existing = localStorage.getItem(MOBILE_INSTALL_GATE_SESSION_KEY);
    if (existing) return existing;

    const created =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `install-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    localStorage.setItem(MOBILE_INSTALL_GATE_SESSION_KEY, created);
    return created;
  } catch {
    return `install-ephemeral-${Date.now()}`;
  }
}

function MobileInstallGate() {
  const { user } = useAuth();

  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [androidPromptDismissed, setAndroidPromptDismissed] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return localStorage.getItem(ANDROID_INSTALL_DISMISS_KEY) === "true";
    } catch {
      return false;
    }
  });
  const [installed, setInstalled] = useState(() => isStandaloneMode());
  const [sessionId] = useState(() => getOrCreateInstallGateSessionId());

  const installedRef = useRef(installed);
  const shownTrackedRef = useRef<{ ios: boolean; android: boolean }>({ ios: false, android: false });

  const { isMobile, isIOS, isAndroid } = detectMobileBrowser();
  const browserName = detectBrowserName();
  const shouldConsiderGate = platform.isWeb && isMobile && !installed;
  const shouldForceIOSInstall = shouldConsiderGate && isIOS;
  const shouldShowAndroidPrompt = shouldConsiderGate && isAndroid && !androidPromptDismissed;

  const trackInstallEvent = useCallback(
    async (
      eventType:
        | "install_gate_shown"
        | "install_prompt_opened"
        | "install_prompt_accepted"
        | "install_prompt_dismissed"
        | "install_prompt_closed"
        | "install_standalone_detected",
      detail?: Record<string, unknown>
    ) => {
      try {
        await supabase.from("mobile_install_events").insert({
          event_type: eventType,
          platform: "web",
          device_os: isIOS ? "ios" : isAndroid ? "android" : "other",
          session_id: sessionId,
          user_id: user?.id || null,
          install_context: shouldForceIOSInstall ? "forced_ios" : shouldShowAndroidPrompt ? "optional_android" : "other",
          detail: {
            browser: browserName,
            ...(detail || {}),
          },
        });
      } catch (error) {
        console.error("Failed to track mobile install event", error);
      }
    },
    [browserName, isAndroid, isIOS, sessionId, shouldForceIOSInstall, shouldShowAndroidPrompt, user?.id]
  );

  useEffect(() => {
    installedRef.current = installed;
  }, [installed]);

  useEffect(() => {
    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
      try {
        localStorage.removeItem(ANDROID_INSTALL_DISMISS_KEY);
      } catch {
        // Ignore storage failures on restricted browsers.
      }
      void trackInstallEvent("install_prompt_accepted", { source: "appinstalled" });
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, [trackInstallEvent]);

  useEffect(() => {
    const onVisibility = () => {
      if (isStandaloneMode()) {
        if (!installedRef.current) {
          void trackInstallEvent("install_standalone_detected", { source: "visibility_or_focus" });
        }
        setInstalled(true);
      }
    };

    window.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", onVisibility);
    return () => {
      window.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", onVisibility);
    };
  }, [trackInstallEvent]);

  useEffect(() => {
    if (shouldForceIOSInstall && !shownTrackedRef.current.ios) {
      shownTrackedRef.current.ios = true;
      void trackInstallEvent("install_gate_shown", { deferredPromptAvailable: Boolean(deferredPrompt) });
    }
  }, [deferredPrompt, shouldForceIOSInstall, trackInstallEvent]);

  useEffect(() => {
    if (shouldShowAndroidPrompt && !shownTrackedRef.current.android) {
      shownTrackedRef.current.android = true;
      void trackInstallEvent("install_gate_shown", { deferredPromptAvailable: Boolean(deferredPrompt) });
    }
  }, [deferredPrompt, shouldShowAndroidPrompt, trackInstallEvent]);

  const runInstallPrompt = useCallback(async () => {
    if (!deferredPrompt) return;

    void trackInstallEvent("install_prompt_opened");
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setInstalled(true);
      void trackInstallEvent("install_prompt_accepted", { source: "beforeinstallprompt" });
    } else {
      void trackInstallEvent("install_prompt_dismissed", { source: "beforeinstallprompt" });
    }
    setDeferredPrompt(null);
  }, [deferredPrompt, trackInstallEvent]);

  if (!MOBILE_INSTALL_GATE_ENABLED || (!shouldForceIOSInstall && !shouldShowAndroidPrompt)) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[90] bg-background/98 backdrop-blur-sm p-6 flex items-center justify-center">
      <div className="w-full max-w-md rounded-2xl border border-border/50 bg-card shadow-xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-accent/15 flex items-center justify-center">
              <Smartphone className="w-5 h-5 text-accent" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold">Install THE STAFF</h2>
              <p className="text-xs text-muted-foreground">
                {shouldForceIOSInstall
                  ? "Home Screen install is required on iPhone before you can continue."
                  : "Install for the best journaling experience on your phone."}
              </p>
            </div>
          </div>

          {!shouldForceIOSInstall && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => {
                try {
                  localStorage.setItem(ANDROID_INSTALL_DISMISS_KEY, "true");
                } catch {
                  // Ignore storage failures on restricted browsers.
                }
                setAndroidPromptDismissed(true);
                void trackInstallEvent("install_prompt_closed", { source: "android_close_button" });
              }}
              aria-label="Dismiss install prompt"
            >
              <X className="w-4 h-4" />
            </Button>
          )}
        </div>

        {shouldForceIOSInstall ? (
          <div className="space-y-3 text-sm">
            <p className="text-muted-foreground">To continue on iPhone:</p>
            <ol className="list-decimal pl-5 space-y-1.5 text-foreground/90">
              <li>Tap the Share icon in Safari.</li>
              <li>Select Add to Home Screen.</li>
              <li>Open THE STAFF from your Home Screen.</li>
            </ol>
            <div className="rounded-lg border border-border/40 bg-muted/20 p-3 flex items-center gap-2 text-xs text-muted-foreground">
              <Share2 className="w-3.5 h-3.5" />
              Install must be done in Safari. In-app browsers usually do not support it.
            </div>
          </div>
        ) : (
          <div className="space-y-3 text-sm">
            <p className="text-muted-foreground">
              Install from your browser for faster launch, offline support, and better notifications.
            </p>
            <Button className="w-full gap-2" onClick={runInstallPrompt} disabled={!deferredPrompt}>
              <Download className="w-4 h-4" />
              {deferredPrompt ? "Install App" : "Install Option Not Available"}
            </Button>
            {!deferredPrompt && (
              <p className="text-xs text-muted-foreground">
                Try Chrome or Edge on Android, then open the browser menu and choose Install app.
              </p>
            )}
          </div>
        )}

        <div className="pt-1 text-[11px] text-muted-foreground text-center">
          <a className="underline underline-offset-2" href="/terms?from=install-gate">
            Terms
          </a>
          <span className="mx-2">•</span>
          <a className="underline underline-offset-2" href="/privacy?from=install-gate">
            Privacy
          </a>
        </div>
      </div>
    </div>
  );
}

function MaybeYouVersionProvider({ children }: { children: React.ReactNode }) {
  if (!youVersionAppKey) return <>{children}</>;

  return (
    <YouVersionProvider appKey={youVersionAppKey} theme="system" includeAuth={false}>
      {children}
    </YouVersionProvider>
  );
}

/**
 * Loading fallback component shown while pages are being loaded
 */
function PageLoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="animate-pulse text-accent font-display">Loading...</div>
    </div>
  );
}

// Protected route wrapper
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  
  if (loading) {
    return <PageLoadingFallback />;
  }
  
  if (!user) {
    const next = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to={`/auth?next=${encodeURIComponent(next)}`} replace />;
  }
  
  return <>{children}</>;
}

// Inner component that uses router hooks
function AppRoutesInner() {
  useNativeApp();
  useNativePushNotifications();

  useEffect(() => {
    document.title = "THE SHEPHERD's STAFF - Gratitude Journal";
    if (platform.isNative) {
      document.documentElement.classList.add('cap-native');
    }
  }, []);

  return (
    <Routes>
      <Route path="/auth" element={<AuthPage />} />
      <Route path="/join/:token" element={<JoinInvitePage />} />
      <Route path="/~oauth" element={<AuthPage />} />
      <Route path="/" element={
        <ProtectedRoute>
          <GratitudeProvider>
            <AppLayout>
              <Suspense fallback={<PageLoadingFallback />}>
                <TodayPage />
              </Suspense>
            </AppLayout>
          </GratitudeProvider>
        </ProtectedRoute>
      } />
      <Route path="/staff" element={
        <ProtectedRoute>
          <GratitudeProvider>
            <AppLayout>
              <Suspense fallback={<PageLoadingFallback />}>
                <StaffPage />
              </Suspense>
            </AppLayout>
          </GratitudeProvider>
        </ProtectedRoute>
      } />
      <Route path="/entries" element={
        <ProtectedRoute>
          <GratitudeProvider>
            <AppLayout>
              <Suspense fallback={<PageLoadingFallback />}>
                <EntriesPage />
              </Suspense>
            </AppLayout>
          </GratitudeProvider>
        </ProtectedRoute>
      } />
      <Route path="/bible" element={
        <ProtectedRoute>
          <GratitudeProvider>
            <AppLayout>
              <Suspense fallback={<PageLoadingFallback />}>
                <BiblePage />
              </Suspense>
            </AppLayout>
          </GratitudeProvider>
        </ProtectedRoute>
      } />
      <Route path="/reflect" element={
        <ProtectedRoute>
          <GratitudeProvider>
            <AppLayout>
              <Suspense fallback={<PageLoadingFallback />}>
                <ReflectPage />
              </Suspense>
            </AppLayout>
          </GratitudeProvider>
        </ProtectedRoute>
      } />
      <Route path="/prayers" element={
        <ProtectedRoute>
          <GratitudeProvider>
            <AppLayout>
              <Suspense fallback={<PageLoadingFallback />}>
                <PrayersPage />
              </Suspense>
            </AppLayout>
          </GratitudeProvider>
        </ProtectedRoute>
      } />
      <Route path="/family" element={
        <ProtectedRoute>
          <GratitudeProvider>
            <AppLayout>
              <Suspense fallback={<PageLoadingFallback />}>
                <FamilyPage />
              </Suspense>
            </AppLayout>
          </GratitudeProvider>
        </ProtectedRoute>
      } />
      <Route path="/settings" element={
        <ProtectedRoute>
          <GratitudeProvider>
            <AppLayout>
              <Suspense fallback={<PageLoadingFallback />}>
                <SettingsPage />
              </Suspense>
            </AppLayout>
          </GratitudeProvider>
        </ProtectedRoute>
      } />
      <Route path="/achievements" element={
        <ProtectedRoute>
          <GratitudeProvider>
            <AppLayout>
              <Suspense fallback={<PageLoadingFallback />}>
                <AchievementsPage />
              </Suspense>
            </AppLayout>
          </GratitudeProvider>
        </ProtectedRoute>
      } />
      <Route path="/insights" element={
        <ProtectedRoute>
          <GratitudeProvider>
            <AppLayout>
              <Suspense fallback={<PageLoadingFallback />}>
                <InsightsPage />
              </Suspense>
            </AppLayout>
          </GratitudeProvider>
        </ProtectedRoute>
      } />
      <Route path="/letters" element={
        <ProtectedRoute>
          <GratitudeProvider>
            <AppLayout>
              <Suspense fallback={<PageLoadingFallback />}>
                <LettersPage />
              </Suspense>
            </AppLayout>
          </GratitudeProvider>
        </ProtectedRoute>
      } />
      <Route path="/blog" element={
        <GratitudeProvider>
          <AppLayout>
            <Suspense fallback={<PageLoadingFallback />}>
              <BlogPage />
            </Suspense>
          </AppLayout>
        </GratitudeProvider>
      } />
      <Route path="/blog/:slug" element={
        <GratitudeProvider>
          <AppLayout>
            <Suspense fallback={<PageLoadingFallback />}>
              <BlogPostPage />
            </Suspense>
          </AppLayout>
        </GratitudeProvider>
      } />
      <Route path="/challenges" element={
        <ProtectedRoute>
          <GratitudeProvider>
            <AppLayout>
              <Suspense fallback={<PageLoadingFallback />}>
                <ChallengesPage />
              </Suspense>
            </AppLayout>
          </GratitudeProvider>
        </ProtectedRoute>
      } />
      <Route path="/challenges/:id" element={
        <ProtectedRoute>
          <GratitudeProvider>
            <AppLayout>
              <Suspense fallback={<PageLoadingFallback />}>
                <ChallengeDetailPage />
              </Suspense>
            </AppLayout>
          </GratitudeProvider>
        </ProtectedRoute>
      } />
      <Route path="/notifications" element={
        <ProtectedRoute>
          <GratitudeProvider>
            <AppLayout>
              <Suspense fallback={<PageLoadingFallback />}>
                <NotificationsPage />
              </Suspense>
            </AppLayout>
          </GratitudeProvider>
        </ProtectedRoute>
      } />
      <Route path="/admin" element={
        <ProtectedRoute>
          <Suspense fallback={<PageLoadingFallback />}>
            <AdminPage />
          </Suspense>
        </ProtectedRoute>
      } />
      <Route path="/privacy" element={
        <div className="min-h-screen bg-background">
          <Suspense fallback={<PageLoadingFallback />}>
            <Privacy />
          </Suspense>
        </div>
      } />
      <Route path="/terms" element={
        <div className="min-h-screen bg-background">
          <Suspense fallback={<PageLoadingFallback />}>
            <Terms />
          </Suspense>
        </div>
      } />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

// Wraps everything with BrowserRouter so hooks like useNavigate work
function AppRoutes() {
  return (
    <BrowserRouter>
      <AppRoutesInner />
    </BrowserRouter>
  );
}

const App = () => {
  // Show splash on every app launch (like Netflix)
  const [showSplash, setShowSplash] = useState(true);

  const handleSplashComplete = useCallback(() => setShowSplash(false), []);

  return (
    <MaybeYouVersionProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <AuthProvider>
            <SmartFeaturesProvider>
              <Toaster />
              <Sonner />
              <SmartFeaturesConsent />
              {showSplash && <SplashScreen onComplete={handleSplashComplete} />}
              <MobileInstallGate />
              <AppRoutes />
            </SmartFeaturesProvider>
          </AuthProvider>
        </TooltipProvider>
      </QueryClientProvider>
    </MaybeYouVersionProvider>
  );
};

export default App;
