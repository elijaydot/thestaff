import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { GratitudeProvider } from "@/contexts/GratitudeContext";
import { AppLayout } from "@/components/layout/AppLayout";
import TodayPage from "./pages/Today";
import StaffPage from "./pages/Staff";
import EntriesPage from "./pages/Entries";
import ReflectPage from "./pages/Reflect";
import PrayersPage from "./pages/Prayers";
import SettingsPage from "./pages/Settings";
import FamilyPage from "./pages/Family";
import AchievementsPage from "./pages/Achievements";
import InsightsPage from "./pages/Insights";
import LettersPage from "./pages/Letters";
import ChallengesPage from "./pages/Challenges";
import AuthPage from "./pages/Auth";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

// Protected route wrapper
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-accent font-display">Loading...</div>
      </div>
    );
  }
  
  if (!user) {
    return <Navigate to="/auth" replace />;
  }
  
  return <>{children}</>;
}

// Main app with routes
function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/" element={
          <ProtectedRoute>
            <GratitudeProvider>
              <AppLayout>
                <TodayPage />
              </AppLayout>
            </GratitudeProvider>
          </ProtectedRoute>
        } />
        <Route path="/staff" element={
          <ProtectedRoute>
            <GratitudeProvider>
              <AppLayout>
                <StaffPage />
              </AppLayout>
            </GratitudeProvider>
          </ProtectedRoute>
        } />
        <Route path="/entries" element={
          <ProtectedRoute>
            <GratitudeProvider>
              <AppLayout>
                <EntriesPage />
              </AppLayout>
            </GratitudeProvider>
          </ProtectedRoute>
        } />
        <Route path="/reflect" element={
          <ProtectedRoute>
            <GratitudeProvider>
              <AppLayout>
                <ReflectPage />
              </AppLayout>
            </GratitudeProvider>
          </ProtectedRoute>
        } />
        <Route path="/prayers" element={
          <ProtectedRoute>
            <GratitudeProvider>
              <AppLayout>
                <PrayersPage />
              </AppLayout>
            </GratitudeProvider>
          </ProtectedRoute>
        } />
        <Route path="/family" element={
          <ProtectedRoute>
            <GratitudeProvider>
              <AppLayout>
                <FamilyPage />
              </AppLayout>
            </GratitudeProvider>
          </ProtectedRoute>
        } />
        <Route path="/settings" element={
          <ProtectedRoute>
            <GratitudeProvider>
              <AppLayout>
                <SettingsPage />
              </AppLayout>
            </GratitudeProvider>
          </ProtectedRoute>
        } />
        <Route path="/achievements" element={
          <ProtectedRoute>
            <GratitudeProvider>
              <AppLayout>
                <AchievementsPage />
              </AppLayout>
            </GratitudeProvider>
          </ProtectedRoute>
        } />
        <Route path="/insights" element={
          <ProtectedRoute>
            <GratitudeProvider>
              <AppLayout>
                <InsightsPage />
              </AppLayout>
            </GratitudeProvider>
          </ProtectedRoute>
        } />
        <Route path="/letters" element={
          <ProtectedRoute>
            <GratitudeProvider>
              <AppLayout>
                <LettersPage />
              </AppLayout>
            </GratitudeProvider>
          </ProtectedRoute>
        } />
        <Route path="/challenges" element={
          <ProtectedRoute>
            <GratitudeProvider>
              <AppLayout>
                <ChallengesPage />
              </AppLayout>
            </GratitudeProvider>
          </ProtectedRoute>
        } />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <Toaster />
        <Sonner />
        <AppRoutes />
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
