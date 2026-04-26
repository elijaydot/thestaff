# Bible Long-Session Stability Runlog Template

## Goal

Validate Bible reader stability for a continuous 15-20 minute real usage session and capture reproducible evidence.

## Pre-run Setup

- Build and run latest app version.
- Sign in with a stable account.
- Open Bible page and confirm reader loads.
- Clear browser console and note start battery/network state.

## Session Plan (20 minutes)

### Minute 0-3

- Open Bible and navigate between at least 3 books.
- Change chapter at least 6 times.
- Record: load delays, blank states, crashes.

### Minute 4-8

- Change version at least 10 times.
- Alternate between English and one other language.
- Record: stale text, mismatch between selected version and displayed content.

### Minute 9-12

- Use settings flyover repeatedly:
  - Font slider changes
  - Line height changes
  - Verse number toggle on/off
- Record: rendering glitches, controls not applying, resets.

### Minute 13-16

- Switch routes: Today -> Bible -> Staff -> Bible.
- Return to Bible and confirm state continuity.
- Record: route transition delay and reader state persistence.

### Minute 17-20

- Background/restore app (native) or tab hide/show (web) 3 times.
- If possible, briefly toggle connectivity (offline then online).
- Record: crash/freezes, reload loops, content recovery behavior.

## Pass/Fail Criteria

- No app crash or full reader lock.
- No persistent blank reader state after interactions.
- Version/language setting always matches rendered content after a short load.
- Reader state survives route changes and app resume.

## Run Log

| Field | Value |
| --- | --- |
| Date |  |
| Tester |  |
| Platform | Web / Android / iOS |
| Device / Browser |  |
| Build / Commit |  |
| Session Duration |  |
| Network Type | Wi-Fi / Cellular / Offline Mix |

## Step Results

| Step | Action | Expected | Actual | Pass/Fail | Notes |
| --- | --- | --- | --- | --- | --- |
| 1 | Book/chapter navigation | Smooth updates, no blank state |  |  |  |
| 2 | Version switching x10+ | Correct content for selected version |  |  |  |
| 3 | Language switching | Version list/content remain consistent |  |  |  |
| 4 | Settings controls | Immediate visual updates |  |  |  |
| 5 | Route leave/return | Reader state preserved |  |  |  |
| 6 | Background/restore | No reset/crash, state continuity |  |  |  |
| 7 | Offline/online recovery | Graceful banner + recovery |  |  |  |

## Performance Observations

- Peak memory observation:
- Notable jank moments:
- Approximate worst interaction latency:

## Defects Found

| ID | Severity | Repro Steps | Expected | Actual | Screenshot/Video |
| --- | --- | --- | --- | --- | --- |
|  |  |  |  |  |  |

## Final Result

- Overall: Pass / Fail
- Ready for Phase 3: Yes / No
- Blocking issues summary:
