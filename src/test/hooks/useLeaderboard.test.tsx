import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { useLeaderboard } from "@/hooks/useLeaderboard";

const {
  eqMock,
  inMock,
  selectMock,
  fromMock,
  rpcMock,
} = vi.hoisted(() => ({
  eqMock: vi.fn(),
  inMock: vi.fn(),
  selectMock: vi.fn(),
  fromMock: vi.fn(),
  rpcMock: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: fromMock,
    rpc: rpcMock,
  },
}));

describe("useLeaderboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    eqMock.mockReset();
    inMock.mockReset();
    selectMock.mockReset();
    fromMock.mockReset();
    rpcMock.mockReset();

    selectMock.mockImplementation((query?: string) => {
      if (query?.includes("user_id") && !query.includes("created_at")) {
        return { eq: eqMock };
      }
      return { in: inMock };
    });

    fromMock.mockImplementation(() => ({ select: selectMock }));
  });

  it("includes every group member when RPC omits zero-entry users", async () => {
    const groupMembers = [{ user_id: "u_owner" }, { user_id: "u_member" }, { user_id: "u_new" }];
    const profiles = [
      { id: "u_owner", display_name: "Owner", avatar_url: null },
      { id: "u_member", display_name: "Member", avatar_url: "emoji:🙂" },
      { id: "u_new", display_name: "New Joiner", avatar_url: null },
    ];

    eqMock.mockResolvedValueOnce({ data: groupMembers, error: null });
    inMock.mockResolvedValueOnce({ data: profiles, error: null });
    rpcMock.mockResolvedValueOnce({
      data: [
        {
          user_id: "u_owner",
          display_name: "Owner",
          avatar_url: null,
          total_entries: 8,
          current_streak: 3,
          entries_this_week: 2,
          entries_this_month: 6,
        },
        {
          user_id: "u_member",
          display_name: "Member",
          avatar_url: "emoji:🙂",
          total_entries: 4,
          current_streak: 1,
          entries_this_week: 1,
          entries_this_month: 3,
        },
      ],
      error: null,
    });

    const { result } = renderHook(() => useLeaderboard());
    let data: Awaited<ReturnType<typeof result.current.fetchLeaderboard>> = [];
    await act(async () => {
      data = await result.current.fetchLeaderboard("group_1");
    });

    expect(data).toHaveLength(3);
    const newJoiner = data.find((row) => row.user_id === "u_new");
    expect(newJoiner).toBeTruthy();
    expect(newJoiner?.total_entries).toBe(0);
    expect(newJoiner?.entries_this_week).toBe(0);
    expect(newJoiner?.entries_this_month).toBe(0);

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.leaderboard).toHaveLength(3);
    });
  });

  it("falls back to client aggregation when RPC is unavailable", async () => {
    const groupMembers = [{ user_id: "u_owner" }, { user_id: "u_member" }];
    const profiles = [
      { id: "u_owner", display_name: "Owner", avatar_url: null },
      { id: "u_member", display_name: "Member", avatar_url: null },
    ];
    const entries = [
      { user_id: "u_owner", created_at: "2026-04-26T00:00:00Z" },
      { user_id: "u_owner", created_at: "2026-04-25T00:00:00Z" },
      { user_id: "u_member", created_at: "2026-04-20T00:00:00Z" },
    ];

    eqMock.mockResolvedValueOnce({ data: groupMembers, error: null });
    inMock
      .mockResolvedValueOnce({ data: profiles, error: null })
      .mockResolvedValueOnce({ data: entries, error: null });
    rpcMock.mockResolvedValueOnce({ data: null, error: { message: "rpc unavailable" } });

    const { result } = renderHook(() => useLeaderboard());
    let data: Awaited<ReturnType<typeof result.current.fetchLeaderboard>> = [];
    await act(async () => {
      data = await result.current.fetchLeaderboard("group_1");
    });

    expect(data).toHaveLength(2);
    expect(data[0].user_id).toBe("u_owner");
    expect(data[0].total_entries).toBe(2);
    expect(data[1].user_id).toBe("u_member");
    expect(data[1].total_entries).toBe(1);
  });
});
