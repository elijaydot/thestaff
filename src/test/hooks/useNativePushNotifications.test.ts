import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { useNativePushNotifications } from "@/hooks/useNativePushNotifications";

function getHourMinuteFromSchedule(schedule: any): { hour: number; minute: number } {
  if (schedule?.on && typeof schedule.on.hour === "number" && typeof schedule.on.minute === "number") {
    return { hour: schedule.on.hour, minute: schedule.on.minute };
  }

  const at = schedule?.at;
  const atDate = at instanceof Date ? at : new Date(at);
  return {
    hour: atDate.getHours(),
    minute: atDate.getMinutes(),
  };
}

const {
  toastSpy,
  localCancelSpy,
  localScheduleSpy,
  localCheckPermissionsSpy,
  localRequestPermissionsSpy,
  localCreateChannelSpy,
  localCheckExactNotificationSettingSpy,
  localChangeExactNotificationSettingSpy,
  pushCheckPermissionsSpy,
  navigateSpy,
} = vi.hoisted(() => ({
  toastSpy: vi.fn(),
  localCancelSpy: vi.fn(),
  localScheduleSpy: vi.fn(),
  localCheckPermissionsSpy: vi.fn(),
  localRequestPermissionsSpy: vi.fn(),
  localCreateChannelSpy: vi.fn(),
  localCheckExactNotificationSettingSpy: vi.fn(),
  localChangeExactNotificationSettingSpy: vi.fn(),
  pushCheckPermissionsSpy: vi.fn(),
  navigateSpy: vi.fn(),
}));

vi.mock("react-router-dom", () => ({
  useNavigate: () => navigateSpy,
  useLocation: () => ({ pathname: "/settings", search: "" }),
}));

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ user: null }),
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: toastSpy }),
}));

vi.mock("@/lib/platform", () => ({
  platform: {
    isNative: true,
    isWeb: false,
    os: "android",
    isIOS: false,
    isAndroid: true,
    isPluginAvailable: (name: string) => name === "PushNotifications",
  },
}));

vi.mock("@capacitor/push-notifications", () => ({
  PushNotifications: {
    checkPermissions: pushCheckPermissionsSpy,
    requestPermissions: vi.fn(),
    register: vi.fn(),
    addListener: vi.fn(),
  },
}));

vi.mock("@capacitor/local-notifications", () => ({
  LocalNotifications: {
    cancel: localCancelSpy,
    schedule: localScheduleSpy,
    checkPermissions: localCheckPermissionsSpy,
    requestPermissions: localRequestPermissionsSpy,
    createChannel: localCreateChannelSpy,
    checkExactNotificationSetting: localCheckExactNotificationSettingSpy,
    changeExactNotificationSetting: localChangeExactNotificationSettingSpy,
  },
}));

