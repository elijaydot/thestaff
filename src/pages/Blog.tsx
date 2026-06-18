import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Newspaper, Clock3, Search, Calendar as CalendarIcon, List, Scroll, ChevronLeft, ChevronRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useBlogPosts } from '@/hooks/useBlogPosts';
import { stripHtml } from '@/lib/sanitizeHtml';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';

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
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useState<'list' | 'calendar' | 'legacy'>('list');
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<Date | undefined>(undefined);

  const ITEMS_PER_PAGE = 8;
  const viewModeLabel = viewMode === 'list' ? 'List' : viewMode === 'calendar' ? 'Calendar' : 'Legacy';

  const filteredPosts = useMemo(() => {
    if (!searchQuery.trim()) return posts;

    const terms = searchQuery
      .toLowerCase()
      .split(/\s+/)
      .map((term) => term.trim())
      .filter(Boolean);

    if (terms.length === 0) return posts;

    return posts.filter((post) => {
      const haystack = `${post.title} ${post.excerpt ?? ''} ${stripHtml(post.content)}`.toLowerCase();
      return terms.every((term) => haystack.includes(term));
    });
  }, [posts, searchQuery]);

  const sortedPosts = useMemo(() => {
    const copy = [...filteredPosts];
    if (viewMode === 'legacy') {
      return copy.sort((a, b) => {
        const aTime = new Date(a.publishedAt ?? a.createdAt).getTime();
        const bTime = new Date(b.publishedAt ?? b.createdAt).getTime();
        return aTime - bTime;
      });
    }

    return copy.sort((a, b) => {
      const aTime = new Date(a.publishedAt ?? a.createdAt).getTime();
      const bTime = new Date(b.publishedAt ?? b.createdAt).getTime();
      return bTime - aTime;
    });
  }, [filteredPosts, viewMode]);

  const totalPages = Math.max(1, Math.ceil(sortedPosts.length / ITEMS_PER_PAGE));
  const paginatedPosts = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return sortedPosts.slice(start, start + ITEMS_PER_PAGE);
  }, [sortedPosts, currentPage]);

  const postsByDate = useMemo(() => {
    const grouped: Record<string, typeof posts> = {};
    posts.forEach((post) => {
      const date = new Date(post.publishedAt ?? post.createdAt);
      if (Number.isNaN(date.getTime())) return;
      const key = date.toISOString().slice(0, 10);
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(post);
    });
    return grouped;
  }, [posts]);

  const calendarDateKey = selectedCalendarDate ? selectedCalendarDate.toISOString().slice(0, 10) : null;
  const calendarDayPosts = calendarDateKey ? (postsByDate[calendarDateKey] ?? []) : [];

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, viewMode]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  return (
    <div className="min-h-full px-4 py-6 md:py-8 max-w-4xl mx-auto space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl md:text-3xl font-display font-bold flex items-center gap-2">
          <Newspaper className="w-6 h-6 text-accent" />
          The Staff <span className="gold-text">Blog</span>
        </h1>
        <p className="text-sm text-muted-foreground">Fresh articles, encouragement, and practical gratitude guidance.</p>
      </header>

      {!loading && !error && (
        <div className="space-y-4">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search blog posts..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                className="pl-10"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground px-2 py-1 rounded-md border border-border/60 bg-muted/30 whitespace-nowrap">
                View: {viewModeLabel}
              </span>
              <Button
                variant="outline"
                size="icon"
                onClick={() => {
                  if (viewMode === 'list') setViewMode('calendar');
                  else if (viewMode === 'calendar') setViewMode('legacy');
                  else setViewMode('list');
                }}
                title={viewMode === 'list' ? 'Switch to Calendar' : viewMode === 'calendar' ? 'Switch to Legacy View' : 'Switch to List'}
              >
                {viewMode === 'list' ? <CalendarIcon className="w-4 h-4" /> : viewMode === 'calendar' ? <Scroll className="w-4 h-4" /> : <List className="w-4 h-4" />}
              </Button>
            </div>
          </div>

          <p className="text-sm text-muted-foreground">
            {sortedPosts.length} post{sortedPosts.length === 1 ? '' : 's'} found
          </p>
        </div>
      )}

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

      {!loading && !error && posts.length > 0 && sortedPosts.length === 0 && (
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">
            No posts match your search.
          </CardContent>
        </Card>
      )}

      {!loading && !error && sortedPosts.length > 0 && viewMode === 'list' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4">
            {paginatedPosts.map((post) => (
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

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-4 pt-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                disabled={currentPage === 1}
                className="rounded-full hover:bg-accent/10 disabled:opacity-30"
              >
                <ChevronLeft className="w-5 h-5" />
              </Button>

              <span className="text-sm font-medium text-muted-foreground">
                Page <span className="text-foreground">{currentPage}</span> of {totalPages}
              </span>

              <Button
                variant="ghost"
                size="icon"
                onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                disabled={currentPage === totalPages}
                className="rounded-full hover:bg-accent/10 disabled:opacity-30"
              >
                <ChevronRight className="w-5 h-5" />
              </Button>
            </div>
          )}
        </div>
      )}

      {!loading && !error && sortedPosts.length > 0 && viewMode === 'legacy' && (
        <div className="space-y-6 py-2">
          <div className="relative max-w-2xl mx-auto space-y-6">
            <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-border" />

            {paginatedPosts.map((post) => (
              <div key={post.id} className="relative pl-10">
                <div className="absolute left-[13px] top-1.5 w-2.5 h-2.5 rounded-full bg-accent border-2 border-background" />

                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <span className="font-display font-bold text-lg text-foreground/80">
                      {formatDate(post.publishedAt)}
                    </span>
                  </div>

                  <Link to={`/blog/${post.slug}`}>
                    <h3 className="text-lg font-semibold hover:text-accent transition-colors">{post.title}</h3>
                  </Link>

                  <p className="text-foreground/90 leading-relaxed">{getPreviewText(post.excerpt, post.content)}</p>
                </div>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-4 pt-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                disabled={currentPage === 1}
                className="rounded-full hover:bg-accent/10 disabled:opacity-30"
              >
                <ChevronLeft className="w-5 h-5" />
              </Button>

              <span className="text-sm font-medium text-muted-foreground">
                Page <span className="text-foreground">{currentPage}</span> of {totalPages}
              </span>

              <Button
                variant="ghost"
                size="icon"
                onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                disabled={currentPage === totalPages}
                className="rounded-full hover:bg-accent/10 disabled:opacity-30"
              >
                <ChevronRight className="w-5 h-5" />
              </Button>
            </div>
          )}
        </div>
      )}

      {!loading && !error && sortedPosts.length > 0 && viewMode === 'calendar' && (
        <div className="space-y-4">
          <div className="parchment-bg rounded-xl p-4 border border-border/30">
            <Calendar
              mode="single"
              selected={selectedCalendarDate}
              onSelect={setSelectedCalendarDate}
              className="w-full"
              modifiers={{
                hasPost: (date) => {
                  const key = date.toISOString().slice(0, 10);
                  return Boolean(postsByDate[key]?.length);
                },
              }}
              modifiersClassNames={{
                hasPost: 'bg-accent/20 font-bold',
              }}
            />
          </div>

          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              {selectedCalendarDate
                ? `${calendarDayPosts.length} post${calendarDayPosts.length === 1 ? '' : 's'} on ${selectedCalendarDate.toLocaleDateString()}`
                : 'Select a date to view posts.'}
            </p>

            {selectedCalendarDate && calendarDayPosts.length === 0 && (
              <Card>
                <CardContent className="p-4 text-sm text-muted-foreground">
                  No posts published on this date.
                </CardContent>
              </Card>
            )}

            {calendarDayPosts.map((post) => (
              <Link key={post.id} to={`/blog/${post.slug}`}>
                <Card className={cn('hover:border-accent/40 hover:shadow-md transition-all')}>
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
        </div>
      )}
    </div>
  );
}
