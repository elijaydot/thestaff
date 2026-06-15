# THE STAFF

Shepherd-inspired gratitude journaling across web and native mobile.

"Your rod and your staff, they comfort me." - Psalm 23:4

## 1. Project Overview

### App Name
- THE STAFF (The Staff Journal)

### Purpose
- Help users build a sustainable daily gratitude and prayer reflection habit.
- Provide a faith-centered journaling experience with scripture, reflection, and community features.

### Target Users
- Individuals building a gratitude routine.
- Prayer-focused users tracking active and answered prayers.
- Families/groups journaling together.
- Users who value streaks, achievements, and challenge-based motivation.

### Problem It Solves
- Gratitude journals are often inconsistent, fragmented, and disconnected from real-world routines.
- Users need one place for daily entries, prayer follow-up, scripture context, reflection insights, and sharing.

### Core Value Proposition
- A single, cross-platform gratitude system with:
   - Structured daily capture (text, categories, scripture, photo, audio).
   - Prayer lifecycle tracking.
   - AI-assisted reflection and annual summaries.
   - Family/group participation and challenge rooms.
   - Native-grade mobile UX (camera, notifications, haptics, sharing).

## 2. Tech Stack

### Frontend
- React 19 + TypeScript.
- Vite 7 with route-level lazy loading and manual chunking.
- Tailwind CSS + shadcn/ui (Radix primitives).
- Framer Motion for transitions/celebrations.
- React Router v6 for client routing.

### Backend
- Supabase:
   - PostgreSQL (with RLS policies).
   - Auth (email/password and Google OAuth integration).
   - Realtime subscriptions.
   - Edge Functions (Deno TypeScript).

### Database
- Supabase Postgres schema modeled in generated typings.
- Core tables include: profiles, gratitude_entries, user_settings, groups, group_members, user_challenges, gratitude_letters, notifications, push_tokens, and related supporting tables.

### State Management
- React Context + custom hooks.
   - AuthContext
   - GratitudeContext (entries/settings/streak facade)
   - SmartFeaturesContext (AI consent state)
- Local state for page-level UI interaction.

### APIs
- Internal:
   - Supabase PostgREST CRUD and RPC functions.
   - Supabase Edge Functions endpoints.
- External:
   - Lovable AI gateway (insights and summaries).
   - YouVersion SDK/hooks for Bible content.
   - ElevenLabs token generation endpoint for speech workflow.
   - Resend for email delivery.
   - FCM/APNs in push dispatch function.

### Hosting/Infrastructure
- Web: Vercel-style SPA hosting (rewrite to index.html, plus join redirect rule).
- Native: Capacitor for Android/iOS wrappers.

### Authentication
- Supabase Auth session handling with persisted local storage.
- Email/password sign up + sign in.
- Google OAuth:
   - Web flow via Supabase OAuth.
   - Native GoogleAuth plugin with browser OAuth fallback.

### Notable Libraries
- @tanstack/react-query (available and used where needed).
- date-fns, lucide-react, recharts, qrcode.react, jspdf, zod, react-hook-form.
- Capacitor plugins: camera, filesystem, notifications, haptics, share, app, keyboard, status bar, browser, etc.

## 3. Application Architecture

### High-Level Architecture

```mermaid
flowchart LR
   A[React + Vite UI] --> B[Context + Hooks Layer]
   B --> C[Supabase Client]
   C --> D[(PostgreSQL + RLS)]
   C --> E[Auth]
   B --> F[Edge Functions]
   F --> G[AI Gateway / Email / Push Providers]
   A --> H[Capacitor Native Bridge]
   H --> I[Camera / Share / Haptics / Notifications]
```

### Folder Structure (Primary)
- src/
   - pages/: route-level pages (Today, Entries, Staff, Bible, Prayers, Reflect, Insights, Family, Challenges, etc.).
   - components/: reusable app components by domain (admin, challenges, insights, reports, reflect, settings, layout, ui).
   - contexts/: global state providers (auth, gratitude facade, smart-feature consent).
   - hooks/: data operations and native integrations.
   - lib/: utilities, export helpers, platform/notification helpers, bible config, categories.
   - integrations/supabase/: typed client and schema typings.
   - data/: static challenge definitions and encouragement content.
   - types/: domain models.
   - test/: Vitest suites.
