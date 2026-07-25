import { describe, expect, it } from "vitest";
import { evaluateStreakShieldStatus } from "@/hooks/useAchievements";
import type { GratitudeEntry } from "@/types/gratitude";

function makeEntry(date: string): GratitudeEntry {
  return {
    id: `entry-${date}`,
    date,
    timestamp: new Date(`${date}T12:00:00`).getTime(),
    content: "Grateful",
    categories: ["Other"],
    isPrayerRequest: false,
    isAnswered: false,
    createdAt: `${date}T12:00:00.000Z`,
    updatedAt: `${date}T12:00:00.000Z`,
  };
}

describe("evaluateStreakShieldStatus", () => {
  const now = new Date(2026, 6, 24, 12, 0, 0); // 2026-07-24 local noon

  it("returns protect_today when last entry was yesterday and streak length before gap is at least 3", () => {
    const entries = [
      makeEntry("2026-07-23"),
      makeEntry("2026-07-22"),
      makeEntry("2026-07-21"),
    ];

    const status = evaluateStreakShieldStatus({
      entries,
      lastEntryDate: "2026-07-23",
      shieldAvailable: true,
      now,
    });

    expect(status.canUse).toBe(true);
    expect(status.mode).toBe("protect_today");
    expect(status.protectedDate).toBe("2026-07-24");
    expect(status.reason).toBeNull();
  });

  it("returns restore_48h when one day was missed and user returns within 48-hour grace window", () => {
    const entries = [
      makeEntry("2026-07-22"),
      makeEntry("2026-07-21"),
      makeEntry("2026-07-20"),
    ];

    const status = evaluateStreakShieldStatus({
      entries,
      lastEntryDate: "2026-07-22",
      shieldAvailable: true,
      now,
    });

    expect(status.canUse).toBe(true);
    expect(status.mode).toBe("restore_48h");
    expect(status.protectedDate).toBe("2026-07-23");
    expect(status.hoursLeft).not.toBeNull();
    expect((status.hoursLeft || 0) > 0).toBe(true);
    expect(status.reason).toBeNull();
  });

  it("blocks restore when pre-gap streak is below 3 days", () => {
    const entries = [
      makeEntry("2026-07-22"),
      makeEntry("2026-07-20"),
    ];

    const status = evaluateStreakShieldStatus({
      entries,
      lastEntryDate: "2026-07-22",
      shieldAvailable: true,
      now,
    });

    expect(status.canUse).toBe(false);
    expect(status.mode).toBeNull();
    expect(status.reason).toBe("Reach a 3-day streak before using the shield.");
  });

  it("blocks restore when shield was already used this week", () => {
    const entries = [
      makeEntry("2026-07-22"),
      makeEntry("2026-07-21"),
      makeEntry("2026-07-20"),
    ];

    const status = evaluateStreakShieldStatus({
      entries,
      lastEntryDate: "2026-07-22",
      shieldAvailable: false,
      now,
    });

    expect(status.canUse).toBe(false);
    expect(status.mode).toBeNull();
    expect(status.reason).toBe("You already used your shield this week.");
  });

  it("expires restore after the grace window", () => {
    const entries = [
      makeEntry("2026-07-21"),
      makeEntry("2026-07-20"),
      makeEntry("2026-07-19"),
    ];

    const status = evaluateStreakShieldStatus({
      entries,
      lastEntryDate: "2026-07-21",
      shieldAvailable: true,
      now,
    });

    expect(status.canUse).toBe(false);
    expect(status.mode).toBeNull();
    expect(status.reason).toBe("Restore window has expired.");
  });
});
