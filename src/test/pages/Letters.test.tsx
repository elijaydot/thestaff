import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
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

vi.mock("@/hooks/useGratitudeLetters", () => ({
  useGratitudeLetters: () => ({
    letters: [],
    totalCount: 0,
    unreadCount: 1,
    loading: false,
    addLetter: mocks.addLetter,
    sendLetter: mocks.sendLetter,
    deleteLetter: mocks.deleteLetter,
    fetchLetters: mocks.fetchLetters,
    fetchThread: mocks.fetchThread,
    fetchLetterById: mocks.fetchLetterById,
    markAsRead: mocks.markAsRead,
  }),
}));

describe("LettersPage", () => {
  beforeEach(() => {
    mocks.fetchLetters.mockReset();
    mocks.fetchThread.mockReset();
    mocks.fetchLetterById.mockReset();
    mocks.markAsRead.mockReset();
    mocks.addLetter.mockReset();
    mocks.sendLetter.mockReset();
    mocks.deleteLetter.mockReset();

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
});
