import { useState } from 'react';
import { Mail, Send, Check, Trash2, Plus, PenLine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useGratitudeLetters } from '@/hooks/useGratitudeLetters';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

export default function LettersPage() {
  const { letters, loading, addLetter, markAsSent, deleteLetter } = useGratitudeLetters();
  const [isOpen, setIsOpen] = useState(false);
  const [recipient, setRecipient] = useState('');
  const [content, setContent] = useState('');
  const [filter, setFilter] = useState<'all' | 'unsent' | 'sent'>('all');

  const handleSubmit = async () => {
    if (!recipient.trim() || !content.trim()) return;
    await addLetter(recipient.trim(), content.trim());
    setRecipient('');
    setContent('');
    setIsOpen(false);
  };

  const filteredLetters = letters.filter(l => {
    if (filter === 'sent') return l.isSent;
    if (filter === 'unsent') return !l.isSent;
    return true;
  });

  return (
    <div className="min-h-full">
      <header className="bg-gradient-to-b from-accent/5 to-transparent px-4 py-8 md:py-12">
        <div className="max-w-2xl mx-auto text-center space-y-2">
          <h1 className="text-2xl md:text-3xl font-display font-bold flex items-center justify-center gap-2">
            <Mail className="w-7 h-7 text-accent" />
            Gratitude <span className="gold-text">Letters</span>
          </h1>
          <p className="text-sm text-muted-foreground">
            Write heartfelt letters of thanks to the people who matter
          </p>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 pb-8 space-y-6">
        {/* Actions */}
        <div className="flex items-center justify-between">
          <div className="flex gap-1">
            {(['all', 'unsent', 'sent'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cn(
                  "px-3 py-1.5 rounded-full text-xs font-medium transition-all capitalize",
                  filter === f
                    ? "bg-accent text-accent-foreground"
                    : "bg-muted/50 text-muted-foreground hover:bg-muted"
                )}
              >
                {f} {f !== 'all' && `(${letters.filter(l => f === 'sent' ? l.isSent : !l.isSent).length})`}
              </button>
            ))}
          </div>

          <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-2">
                <Plus className="w-4 h-4" />
                New Letter
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <PenLine className="w-5 h-5 text-accent" />
                  Write a Thank You Letter
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-1.5 block">To:</label>
                  <Input
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                    placeholder="Who are you thankful for?"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Your letter:</label>
                  <Textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Dear [name], I want you to know how grateful I am for..."
                    className="min-h-[200px] resize-none"
                  />
                </div>
                <Button
                  onClick={handleSubmit}
                  disabled={!recipient.trim() || !content.trim()}
                  className="w-full gap-2"
                >
                  <Send className="w-4 h-4" />
                  Save Letter
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Letters List */}
        {loading ? (
          <div className="text-center py-12 text-muted-foreground animate-pulse">Loading letters...</div>
        ) : filteredLetters.length === 0 ? (
          <div className="text-center py-12 space-y-3">
            <Mail className="w-12 h-12 mx-auto text-muted-foreground/40" />
            <p className="text-muted-foreground">
              {filter === 'all' ? "No letters yet. Write your first thank-you letter!" : `No ${filter} letters.`}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredLetters.map((letter) => (
              <Card key={letter.id} className={cn(
                "transition-all",
                letter.isSent && "opacity-75"
              )}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium text-sm">To: {letter.recipientName}</p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(letter.createdAt), 'MMM d, yyyy')}
                      </p>
                    </div>
                    {letter.isSent && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-green-500/10 text-green-600 flex items-center gap-1">
                        <Check className="w-3 h-3" /> Sent
                      </span>
                    )}
                  </div>
                  <p className="text-sm leading-relaxed whitespace-pre-wrap line-clamp-4">
                    {letter.content}
                  </p>
                  <div className="flex items-center gap-2 pt-1">
                    {!letter.isSent && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1.5 text-xs"
                        onClick={() => markAsSent(letter.id)}
                      >
                        <Check className="w-3 h-3" />
                        Mark Sent
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="gap-1.5 text-xs text-destructive hover:text-destructive"
                      onClick={() => deleteLetter(letter.id)}
                    >
                      <Trash2 className="w-3 h-3" />
                      Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
