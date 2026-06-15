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
import { Suspense, lazy, useEffect, useState, useCallback } from "react";
import { useNativeApp } from "@/hooks/useNativeApp";
import { useNativePushNotifications } from "@/hooks/useNativePushNotifications";
import { platform } from "@/lib/platform";
import { SplashScreen } from "@/components/SplashScreen";
import AuthPage from "./pages/Auth";
import NotFound from "./pages/NotFound";
import JoinInvitePage from "./pages/JoinInvite";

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
        <ProtectedRoute>
          <GratitudeProvider>
            <AppLayout>
              <Suspense fallback={<PageLoadingFallback />}>
                <BlogPage />
              </Suspense>
            </AppLayout>
          </GratitudeProvider>
        </ProtectedRoute>
      } />
      <Route path="/blog/:slug" element={
        <ProtectedRoute>
          <GratitudeProvider>
            <AppLayout>
              <Suspense fallback={<PageLoadingFallback />}>
                <BlogPostPage />
              </Suspense>
            </AppLayout>
          </GratitudeProvider>
        </ProtectedRoute>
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
              <AppRoutes />
            </SmartFeaturesProvider>
          </AuthProvider>
        </TooltipProvider>
      </QueryClientProvider>
    </MaybeYouVersionProvider>
  );
};

export default App;
