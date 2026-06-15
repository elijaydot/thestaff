import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";

vi.mock("@/hooks/useGratitudeLetters", () => ({
  useGratitudeLetters: () => ({ unreadCount: 0 }),
}));

vi.mock("@/hooks/useAdminAuth", () => ({
  useAdminAuth: () => ({ isAdmin: false }),
}));

vi.mock("@/hooks/useGlobalNotifications", () => ({
  useGlobalNotifications: () => ({ unreadCount: 0 }),
}));

vi.mock("@/lib/platform", () => ({
  platform: { isNative: false },
}));

describe("AppLayout navigation", () => {
  it("shows Bible as a primary visible nav link", () => {
    render(
      <MemoryRouter initialEntries={["/"]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppLayout>
          <div>content</div>
        </AppLayout>
      </MemoryRouter>,
    );

    const bibleLinks = screen.getAllByRole("link", { name: /bible/i });
    expect(bibleLinks.length).toBeGreaterThan(0);
  });

  it("keeps Entries accessible from More menu", () => {
    render(
      <MemoryRouter initialEntries={["/"]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppLayout>
          <div>content</div>
        </AppLayout>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: /more/i }));
    expect(screen.getAllByRole("link", { name: /entries/i }).length).toBeGreaterThan(0);
  });

  it("keeps Blog accessible from More menu", () => {
    render(
      <MemoryRouter initialEntries={["/"]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppLayout>
          <div>content</div>
        </AppLayout>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: /more/i }));
    expect(screen.getAllByRole("link", { name: /blog/i }).length).toBeGreaterThan(0);
  });
});