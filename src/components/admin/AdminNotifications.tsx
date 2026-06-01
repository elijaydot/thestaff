import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Send, Bell, Megaphone } from 'lucide-react';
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
  const { toast } = useToast();

  const fetchHistory = async () => {
    const { data } = await supabase
      .from('notifications')
      .select('id, title, message, type, created_at')
      .order('created_at', { ascending: false })
      .limit(20);
    if (data) setHistory(data);
  };

  useEffect(() => {
    fetchHistory();
  }, []);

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
        </CardHeader>
        <CardContent>
          {history.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No notifications sent yet.</p>
          ) : (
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
          )}
        </CardContent>
      </Card>
    </div>
  );
}
