import { FormEvent, useMemo, useState } from 'react';
import { MessageSquare, Reply, Send, Pencil, Trash2, RotateCcw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { RichTextEditor } from '@/components/editor/RichTextEditor';
import { useBlogComments, type BlogComment } from '@/hooks/useBlogComments';
import { stripHtml } from '@/lib/sanitizeHtml';
import { useAuth } from '@/contexts/AuthContext';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useToast } from '@/hooks/use-toast';

interface BlogCommentsProps {
  postId: string;
}

function CommentNode({
  comment,
  currentUserId,
  isAdmin,
  onReply,
  onEdit,
  onSoftDelete,
  onRestore,
}: {
  comment: BlogComment;
  currentUserId: string | null;
  isAdmin: boolean;
  onReply: (parentId: string, contentHtml: string) => Promise<void>;
  onEdit: (commentId: string, contentHtml: string) => Promise<void>;
  onSoftDelete: (commentId: string) => Promise<void>;
  onRestore: (commentId: string) => Promise<void>;
}) {
  const [showReplyEditor, setShowReplyEditor] = useState(false);
  const [replyContent, setReplyContent] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState(comment.contentHtml);
  const [savingEdit, setSavingEdit] = useState(false);

  const canModerate = !!currentUserId && (currentUserId === comment.userId || isAdmin);

  const handleReply = async (event: FormEvent) => {
    event.preventDefault();
    if (!stripHtml(replyContent)) return;

    try {
      setSendingReply(true);
      await onReply(comment.id, replyContent);
      setReplyContent('');
      setShowReplyEditor(false);
    } finally {
      setSendingReply(false);
    }
  };

  const handleEdit = async (event: FormEvent) => {
    event.preventDefault();
    if (!stripHtml(editContent)) return;

    try {
      setSavingEdit(true);
      await onEdit(comment.id, editContent);
      setEditing(false);
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-3">
        <Avatar className="w-8 h-8 mt-1">
          <AvatarImage src={comment.authorAvatarUrl ?? undefined} />
          <AvatarFallback>{comment.authorName[0]?.toUpperCase() || '?'}</AvatarFallback>
        </Avatar>
        <div className="flex-1 rounded-lg border p-3 bg-card/60">
          <div className="flex items-center justify-between gap-2 mb-2">
            <p className="text-sm font-medium">{comment.authorName}</p>
            <p className="text-xs text-muted-foreground">{new Date(comment.createdAt).toLocaleString()}</p>
          </div>
          {editing ? (
            <form onSubmit={handleEdit} className="space-y-2">
              <RichTextEditor value={editContent} onChange={setEditContent} minHeight={120} />
              <div className="flex gap-2">
                <Button size="sm" type="submit" disabled={savingEdit || !stripHtml(editContent)}>Save</Button>
                <Button
                  size="sm"
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setEditing(false);
                    setEditContent(comment.contentHtml);
                  }}
                >
                  Cancel
                </Button>
              </div>
            </form>
          ) : (
            <>
              <div
                className="prose prose-sm max-w-none dark:prose-invert"
                dangerouslySetInnerHTML={{ __html: comment.isDeleted ? '<em>Comment deleted. You can restore this comment if needed.</em>' : comment.contentHtml }}
              />

              <div className="mt-2 flex flex-wrap gap-1">
                {!comment.isDeleted && (
                  <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => setShowReplyEditor((v) => !v)}>
                    <Reply className="w-3.5 h-3.5 mr-1" /> Reply
                  </Button>
                )}

                {canModerate && !comment.isDeleted && (
                  <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => setEditing(true)}>
                    <Pencil className="w-3.5 h-3.5 mr-1" /> Edit
                  </Button>
                )}

                {canModerate && !comment.isDeleted && (
                  <Button variant="ghost" size="sm" className="h-7 px-2 text-xs text-destructive" onClick={() => onSoftDelete(comment.id)}>
                    <Trash2 className="w-3.5 h-3.5 mr-1" /> Delete
                  </Button>
                )}

                {canModerate && comment.isDeleted && (
                  <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => onRestore(comment.id)}>
                    <RotateCcw className="w-3.5 h-3.5 mr-1" /> Restore
                  </Button>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {showReplyEditor && (
        <form onSubmit={handleReply} className="ml-11 space-y-2">
          <RichTextEditor value={replyContent} onChange={setReplyContent} minHeight={120} />
          <div className="flex gap-2">
            <Button size="sm" type="submit" disabled={sendingReply || !stripHtml(replyContent)}>
              <Send className="w-3.5 h-3.5 mr-1" /> Reply
            </Button>
            <Button size="sm" variant="outline" type="button" onClick={() => setShowReplyEditor(false)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      {comment.replies.length > 0 && (
        <div className="ml-8 border-l pl-4 space-y-3">
          {comment.replies.map((reply) => (
            <CommentNode
              key={reply.id}
              comment={reply}
              currentUserId={currentUserId}
              isAdmin={isAdmin}
              onReply={onReply}
              onEdit={onEdit}
              onSoftDelete={onSoftDelete}
              onRestore={onRestore}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function BlogComments({ postId }: BlogCommentsProps) {
  const { comments, loading, error, totalCount, addComment, updateComment, setCommentDeleted } = useBlogComments(postId);
  const { user } = useAuth();
  const { isAdmin } = useAdminAuth();
  const { toast } = useToast();
  const [content, setContent] = useState('');
  const [sending, setSending] = useState(false);
  const commentCountLabel = useMemo(() => `${totalCount} comment${totalCount === 1 ? '' : 's'}`, [totalCount]);

  const handleComment = async (event: FormEvent) => {
    event.preventDefault();
    if (!stripHtml(content)) return;

    try {
      setSending(true);
      await addComment(content, null);
      setContent('');
    } finally {
      setSending(false);
    }
  };

  const handleReply = async (parentId: string, contentHtml: string) => {
    await addComment(contentHtml, parentId);
  };

  const handleEdit = async (commentId: string, contentHtml: string) => {
    try {
      await updateComment(commentId, contentHtml);
      toast({ title: 'Comment updated' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to update comment.';
      toast({ title: 'Update failed', description: message, variant: 'destructive' });
    }
  };

  const handleSoftDelete = async (commentId: string) => {
    try {
      await setCommentDeleted(commentId, true);
      toast({ title: 'Comment deleted', description: 'This comment is hidden and can be restored.' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to delete comment.';
      toast({ title: 'Delete failed', description: message, variant: 'destructive' });
    }
  };

  const handleRestore = async (commentId: string) => {
    try {
      await setCommentDeleted(commentId, false);
      toast({ title: 'Comment restored' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to restore comment.';
      toast({ title: 'Restore failed', description: message, variant: 'destructive' });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-accent" />
          Discussion ({commentCountLabel})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleComment} className="space-y-2">
          <RichTextEditor value={content} onChange={setContent} minHeight={140} />
          <Button type="submit" disabled={!user || sending || !stripHtml(content)}>
            <Send className="w-4 h-4 mr-2" /> Post Comment
          </Button>
          {!user && <p className="text-xs text-muted-foreground">Sign in to join the discussion.</p>}
        </form>

        {loading && <p className="text-sm text-muted-foreground">Loading comments...</p>}
        {!loading && error && <p className="text-sm text-destructive">{error}</p>}
        {!loading && !error && comments.length === 0 && (
          <p className="text-sm text-muted-foreground">Be the first to comment on this post.</p>
        )}

        {!loading && !error && comments.length > 0 && (
          <div className="space-y-4">
            {comments.map((comment) => (
              <CommentNode
                key={comment.id}
                comment={comment}
                currentUserId={user?.id ?? null}
                isAdmin={isAdmin}
                onReply={handleReply}
                onEdit={handleEdit}
                onSoftDelete={handleSoftDelete}
                onRestore={handleRestore}
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
