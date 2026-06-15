-- Enforce soft-delete model for blog comments: users can no longer hard delete rows.
-- Owners/admins should toggle `is_deleted` via UPDATE, preserving threads and allowing restore.

DROP POLICY IF EXISTS "Users can delete own comments" ON public.blog_post_comments;

DROP POLICY IF EXISTS "Admins can delete comments" ON public.blog_post_comments;
CREATE POLICY "Admins can delete comments"
  ON public.blog_post_comments
  FOR DELETE
  USING (public.is_admin_user(auth.uid()));
