import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import BiblePage from "@/pages/Bible";

let sdkEnabled = false;

vi.mock("@/contexts/GratitudeContext", () => ({
  useGratitude: () => ({
    settings: {
      scripture: { preferredVersion: "BSB" },
      appearance: { theme: "light" },
    },
  }),
}));

vi.mock("@youversion/platform-react-hooks", () => ({
  useVersions: () => ({
    versions: {
      data: [{ id: 3034, abbreviation: "BSB" }],
    },
  }),
}));

vi.mock("@/lib/youVersionConfig", () => ({
  isYouVersionEnabled: () => sdkEnabled,
}));

vi.mock("@youversion/platform-react-ui", () => ({
  BibleReader: {
    Root: ({ children, background }: { children: React.ReactNode; background?: string }) => (
      <div data-testid="bible-reader-root" data-background={background}>
        {children}
      </div>
    ),
    Toolbar: () => <div>reader-toolbar</div>,
    Content: () => <div>reader-content</div>,
  },
}));

describe("BiblePage", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("shows setup fallback when YouVersion key is missing", () => {
    sdkEnabled = false;

    render(<BiblePage />);

    expect(screen.getByText(/Bible Reader Setup Needed/i)).toBeInTheDocument();
    expect(screen.getAllByText(/VITE_YV_APP_KEY/i).length).toBeGreaterThan(0);
  });

  it("renders reader controls and persists reader state when key is present", async () => {
    sdkEnabled = true;

    render(<BiblePage />);

    expect(screen.getByText(/Holy Bible/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Bible language/i)).toBeInTheDocument();
    expect(screen.getByText(/Font Size/i)).toBeInTheDocument();
    expect(screen.getByText(/Line Height/i)).toBeInTheDocument();
    expect(screen.getByTestId("bible-reader-root")).toHaveAttribute("data-background", "light");

    fireEvent.change(screen.getByLabelText(/Bible language/i), { target: { value: "es*" } });

    const switchEl = screen.getByRole("switch");
    fireEvent.click(switchEl);

    await waitFor(() => {
      const savedRaw = localStorage.getItem("bible_reader_state_v1");
      expect(savedRaw).toBeTruthy();
      const saved = JSON.parse(savedRaw || "{}");
      expect(saved.language).toBe("es*");
      expect(saved.showVerseNumbers).toBe(false);
    });
  });
});