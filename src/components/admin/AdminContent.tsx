import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Plus, UploadCloud, Archive, FileText, Rows3, LayoutGrid, ChevronLeft, ChevronRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useAdminBlogPosts } from '@/hooks/useBlogPosts';
import { RichTextEditor } from '@/components/editor/RichTextEditor';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { stripHtml } from '@/lib/sanitizeHtml';
import { createEmbedHtml } from '@/lib/mediaEmbeds';

export function AdminContent() {
  const { toast } = useToast();
  const { posts, counts, loading, error, accessReady, canManage, createPost, updatePost, publishPost, archivePost, unpublishPost } = useAdminBlogPosts();
  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editExcerpt, setEditExcerpt] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editMediaUrl, setEditMediaUrl] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'draft' | 'published' | 'archived'>('all');
  const [viewMode, setViewMode] = useState<'list' | 'cards'>('list');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  const getErrorMessage = (err: unknown) => {
    if (err && typeof err === 'object' && 'message' in err) {
      const maybeMessage = (err as { message?: unknown }).message;
      if (typeof maybeMessage === 'string') return maybeMessage;
    }
    return 'Try again.';
  };

  const filteredPosts = useMemo(() => {
    const sorted = [...posts].sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
    return sorted.filter((post) => {
      const statusMatch = statusFilter === 'all' ? true : post.status === statusFilter;
      const query = search.trim().toLowerCase();
      const searchMatch =
        !query ||
        post.title.toLowerCase().includes(query) ||
        (post.excerpt ?? '').toLowerCase().includes(query) ||
        stripHtml(post.content).toLowerCase().includes(query);
      return statusMatch && searchMatch;
    });
  }, [posts, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredPosts.length / pageSize));
  const pagedPosts = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredPosts.slice(start, start + pageSize);
  }, [filteredPosts, page, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, pageSize]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;

    try {
      setBusy(true);
      await createPost({ title: title.trim(), excerpt: excerpt.trim(), content: content.trim() || `<p>${title.trim()}</p>` });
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
    setEditMediaUrl('');
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditTitle('');
    setEditExcerpt('');
    setEditContent('');
    setEditMediaUrl('');
  };

  const appendEmbedToCreate = () => {
    if (!mediaUrl.trim()) return;
    const embedHtml = createEmbedHtml(mediaUrl);
    if (!embedHtml) {
      toast({ title: 'Invalid media URL', description: 'Try a valid image, audio, video, YouTube, Spotify, Vimeo, SoundCloud, or Loom URL.', variant: 'destructive' });
      return;
    }
    setContent((prev) => `${prev || ''}${embedHtml}`);
    setMediaUrl('');
  };

  const appendEmbedToEdit = () => {
    if (!editMediaUrl.trim()) return;
    const embedHtml = createEmbedHtml(editMediaUrl);
    if (!embedHtml) {
      toast({ title: 'Invalid media URL', description: 'Try a valid image, audio, video, YouTube, Spotify, Vimeo, SoundCloud, or Loom URL.', variant: 'destructive' });
      return;
    }
    setEditContent((prev) => `${prev || ''}${embedHtml}`);
    setEditMediaUrl('');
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
            <Input placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} disabled={!canManage} />
            <Input placeholder="Excerpt (optional)" value={excerpt} onChange={(e) => setExcerpt(e.target.value)} disabled={!canManage} />
            <div className="flex gap-2">
              <Input
                placeholder="Paste media URL (image/audio/video/YouTube/Spotify/Vimeo/SoundCloud/Loom)"
                value={mediaUrl}
                onChange={(e) => setMediaUrl(e.target.value)}
                disabled={!canManage}
              />
              <Button type="button" variant="outline" onClick={appendEmbedToCreate} disabled={!canManage}>
                Add Media
              </Button>
            </div>
            <RichTextEditor value={content} onChange={setContent} disabled={!canManage} />
            <Button type="submit" disabled={!canManage || busy || !title.trim()}>Save Draft</Button>
            {!accessReady && <p className="text-xs text-muted-foreground">Verifying admin permissions...</p>}
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><FileText className="w-4 h-4" /> Posts</CardTitle>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Input placeholder="Search posts" value={search} onChange={(e) => setSearch(e.target.value)} className="sm:max-w-xs" disabled={!canManage} />
            <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as 'all' | 'draft' | 'published' | 'archived')}>
              <SelectTrigger className="w-[160px]" disabled={!canManage}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="published">Published</SelectItem>
                <SelectItem value="archived">Archived</SelectItem>
              </SelectContent>
            </Select>
            <Select value={String(pageSize)} onValueChange={(value) => setPageSize(Number(value))}>
              <SelectTrigger className="w-[110px]" disabled={!canManage}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="6">6 / page</SelectItem>
                <SelectItem value="8">8 / page</SelectItem>
                <SelectItem value="12">12 / page</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex items-center gap-1 ml-auto">
              <Button type="button" size="icon" variant={viewMode === 'list' ? 'secondary' : 'outline'} onClick={() => setViewMode('list')} disabled={!canManage}>
                <Rows3 className="w-4 h-4" />
              </Button>
              <Button type="button" size="icon" variant={viewMode === 'cards' ? 'secondary' : 'outline'} onClick={() => setViewMode('cards')} disabled={!canManage}>
                <LayoutGrid className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {loading && <p className="text-sm text-muted-foreground">Loading posts...</p>}
          {!loading && error && <p className="text-sm text-destructive">{error}</p>}
          {!loading && !error && filteredPosts.length === 0 && <p className="text-sm text-muted-foreground">No posts match this view.</p>}

          {!loading && !error && pagedPosts.map((post) => (
            <div key={post.id} className={viewMode === 'cards' ? 'border rounded-lg p-4 space-y-3 bg-muted/20' : 'border rounded-lg p-3 flex flex-col gap-3 md:flex-row md:items-center md:justify-between'}>
              {editingId === post.id ? (
                <div className="w-full space-y-2">
                  <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} disabled={!canManage} />
                  <Input value={editExcerpt} onChange={(e) => setEditExcerpt(e.target.value)} disabled={!canManage} />
                  <div className="flex gap-2">
                    <Input
                      placeholder="Paste media URL (image/audio/video/YouTube/Spotify/Vimeo/SoundCloud/Loom)"
                      value={editMediaUrl}
                      onChange={(e) => setEditMediaUrl(e.target.value)}
                      disabled={!canManage}
                    />
                    <Button type="button" variant="outline" onClick={appendEmbedToEdit} disabled={!canManage}>
                      Add Media
                    </Button>
                  </div>
                  <RichTextEditor value={editContent} onChange={setEditContent} disabled={!canManage} />
                  <div className="flex gap-2">
                    <Button size="sm" disabled={!canManage || busy || !editTitle.trim()} onClick={handleSaveEdit}>Save</Button>
                    <Button size="sm" variant="outline" disabled={!canManage || busy} onClick={handleCancelEdit}>Cancel</Button>
                  </div>
                </div>
              ) : (
                <>
                  <div>
                    <p className="font-medium">{post.title}</p>
                    <p className="text-xs text-muted-foreground">/{post.slug}</p>
                    {viewMode === 'cards' && (
                      <p className="text-sm text-muted-foreground mt-2 line-clamp-3">{post.excerpt || stripHtml(post.content).slice(0, 180)}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="outline">{post.status}</Badge>
                    <Button size="sm" variant="outline" disabled={!canManage || busy} onClick={() => handleStartEdit(post.id)}>
                      Edit
                    </Button>
                    {post.status !== 'published' && (
                      <Button size="sm" variant="secondary" disabled={!canManage || busy} onClick={() => handleAction(() => publishPost(post.id), 'Post published')}>
                        <UploadCloud className="w-3.5 h-3.5 mr-1" /> Publish
                      </Button>
                    )}
                    {post.status === 'published' && (
                      <Button size="sm" variant="outline" disabled={!canManage || busy} onClick={() => handleAction(() => unpublishPost(post.id), 'Post moved to draft')}>
                        Unpublish
                      </Button>
                    )}
                    {post.status !== 'archived' && (
                      <Button size="sm" variant="destructive" disabled={!canManage || busy} onClick={() => handleAction(() => archivePost(post.id), 'Post archived')}>
                        <Archive className="w-3.5 h-3.5 mr-1" /> Archive
                      </Button>
                    )}
                  </div>
                </>
              )}
            </div>
          ))}

          {!loading && !error && filteredPosts.length > 0 && (
            <div className="flex items-center justify-between pt-2">
              <p className="text-xs text-muted-foreground">Page {page} of {totalPages} • {filteredPosts.length} total</p>
              <div className="flex items-center gap-1">
                <Button type="button" size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                  <ChevronLeft className="w-4 h-4" /> Prev
                </Button>
                <Button type="button" size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
                  Next <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
