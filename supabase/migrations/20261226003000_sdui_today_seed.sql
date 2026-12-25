-- Ensure SDUI screen layouts table exists with strict App Store / RLS policies
CREATE TABLE IF NOT EXISTS public.sdui_screen_layouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  screen_key text NOT NULL,
  platform text NOT NULL DEFAULT 'all' CHECK (platform IN ('all', 'web', 'ios', 'android')),
  layout_version integer NOT NULL DEFAULT 1,
  blocks jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_published boolean NOT NULL DEFAULT false,
  scheduled_start timestamptz NULL,
  scheduled_end timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (screen_key, platform, layout_version)
);

CREATE INDEX IF NOT EXISTS idx_sdui_screen_layouts_lookup
  ON public.sdui_screen_layouts (screen_key, platform, is_published, layout_version DESC);

ALTER TABLE public.sdui_screen_layouts ENABLE ROW LEVEL SECURITY;

-- Clients may only read published layouts within their active schedule window
DROP POLICY IF EXISTS "Public read published SDUI layouts" ON public.sdui_screen_layouts;
CREATE POLICY "Public read published SDUI layouts"
  ON public.sdui_screen_layouts
  FOR SELECT
  TO anon, authenticated
  USING (
    is_published = true
    AND (scheduled_start IS NULL OR scheduled_start <= now())
    AND (scheduled_end IS NULL OR scheduled_end >= now())
  );

-- Only admins may insert, update, or delete SDUI layouts
DROP POLICY IF EXISTS "Admins manage SDUI layouts" ON public.sdui_screen_layouts;
CREATE POLICY "Admins manage SDUI layouts"
  ON public.sdui_screen_layouts
  FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Seed: Desktop Web Right Rail (today_right_rail)
INSERT INTO public.sdui_screen_layouts (screen_key, platform, layout_version, is_published, blocks)
VALUES (
  'today_right_rail',
  'web',
  1,
  true,
  '[
    {
      "id": "today-verse-hero-desktop",
      "component": "DAILY_VERSE_HERO",
      "minAppVersion": "1.0.0",
      "props": {
        "eyebrow": "Verse of the Day",
        "variant": "gold",
        "showReflectButton": true,
        "showReadChapterButton": true,
        "readChapterRoute": "/bible"
      }
    },
    {
      "id": "today-guided-reflection-desktop",
      "component": "GUIDED_REFLECTION_PROMPT",
      "minAppVersion": "1.0.0",
      "props": {
        "eyebrow": "Guided Reflection",
        "defaultCategory": "daily",
        "allowedCategories": ["daily", "weekly", "deep", "scripture"],
        "ctaLabel": "Use This Prompt"
      }
    },
    {
      "id": "today-sanctuary-spotlight-desktop",
      "component": "SANCTUARY_SPOTLIGHT_BANNER",
      "minAppVersion": "1.0.0",
      "props": {
        "eyebrow": "Sanctuary Spotlight",
        "title": "Build a Rhythm of Thanksgiving",
        "description": "Join a guided challenge room and carve daily remembrances alongside your community.",
        "ctaLabel": "Explore Challenges",
        "tone": "sage",
        "icon": "flame",
        "badgeLabel": "Community",
        "action": {
          "type": "NAVIGATE",
          "route": "/challenges"
        }
      }
    }
  ]'::jsonb
)
ON CONFLICT (screen_key, platform, layout_version)
DO UPDATE SET
  blocks = EXCLUDED.blocks,
  is_published = EXCLUDED.is_published,
  updated_at = now();

-- Seed: Mobile Native Top Slot (today_mobile_top)
INSERT INTO public.sdui_screen_layouts (screen_key, platform, layout_version, is_published, blocks)
VALUES (
  'today_mobile_top',
  'all',
  1,
  true,
  '[
    {
      "id": "today-verse-hero-mobile",
      "component": "DAILY_VERSE_HERO",
      "minAppVersion": "1.0.0",
      "props": {
        "eyebrow": "Verse of the Day",
        "variant": "parchment",
        "showReflectButton": true,
        "showReadChapterButton": true,
        "readChapterRoute": "/bible"
      }
    }
  ]'::jsonb
)
ON CONFLICT (screen_key, platform, layout_version)
DO UPDATE SET
  blocks = EXCLUDED.blocks,
  is_published = EXCLUDED.is_published,
  updated_at = now();

-- Seed: Mobile Native Bottom Slot (today_mobile_bottom)
INSERT INTO public.sdui_screen_layouts (screen_key, platform, layout_version, is_published, blocks)
VALUES (
  'today_mobile_bottom',
  'all',
  1,
  true,
  '[
    {
      "id": "today-guided-reflection-mobile",
      "component": "GUIDED_REFLECTION_PROMPT",
      "minAppVersion": "1.0.0",
      "props": {
        "eyebrow": "Guided Reflection",
        "defaultCategory": "daily",
        "allowedCategories": ["daily", "weekly", "deep", "scripture"],
        "ctaLabel": "Use This Prompt"
      }
    },
    {
      "id": "today-sanctuary-spotlight-mobile",
      "component": "SANCTUARY_SPOTLIGHT_BANNER",
      "minAppVersion": "1.0.0",
      "props": {
        "eyebrow": "Answered Prayers",
        "title": "Revisit God''s Faithfulness",
        "description": "Pause to look back at the prayers you lifted up and celebrate every answered moment.",
        "ctaLabel": "Open Prayer Wall",
        "tone": "wood",
        "icon": "heart",
        "badgeLabel": "Sanctuary",
        "action": {
          "type": "NAVIGATE",
          "route": "/prayers"
        }
      }
    }
  ]'::jsonb
)
ON CONFLICT (screen_key, platform, layout_version)
DO UPDATE SET
  blocks = EXCLUDED.blocks,
  is_published = EXCLUDED.is_published,
  updated_at = now();
