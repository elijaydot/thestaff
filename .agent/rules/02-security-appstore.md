# Security & App Store Compliance Rules

## 1. Apple App Store (Guideline 2.5.2 & 4.2) & Google Play Safety
- **Zero Executable Code over the Air:** SDUI JSON payloads may ONLY carry primitive text, design token enums, verified HTTPS image URLs, and whitelisted internal routes (`/entries`, `/bible`, `/challenges/:id`, `/letters`).
- **Forbidden:** Never use `dangerouslySetInnerHTML`, `eval()`, or dynamic remote JS execution inside SDUI blocks.
- **Action Allowlist:** All SDUI button actions must pass `validateSDUIAction()` before navigation.

## 2. iOS Pre-Launch Mandatory Checks
- **Sign in with Apple (Guideline 4.8):** Because Google Sign-In (`VITE_GOOGLE_IOS_CLIENT_ID`) is enabled, Sign in with Apple MUST be wired into Supabase Auth before App Store submission.
- **Keyboard & Media:** All form screens (`Today`, `Letters`, `Auth`) must handle `@capacitor/keyboard` viewport adjustments. `Info.plist` must declare Camera, Microphone (ElevenLabs speech), and Photo Library usage descriptions.

## 3. Supabase & Privacy Guardrails
- **Strict RLS:** Clients only have `SELECT` access to `sdui_screen_layouts` where `is_published = true` and within `scheduled_start`/`scheduled_end`. Writes require `admin` role in `user_roles`.
- **AI Consent Gate:** Any SDUI card invoking `ai-insights` or `smart-reminders` must verify `SmartFeaturesContext` consent first.
