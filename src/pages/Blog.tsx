import { Link } from 'react-router-dom';
import { Newspaper, Clock3 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useBlogPosts } from '@/hooks/useBlogPosts';
import { stripHtml } from '@/lib/sanitizeHtml';

function formatDate(dateLike: string | null) {
  if (!dateLike) return 'Unscheduled';
  const date = new Date(dateLike);
  if (Number.isNaN(date.getTime())) return 'Unscheduled';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function getPreviewText(excerpt: string | null, content: string): string {
  const source = (excerpt && excerpt.trim()) ? excerpt : content;
  const plain = stripHtml(source);
  return plain || 'Open this post to read more.';
}

export default function BlogPage() {
  const { posts, loading, error } = useBlogPosts();

  return (
    <div className="min-h-full px-4 py-6 md:py-8 max-w-4xl mx-auto space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl md:text-3xl font-display font-bold flex items-center gap-2">
          <Newspaper className="w-6 h-6 text-accent" />
          The Staff <span className="gold-text">Blog</span>
        </h1>
        <p className="text-sm text-muted-foreground">Fresh articles, encouragement, and practical gratitude guidance.</p>
      </header>

      {loading && (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}><CardContent className="p-4"><Skeleton className="h-20 w-full" /></CardContent></Card>
          ))}
        </div>
      )}

      {!loading && error && (
        <Card className="border-destructive/40">
          <CardContent className="p-4 text-sm text-destructive">
            Unable to load blog posts right now: {error}
          </CardContent>
        </Card>
      )}

      {!loading && !error && posts.length === 0 && (
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">
            No published articles yet. Check back soon.
          </CardContent>
        </Card>
      )}

      {!loading && !error && posts.length > 0 && (
        <div className="grid grid-cols-1 gap-4">
          {posts.map((post) => (
            <Link key={post.id} to={`/blog/${post.slug}`}>
              <Card className="hover:border-accent/40 hover:shadow-md transition-all">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">{post.title}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <p className="text-sm text-muted-foreground line-clamp-2">{getPreviewText(post.excerpt, post.content)}</p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Clock3 className="w-3.5 h-3.5" />
                    <span>{formatDate(post.publishedAt)}</span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