- supabase/
   - migrations/: SQL schema evolution.
   - functions/: edge functions (ai-insights, annual-wrapped, smart-reminders, send-gratitude-email, challenge-notification-email, elevenlabs-scribe-token, push-dispatch).
- android/ and ios/: Capacitor native projects.
- scripts/: native setup utilities (e.g., iOS GoogleAuth SPM wiring).

### Data Flow
1. User action from UI page/component.
2. Hook/context executes:
    - direct Supabase table query or RPC, or
    - edge function invocation.
3. Supabase enforces auth + RLS.
4. Data returns to hook/context.
5. UI updates via React state/context.
6. Optional local persistence (localStorage and notification preferences) is synchronized.

### State Management Approach
- Global context for cross-cutting state and APIs.
- Hooks encapsulate business operations (groups, challenges, letters, notifications, cloud sync).
- Local component state drives page interaction, filters, pagination, and modals.

### API Structure
- Table operations: supabase.from(...).select/insert/update/delete.
- RPC operations for guarded joins/admin analytics/leaderboards.
- Edge functions for AI/email/push and token orchestration.

## 4. User Journey (End-to-End)

### First Visit
1. App boots with theme pre-applied from user_settings localStorage.
2. Splash screen displays.
3. Protected routes redirect unauthenticated users to /auth (preserving next param).

### Authentication / Signup / Login
- Email/password sign-up and sign-in via Supabase Auth.
- Google sign-in:
   - Native: GoogleAuth plugin -> ID token -> Supabase signInWithIdToken.
   - Fallback/native-web: browser OAuth and callback processing.
- On success: redirected to requested route.
- Logout: session revoked and push token installation deactivated in DB.

### Navigation
- Desktop: persistent sidebar nav.
- Mobile: bottom nav with "More" sheet for secondary routes.
- Global notifications badge available.

### Core Actions
- Add daily gratitude entry (text, categories, scripture reference, photo, audio, prayer flag).
- View/edit/delete entries.
- Track prayer status and answered prayer progress.
- Explore insights/garden/reports/annual wrapped.
- Join or create family groups and challenge rooms.
- Send and receive gratitude letters.
- Customize appearance, notifications, scripture preferences, categories.

### Final/Exit States
- Graceful sign-out.
- Data export (CSV/PDF/JSON).
- Notifications marked read/cleared.
- Session ends with local preference persistence retained.

## 5. Feature Breakdown (Detailed)

### Authentication
- Description: Handles secure user identity/session.
- Purpose: Gate protected routes and personalize data.
- User interactions:
   - Sign up, sign in, Google sign-in.
   - Toggle password visibility.
- Business logic:
   - Auth state listener + getSession bootstrap.
   - OAuth callback support and fallback strategies.
- API calls:
   - supabase.auth.signUp/signInWithPassword/signInWithOAuth/signInWithIdToken/signOut.
- Edge cases:
   - Missing Google env config.
   - Native SDK failures (fallback to browser OAuth).
   - Invalid OAuth state/code handling.
- Error states:
   - Toasted auth/provider errors.
- Loading states:
   - Auth loading spinner and submit-disabled states.
- Password reset:
   - Not implemented as an explicit UI flow in current codebase.

### Dashboard / Today
- Description: Main daily journaling workspace.
- Purpose: Capture gratitude quickly and consistently.
- User interactions:
   - Write entry, select up to 3 categories, add scripture/photo/audio, set prayer flag.
   - Quick-add mode via query param.
   - Profile and streak overlays.
- Business logic:
   - Draft autosave to localStorage and restore (<24h).
   - Milestone and achievement checks after submission.
   - Optional carving sound and haptics.
- API calls:
   - Entry insert via useCloudSync.
   - Profile fetch from profiles table.
- Edge cases:
   - Category limit enforcement.
   - Offline/local fallback behavior.
- Error states:
   - Validation and toast feedback.
- Loading states:
   - Submission loading + success animation.

### Entries
- Description: Searchable historical timeline of entries.
- Purpose: Retrieval, review, edit/delete, and sharing.
- User interactions:
   - Search, category/date/type filters, pagination.
   - View modes (list/calendar/legacy), communion mode, image preview/download.
- Business logic:
   - Filter composition and pagination.
   - "Face Your Giant" answered/victory filter mode.
