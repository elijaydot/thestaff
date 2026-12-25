# THE STAFF — Master Engineering & SDUI Governance

## Mission & Architecture
You are building **THE STAFF** (`capacitor-native-ios-v3`), a cross-platform faith & gratitude app (Web, Android, iOS) powered by React 19, Vite, Tailwind CSS, shadcn/ui, Framer Motion, Capacitor, and Supabase.
We are transitioning from hardcoded screen layouts to a **YouVersion-style Server-Driven UI (SDUI)** while upgrading every screen to a "100k Enterprise/Consumer Premium" UI/UX standard.

## Non-Negotiable Engineering Rules
1. **SDUI-First Layouts:** Never hardcode dynamic feeds, promotional banners, daily verse cards, or promotional carousels. All dynamic sections must render through `<SDUIRenderer screenKey="..." />` backed by `public.sdui_screen_layouts`.
2. **Strict Design Tokens:** BANNED: Raw hex codes (`#...`) or arbitrary Tailwind color utilities (`bg-amber-700`). Always use semantic HSL tokens from `src/index.css` (`bg-background`, `text-foreground`, `bg-primary`, `bg-accent`, `staff-wood`, `parchment`, `gold-glow`).
3. **Graceful Degradation:** Every SDUI block must validate its props via Zod (`src/types/sdui.ts`) and check `minAppVersion`. If invalid or unsupported, silently return `null`—never crash a screen.
4. **Offline-First & Zero CLS:** Every SDUI block must export a matching `<BlockSkeleton />` with identical dimensions. Data must load via `@tanstack/react-query` + `localStorage` cache (`Stale-While-Revalidate`).
5. **Native Capacitor Polish:** Trigger `@capacitor/haptics` (`ImpactStyle.Light`) on primary card interactions, respect `env(safe-area-inset-top)` / `env(safe-area-inset-bottom)`, and ensure 44x44px minimum touch targets.
