-- Blog, challenge templates, and feature flags foundation

-- Defensive helper in case legacy migrations that define this function were skipped
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Production-safe admin check helper; avoids hard dependency on app_role enum + has_role function
CREATE OR REPLACE FUNCTION public.is_admin_user(_user_id uuid)
RETURNS boolean AS $$
BEGIN
  IF _user_id IS NULL THEN
    RETURN false;
  END IF;

  IF to_regclass('public.user_roles') IS NULL THEN
    RETURN false;
  END IF;

  RETURN EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role::text = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Blog posts table for CMS-like content publishing
CREATE TABLE IF NOT EXISTS public.blog_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  excerpt text,
  content text NOT NULL DEFAULT '',
  cover_image_url text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  published_at timestamptz,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Challenge templates define challenge metadata and are separate from user progress tracking
CREATE TABLE IF NOT EXISTS public.challenge_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text,
  duration_days integer NOT NULL CHECK (duration_days > 0),
  icon text,
  theme text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.challenge_template_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id uuid NOT NULL REFERENCES public.challenge_templates(id) ON DELETE CASCADE,
  day_number integer NOT NULL CHECK (day_number > 0),
  task_text text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (template_id, day_number)
);

-- Feature flags support safe gradual rollouts without binary updates
CREATE TABLE IF NOT EXISTS public.feature_flags (
  key text PRIMARY KEY,
  enabled boolean NOT NULL DEFAULT false,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Cascaded threaded comments for blog posts (supports reply-to-reply)
CREATE TABLE IF NOT EXISTS public.blog_post_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.blog_posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  parent_id uuid REFERENCES public.blog_post_comments(id) ON DELETE CASCADE,
  content_html text NOT NULL,
  is_deleted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_blog_posts_status_published_at ON public.blog_posts(status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_blog_posts_slug ON public.blog_posts(slug);
CREATE INDEX IF NOT EXISTS idx_challenge_templates_status_active ON public.challenge_templates(status, is_active, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_challenge_template_tasks_template_day ON public.challenge_template_tasks(template_id, day_number);
CREATE INDEX IF NOT EXISTS idx_blog_post_comments_post_created ON public.blog_post_comments(post_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_blog_post_comments_parent ON public.blog_post_comments(parent_id);

-- Updated-at triggers
DROP TRIGGER IF EXISTS update_blog_posts_updated_at ON public.blog_posts;
CREATE TRIGGER update_blog_posts_updated_at
  BEFORE UPDATE ON public.blog_posts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_challenge_templates_updated_at ON public.challenge_templates;
CREATE TRIGGER update_challenge_templates_updated_at
  BEFORE UPDATE ON public.challenge_templates
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_feature_flags_updated_at ON public.feature_flags;
CREATE TRIGGER update_feature_flags_updated_at
  BEFORE UPDATE ON public.feature_flags
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_blog_post_comments_updated_at ON public.blog_post_comments;
CREATE TRIGGER update_blog_post_comments_updated_at
  BEFORE UPDATE ON public.blog_post_comments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Enable RLS
ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenge_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenge_template_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feature_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_post_comments ENABLE ROW LEVEL SECURITY;

-- Public can read published blog posts
DROP POLICY IF EXISTS "Public can read published blog posts" ON public.blog_posts;
CREATE POLICY "Public can read published blog posts"
  ON public.blog_posts
  FOR SELECT
  USING (status = 'published');

-- Admins can read and manage all blog posts
DROP POLICY IF EXISTS "Admins can read all blog posts" ON public.blog_posts;
CREATE POLICY "Admins can read all blog posts"
  ON public.blog_posts
  FOR SELECT
  USING (public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS "Admins can insert blog posts" ON public.blog_posts;
CREATE POLICY "Admins can insert blog posts"
  ON public.blog_posts
  FOR INSERT
  WITH CHECK (public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS "Admins can update blog posts" ON public.blog_posts;
CREATE POLICY "Admins can update blog posts"
  ON public.blog_posts
  FOR UPDATE
  USING (public.is_admin_user(auth.uid()))
  WITH CHECK (public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS "Admins can delete blog posts" ON public.blog_posts;
CREATE POLICY "Admins can delete blog posts"
  ON public.blog_posts
  FOR DELETE
  USING (public.is_admin_user(auth.uid()));

-- Public can read published, active challenge templates
DROP POLICY IF EXISTS "Public can read published active challenge templates" ON public.challenge_templates;
CREATE POLICY "Public can read published active challenge templates"
  ON public.challenge_templates
  FOR SELECT
  USING (status = 'published' AND is_active = true);

DROP POLICY IF EXISTS "Admins can read all challenge templates" ON public.challenge_templates;
CREATE POLICY "Admins can read all challenge templates"
  ON public.challenge_templates
  FOR SELECT
  USING (public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS "Admins can insert challenge templates" ON public.challenge_templates;
CREATE POLICY "Admins can insert challenge templates"
  ON public.challenge_templates
  FOR INSERT
  WITH CHECK (public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS "Admins can update challenge templates" ON public.challenge_templates;
CREATE POLICY "Admins can update challenge templates"
  ON public.challenge_templates
  FOR UPDATE
  USING (public.is_admin_user(auth.uid()))
  WITH CHECK (public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS "Admins can delete challenge templates" ON public.challenge_templates;
CREATE POLICY "Admins can delete challenge templates"
  ON public.challenge_templates
  FOR DELETE
  USING (public.is_admin_user(auth.uid()));

-- Tasks visibility follows parent template visibility
DROP POLICY IF EXISTS "Public can read tasks for published active templates" ON public.challenge_template_tasks;
CREATE POLICY "Public can read tasks for published active templates"
  ON public.challenge_template_tasks
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.challenge_templates ct
      WHERE ct.id = template_id
        AND ct.status = 'published'
        AND ct.is_active = true
    )
  );

DROP POLICY IF EXISTS "Admins can read all challenge template tasks" ON public.challenge_template_tasks;
CREATE POLICY "Admins can read all challenge template tasks"
  ON public.challenge_template_tasks
  FOR SELECT
  USING (public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS "Admins can insert challenge template tasks" ON public.challenge_template_tasks;
CREATE POLICY "Admins can insert challenge template tasks"
  ON public.challenge_template_tasks
  FOR INSERT
  WITH CHECK (public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS "Admins can update challenge template tasks" ON public.challenge_template_tasks;
CREATE POLICY "Admins can update challenge template tasks"
  ON public.challenge_template_tasks
  FOR UPDATE
  USING (public.is_admin_user(auth.uid()))
  WITH CHECK (public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS "Admins can delete challenge template tasks" ON public.challenge_template_tasks;
CREATE POLICY "Admins can delete challenge template tasks"
  ON public.challenge_template_tasks
  FOR DELETE
  USING (public.is_admin_user(auth.uid()));

-- Feature flags can be read by authenticated users and managed by admins
DROP POLICY IF EXISTS "Authenticated users can read feature flags" ON public.feature_flags;
CREATE POLICY "Authenticated users can read feature flags"
  ON public.feature_flags
  FOR SELECT
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Admins can manage feature flags" ON public.feature_flags;
CREATE POLICY "Admins can manage feature flags"
  ON public.feature_flags
  FOR ALL
  USING (public.is_admin_user(auth.uid()))
  WITH CHECK (public.is_admin_user(auth.uid()));

-- Comments: authenticated users can read comments for published posts and create/update/delete own comments
DROP POLICY IF EXISTS "Authenticated users can read comments for published posts" ON public.blog_post_comments;
CREATE POLICY "Authenticated users can read comments for published posts"
  ON public.blog_post_comments
  FOR SELECT
  USING (
    auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.blog_posts bp
      WHERE bp.id = post_id
        AND bp.status = 'published'
    )
  );

DROP POLICY IF EXISTS "Authenticated users can create comments on published posts" ON public.blog_post_comments;
CREATE POLICY "Authenticated users can create comments on published posts"
  ON public.blog_post_comments
  FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1
      FROM public.blog_posts bp
      WHERE bp.id = post_id
        AND bp.status = 'published'
    )
  );

DROP POLICY IF EXISTS "Users can update own comments" ON public.blog_post_comments;
CREATE POLICY "Users can update own comments"
  ON public.blog_post_comments
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own comments" ON public.blog_post_comments;
CREATE POLICY "Users can delete own comments"
  ON public.blog_post_comments
  FOR DELETE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can manage all comments" ON public.blog_post_comments;
CREATE POLICY "Admins can manage all comments"
  ON public.blog_post_comments
  FOR ALL
  USING (public.is_admin_user(auth.uid()))
  WITH CHECK (public.is_admin_user(auth.uid()));