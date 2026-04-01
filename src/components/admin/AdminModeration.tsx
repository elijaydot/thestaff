import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Shield, Trash2, Eye } from 'lucide-react';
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
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const fetchContent = async () => {
      const [entriesRes, lettersRes] = await Promise.all([
        supabase
          .from('gratitude_entries')
          .select('id, content, date, user_id, created_at')
          .order('created_at', { ascending: false })
          .limit(30),
        supabase
          .from('gratitude_letters')
          .select('id, subject, content, recipient_name, created_at, user_id')
          .order('created_at', { ascending: false })
          .limit(20),
      ]);

      if (entriesRes.data) setEntries(entriesRes.data);
      if (lettersRes.data) setLetters(lettersRes.data);
      setLoading(false);
    };

    fetchContent();
  }, []);

  const handleDeleteEntry = async (id: string) => {
    const { error } = await supabase.from('gratitude_entries').delete().eq('id', id);
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      setEntries(prev => prev.filter(e => e.id !== id));
      toast({ title: 'Entry removed' });
    }
  };

  const handleDeleteLetter = async (id: string) => {
    const { error } = await supabase.from('gratitude_letters').delete().eq('id', id);
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      setLetters(prev => prev.filter(l => l.id !== id));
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
            {loading ? (
              <p className="text-sm text-muted-foreground text-center py-8">Loading...</p>
            ) : entries.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No entries to review.</p>
            ) : (
              <div className="space-y-3 max-h-[500px] overflow-y-auto">
                {entries.map((entry) => (
                  <div key={entry.id} className="border border-border rounded-lg p-3 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm flex-1 line-clamp-3">{entry.content}</p>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive shrink-0"
                        onClick={() => handleDeleteEntry(entry.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span>{format(new Date(entry.created_at), 'MMM d, yyyy HH:mm')}</span>
                      <span>•</span>
                      <span className="font-mono text-[10px]">{entry.user_id.slice(0, 8)}...</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="letters">
            {loading ? (
              <p className="text-sm text-muted-foreground text-center py-8">Loading...</p>
            ) : letters.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No letters to review.</p>
            ) : (
              <div className="space-y-3 max-h-[500px] overflow-y-auto">
                {letters.map((letter) => (
                  <div key={letter.id} className="border border-border rounded-lg p-3 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <p className="text-sm font-medium">{letter.subject || 'No subject'}</p>
                        <p className="text-sm text-muted-foreground line-clamp-2">{letter.content}</p>
                        <p className="text-xs text-muted-foreground mt-1">To: {letter.recipient_name}</p>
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
                    <div className="text-xs text-muted-foreground">
                      {format(new Date(letter.created_at), 'MMM d, yyyy HH:mm')}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
