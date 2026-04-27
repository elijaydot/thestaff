import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { useNativePushNotifications } from "@/hooks/useNativePushNotifications";

const toastSpy = vi.fn();
const localCancelSpy = vi.fn();
const localScheduleSpy = vi.fn();
const localCheckPermissionsSpy = vi.fn();
const localRequestPermissionsSpy = vi.fn();
const pushCheckPermissionsSpy = vi.fn();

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
    checkExactNotificationSetting: vi.fn().mockResolvedValue({ value: true }),
  },
}));

describe("useNativePushNotifications", () => {
  beforeEach(() => {
    toastSpy.mockReset();
    localCancelSpy.mockReset();
    localScheduleSpy.mockReset();
    localCheckPermissionsSpy.mockReset();
    localRequestPermissionsSpy.mockReset();
    pushCheckPermissionsSpy.mockReset();

    pushCheckPermissionsSpy.mockResolvedValue({ receive: "granted" });
    localCheckPermissionsSpy.mockResolvedValue({ display: "granted" });
    localRequestPermissionsSpy.mockResolvedValue({ display: "granted" });
    localCancelSpy.mockResolvedValue(undefined);
    localScheduleSpy.mockResolvedValue(undefined);
  });

  it("schedules a repeating native reminder at the configured time", async () => {
    const { result } = renderHook(() => useNativePushNotifications());

    await waitFor(() => {
      expect(result.current.permission).toBe("granted");
    });

    await act(async () => {
      await result.current.scheduleReminder("08:30", true);
    });

    expect(localCancelSpy).toHaveBeenCalledWith({ notifications: [{ id: 41001 }] });
    expect(localScheduleSpy).toHaveBeenCalledWith({
      notifications: [
        expect.objectContaining({
          id: 41001,
          title: "THE STAFF",
          schedule: expect.objectContaining({
            on: { hour: 8, minute: 30 },
            repeats: true,
          }),
        }),
      ],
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

    expect(localCancelSpy).toHaveBeenCalledWith({ notifications: [{ id: 41001 }] });
    expect(localScheduleSpy).not.toHaveBeenCalled();
  });
});
