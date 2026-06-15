import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface BlogComment {
  id: string;
  postId: string;
  userId: string;
  parentId: string | null;
  contentHtml: string;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  authorName: string;
  authorAvatarUrl: string | null;
  replies: BlogComment[];
}

type CommentRow = {
  id: string;
  post_id: string;
  user_id: string;
  parent_id: string | null;
  content_html: string;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
};

type ProfileRow = {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
};

function isCommentRow(value: unknown): value is CommentRow {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.id === 'string' &&
    typeof row.post_id === 'string' &&
    typeof row.user_id === 'string' &&
    (typeof row.parent_id === 'string' || row.parent_id === null) &&
    typeof row.content_html === 'string' &&
    typeof row.is_deleted === 'boolean' &&
    typeof row.created_at === 'string' &&
    typeof row.updated_at === 'string'
  );
}

function mapComment(row: CommentRow, profileMap: Map<string, ProfileRow>): BlogComment {
  const profile = profileMap.get(row.user_id);
  return {
    id: row.id,
    postId: row.post_id,
    userId: row.user_id,
    parentId: row.parent_id,
    contentHtml: row.content_html,
    isDeleted: row.is_deleted,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    authorName: profile?.display_name || 'Anonymous',
    authorAvatarUrl: profile?.avatar_url ?? null,
    replies: [],
  };
}

function buildTree(comments: BlogComment[]): BlogComment[] {
  const map = new Map<string, BlogComment>();
  comments.forEach((comment) => map.set(comment.id, { ...comment, replies: [] }));

  const roots: BlogComment[] = [];
  map.forEach((comment) => {
    if (comment.parentId && map.has(comment.parentId)) {
      map.get(comment.parentId)!.replies.push(comment);
    } else {
      roots.push(comment);
    }
  });

  const sortTree = (nodes: BlogComment[]) => {
    nodes.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    nodes.forEach((node) => sortTree(node.replies));
  };

  sortTree(roots);
  return roots;
}

export function useBlogComments(postId: string | null) {
  const [comments, setComments] = useState<BlogComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadComments = useCallback(async () => {
    if (!postId) {
      setComments([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const { data, error: queryError } = await supabase
      .from('blog_post_comments' as never)
      .select('id, post_id, user_id, parent_id, content_html, is_deleted, created_at, updated_at')
      .eq('post_id', postId)
      .order('created_at', { ascending: true });

    if (queryError) {
      setError(queryError.message);
      setComments([]);
      setLoading(false);
      return;
    }

    const rows = (data ?? []).filter(isCommentRow);
    const userIds = Array.from(new Set(rows.map((row) => row.user_id)));
    let profileMap = new Map<string, ProfileRow>();

    if (userIds.length > 0) {
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('id, display_name, avatar_url')
        .in('id', userIds);

      profileMap = new Map(
        ((profilesData ?? []) as ProfileRow[])
          .filter((row) => typeof row.id === 'string')
          .map((row) => [row.id, row])
      );
    }

    const mapped = rows.map((row) => mapComment(row, profileMap));
    setComments(buildTree(mapped));
    setLoading(false);
  }, [postId]);

  useEffect(() => {
    loadComments();
  }, [loadComments]);

  const addComment = useCallback(async (contentHtml: string, parentId?: string | null) => {
    if (!postId) return;

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      throw new Error('You must be signed in to comment.');
    }

    const { error: insertError } = await supabase
      .from('blog_post_comments' as never)
      .insert({
        post_id: postId,
        user_id: user.id,
        parent_id: parentId ?? null,
        content_html: contentHtml,
      } as never);

    if (insertError) throw insertError;
    await loadComments();
  }, [loadComments, postId]);

  const updateComment = useCallback(async (commentId: string, contentHtml: string) => {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      throw new Error('You must be signed in to edit comments.');
    }

    const { error: updateError } = await supabase
      .from('blog_post_comments' as never)
      .update({
        content_html: contentHtml,
      } as never)
      .eq('id', commentId);

    if (updateError) throw updateError;
    await loadComments();
  }, [loadComments]);

  const setCommentDeleted = useCallback(async (commentId: string, isDeleted: boolean) => {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      throw new Error('You must be signed in to moderate comments.');
    }

    const { error: updateError } = await supabase
      .from('blog_post_comments' as never)
      .update({
        is_deleted: isDeleted,
      } as never)
      .eq('id', commentId);

    if (updateError) throw updateError;
    await loadComments();
  }, [loadComments]);

  const totalCount = useMemo(() => {
    const walk = (nodes: BlogComment[]): number => nodes.reduce((acc, node) => acc + 1 + walk(node.replies), 0);
    return walk(comments);
  }, [comments]);

  return {
    comments,
    loading,
    error,
    totalCount,
    reload: loadComments,
    addComment,
    updateComment,
    setCommentDeleted,
  };
}
