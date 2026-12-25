# THE STAFF — 100k UI/UX & Brand Board Standards

## 1. Color & Surface Tokens (`src/index.css`)
- **Strict Token Usage:** Never use hardcoded hex values (`#...`) or default Tailwind color scales (`bg-amber-700`, `text-stone-600`). Exclusively use semantic HSL tokens: `bg-background`, `text-foreground`, `bg-card`, `bg-primary`, `bg-secondary`, `bg-accent`, `staff-wood`, `staff-mark`, `parchment`, and `gold-glow`.
- **Tactile Depth:** Cards must use `surface-panel` with subtle 1px hairline borders (`border-border/60`), `rounded-2xl` corners, and soft elevation shadows that adapt cleanly between Light (warm parchment) and Dark modes.

## 2. Typography & Fluid Hierarchy
- **Font Family:** All headings must use `--font-display` (Plus Jakarta Sans) with tight letter spacing (`tracking-tight`). Body text uses `--font-body` and respects `--base-font-size` from `user_settings`.
- **Scannability:** Enforce clear visual hierarchy—eyebrow labels (`text-xs uppercase tracking-widest text-muted-foreground`), bold titles, and concise body copy capped at 65ch on desktop web.

## 3. Motion, Touch & Native Capacitor Feel
- **Framer Motion Discipline:** Use `--motion-fast` (180ms) for micro-interactions and `--motion-base` (260ms) with subtle spring physics (`stiffness: 380, damping: 30`) for card entrances.
- **Native Haptics:** Every primary interactive SDUI card or CTA button must trigger `@capacitor/haptics` (`Haptics.impact({ style: ImpactStyle.Light })`) when `Capacitor.isNativePlatform()` is true.
- **Touch & Safe Areas:** Minimum `44x44px` tap targets on all buttons. Top and bottom page containers must respect `env(safe-area-inset-top)` and `env(safe-area-inset-bottom)`.
- **Zero Layout Shift (CLS = 0):** Every SDUI component must export a matching `<BlockSkeleton />` with identical height and aspect ratio.
