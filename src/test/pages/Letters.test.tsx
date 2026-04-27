import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import LettersPage from "@/pages/Letters";

const mocks = vi.hoisted(() => ({
  fetchLetters: vi.fn(),
  fetchThread: vi.fn(),
  fetchLetterById: vi.fn(),
  markAsRead: vi.fn(),
  addLetter: vi.fn(),
  sendLetter: vi.fn(),
  deleteLetter: vi.fn(),
  seedLetters: [] as any[],
  seedUnreadCount: 0,
}));

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({
    user: { id: "user-1", email: "reader@example.com" },
  }),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    rpc: vi.fn().mockResolvedValue({ data: [], error: null }),
  },
}));

vi.mock("@/hooks/useGratitudeLetters", async () => {
  const React = await vi.importActual<typeof import("react")>("react");

  return {
    useGratitudeLetters: () => {
      const [letters, setLetters] = React.useState(mocks.seedLetters);
      const [unreadCount, setUnreadCount] = React.useState(mocks.seedUnreadCount);

      return {
        letters,
        totalCount: letters.length,
        unreadCount,
        loading: false,
        addLetter: mocks.addLetter,
        sendLetter: mocks.sendLetter,
        deleteLetter: mocks.deleteLetter,
        fetchLetters: mocks.fetchLetters,
        fetchThread: mocks.fetchThread,
        fetchLetterById: mocks.fetchLetterById,
        markAsRead: async (id: string) => {
          mocks.markAsRead(id);
          setLetters((prev) => prev.map((letter) => (letter.id === id ? { ...letter, isRead: true } : letter)));
          setUnreadCount((prev) => Math.max(0, prev - 1));
        },
      };
    },
  };
});

describe("LettersPage", () => {
  beforeEach(() => {
    mocks.fetchLetters.mockReset();
    mocks.fetchThread.mockReset();
    mocks.fetchLetterById.mockReset();
    mocks.markAsRead.mockReset();
    mocks.addLetter.mockReset();
    mocks.sendLetter.mockReset();
    mocks.deleteLetter.mockReset();
    mocks.seedLetters = [];
    mocks.seedUnreadCount = 1;

    mocks.fetchLetterById.mockResolvedValue({
      id: "letter-99",
      threadId: "thread-99",
      isRead: false,
      createdAt: "2026-04-27T09:00:00.000Z",
      updatedAt: "2026-04-27T09:00:00.000Z",
      recipientName: "Reader",
      content: "Thanks for being there.",
      subject: "A Letter of Gratitude",
      isSent: true,
      senderName: "Friend",
    });

    mocks.fetchThread.mockResolvedValue([
      {
        id: "letter-99",
        threadId: "thread-99",
        parentId: null,
        isRead: false,
        createdAt: "2026-04-27T09:00:00.000Z",
        content: "Thanks for being there.",
        senderName: "Friend",
      },
    ]);
  });

  it("loads deep-linked letter by id when not in current page list and opens the thread", async () => {
    render(
      <MemoryRouter
        initialEntries={["/letters?letterId=letter-99"]}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <LettersPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(mocks.fetchLetterById).toHaveBeenCalledWith("letter-99");
      expect(mocks.fetchThread).toHaveBeenCalledWith("thread-99");
      expect(mocks.markAsRead).toHaveBeenCalledWith("letter-99");
    });

    expect(screen.getByText(/Conversation Trail/i)).toBeInTheDocument();
    expect(screen.getByText(/Thanks for being there\./i)).toBeInTheDocument();
  });

  it("marks a received letter as read and reduces unread count", async () => {
    mocks.seedLetters = [
      {
        id: "letter-1",
        threadId: "thread-1",
        parentId: null,
        isRead: false,
        createdAt: "2026-04-27T09:00:00.000Z",
        updatedAt: "2026-04-27T09:00:00.000Z",
        recipientName: "Reader",
        content: "Thank you for standing with me.",
        subject: "A Letter of Gratitude",
        isSent: true,
        senderName: "Ngozi",
      },
    ];
    mocks.seedUnreadCount = 1;

    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <LettersPage />
      </MemoryRouter>,
    );

    expect(screen.getByText("Unread").parentElement).toHaveTextContent("1");

    fireEvent.click(screen.getByRole("button", { name: /mark as read/i }));

    await waitFor(() => {
      expect(mocks.markAsRead).toHaveBeenCalledWith("letter-1");
    });

    await waitFor(() => {
      expect(screen.getByText("Unread").parentElement).toHaveTextContent("0");
    });
  });
});
