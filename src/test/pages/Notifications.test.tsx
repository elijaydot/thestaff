import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import NotificationsPage from "@/pages/Notifications";

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  markAsRead: vi.fn(),
  markAllAsRead: vi.fn(),
  clearAll: vi.fn(),
  order: [] as string[],
}));

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mocks.navigate,
  };
});

vi.mock("@/hooks/useGlobalNotifications", async () => {
  const React = await vi.importActual<typeof import("react")>("react");

  return {
    useGlobalNotifications: () => {
      const [notifications, setNotifications] = React.useState([
        {
          id: "letter-1",
          source: "letter" as const,
          type: "received_letter",
          title: "New Gratitude Letter",
          message: "New letter arrived",
          isRead: false,
          createdAt: "2026-04-27T10:00:00.000Z",
          targetRoute: "/letters?letterId=1",
        },
      ]);

      const markAsRead = async (id: string) => {
        mocks.markAsRead(id);
        mocks.order.push("markAsRead");
        await Promise.resolve();
        setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
      };

      return {
        notifications,
        unreadCount: notifications.filter((n) => !n.isRead).length,
        loading: false,
        markAsRead,
        markAllAsRead: mocks.markAllAsRead,
        clearAll: mocks.clearAll,
      };
    },
  };
});

describe("NotificationsPage", () => {
  beforeEach(() => {
    mocks.navigate.mockReset();
    mocks.markAsRead.mockReset();
    mocks.markAllAsRead.mockReset();
    mocks.clearAll.mockReset();
    mocks.order.length = 0;
    mocks.navigate.mockImplementation(() => {
      mocks.order.push("navigate");
    });
  });

  it("marks unread notification as read before navigating and reduces unread badge", async () => {
    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <NotificationsPage />
      </MemoryRouter>,
    );

    expect(screen.getByText("1 unread")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /new letter arrived/i }));

    await waitFor(() => {
      expect(mocks.markAsRead).toHaveBeenCalledWith("letter-1");
      expect(mocks.navigate).toHaveBeenCalledWith("/letters?letterId=1");
    });

    expect(mocks.order).toEqual(["markAsRead", "navigate"]);
    expect(screen.queryByText("1 unread")).not.toBeInTheDocument();
  });
});