- API calls:
   - Uses context data; updates/deletes through useCloudSync-backed methods.
- Edge cases:
   - No result and no data empty states.
- Error states:
   - Asset fetch/download failures.
- Loading states:
   - Modal-specific and download-in-progress states.

### Staff Visualization
- Description: Visual gratitude marks by time window.
- Purpose: Encourage consistency with symbolic progression.
- User interactions:
   - Switch between daily/weekly/monthly/yearly/all.
   - Navigate staff chunks where rollover applies.
   - Share staff card.
- Business logic:
   - Chronological sorting, chunking, capacity rules per tab.
   - Daily overflow behavior.
- API calls:
   - Context-derived data only.
- Edge cases:
   - Empty period vs empty history messaging.
- Error states:
   - N/A (render-only).
- Loading states:
   - None required.

### Bible
- Description: In-app YouVersion Bible reader with persistent state.
- Purpose: Keep scripture central to journaling.
- User interactions:
   - Book/chapter/version changes, font/line-height, verse-number toggle.
   - Language switching and settings popover.
- Business logic:
   - Persists reader state locally.
   - Uses preferred version mapping to available version IDs.
   - Shows setup panel when VITE_YV_APP_KEY missing.
- API calls:
   - YouVersion hooks (versions/content).
- Edge cases:
   - Offline banner and graceful reader behavior.
- Error states:
   - Missing key setup guidance.
- Loading states:
   - Reader-level loading handled by SDK.

### Prayers
- Description: Prayer request dashboard with answered tracking.
- Purpose: Encourage follow-through and testimony visibility.
- User interactions:
   - Search, sort, pagination.
   - Cards/grid/list modes.
   - Open detail modal and mark answered/unanswered.
- Business logic:
   - Derived waiting/answered statistics.
- API calls:
   - Context methods markPrayerAnswered/deleteEntry.
- Edge cases:
   - Empty waiting or answered segments.
- Error states:
   - Modal action failures bubble through context.
- Loading states:
   - Per-view pagination transitions.

### Reflect
- Description: Memory, trends, themes, and seasonal reflection workspace.
- Purpose: Convert raw entries into perspective and spiritual reflection.
- User interactions:
   - Tabbed review (memories/stats/themes/seasons).
   - Share consistency stat.
   - Save monthly reflection as a journal entry.
- Business logic:
   - Consistency and prayer-rate calculations.
   - Monthly trend generation.
- API calls:
   - addEntry for saved reflections.
- Edge cases:
   - No-entry empty state.
- Error states:
   - Share fallback behavior handled by native/web share hook.
- Loading states:
   - N/A.

### Insights
- Description: AI, garden, prayer wall, and reporting center.
- Purpose: Surface patterns and progress insights.
- User interactions:
   - Tabs for AI/Garden/Prayer/Reports.
   - Trigger annual wrapped and AI insight generation.
- Business logic:
   - Prayer counters and report slices.
- API calls:
   - Edge functions via dedicated hooks/components.
- Edge cases:
   - Empty state if no entries.
- Error states:
   - AI service and network errors surfaced from function calls.
- Loading states:
   - Component-level loading panels/spinners.

### Challenges
- Description: Solo challenges and challenge rooms.
- Purpose: Habit consistency through structured themes and social accountability.
- User interactions:
   - Start/restart solo challenge.
   - Create/join/leave/delete challenge rooms.
   - Join by URL code.
   - View leaderboard.
- Business logic:
   - Progress tracking and day completion.
   - Local view mode persistence.
- API calls:
   - user_challenges and challenge_rooms tables.
   - RPCs: get_challenge_room_by_invite_code, join_challenge_room_by_invite, get_challenge_room_leaderboard.
   - challenge-notification-email edge function trigger helper.
- Edge cases:
   - Already member, invalid invite code, room visibility controls.
- Error states:
   - Toasted DB/RPC errors.
- Loading states:
   - Room fetch and leaderboard loading states.

### Challenge Detail
- Description: Per-challenge deep view with tasks and group activity.
- Purpose: Encourage completion and transparent group progress.
- User interactions:
   - Complete today task.
   - Share challenge/invite.
   - Expand room leaderboards.
- Business logic:
   - Active/completed instance resolution.
- API calls:
   - Hook-driven challenge and room data.
- Edge cases:
   - Missing challenge ID routes to not found handling.
