# Bible Reader QA Checklist

## Setup

- Ensure `VITE_YV_APP_KEY` is set in local environment.
- Confirm login works and app loads with the YouVersion provider enabled.

## Browser Checks

- Open `Bible` from main navigation.
- Confirm toolbar navigation works: book, chapter, next/previous controls.
- Confirm version switching updates content and remains stable.
- Confirm font size and line height sliders apply immediately.
- Confirm verse number toggle updates text rendering correctly.
- Reload page and verify reading state persistence:
  - Book/chapter
  - Version
  - Font size/line height
  - Verse numbers toggle

## Mobile/Native Checks (Android and iOS)

- Verify `Bible` appears as a top-priority mobile nav item.
- Verify `Entries` remains accessible in the More menu.
- Validate reading usability on small screens (no clipped toolbars, no overlapping controls).
- Validate orientation changes (portrait/landscape) do not break layout.

## Offline/Error Handling

- With network online, open Bible and read a chapter.
- Disable network and return to Bible page.
- Confirm offline banner appears.
- Confirm app does not crash and UI remains responsive while offline.
- Re-enable network and verify content refreshes normally.

## Performance and Stability

- Run a 15-20 minute reading session with navigation across multiple books/chapters.
- Monitor for memory growth, jank, or excessive re-renders.
- Switch versions repeatedly (10+ times) and confirm no stale or blank content states.
- On native, background and restore app during Bible reading and confirm state continuity.

## Regression Checks

- Verify `Today` page verse and scripture suggestions still render normally.
- Verify Settings preferred version still affects Bible-related components.
- Run test suite and production build before release.

## Latest execution snapshot (2026-04-26, Phase 3 kickoff)

- Automated regression tests passed:
  - `src/test/pages/Bible.test.tsx`
  - `src/test/pages/Today.overlays.test.tsx`
  - `src/test/layout/AppLayout.navigation.test.tsx`
- Production build passed: `npm run build`
- Test warning noise addressed:
  - React Router v7 future-flag warnings removed from focused tests.
  - Async sign-out test flow stabilized (no `act(...)` warning in focused suite).
- Remaining non-blocking note:
  - `yv-ui` vendor chunk remains large by nature of upstream package payload; build succeeds.

## Remaining manual validation

End-to-end QA on real devices
Android/iOS interaction checks
long-session reader stability checks
true offline/online transition behavior under native networking
Use `BIBLE_LONG_SESSION_RUNLOG_TEMPLATE.md` for reproducible 15-20 minute long-session runs.
Use BIBLE_QA_CHECKLIST.md to execute this quickly.
Final bundle-size polishing (optional)
We can do a deeper split of app shell/common utilities or move additional shared code behind route-level dynamic imports to reduce the remaining >500k warnings further.