describe("useNativePushNotifications", () => {
  beforeEach(() => {
    toastSpy.mockReset();
    localCancelSpy.mockReset();
    localScheduleSpy.mockReset();
    localCheckPermissionsSpy.mockReset();
    localRequestPermissionsSpy.mockReset();
    localCreateChannelSpy.mockReset();
    localCheckExactNotificationSettingSpy.mockReset();
    localChangeExactNotificationSettingSpy.mockReset();
    pushCheckPermissionsSpy.mockReset();
    navigateSpy.mockReset();

    pushCheckPermissionsSpy.mockResolvedValue({ receive: "granted" });
    localCheckPermissionsSpy.mockResolvedValue({ display: "granted" });
    localRequestPermissionsSpy.mockResolvedValue({ display: "granted" });
    localCancelSpy.mockResolvedValue(undefined);
    localScheduleSpy.mockResolvedValue(undefined);
    localCheckExactNotificationSettingSpy.mockResolvedValue({ exact_alarm: "granted" });
    localChangeExactNotificationSettingSpy.mockResolvedValue({ exact_alarm: "granted" });
  });

  it("schedules a repeating native reminder at the configured time", async () => {
    const { result } = renderHook(() => useNativePushNotifications());

    await waitFor(() => {
      expect(result.current.permission).toBe("granted");
    });

    await act(async () => {
      await result.current.scheduleReminder("08:30", true);
    });

    expect(localCreateChannelSpy).toHaveBeenCalled();
    expect(localCancelSpy).toHaveBeenCalledWith({
      notifications: expect.arrayContaining([{ id: 41001 }, { id: 41002 }, { id: 41014 }]),
    });
    expect(localScheduleSpy).toHaveBeenCalledWith({
      notifications: expect.arrayContaining([
        expect.objectContaining({
          id: 41001,
          title: "THE STAFF",
          channelId: "staff-reminders-daily",
          schedule: expect.objectContaining({
            at: expect.any(Date),
            every: "day",
          }),
        }),
      ]),
    });
  });

  it("cancels native reminder when disabled", async () => {
    const { result } = renderHook(() => useNativePushNotifications());

    await waitFor(() => {
      expect(result.current.permission).toBe("granted");
    });

    await act(async () => {
      await result.current.scheduleReminder("08:30", false);
    });

    expect(localCancelSpy).toHaveBeenCalledWith({
      notifications: expect.arrayContaining([{ id: 41001 }, { id: 41002 }, { id: 41014 }]),
    });
    expect(localScheduleSpy).not.toHaveBeenCalled();
  });

  it("assigns the correct target route for each reminder notification", async () => {
    const { result } = renderHook(() => useNativePushNotifications());

    await waitFor(() => {
      expect(result.current.permission).toBe("granted");
    });

    await act(async () => {
      await result.current.scheduleReminder("08:30", true, {
        dailyCap: 3,
        categories: {
          daily_entry: true,
          streaks: true,
          verse_of_day: true,
          prayer_checkin: true,
          challenge_community: true,
          weekly_insights: true,
          weekly_letter: true,
          family_milestones: true,
          category_deep_dive: true,
          monthly_reflection: true,
          achievement_progress: true,
          on_this_day: true,
          scripture_depth: true,
          group_invite: true,
        },
      });
    });

    const scheduledPayload = localScheduleSpy.mock.calls[0]?.[0];
    const notifications = scheduledPayload?.notifications || [];

    expect(notifications).toHaveLength(14);

    const routeById = new Map<number, string>();
    for (const notification of notifications) {
      routeById.set(notification.id, notification.extra?.targetRoute);
    }

    expect(routeById.get(41001)).toBe("/");
    expect(routeById.get(41002)).toBe("/achievements");
    expect(routeById.get(41003)).toBe("/bible");
    expect(routeById.get(41004)).toBe("/prayers");
    expect(routeById.get(41005)).toBe("/challenges");
    expect(routeById.get(41006)).toBe("/insights");
    expect(routeById.get(41007)).toBe("/letters");
    expect(routeById.get(41008)).toBe("/family");
    expect(routeById.get(41009)).toBe("/insights");
    expect(routeById.get(41010)).toBe("/insights");
    expect(routeById.get(41011)).toBe("/achievements");
    expect(routeById.get(41012)).toBe("/entries");
    expect(routeById.get(41013)).toBe("/bible");
    expect(routeById.get(41014)).toBe("/family");
  });

  it("uses the custom reminder time when scheduling daily notifications", async () => {
    const { result } = renderHook(() => useNativePushNotifications());

    await waitFor(() => {
      expect(result.current.permission).toBe("granted");
    });

    await act(async () => {
      await result.current.scheduleReminder("14:45", true, {
        dailyCap: 1,
        quietHoursEnabled: false,
        categories: {
          daily_entry: true,
          streaks: false,
          verse_of_day: false,
          prayer_checkin: false,
          challenge_community: false,
          weekly_insights: false,
          weekly_letter: false,
          family_milestones: false,
          category_deep_dive: false,
          monthly_reflection: false,
          achievement_progress: false,
          on_this_day: false,
          scripture_depth: false,
          group_invite: false,
        },
      });
    });

    const scheduledPayload = localScheduleSpy.mock.calls[0]?.[0];
    const notifications = scheduledPayload?.notifications || [];
    const dailyEntry = notifications.find((notification: { id: number }) => notification.id === 41001);

    expect(dailyEntry).toBeTruthy();
    expect(getHourMinuteFromSchedule(dailyEntry.schedule)).toEqual({ hour: 14, minute: 45 });
  });

  it("keeps daily entry at custom time even when quiet hours are enabled", async () => {
    const { result } = renderHook(() => useNativePushNotifications());

    await waitFor(() => {
      expect(result.current.permission).toBe("granted");
    });

    await act(async () => {
      await result.current.scheduleReminder("21:49", true, {
        dailyCap: 1,
        quietHoursEnabled: true,
        quietHoursStart: "21:00",
        quietHoursEnd: "08:00",
        categories: {
          daily_entry: true,
          streaks: false,
          verse_of_day: false,
          prayer_checkin: false,
          challenge_community: false,
          weekly_insights: false,
          weekly_letter: false,
          family_milestones: false,
          category_deep_dive: false,
          monthly_reflection: false,
          achievement_progress: false,
          on_this_day: false,
          scripture_depth: false,
          group_invite: false,
        },
      });
    });

    const scheduledPayload = localScheduleSpy.mock.calls[0]?.[0];
    const notifications = scheduledPayload?.notifications || [];
    const dailyEntry = notifications.find((notification: { id: number }) => notification.id === 41001);

    expect(dailyEntry).toBeTruthy();
    expect(getHourMinuteFromSchedule(dailyEntry.schedule)).toEqual({ hour: 21, minute: 49 });
  });

  it("accepts legacy exact alarm check shape for plugin compatibility", async () => {
    localCheckExactNotificationSettingSpy.mockResolvedValue({ value: true });

    const { result } = renderHook(() => useNativePushNotifications());

    await waitFor(() => {
      expect(result.current.permission).toBe("granted");
    });

    await act(async () => {
      await result.current.scheduleReminder("08:30", true);
    });

    expect(localScheduleSpy).toHaveBeenCalled();
    expect(localChangeExactNotificationSettingSpy).not.toHaveBeenCalled();
  });

  it("schedules daily_entry every 6 hours when frequency is set to every_6_hours", async () => {
    const { result } = renderHook(() => useNativePushNotifications());

    await waitFor(() => {
      expect(result.current.permission).toBe("granted");
    });

    await act(async () => {
      await result.current.scheduleReminder("08:30", true, {
        frequency: "every_6_hours",
        dailyCap: 1,
        quietHoursEnabled: false,
        categories: {
          daily_entry: true,
          streaks: false,
          verse_of_day: false,
          prayer_checkin: false,
          challenge_community: false,
          weekly_insights: false,
          weekly_letter: false,
          family_milestones: false,
          category_deep_dive: false,
          monthly_reflection: false,
          achievement_progress: false,
          on_this_day: false,
          scripture_depth: false,
          group_invite: false,
        },
      });
    });

    const scheduledPayload = localScheduleSpy.mock.calls[0]?.[0];
    const notifications = scheduledPayload?.notifications || [];

    const slotById = new Map<number, { hour?: number; minute?: number }>();
    for (const notification of notifications) {
      const time = getHourMinuteFromSchedule(notification.schedule);
      slotById.set(notification.id, time);
    }

    expect(slotById.get(41001)).toEqual({ hour: 8, minute: 30 });
    expect(slotById.get(41101)).toEqual({ hour: 14, minute: 30 });
    expect(slotById.get(41102)).toEqual({ hour: 20, minute: 30 });
    expect(slotById.get(41103)).toEqual({ hour: 2, minute: 30 });
  });
});
