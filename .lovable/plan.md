# Play Store Asset Generation Plan

Generate a complete, brand-consistent Google Play Store asset pack for **TheStaff: Gratitude Journal**, sourced from the live app at https://online.thestaffjournal.app/. All assets delivered to `/mnt/documents/play-store/` as downloadable files.

## Phase 1 — Brand & Design Extraction

1. Fetch `https://online.thestaffjournal.app/` (markdown + screenshot) to capture palette, typography, layout, hero imagery, and tone.
2. Cross-reference with in-repo tokens (`src/index.css`, `tailwind.config.ts`, `staff-logo.png`) to lock the canonical palette:
   - Warm parchment background, deep wood-brown primary, gold/amber accent, sage secondary
   - Cinzel (display) + Inter (body)
3. Save a one-page `BRAND_REFERENCE.md` next to the assets so every graphic stays consistent.

## Phase 2 — Capture Real App Screenshots (live preview)

Use the browser tool against the running preview. Login required first (user already authenticated in preview).

Captured per viewport:
- **Phone** (390×844) — Today, New entry, Staff visualization, Streaks/Achievements
- **7" tablet** (820×1180) — Today, Reflect, Staff, Insights
- **10" tablet** (1280×800 landscape) — Today + side panel, Staff, Insights, Family
- **Chromebook** (1920×1080) — Desktop dashboard view of same screens

Raw PNGs saved to `/tmp/shots/` then composited in Phase 4.

## Phase 3 — Core Branded Graphics

1. **App Icon** — 512×512 PNG. Symbolic shepherd's-staff + heart motif on warm gradient. Generated with `imagegen` (premium, transparent off) using extracted palette + existing `staff-logo.png` as visual anchor.
2. **Feature Graphic** — 1024×500 PNG. Tagline "Capture Gratitude Daily", app icon, warm parchment + gold gradient, subtle scripture-card motif. Premium imagegen with text legibility focus.

## Phase 4 — Marketing Screenshots (4 per device class)

Python (Pillow) compositing script writes branded promo frames:
- Branded warm-gradient background (palette-matched)
- Headline + subhead per slide (Cinzel/Inter via downloaded TTFs)
- Real captured screenshot inside a subtle device frame with shadow
- Consistent footer with logo lockup

Slide captions:
1. "Capture Gratitude Daily" — Today screen
2. "Carve Each Blessing" — Entry creation
3. "Watch Your Staff Grow" — Staff visualization
4. "Reflect & Remember" — Reflect/Insights

Output sizes per Play Store spec:
- Phone: 1080×1920 (9:16)
- 7" tablet: 1200×1920
- 10" tablet: 1600×2560
- Chromebook: 1920×1080 (16:9 landscape)

## Phase 5 — Android XR Concept Art (4)

`imagegen` premium, 1920×1080. Immersive scenes: floating gratitude cards in a warm sunlit pastoral environment, gold particle motes, the staff icon glowing, journal pages drifting in 3D space. Brand palette enforced in prompts.

## Phase 6 — Two Promo Videos (Remotion → MP4)

Spec: 1920×1080, 30fps, ~35s each, muted (royalty-free music to be added by user before YouTube upload).

1. **Non-spatial promo** — Kinetic typography intro, real screenshot reveals with parallax, feature beats (entries, staff growth, reflect, family), closing logo lockup with tagline.
2. **Spatial XR promo** — Same narrative but using XR concept art with slow camera-style parallax, drifting gratitude cards, ambient gold light leaks.

Shared design system: Cinzel display, Inter body, palette locked, spring entrances, fade/wipe transitions.

Delivered as `/mnt/documents/play-store/video-promo.mp4` and `video-xr.mp4`.

## Phase 7 — Manifest & QA

- Convert every output to a verification PNG and visually inspect (no text clipping, palette adherence, logo crispness, file sizes within Play Store limits).
- Write `/mnt/documents/play-store/MANIFEST.md` listing every asset, its spec, file size, and recommended Play Console upload slot.
- Emit `<lov-artifact>` tags for each deliverable.

## Final Deliverables (in `/mnt/documents/play-store/`)

```
icon-512.png
feature-graphic-1024x500.png
phone/phone-01..04.png
tablet-7/tab7-01..04.png
tablet-10/tab10-01..04.png
chromebook/cb-01..04.png
xr/xr-01..04.png
video-promo.mp4
video-xr.mp4
BRAND_REFERENCE.md
MANIFEST.md
```

## Technical Notes

- No app code changes. Pure asset generation under `/mnt/documents/`.
- Remotion project scaffolded under `remotion/` (version-controlled per skill guidance) so videos can be re-rendered later.
- Pillow + downloaded Cinzel/Inter TTFs for screenshot compositing.
- All imagegen calls use `premium` tier for typography legibility on icon/feature graphic; `standard` for XR scenes.
- Browser captures run sequentially per viewport using `set_viewport_size` to preserve the auth session.
