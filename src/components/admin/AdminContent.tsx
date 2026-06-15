import { FormEvent, useMemo, useState } from 'react';
import { Plus, UploadCloud, Archive, FileText } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useAdminBlogPosts } from '@/hooks/useBlogPosts';

export function AdminContent() {
  const { toast } = useToast();
  const { posts, counts, loading, error, createPost, updatePost, publishPost, archivePost, unpublishPost } = useAdminBlogPosts();
  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editExcerpt, setEditExcerpt] = useState('');
  const [editContent, setEditContent] = useState('');

  const getErrorMessage = (err: unknown) => {
    if (err && typeof err === 'object' && 'message' in err) {
      const maybeMessage = (err as { message?: unknown }).message;
      if (typeof maybeMessage === 'string') return maybeMessage;
    }
    return 'Try again.';
  };

  const sortedPosts = useMemo(() => {
    return [...posts].sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
  }, [posts]);

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;

    try {
      setBusy(true);
      await createPost({ title: title.trim(), excerpt: excerpt.trim(), content: content.trim() || title.trim() });
      setTitle('');
      setExcerpt('');
      setContent('');
      toast({ title: 'Draft created', description: 'Your new post is now in draft status.' });
    } catch (err: unknown) {
      toast({ title: 'Unable to create post', description: getErrorMessage(err), variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  const handleAction = async (action: () => Promise<void>, successTitle: string) => {
    try {
      setBusy(true);
      await action();
      toast({ title: successTitle });
    } catch (err: unknown) {
      toast({ title: 'Action failed', description: getErrorMessage(err), variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  const handleStartEdit = (postId: string) => {
    const post = posts.find((p) => p.id === postId);
    if (!post) return;
    setEditingId(post.id);
    setEditTitle(post.title);
    setEditExcerpt(post.excerpt ?? '');
    setEditContent(post.content);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditTitle('');
    setEditExcerpt('');
    setEditContent('');
  };

  const handleSaveEdit = async () => {
    if (!editingId || !editTitle.trim()) return;
    await handleAction(async () => {
      await updatePost(editingId, {
        title: editTitle.trim(),
        excerpt: editExcerpt.trim(),
        content: editContent,
      });
      handleCancelEdit();
    }, 'Post updated');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Total</p><p className="text-2xl font-bold">{counts.total}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Draft</p><p className="text-2xl font-bold">{counts.draft}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Published</p><p className="text-2xl font-bold">{counts.published}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Archived</p><p className="text-2xl font-bold">{counts.archived}</p></CardContent></Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Plus className="w-4 h-4" /> Create New Post</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="space-y-3">
            <Input placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
            <Input placeholder="Excerpt (optional)" value={excerpt} onChange={(e) => setExcerpt(e.target.value)} />
            <Textarea placeholder="Markdown body" value={content} onChange={(e) => setContent(e.target.value)} rows={7} />
            <Button type="submit" disabled={busy || !title.trim()}>Save Draft</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><FileText className="w-4 h-4" /> Posts</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {loading && <p className="text-sm text-muted-foreground">Loading posts...</p>}
          {!loading && error && <p className="text-sm text-destructive">{error}</p>}
          {!loading && !error && sortedPosts.length === 0 && <p className="text-sm text-muted-foreground">No posts yet.</p>}

          {!loading && !error && sortedPosts.map((post) => (
            <div key={post.id} className="border rounded-lg p-3 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              {editingId === post.id ? (
                <div className="w-full space-y-2">
                  <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
                  <Input value={editExcerpt} onChange={(e) => setEditExcerpt(e.target.value)} />
                  <Textarea rows={6} value={editContent} onChange={(e) => setEditContent(e.target.value)} />
                  <div className="flex gap-2">
                    <Button size="sm" disabled={busy || !editTitle.trim()} onClick={handleSaveEdit}>Save</Button>
                    <Button size="sm" variant="outline" disabled={busy} onClick={handleCancelEdit}>Cancel</Button>
                  </div>
                </div>
              ) : (
                <>
                  <div>
                    <p className="font-medium">{post.title}</p>
                    <p className="text-xs text-muted-foreground">/{post.slug}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="outline">{post.status}</Badge>
                    <Button size="sm" variant="outline" disabled={busy} onClick={() => handleStartEdit(post.id)}>
                      Edit
                    </Button>
                    {post.status !== 'published' && (
                      <Button size="sm" variant="secondary" disabled={busy} onClick={() => handleAction(() => publishPost(post.id), 'Post published')}>
                        <UploadCloud className="w-3.5 h-3.5 mr-1" /> Publish
                      </Button>
                    )}
                    {post.status === 'published' && (
                      <Button size="sm" variant="outline" disabled={busy} onClick={() => handleAction(() => unpublishPost(post.id), 'Post moved to draft')}>
                        Unpublish
                      </Button>
                    )}
                    {post.status !== 'archived' && (
                      <Button size="sm" variant="destructive" disabled={busy} onClick={() => handleAction(() => archivePost(post.id), 'Post archived')}>
                        <Archive className="w-3.5 h-3.5 mr-1" /> Archive
                      </Button>
                    )}
                  </div>
                </>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