- Error states:
   - Room join/share/copy errors via toasts.
- Loading states:
   - Leaderboard load indicators.

### Family
- Description: Family/group management with invite code and token link workflows.
- Purpose: Private collaboration around gratitude entries and group leadership.
- User interactions:
   - Create group, join by code, request join by token.
   - Copy invite code/link, download QR.
   - View members, approve/decline requests, promote/demote/remove members.
- Business logic:
   - Backward-compatible fallback queries if newer columns/RPCs are absent.
   - Role-based approval actions.
- API calls:
   - groups/group_members/group_join_requests tables.
   - RPCs submit_group_join_request, submit_group_join_request_by_code, get_group_by_invite_code, review_group_join_request.
- Edge cases:
   - Duplicate pending join requests.
   - Legacy schema environments.
- Error states:
   - Detailed toast feedback.
- Loading states:
   - Group/member/request loading indicators.

### Letters
- Description: In-app and email gratitude letters with threading.
- Purpose: Extend gratitude from journaling to interpersonal communication.
- User interactions:
   - Compose/send/save drafts, search recipients, reply/forward, open thread.
   - Delete and retry sends.
- Business logic:
   - Supports recipient_user_id (in-app) and recipient_email (email delivery).
   - Unread synchronization with notifications.
- API calls:
   - gratitude_letters table.
   - RPC search_profiles_for_letters.
   - send-gratitude-email edge function.
- Edge cases:
   - Email direct entry vs app user recipient.
   - Missing thread/letter via deep links.
- Error states:
   - Edge function and network failures with user-safe messages.
- Loading states:
   - Search and send/submit loading states.

### Notifications
- Description: Unified notification inbox.
- Purpose: Consolidate challenge, broadcast, letter, and achievement signals.
- User interactions:
   - Filter tabs, open target routes, mark all read, clear all.
- Business logic:
   - Merges challenge_notifications + notifications + letters.
   - Tracks broadcast reads via notification_reads table.
   - Realtime insert/update sync.
- API calls:
   - challenge_notifications, notifications, notification_reads, gratitude_letters.
- Edge cases:
   - Broadcast vs user-targeted read semantics.
- Error states:
   - Defensive fallbacks and sync events.
- Loading states:
   - Dedicated loading and empty states.

### Achievements
- Description: Badge and level progression center.
- Purpose: Reinforce consistency and celebrate milestones.
- User interactions:
   - Filter achievement categories.
   - View progress/unlocks and detailed dialogs.
   - Share achievement and streak cards.
- Business logic:
   - Point totals, level thresholds, streak shield usage.
- API calls:
   - Derived from entries + local achievement logic.
- Edge cases:
   - Locked achievements with progress bars.
- Error states:
   - N/A.
- Loading states:
   - N/A.

### Settings
- Description: Centralized user preference control panel.
- Purpose: Personalization, reminders, export, and privacy controls.
- User interactions:
   - Theme/font/accent/staff style.
   - Notification schedule, category toggles, quiet hours, sabbath days.
   - Scripture version settings.
   - Smart features consent toggle.
   - Data export CSV/PDF/JSON.
   - Sign out and local cache clear.
- Business logic:
   - Live CSS variable updates.
   - Persistent reminder scheduling sync.
   - Smart-features opt-in gating.
- API calls:
   - user_settings upsert, local scheduling integration, export utilities.
- Edge cases:
   - Dev-only notification debug controls.
- Error states:
   - Export and scheduling failure toasts.
- Loading states:
   - Sync/export button loading states.

### Admin
- Description: Role-gated operational dashboard.
- Purpose: User analytics, moderation, and broadcast operations.
- User interactions:
   - Access overview/analytics/users/push/moderation tabs.
- Business logic:
   - useAdminAuth gate redirects non-admin users.
- API calls:
   - Admin RPC suite (DAU/MAU, top users/groups/challenges, feature usage, user stats).
- Edge cases:
   - Loading guard before role decision.
- Error states:
   - Unauthorized access redirected.
- Loading states:
   - Access verification screen.

## 6. UI/UX & Branding Details

### Colors
- Implemented via HSL CSS variables in src/index.css.
- Light theme core palette:
   - Background: 36 33% 97% (warm parchment)
   - Foreground: 25 30% 15% (deep brown)
   - Primary: 25 45% 25% (wood brown)
   - Secondary: 85 25% 88% (sage)
   - Accent: 38 70% 42% (gold)
