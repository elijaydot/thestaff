# Native Notification QA Checklist

This checklist verifies native heads-up/banner reminder behavior for THE STAFF on Android and iOS.

## Scope

- Branch: capacitor-native-ios-v1
- Platforms: Native Android, Native iOS
- Notification sources: Local scheduled reminders via useNativePushNotifications
- Reminder controls: category toggles, quiet hours, daily cap

## Preconditions

1. Build and sync are up to date.
2. App installed on device/simulator from this branch.
3. Notification permissions are granted.
4. In Settings > Notifications:
   - Daily reminders enabled
   - Smart reminders visible
   - Category toggles configured

## Test Matrix

Run each test once on Android and once on iOS.

### A. Permission and Setup

1. Fresh install: open app and enable notifications.
2. Verify OS permission prompt appears and is accepted.
3. Verify app can schedule reminders without error toast.

Expected:
- Permission state becomes granted.
- Reminder scheduling succeeds.

### B. Foreground Display

1. Keep app open in foreground.
2. Use Send Test Notification in Settings.
3. Observe visual presentation while app is active.

Expected:
- Android: heads-up style alert appears.
- iOS: banner appears while app is foregrounded.

### C. Background Display

1. Send app to background.
2. Trigger test notification.
3. Observe lock-screen/notification tray delivery.

Expected:
- Android: notification appears with heads-up behavior according to channel importance.
- iOS: notification appears as banner/notification center entry.

### D. Category Toggle Enforcement

1. Disable one category (example: weekly_letter).
2. Re-run scheduling flow (toggle Daily Reminders off then on).
3. Wait through its scheduled window or inspect scheduled list if available.

Expected:
- Disabled category is not delivered.
- Enabled categories continue to deliver.

### E. Daily Cap Enforcement

1. Set Daily Reminder Cap to 1/day.
2. Keep Daily Entry, Verse of Day, Streaks enabled.
3. Re-schedule reminders.

Expected:
- No more than 1 daily reminder family item is scheduled/delivered per day.

### F. Quiet Hours

1. Enable Quiet Hours.
2. Set start/end to include current time.
3. Re-schedule reminders.
4. Trigger schedule and observe adjusted delivery time.

Expected:
- Reminder times inside quiet window are deferred to quiet-hour end.
- No notifications should fire during quiet window.

### G. Sabbath Days Compatibility

1. Enable Sabbath Mode and select one or more days.
2. Re-schedule reminders.
3. Observe that reminders respect app-level rest-day logic (if configured for the relevant category).

Expected:
- No unwanted reminders on selected sabbath days.

### H. Persistence

1. Configure category toggles, cap, and quiet hours.
2. Kill and relaunch app.
3. Return to Settings.

Expected:
- All notification preferences persist.
- Reminder schedule remains in sync with persisted settings.

## Recommended Category Smoke Set

Validate at least these categories once each:

1. daily_entry
2. streaks
3. verse_of_day
4. prayer_checkin
5. challenge_community
6. weekly_insights
7. weekly_letter
8. family_milestones
9. category_deep_dive
10. monthly_reflection
11. achievement_progress
12. on_this_day
13. scripture_depth
14. group_invite

## Issue Logging Template

- Platform: Android or iOS
- Device/OS version:
- App build time:
- Category under test:
- Foreground/background:
- Expected:
- Actual:
- Repro steps:
- Screenshot/video:
- Severity:

## Pass Criteria

1. Foreground display works on both Android and iOS.
2. Background delivery works on both Android and iOS.
3. Category toggles are honored.
4. Quiet hours and daily cap are honored.
5. No crashes during scheduling or notification interaction.
