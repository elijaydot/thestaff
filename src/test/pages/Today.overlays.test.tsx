import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import TodayPage from "@/pages/Today";
import { TooltipProvider } from "@/components/ui/tooltip";

const signOutMock = vi.fn(async () => {});

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({
    user: {
      email: "shepherd@example.com",
      user_metadata: { display_name: "Shepherd King" },
    },
    signOut: signOutMock,
  }),
}));

vi.mock("@/contexts/GratitudeContext", () => ({
  useGratitude: () => ({
    addEntry: vi.fn(),
    getTodayEntries: () => [],
    streak: {
      currentStreak: 5,
      longestStreak: 11,
      lastEntryDate: "2026-04-26",
    },
    entries: [
      { id: "1", date: "2026-04-24", content: "A", categories: ["Other"] },
      { id: "2", date: "2026-04-25", content: "B", categories: ["Other"] },
      { id: "3", date: "2026-04-26", content: "C", categories: ["Other"] },
    ],
    settings: {
      scripture: { preferredVersion: "BSB" },
    },
  }),
}));

vi.mock("@/hooks/useAchievements", () => ({
  STREAK_MILESTONES: [3, 7, 14],
  ENTRY_MILESTONES: [1, 5, 10],
  useAchievements: () => ({
    checkAndUnlockAchievements: vi.fn(),
    isStreakShieldAvailable: () => true,
    useStreakShield: vi.fn(),
  }),
}));

vi.mock("@/hooks/useCustomCategories", () => ({
  useCustomCategories: () => ({ customCategories: [] }),
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: vi.fn() }),
}));

vi.mock("@/hooks/useNativeHaptics", () => ({
  useNativeHaptics: () => ({
    impact: vi.fn(),
    notification: vi.fn(),
  }),
}));

vi.mock("@/hooks/useGratitudeVerseSuggestions", () => ({
  useGratitudeVerseSuggestions: () => [],
}));

vi.mock("@/components/VerseOfTheDay", () => ({
  VerseOfTheDay: () => <div>Verse of the Day Mock</div>,
}));

vi.mock("@/components/ScriptureSuggestionsList", () => ({
  ScriptureSuggestionsList: () => null,
}));

vi.mock("@/components/PhotoUpload", () => ({
  PhotoUpload: () => <button type="button">Photo</button>,
}));

vi.mock("@/components/PrayerToggle", () => ({
  PrayerToggle: () => <button type="button">Prayer</button>,
}));

vi.mock("@/components/ShareEntryCard", () => ({
  ShareEntryCard: () => null,
}));

vi.mock("@/components/MilestoneCelebration", () => ({
  MilestoneCelebration: () => null,
}));

vi.mock("@/components/VoiceRecorder", () => ({
  LiveVoiceRecorder: () => <button type="button">Voice</button>,
}));

vi.mock("@/components/prompts/DailyPrompt", () => ({
  DailyPrompt: () => <div>Prompt Mock</div>,
}));

vi.mock("@/components/audio/AudioMemoRecorder", () => ({
  AudioMemoRecorder: () => <button type="button">Audio Memo</button>,
}));

describe("TodayPage overlays", () => {
  beforeEach(() => {
    signOutMock.mockClear();
  });

  it("opens the streak calendar overlay", () => {
    render(
      <TooltipProvider>
        <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <TodayPage />
        </MemoryRouter>
      </TooltipProvider>,
    );

    fireEvent.click(screen.getByLabelText(/open streak calendar overlay/i));

    expect(screen.getByText(/Streak Calendar/i)).toBeInTheDocument();
    expect(screen.getByText(/Active Days/i)).toBeInTheDocument();
  });

  it("opens profile overlay and signs out", async () => {
    render(
      <TooltipProvider>
        <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <TodayPage />
        </MemoryRouter>
      </TooltipProvider>,
    );

    fireEvent.click(screen.getByLabelText(/open profile overlay/i));

    expect(screen.getByText(/Profile/i)).toBeInTheDocument();
    expect(screen.getByText(/shepherd@example.com/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /sign out/i }));

    await waitFor(() => {
      expect(signOutMock).toHaveBeenCalledTimes(1);
    });
  });
});
