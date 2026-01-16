import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { GratitudeProvider } from "@/contexts/GratitudeContext";
import { AppLayout } from "@/components/layout/AppLayout";
import TodayPage from "./pages/Today";
import StaffPage from "./pages/Staff";
import EntriesPage from "./pages/Entries";
import ReflectPage from "./pages/Reflect";
import PrayersPage from "./pages/Prayers";
import SettingsPage from "./pages/Settings";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <GratitudeProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AppLayout>
            <Routes>
              <Route path="/" element={<TodayPage />} />
              <Route path="/staff" element={<StaffPage />} />
              <Route path="/entries" element={<EntriesPage />} />
              <Route path="/reflect" element={<ReflectPage />} />
              <Route path="/prayers" element={<PrayersPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </AppLayout>
        </BrowserRouter>
      </GratitudeProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
