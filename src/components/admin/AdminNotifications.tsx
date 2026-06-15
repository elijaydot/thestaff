import { useCallback, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Send, Bell, Megaphone, Rows3, LayoutGrid, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect } from 'react';
import { format } from 'date-fns';

interface Notification {
  id: string;
  title: string;
  message: string;
  type: string;
  created_at: string;
}

export function AdminNotifications() {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [type, setType] = useState('broadcast');
  const [targetRoute, setTargetRoute] = useState('');
  const [targetId, setTargetId] = useState('');
  const [sending, setSending] = useState(false);
  const [history, setHistory] = useState<Notification[]>([]);
  const [historyCount, setHistoryCount] = useState(0);
  const [historyPage, setHistoryPage] = useState(1);
  const [historyPageSize, setHistoryPageSize] = useState(10);
  const [historyView, setHistoryView] = useState<'list' | 'cards'>('cards');
  const { toast } = useToast();

  const fetchHistory = useCallback(async () => {
    const from = (historyPage - 1) * historyPageSize;
    const to = from + historyPageSize - 1;
    const { data, count } = await supabase
      .from('notifications')
      .select('id, title, message, type, created_at', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to);
    if (data) {
      setHistory(data as Notification[]);
      setHistoryCount(count ?? 0);
    } else {
      setHistory([]);
      setHistoryCount(0);
    }
  }, [historyPage, historyPageSize]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const totalHistoryPages = Math.max(1, Math.ceil(historyCount / historyPageSize));

  const sendNotification = async () => {
    if (!title.trim() || !message.trim()) {
      toast({ title: 'Missing fields', description: 'Title and message are required.', variant: 'destructive' });
      return;
    }

    setSending(true);
    const { data: createdNotification, error } = await supabase
      .from('notifications')
      .insert({
        title: title.trim(),
        message: message.trim(),
        type,
        target_user_id: null, // broadcast to all
        target_route: targetRoute.trim() || null,
        target_id: targetId.trim() || null,
      })
      .select('id')
      .single();

    if (error || !createdNotification?.id) {
      toast({ title: 'Failed to send', description: error.message, variant: 'destructive' });
    } else {
      let deliverySummary = 'Push dispatch queued.';

      const { data: dispatchResult, error: dispatchError } = await supabase.functions.invoke('push-dispatch', {
        body: { notificationId: createdNotification.id },
      });

      if (dispatchError) {
        deliverySummary = 'Notification saved, but push dispatch failed.';
      } else if (dispatchResult?.ok) {
        deliverySummary = `Push: ${dispatchResult.sent} sent, ${dispatchResult.failed} failed, ${dispatchResult.skipped} skipped.`;
      }

      toast({
        title: 'Notification sent! 🔔',
        description: `Broadcast "${title}" sent to all users. ${deliverySummary}`,
      });
      setTitle('');
      setMessage('');
      setTargetRoute('');
      setTargetId('');
      setHistoryPage(1);
      fetchHistory();
    }
    setSending(false);
  };

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-accent" />
            Compose Notification
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium text-muted-foreground mb-1 block">Type</label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="broadcast">📢 Broadcast (All Users)</SelectItem>
                <SelectItem value="announcement">📣 Announcement</SelectItem>
                <SelectItem value="update">🔄 App Update</SelectItem>
                <SelectItem value="encouragement">💪 Encouragement</SelectItem>
                <SelectItem value="challenge">🔥 Challenge</SelectItem>
                <SelectItem value="prayer">🙏 Prayer</SelectItem>
                <SelectItem value="entry">📝 Entry</SelectItem>
                <SelectItem value="achievement">🏆 Achievement</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-sm font-medium text-muted-foreground mb-1 block">Title</label>
            <Input
              placeholder="e.g. Happy New Year!"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div>
            <label className="text-sm font-medium text-muted-foreground mb-1 block">Message</label>
            <Textarea
              placeholder="Write your message to all users..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={4}
            />
          </div>

          <div>
            <label className="text-sm font-medium text-muted-foreground mb-1 block">Target Route (optional)</label>
            <Input
              placeholder="/entries or /challenges/room-id"
              value={targetRoute}
              onChange={(e) => setTargetRoute(e.target.value)}
            />
          </div>

          <div>
            <label className="text-sm font-medium text-muted-foreground mb-1 block">Target ID (optional)</label>
            <Input
              placeholder="entry/challenge/prayer identifier"
              value={targetId}
              onChange={(e) => setTargetId(e.target.value)}
            />
          </div>

          <Button onClick={sendNotification} disabled={sending} className="w-full">
            <Send className="w-4 h-4 mr-2" />
            {sending ? 'Sending...' : 'Send to All Users'}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Bell className="w-5 h-5 text-accent" />
            Recent Notifications
          </CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <Select value={String(historyPageSize)} onValueChange={(value) => setHistoryPageSize(Number(value))}>
              <SelectTrigger className="w-[120px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="8">8 / page</SelectItem>
                <SelectItem value="10">10 / page</SelectItem>
                <SelectItem value="15">15 / page</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex items-center gap-1 ml-auto">
              <Button type="button" size="icon" variant={historyView === 'list' ? 'secondary' : 'outline'} onClick={() => setHistoryView('list')}>
                <Rows3 className="w-4 h-4" />
              </Button>
              <Button type="button" size="icon" variant={historyView === 'cards' ? 'secondary' : 'outline'} onClick={() => setHistoryView('cards')}>
                <LayoutGrid className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {history.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No notifications sent yet.</p>
          ) : (
            <>
              {historyView === 'cards' ? (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {history.map((n) => (
                    <div key={n.id} className="border border-border rounded-lg p-3 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-sm">{n.title}</span>
                        <span className="text-xs text-muted-foreground">
                          {format(new Date(n.created_at), 'MMM d, HH:mm')}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">{n.message}</p>
                      <span className="text-xs bg-accent/10 text-accent px-2 py-0.5 rounded-full">{n.type}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-1 max-h-96 overflow-y-auto">
                  {history.map((n) => (
                    <div key={n.id} className="border border-border rounded-lg px-3 py-2 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{n.title}</p>
                        <p className="text-xs text-muted-foreground truncate">{n.message}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs text-muted-foreground">{format(new Date(n.created_at), 'MMM d, HH:mm')}</p>
                        <p className="text-xs text-accent">{n.type}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between pt-3">
                <p className="text-xs text-muted-foreground">Page {historyPage} of {totalHistoryPages} • {historyCount} total</p>
                <div className="flex items-center gap-1">
                  <Button type="button" size="sm" variant="outline" disabled={historyPage <= 1} onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}>
                    <ChevronLeft className="w-4 h-4" /> Prev
                  </Button>
                  <Button type="button" size="sm" variant="outline" disabled={historyPage >= totalHistoryPages} onClick={() => setHistoryPage((p) => Math.min(totalHistoryPages, p + 1))}>
                    Next <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
