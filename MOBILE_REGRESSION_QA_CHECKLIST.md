# Mobile Regression QA Checklist

Scope: Final validation for recent Family, Letters, Blog, and Admin updates.

## Test Setup

- [ ] Build uses latest branch changes.
- [ ] Test account set includes:
  - [ ] Admin user
  - [ ] Non-admin authenticated user
  - [ ] At least one user with existing entries/comments/letters
- [ ] Supabase migrations applied:
  - [ ] `20260615141000_blog_and_challenge_templates.sql`
  - [ ] `20260615173500_comment_soft_delete_only.sql`
- [ ] Devices:
  - [ ] Android phone (small width)
  - [ ] Android phone (large width)
  - [ ] iPhone (small width)
  - [ ] iPhone (large width)

## Family - Leaderboard

- [ ] Open Family group and go to leaderboard.
- [ ] `Total` sort shows expected order.
- [ ] Switch to `Streak` sort; order and values change correctly.
- [ ] Switch to `This Week` sort; order and values change correctly.
- [ ] Add a new gratitude entry for a member, refresh leaderboard, confirm:
  - [ ] `total_entries` increments
  - [ ] `entries_this_week` updates
  - [ ] `current_streak` updates appropriately
- [ ] Pull-to-refresh/manual refresh does not break ordering.
- [ ] No console/runtime errors when switching tabs repeatedly.

## Letters - Mobile Layout

- [ ] On narrow mobile width, Letters top bar does not overflow screen.
- [ ] `New Letter` button is fully visible and easy to tap.
- [ ] Tabs (`Received`, `Sent`, `Drafts`) remain accessible (scrollable if needed).
- [ ] Open compose dialog and verify:
  - [ ] Recipient search works
  - [ ] Save draft works
  - [ ] Send works
- [ ] Pagination controls are accessible and not clipped on mobile.
- [ ] No horizontal page-level overflow in Letters screen.

## Blog - Public Read Experience

- [ ] Blog list cards show readable plain-text preview (no raw HTML tags).
- [ ] Blog list cards display publish date correctly.
- [ ] Open a post from list and verify:
  - [ ] Rich body renders correctly
  - [ ] Media embeds render in-app (YouTube/Spotify/images/audio/video)
  - [ ] Excerpt line under title is plain readable text
- [ ] Back navigation to list preserves stable layout.

## Blog - Comments and Moderation Behavior

- [ ] Authenticated user can comment and reply to comments.
- [ ] Comment owner can edit own comment.
- [ ] Comment owner can soft-delete own comment.
- [ ] Deleted comment shows restore text/state.
- [ ] Comment owner can restore own soft-deleted comment.
- [ ] Admin can edit/delete/restore any comment.
- [ ] Non-owner, non-admin cannot edit/delete others' comments.

## Admin - Access and Content Management

- [ ] Admin tab loads and action buttons remain disabled until access verification completes.
- [ ] Admin can create draft post.
- [ ] Admin can insert media via editor toolbar.
- [ ] Admin can insert media via dedicated `Paste media URL` + `Add Media` flow.
- [ ] Admin can publish/unpublish/archive post.
- [ ] Non-admin cannot access admin blog management actions.

## Permissions and Security

- [ ] Non-admin cannot create/edit/publish blog posts.
- [ ] Authenticated users can read published posts and comment/reply.
- [ ] Hard delete for comments is restricted to admins only.
- [ ] No unauthorized RLS errors during normal user actions.

## Cross-Screen Regression Sweep

- [ ] Home/Today loads.
- [ ] Entries create/edit/delete still works.
- [ ] Prayers screen loads and actions work.
- [ ] Challenges list/detail loads and interactions work.
- [ ] Family create/join/group management still works.
- [ ] Notifications bell and list still works.

## Final Sign-Off

- [ ] Android smoke pass complete.
- [ ] iOS smoke pass complete.
- [ ] Admin flow pass complete.
- [ ] Non-admin flow pass complete.
- [ ] Ready for release candidate build.

## Notes

- Record failures with: device, OS version, user role, exact screen, steps to reproduce, screenshot/video.
- If any critical permission bug appears, block release and re-run this checklist after patch.
