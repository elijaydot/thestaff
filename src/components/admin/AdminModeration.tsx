import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Shield, Trash2, Rows3, LayoutGrid, ChevronLeft, ChevronRight } from 'lucide-react';
import { format } from 'date-fns';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface RecentEntry {
  id: string;
  content: string;
  date: string;
  user_id: string;
  created_at: string;
}

interface RecentLetter {
  id: string;
  subject: string | null;
  content: string;
  recipient_name: string;
  created_at: string;
  user_id: string;
}

export function AdminModeration() {
  const [entries, setEntries] = useState<RecentEntry[]>([]);
  const [letters, setLetters] = useState<RecentLetter[]>([]);
  const [entriesCount, setEntriesCount] = useState(0);
  const [lettersCount, setLettersCount] = useState(0);
  const [entriesPage, setEntriesPage] = useState(1);
  const [lettersPage, setLettersPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [entriesView, setEntriesView] = useState<'list' | 'cards'>('cards');
  const [lettersView, setLettersView] = useState<'list' | 'cards'>('cards');
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const fetchContent = async () => {
      setLoading(true);
      const entriesFrom = (entriesPage - 1) * pageSize;
      const entriesTo = entriesFrom + pageSize - 1;
      const lettersFrom = (lettersPage - 1) * pageSize;
      const lettersTo = lettersFrom + pageSize - 1;

      const [entriesRes, lettersRes] = await Promise.all([
        supabase
          .from('gratitude_entries')
          .select('id, content, date, user_id, created_at', { count: 'exact' })
          .order('created_at', { ascending: false })
          .range(entriesFrom, entriesTo),
        supabase
          .from('gratitude_letters')
          .select('id, subject, content, recipient_name, created_at, user_id', { count: 'exact' })
          .order('created_at', { ascending: false })
          .range(lettersFrom, lettersTo),
      ]);

      if (entriesRes.data) {
        setEntries(entriesRes.data);
        setEntriesCount(entriesRes.count ?? 0);
      }
      if (lettersRes.data) {
        setLetters(lettersRes.data);
        setLettersCount(lettersRes.count ?? 0);
      }
      setLoading(false);
    };

    fetchContent();
  }, [entriesPage, lettersPage, pageSize]);

  const entriesTotalPages = Math.max(1, Math.ceil(entriesCount / pageSize));
  const lettersTotalPages = Math.max(1, Math.ceil(lettersCount / pageSize));

  const handleDeleteEntry = async (id: string) => {
    const { error } = await supabase.from('gratitude_entries').delete().eq('id', id);
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      setEntries(prev => prev.filter(e => e.id !== id));
      setEntriesCount((count) => Math.max(0, count - 1));
      toast({ title: 'Entry removed' });
    }
  };

  const handleDeleteLetter = async (id: string) => {
    const { error } = await supabase.from('gratitude_letters').delete().eq('id', id);
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      setLetters(prev => prev.filter(l => l.id !== id));
      setLettersCount((count) => Math.max(0, count - 1));
      toast({ title: 'Letter removed' });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Shield className="w-5 h-5 text-accent" />
          Content Moderation
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="entries">
          <TabsList className="mb-4">
            <TabsTrigger value="entries">Recent Entries</TabsTrigger>
            <TabsTrigger value="letters">Recent Letters</TabsTrigger>
          </TabsList>

          <TabsContent value="entries">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <select
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                className="h-9 rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value={8}>8 / page</option>
                <option value={10}>10 / page</option>
                <option value={15}>15 / page</option>
              </select>
              <div className="flex items-center gap-1 ml-auto">
                <Button type="button" size="icon" variant={entriesView === 'list' ? 'secondary' : 'outline'} onClick={() => setEntriesView('list')}>
                  <Rows3 className="w-4 h-4" />
                </Button>
                <Button type="button" size="icon" variant={entriesView === 'cards' ? 'secondary' : 'outline'} onClick={() => setEntriesView('cards')}>
                  <LayoutGrid className="w-4 h-4" />
                </Button>
              </div>
            </div>
            {loading ? (
              <p className="text-sm text-muted-foreground text-center py-8">Loading...</p>
            ) : entries.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No entries to review.</p>
            ) : (
              <div className={entriesView === 'cards' ? 'space-y-3 max-h-[500px] overflow-y-auto' : 'space-y-1 max-h-[500px] overflow-y-auto'}>
                {entries.map((entry) => (
                  <div key={entry.id} className={entriesView === 'cards' ? 'border border-border rounded-lg p-3 space-y-2' : 'border border-border rounded-lg px-3 py-2 flex items-center justify-between gap-3'}>
                    <div className={entriesView === 'cards' ? 'flex items-start justify-between gap-2' : 'flex-1 min-w-0'}>
                      <p className={entriesView === 'cards' ? 'text-sm flex-1 line-clamp-3' : 'text-sm truncate'}>{entry.content}</p>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive shrink-0"
                        onClick={() => handleDeleteEntry(entry.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                    <div className={entriesView === 'cards' ? 'flex items-center gap-2 text-xs text-muted-foreground' : 'text-xs text-muted-foreground shrink-0'}>
                      <span>{format(new Date(entry.created_at), 'MMM d, yyyy HH:mm')}</span>
                      {entriesView === 'cards' && <span>•</span>}
                      {entriesView === 'cards' && <span className="font-mono text-[10px]">{entry.user_id.slice(0, 8)}...</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="flex items-center justify-between pt-3">
              <p className="text-xs text-muted-foreground">Page {entriesPage} of {entriesTotalPages} • {entriesCount} total</p>
              <div className="flex items-center gap-1">
                <Button type="button" size="sm" variant="outline" disabled={entriesPage <= 1} onClick={() => setEntriesPage((p) => Math.max(1, p - 1))}>
                  <ChevronLeft className="w-4 h-4" /> Prev
                </Button>
                <Button type="button" size="sm" variant="outline" disabled={entriesPage >= entriesTotalPages} onClick={() => setEntriesPage((p) => Math.min(entriesTotalPages, p + 1))}>
                  Next <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="letters">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <div className="flex items-center gap-1 ml-auto">
                <Button type="button" size="icon" variant={lettersView === 'list' ? 'secondary' : 'outline'} onClick={() => setLettersView('list')}>
                  <Rows3 className="w-4 h-4" />
                </Button>
                <Button type="button" size="icon" variant={lettersView === 'cards' ? 'secondary' : 'outline'} onClick={() => setLettersView('cards')}>
                  <LayoutGrid className="w-4 h-4" />
                </Button>
              </div>
            </div>
            {loading ? (
              <p className="text-sm text-muted-foreground text-center py-8">Loading...</p>
            ) : letters.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No letters to review.</p>
            ) : (
              <div className={lettersView === 'cards' ? 'space-y-3 max-h-[500px] overflow-y-auto' : 'space-y-1 max-h-[500px] overflow-y-auto'}>
                {letters.map((letter) => (
                  <div key={letter.id} className={lettersView === 'cards' ? 'border border-border rounded-lg p-3 space-y-2' : 'border border-border rounded-lg px-3 py-2 flex items-center justify-between gap-3'}>
                    <div className={lettersView === 'cards' ? 'flex items-start justify-between gap-2' : 'flex-1 min-w-0'}>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{letter.subject || 'No subject'}</p>
                        <p className={lettersView === 'cards' ? 'text-sm text-muted-foreground line-clamp-2' : 'text-xs text-muted-foreground truncate'}>{letter.content}</p>
                        {lettersView === 'cards' && <p className="text-xs text-muted-foreground mt-1">To: {letter.recipient_name}</p>}
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive shrink-0"
                        onClick={() => handleDeleteLetter(letter.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                    <div className="text-xs text-muted-foreground shrink-0">
                      {format(new Date(letter.created_at), 'MMM d, yyyy HH:mm')}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="flex items-center justify-between pt-3">
              <p className="text-xs text-muted-foreground">Page {lettersPage} of {lettersTotalPages} • {lettersCount} total</p>
              <div className="flex items-center gap-1">
                <Button type="button" size="sm" variant="outline" disabled={lettersPage <= 1} onClick={() => setLettersPage((p) => Math.max(1, p - 1))}>
                  <ChevronLeft className="w-4 h-4" /> Prev
                </Button>
                <Button type="button" size="sm" variant="outline" disabled={lettersPage >= lettersTotalPages} onClick={() => setLettersPage((p) => Math.min(lettersTotalPages, p + 1))}>
                  Next <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
