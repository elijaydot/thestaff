import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import type { TablesUpdate } from '@/integrations/supabase/types';

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  content: string;
  coverImageUrl: string | null;
  status: 'draft' | 'published' | 'archived';
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

type BlogPostRow = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  content: string;
  cover_image_url: string | null;
  status: 'draft' | 'published' | 'archived';
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

function isBlogPostRow(value: unknown): value is BlogPostRow {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.id === 'string' &&
    typeof row.slug === 'string' &&
    typeof row.title === 'string' &&
    typeof row.content === 'string' &&
    typeof row.status === 'string' &&
    typeof row.created_at === 'string' &&
    typeof row.updated_at === 'string'
  );
}

function mapBlogPost(row: BlogPostRow): BlogPost {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt ?? null,
    content: row.content ?? '',
    coverImageUrl: row.cover_image_url ?? null,
    status: row.status,
    publishedAt: row.published_at ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function useBlogPosts() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    const { data, error: queryError } = await supabase
      .from('blog_posts')
      .select('id, slug, title, excerpt, content, cover_image_url, status, published_at, created_at, updated_at')
      .eq('status', 'published')
      .order('published_at', { ascending: false, nullsFirst: false });

    if (queryError) {
      setError(queryError.message);
      setPosts([]);
      setLoading(false);
      return;
    }

    setPosts((data ?? []).filter(isBlogPostRow).map(mapBlogPost));
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { posts, loading, error, reload: load };
}

export function useBlogPostBySlug(slug: string | undefined) {
  const [post, setPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const run = async () => {
      if (!slug) {
        setPost(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      const { data, error: queryError } = await supabase
        .from('blog_posts')
        .select('id, slug, title, excerpt, content, cover_image_url, status, published_at, created_at, updated_at')
        .eq('slug', slug)
        .eq('status', 'published')
        .maybeSingle();

      if (queryError) {
        setError(queryError.message);
        setPost(null);
        setLoading(false);
        return;
      }

      setPost(data && isBlogPostRow(data) ? mapBlogPost(data) : null);
      setLoading(false);
    };

    run();
  }, [slug]);

  return { post, loading, error };
}

export function useAdminBlogPosts() {
  const { user } = useAuth();
  const { isAdmin, loading: adminLoading } = useAdminAuth();
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const assertAdmin = useCallback(() => {
    if (!user) throw new Error('You must be signed in as an admin to manage posts.');
    if (!isAdmin) throw new Error('Only admins can create or manage blog posts.');
  }, [isAdmin, user]);

  const load = useCallback(async () => {
    if (adminLoading) return;
    if (!user || !isAdmin) {
      setPosts([]);
      setError('Admin access required.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const { data, error: queryError } = await supabase
      .from('blog_posts')
      .select('id, slug, title, excerpt, content, cover_image_url, status, published_at, created_at, updated_at')
      .order('updated_at', { ascending: false });

    if (queryError) {
      setError(queryError.message);
      setPosts([]);
      setLoading(false);
      return;
    }

    setPosts((data ?? []).filter(isBlogPostRow).map(mapBlogPost));
    setLoading(false);
  }, [adminLoading, isAdmin, user]);

  useEffect(() => {
    load();
  }, [load]);

  const createPost = useCallback(async (input: { title: string; excerpt?: string; content: string; slug?: string }) => {
    assertAdmin();

    const slug = (input.slug?.trim() || toSlug(input.title));
    const payload = {
      title: input.title.trim(),
      slug,
      excerpt: input.excerpt?.trim() || null,
      content: input.content,
      status: 'draft',
      created_by: user?.id ?? null,
      updated_by: user?.id ?? null,
    };

    const { error: createError } = await supabase.from('blog_posts').insert(payload);
    if (createError) throw createError;
    await load();
  }, [assertAdmin, load, user?.id]);

  const updatePost = useCallback(async (id: string, updates: Partial<Pick<BlogPost, 'title' | 'slug' | 'excerpt' | 'content'>>) => {
    assertAdmin();

    const payload: TablesUpdate<'blog_posts'> = {
      updated_by: user?.id ?? null,
    };

    if (updates.title !== undefined) payload.title = updates.title;
    if (updates.slug !== undefined) payload.slug = toSlug(updates.slug);
    if (updates.excerpt !== undefined) payload.excerpt = updates.excerpt;
    if (updates.content !== undefined) payload.content = updates.content;

    const { error: updateError } = await supabase.from('blog_posts').update(payload).eq('id', id);
    if (updateError) throw updateError;
    await load();
  }, [assertAdmin, load, user?.id]);

  const setStatus = useCallback(async (id: string, status: BlogPost['status']) => {
    assertAdmin();

    const payload: TablesUpdate<'blog_posts'> = {
      status,
      updated_by: user?.id ?? null,
    };

    if (status === 'published') {
      payload.published_at = new Date().toISOString();
    }

    const { error: updateError } = await supabase.from('blog_posts').update(payload).eq('id', id);
    if (updateError) throw updateError;
    await load();
  }, [assertAdmin, load, user?.id]);

  const counts = useMemo(() => {
    return {
      total: posts.length,
      draft: posts.filter((p) => p.status === 'draft').length,
      published: posts.filter((p) => p.status === 'published').length,
      archived: posts.filter((p) => p.status === 'archived').length,
    };
  }, [posts]);

  return {
    posts,
    counts,
    loading,
    error,
    accessReady: !adminLoading,
    canManage: !!user && isAdmin && !adminLoading,
    reload: load,
    createPost,
    updatePost,
    publishPost: (id: string) => setStatus(id, 'published'),
    archivePost: (id: string) => setStatus(id, 'archived'),
    unpublishPost: (id: string) => setStatus(id, 'draft'),
  };
}