- Dark theme adapts these tokens for contrast while preserving palette identity.
- Additional semantic tokens:
   - staff-wood, staff-mark, parchment, gold-glow.

### Typography
- Plus Jakarta Sans from Google Fonts.
- Design tokens:
   - --font-display for headings.
   - --font-body for body/controls.
- Font-size scaling controlled via --base-font-size (small/medium/large in settings).

### Spacing & Layout
- Tailwind spacing scale with container max width and responsive paddings.
- Reusable shell classes:
   - page-shell, page-hero, page-content, surface-panel.
- Safe-area CSS variables for notch devices and native shells.

### Components
- Buttons:
   - shadcn button variants with domain-specific icon and badge patterns.
- Inputs:
   - validation/error visual states and supporting helper text.
- Cards/Modals:
   - Parchment/glow visual treatment and rounded surfaces.
- Data Views:
   - Tabs, popovers, dialogs, calendars, tables, progress bars, and badges.

### Interaction Design
- Hover states on cards/nav/action buttons.
- Key animations:
   - markAppear, glowPulse, float, confetti-fall, notch effects.
- Motion timing tokens:
   - --motion-fast (180ms), --motion-base (260ms), premium easing curve.

## 7. Navigation & Routing

### Main Navigation
- Desktop:
   - Sidebar with Today, Staff, Bible, Reflect, Entries, Insights, Letters, Challenges, Prayers, Family, Achievements, Settings, optional Admin.
- Mobile:
   - Bottom bar: Home, Staff, Bible, Alerts, More.
   - More sheet: Reflect + secondary destinations.

### Route Definitions
- Public:
   - /auth
   - /join/:token
   - /~oauth
   - /privacy
   - /terms
   - * (not found)
- Protected:
   - /
   - /staff
   - /entries
   - /bible
   - /reflect
   - /prayers
   - /family
   - /settings
   - /achievements
   - /insights
   - /letters
   - /challenges
   - /challenges/:id
   - /notifications
   - /admin

### Protected Routes
- ProtectedRoute wrapper blocks access without authenticated user and redirects to /auth?next=... .

### Role-Based Access
- /admin additionally checks admin role via useAdminAuth and redirects if unauthorized.

## 8. API & Backend Logic

### Supabase Edge Function Endpoints
- POST /functions/v1/ai-insights
   - Generates AI insight text by type.
   - Validates and sanitizes input payload.
- POST /functions/v1/annual-wrapped
   - Produces annual stats + optional AI summary.
- POST /functions/v1/smart-reminders
   - Suggests reminder times from journaling patterns.
- POST /functions/v1/elevenlabs-scribe-token
   - Returns a single-use speech token.
- POST /functions/v1/send-gratitude-email
   - Sends letter emails (or marks in-app letter sent).
- POST /functions/v1/challenge-notification-email
   - Sends challenge event digest emails.
- POST /functions/v1/push-dispatch
   - Admin-triggered dispatch to FCM/APNs with delivery logging.

### Request/Response Examples

#### ai-insights request
```json
{
   "type": "weekly_summary",
   "entries": [
      {
         "content": "Thankful for family dinner",
         "date": "2026-06-10",
         "categories": ["Relationships"],
         "isPrayerRequest": false,
         "isAnswered": false
      }
   ],
   "streakDays": 12,
   "totalEntries": 98
}
```

#### ai-insights response
```json
{
   "insight": "...",
   "type": "weekly_summary",
   "generatedAt": "2026-06-11T10:00:00.000Z"
}
```

#### send-gratitude-email request
```json
{ "letterId": "uuid" }
```

#### push-dispatch request
```json
{
   "notificationId": "uuid",
   "dryRun": false
}
```

### Authentication Flow
- Client obtains Supabase session JWT.
- JWT sent as Bearer token to edge functions.
- Functions verify user via supabase.auth.getUser(token) or claims.
- push-dispatch additionally requires admin role check in user_roles.

### Error Handling
- Functions return structured JSON errors with proper HTTP status.
- Frontend maps errors into toast feedback and safe fallback UI.

### Rate Limits
- No explicit in-function custom throttling tables are implemented.
- Upstream providers (AI/email/push) may enforce their own rate/credit constraints.
- push-dispatch can be executed in dry-run mode for safe testing.

