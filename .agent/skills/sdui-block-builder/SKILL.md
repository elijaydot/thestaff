---
name: sdui-block-builder
description: Builds a new schema-validated, offline-capable Server-Driven UI (SDUI) block for THE STAFF across Web, Android, and iOS.
---
# SDUI Block Builder Workflow

When asked to create a new Server-Driven UI block (e.g., `DailyVerseHeroCard`, `ChallengeSpotlightCarousel`, `PrayerFocusCard`):

1. **Define the Zod Contract (`src/types/sdui.ts`):**
   - Add a new discriminated union member to `SDUIBlockSchema` with `id`, `component` literal, `minAppVersion` (default `'1.0.0'`), and strictly typed `props`.
   - Ensure all links/routes use `SDUIActionSchema` (never raw strings or HTML).

2. **Create the Component & Skeleton (`src/components/sdui/blocks/<BlockName>.tsx`):**
   - Export both `<BlockName />` and `<BlockNameSkeleton />` in the same file.
   - Style exclusively with `src/index.css` semantic HSL tokens (`parchment`, `staff-wood`, `gold-glow`, `surface-panel`).
   - Add subtle Framer Motion entrance animation and `@capacitor/haptics` (`ImpactStyle.Light`) on tap.
   - Enforce `44x44px` minimum touch targets and responsive layout rules (mobile portrait -> desktop web).

3. **Register in the Registry (`src/components/sdui/registry.ts`):**
   - Map the component literal string to the component and its skeleton fallback.

4. **Verify Safety & Offline Resilience:**
   - Ensure external images use `loading="lazy"` and explicit aspect ratios (`aspect-[16/9]` or `aspect-square`) to prevent layout shift.
   - Verify no `dangerouslySetInnerHTML` or unvalidated URLs exist.
