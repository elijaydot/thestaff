import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, Clock3 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { useBlogPostBySlug } from '@/hooks/useBlogPosts';
import { BlogComments } from '@/components/blog/BlogComments';
import { sanitizeHtml, stripHtml } from '@/lib/sanitizeHtml';

function formatDate(dateLike: string | null) {
  if (!dateLike) return 'Unscheduled';
  const date = new Date(dateLike);
  if (Number.isNaN(date.getTime())) return 'Unscheduled';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function BlogPostPage() {
  const { slug } = useParams();
  const { post, loading, error } = useBlogPostBySlug(slug);
  const isHtmlBody = !!post?.content && /<\/?[a-z][\s\S]*>/i.test(post.content);

  if (!loading && !error && !post) {
    return <Navigate to="/blog" replace />;
  }

  return (
    <div className="min-h-full px-4 py-6 md:py-8 max-w-3xl mx-auto space-y-6">
      <div>
        <Link to="/blog">
          <Button variant="ghost" className="-ml-2 gap-2 text-muted-foreground hover:text-foreground">
            <ArrowLeft className="w-4 h-4" />
            Back to Blog
          </Button>
        </Link>
      </div>

      {loading && (
        <Card>
          <CardContent className="p-6 space-y-3">
            <Skeleton className="h-7 w-3/4" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-28 w-full" />
          </CardContent>
        </Card>
      )}

      {!loading && error && (
        <Card className="border-destructive/40">
          <CardContent className="p-4 text-sm text-destructive">
            Unable to load this article: {error}
          </CardContent>
        </Card>
      )}

      {!loading && !error && post && (
        <article className="space-y-4">
          <header className="space-y-2">
            <h1 className="text-2xl md:text-3xl font-display font-bold">{post.title}</h1>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Clock3 className="w-3.5 h-3.5" />
              <span>{formatDate(post.publishedAt)}</span>
            </div>
            {post.excerpt && <p className="text-sm text-muted-foreground">{stripHtml(post.excerpt)}</p>}
          </header>

          <Card>
            <CardContent className="p-5 md:p-6 prose prose-sm md:prose-base max-w-none dark:prose-invert prose-headings:font-display prose-a:text-accent [&_img]:w-full [&_img]:h-auto [&_img]:rounded-md [&_video]:w-full [&_video]:h-auto [&_video]:rounded-md [&_audio]:w-full [&_audio]:my-4 [&_iframe]:w-full [&_iframe]:aspect-video [&_iframe]:rounded-md [&_.media-embed_iframe[src*='spotify.com']]:aspect-[16/5]">
              {isHtmlBody ? (
                <div dangerouslySetInnerHTML={{ __html: sanitizeHtml(post.content) }} />
              ) : (
                <ReactMarkdown>{post.content}</ReactMarkdown>
              )}
            </CardContent>
          </Card>

          <BlogComments postId={post.id} />
        </article>
      )}
    </div>
  );
}