## 9. Data Models / Database Schema

### Core Entities
- profiles
   - id, display_name, avatar_url, created_at.
- gratitude_entries
   - user_id, content, date, categories[], scripture_reference (json), photo_url, audio_url, is_prayer_request, is_answered.
- user_settings
   - per-user notification and appearance settings.
- user_custom_categories
   - user-defined category records.
- gratitude_letters
   - threaded letters with sent/read/forward metadata.

### Group/Community Entities
- groups
   - owner_id, name, description, settings, invite_code, group_invite_token, group_metadata.
- group_members
   - group role and moderation capabilities.
- group_join_requests
   - approval pipeline with status/review metadata.
- shared_entries
   - links entries into groups.

### Challenge Entities
- challenge_rooms
- challenge_room_members
- challenge_notifications
- user_challenges

### Notification/Delivery Entities
- notifications
- notification_reads
- push_tokens
- push_notification_events
- push_delivery_attempts

### Roles/Access Entities
- user_roles
   - admin/moderator/user role support.

### Relationships
- Most user-owned tables link by user_id to auth users/profiles.
- groups -> group_members and group_join_requests.
- challenge_rooms -> challenge_room_members and challenge_notifications.
- notifications -> notification_reads.
- push_tokens -> push_delivery_attempts/events.

### Constraints and Access
- RLS policies are central to access control.
- RPC helpers encapsulate privileged join/leaderboard/admin operations.

## 10. State Management

### Global State
- AuthContext
   - user/session/loading and auth methods.
- GratitudeContext
   - entries/settings/streak and domain methods (CRUD, stats, prayer views, export).
- SmartFeaturesContext
   - AI consent enabled/decided flags and consent modal controls.

### Local State
- Page-level state for:
   - filters, tabs, pagination.
   - modal/dialog visibility.
   - in-progress form fields.

### Key Hooks
- useCloudSync: cloud/local sync and optimistic CRUD.
- useAchievements: unlock logic, points, levels, streak shield.
- useGroups/useChallengeRooms/useChallenges/useGratitudeLetters.
- useGlobalNotifications + useNativePushNotifications.
- useDailyVerse/useGratitudeVerseSuggestions/useAIInsights.

## 11. Environment & Configuration

### Environment Variables (Expected)
- VITE_SUPABASE_URL
- VITE_SUPABASE_PUBLISHABLE_KEY
- VITE_YV_APP_KEY
- VITE_GOOGLE_WEB_CLIENT_ID
- VITE_GOOGLE_IOS_CLIENT_ID
- VITE_GOOGLE_ANDROID_CLIENT_ID
- VITE_PUBLIC_APP_URL
- VITE_ENABLE_NOTIFICATION_DEBUG (optional)

### Key Config Files
- package.json
   - scripts for dev/build/test/cap sync.
- vite.config.ts
   - aliases, dev server, manual chunks.
- tailwind.config.ts
   - theme tokens and typography mapping.
- capacitor.config.ts
   - app id/name, plugin config, Google auth IDs.
- supabase/config.toml
   - function-level verify_jwt flags (JWT verified in function logic).
- vercel.json
   - SPA rewrite and join redirect.

### Feature Flags / Behavior Gates
- YouVersion enabled only when VITE_YV_APP_KEY is present.
- Notification debug actions enabled in dev or VITE_ENABLE_NOTIFICATION_DEBUG=true.

## 12. Security Considerations

### Authentication & Authorization
- Supabase JWT sessions with persisted auth.
- Protected routes in frontend.
- Role gating for admin page and admin push dispatch.
- RLS enforces data ownership and scoped access.

### Data Protection
- User data read/write constrained via RLS.
- Push tokens can be deactivated on sign-out or provider invalidation.
- Input sanitation present in AI function for entry text.

### Validation and Sanitization
- zod validation in auth form.
- Edge functions validate payload shape and constraints.
- HTML escaping in outbound email templates.

### Secrets Handling
- Secrets expected only in runtime env (Supabase keys, provider keys).
- No secret values should be hardcoded in source.

## 13. Performance Considerations

### Lazy Loading and Bundling
- Route-level lazy import with Suspense fallbacks.
- Manual vendor chunking in Vite for large dependencies.

