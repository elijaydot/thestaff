# Blog + Challenge Templates Live Rollout Checklist

## 1. Pre-deploy Safety
- Confirm branch is `capacitor-native-ios-v2`.
- Confirm latest backup/point-in-time recovery window is healthy in Supabase.
- Confirm at least one admin user exists in `public.user_roles` with `role='admin'`.
- Confirm production web build uses environment variables for Supabase URL/key.

## 2. Migration Vetting
- Review migration file:
  - `supabase/migrations/20260615141000_blog_and_challenge_templates.sql`
- Validate migration in staging first:
  - Apply migration.
  - Verify tables exist: `blog_posts`, `challenge_templates`, `challenge_template_tasks`, `feature_flags`.
  - Verify RLS enabled on all four tables.
  - Verify policies exist and are correctly scoped.
- Run read/write checks:
  - Non-admin can read only published blog posts.
  - Non-admin cannot insert/update/delete blog posts.
  - Non-admin can read only published+active challenge templates/tasks.
  - Admin can create/update/archive blog posts and templates.

## 3. Application Verification
- Log in as admin and open `/admin`.
- In Content tab:
  - Create draft post.
  - Edit post.
  - Publish post.
  - Archive/unpublish post.
- In Templates tab:
  - Create template with tasks.
  - Edit template and tasks.
  - Publish template.
  - Toggle active/inactive.

## 4. Runtime Update Validation (No Store Republish)
- On production web session:
  - Publish a new post and verify it appears in `/blog` without redeploy.
  - Publish a new template and verify it appears in `/challenges`.
- On already-installed Android build:
  - Re-open app and verify new post/template appears.
- On already-installed iOS build:
  - Re-open app and verify new post/template appears.

## 5. Rollback Plan
- If migration issue occurs:
  - Revert app deployment first (if UI break).
  - Keep migration but disable usage by setting content/template records to non-published/inactive.
- If data quality issue occurs:
  - Unpublish affected blog posts.
  - Mark affected templates `is_active=false` or `status='archived'`.
- If admin permission issue occurs:
  - Verify `public.user_roles` contents and role casing.
  - Verify `public.is_admin_user(auth.uid())` returns true for expected admin accounts.

## 6. Post-release Monitoring
- Monitor app errors for routes `/blog`, `/blog/:slug`, `/challenges`, `/challenges/:id`, `/admin`.
- Monitor Supabase query errors on `blog_posts` and `challenge_templates`.
- Monitor user reports for missing challenge metadata in room cards.

## 7. Cutover Notes
- Current implementation is DB-first with static fallback for challenge catalog.
- Keep fallback for one stable release window before removing static challenge fallback.