### Caching and Offline Behavior
- Local draft persistence.
- Local settings persistence.
- Native notification scheduling stored locally and rescheduled on changes.

### Rendering Optimizations
- useMemo/useCallback applied on filtered datasets and derived stats.
- Pagination on heavy lists.

### Native UX Performance
- Safe-area-aware layout.
- Keyboard show/hide behavior for mobile nav.
- Dedicated splash handling and status-bar adaptation.

## 14. Error Handling & Logging

### Client-Side
- User-facing toasts for recoverable errors.
- Defensive fallback paths for legacy schema conditions.
- Loaders/spinners in async operations.

### Server-Side
- Edge functions log operational errors and return structured JSON responses.
- push-dispatch logs delivery attempts into push_delivery_attempts.

### Monitoring
- No dedicated external APM configured in repo.
- Operational visibility currently relies on provider dashboards and DB tables.

## 15. Testing

### Framework
- Vitest + jsdom + Testing Library.

### Coverage Areas (Current Suite)
- Contexts:
   - AuthContext
   - GratitudeContext
- Hooks:
   - useAchievements
   - useCloudSync
   - useLeaderboard
   - useNativePushNotifications
- Pages:
   - Bible
   - Letters
   - Notifications
   - Today overlays
- Layout:
   - AppLayout navigation
- Lib:
   - utils
   - bibleVersions
   - usfm

### Commands
- npm run test
- npm run test:watch

## 16. Deployment

### Build Process
1. npm install
2. npm run lint
3. npm run test
4. npm run build

### Web Deployment
- Deploy dist output to Vercel-compatible host.
- Ensure env vars are set in deployment platform.
- SPA rewrite must route non-file requests to index.html.

### Native Deployment

#### Android
1. npm run build
2. npx cap sync android
3. Build signed release AAB in Android project.

#### iOS
1. npm run build
2. npm run cap:sync:ios
3. Open Xcode and archive.

### Pipeline Notes
- iOS script ensures GoogleAuth SPM package wiring after sync.
- Release docs/checklists are included for store readiness and QA.

## 17. Known Limitations / Future Improvements

### Current Gaps
- Password reset UI flow not exposed in auth page.
- Push production readiness depends on complete Firebase/APNs provisioning.
- Some group and join logic includes backward-compatibility fallback for mixed schema environments.
- Web push parity is limited compared to native push path.

### Operational TODOs (from repo docs/checklists)
- Final store screenshot capture and packaging tasks.
- Final signed release process and certificate/keystore hardening.
- Full end-to-end native notification QA on real devices.

### Scalability Considerations
- Notification fan-out currently tied to DB token scans in function runtime.
- More advanced analytics aggregation and archival/retention strategy can be added over time.

## 18. Getting Started (Developer Setup)

### Prerequisites
- Node.js (modern LTS recommended).
- npm.
- Supabase project (URL + publishable key configured).
- Optional for native:
   - Android Studio + SDK.
   - Xcode (macOS).

### Installation
```bash
npm install
```

### Local Environment
Create .env in project root and add at minimum:
```env
VITE_SUPABASE_URL=...
VITE_SUPABASE_PUBLISHABLE_KEY=...
```

Recommended additional variables:
```env
VITE_YV_APP_KEY=...
VITE_GOOGLE_WEB_CLIENT_ID=...
VITE_GOOGLE_IOS_CLIENT_ID=...
VITE_GOOGLE_ANDROID_CLIENT_ID=...
VITE_PUBLIC_APP_URL=https://online.thestaffjournal.app
VITE_ENABLE_NOTIFICATION_DEBUG=false
```

### Run Locally
```bash
npm run dev
```

### Test and Lint
```bash
npm run lint
npm run test
```

### Production Build
```bash
npm run build
npm run preview
```

### Native Sync
```bash
npm run cap:sync
npm run cap:open:android
npm run cap:sync:ios
npm run cap:open:ios
```

### Supabase Functions (if developing backend logic)
- Keep function environment secrets configured in Supabase.
- Deploy functions through Supabase CLI workflow used by the team.

---

THE STAFF is architected as a faith-centered journaling platform with production-oriented foundations: typed domain models, route-level code splitting, RLS-backed data boundaries, native bridge integrations, and documented release workflows. This README is intended to serve engineering, product, and design stakeholders with a shared operational map of the system.
