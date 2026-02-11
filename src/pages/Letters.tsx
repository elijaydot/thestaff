import { useState, useEffect, useRef } from 'react';
import { Mail, Send, Check, Trash2, Plus, PenLine, Search, User, Loader2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useGratitudeLetters } from '@/hooks/useGratitudeLetters';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

type Recipient = {
  id?: string; // user id
  name: string;
  email: string;
  type: 'user' | 'email';
};

export default function LettersPage() {
  const { user } = useAuth();
  const { letters, loading, addLetter, sendLetter, deleteLetter } = useGratitudeLetters();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedRecipient, setSelectedRecipient] = useState<Recipient | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [content, setContent] = useState('');
  const [filter, setFilter] = useState<'all' | 'unsent' | 'sent'>('all');
  const [isSearching, setIsSearching] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sendingId, setSendingId] = useState<string | null>(null);

  const [searchResults, setSearchResults] = useState<Recipient[]>([]);
  const [showResults, setShowResults] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const searchUsers = async () => {
      if (!searchQuery.trim() || searchQuery.length < 2) {
        setSearchResults([]);
        return;
      }

      setIsSearching(true);
      try {
        // Assuming 'profiles' table exists with full_name. Adjust if using 'username' or different table.
        const { data: users, error } = await supabase
          .from('profiles')
          .select('id, display_name')
          .ilike('display_name', `%${searchQuery}%`)
          .limit(3);
        
        if (error) throw error;

        const userResults: Recipient[] = (users || []).map(u => ({
          id: u.id,
          name: u.display_name || 'Unknown',
          email: '',
          type: 'user' as const,
        }));

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const emailResults: Recipient[] = [];
        if (emailRegex.test(searchQuery) && !userResults.some(u => u.email === searchQuery)) {
          emailResults.push({ name: searchQuery, email: searchQuery, type: 'email' });
        }

        setSearchResults([...userResults, ...emailResults]);
      } catch (error) {
        console.error('Error searching:', error);
      } finally {
        setIsSearching(false);
      }
    };

    const debounce = setTimeout(searchUsers, 300);
    return () => clearTimeout(debounce);
  }, [searchQuery]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchRef.current &&
        !searchRef.current.contains(event.target as Node)
      ) {
        // If results are closing and no recipient is selected yet
        if (showResults && !selectedRecipient) {
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (emailRegex.test(searchQuery)) {
            setSelectedRecipient({
              name: searchQuery,
              email: searchQuery,
              type: 'email',
            });
          }
        }
        setShowResults(false); // Always hide results on outside click
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [searchQuery, selectedRecipient, showResults]);

  const handleSubmit = async () => {
    if (!selectedRecipient || !content.trim() || !user) return;
    
    setIsSubmitting(true);

    const newLetter = await addLetter({
      recipientName: selectedRecipient.name,
      content: content.trim(),
      recipientEmail: selectedRecipient.email,
      recipientUserId: selectedRecipient.type === 'user' ? selectedRecipient.id : undefined,
    });

    if (newLetter) {
      const sent = await sendLetter(newLetter.id);
      if (sent) {
        // Reset form on successful send
        setSelectedRecipient(null);
        setSearchQuery('');
        setContent('');
        setIsOpen(false);
      }
    }
    setIsSubmitting(false);
  };

  const handleSendRetry = async (letterId: string) => {
    setSendingId(letterId);
    await sendLetter(letterId);
    setSendingId(null);
  }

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
                  {selectedRecipient ? (
                    <div className="flex items-center gap-2 p-2 bg-accent/10 rounded-lg border border-accent/20">
                      <div className="p-1.5 bg-accent/20 rounded-full">
                        {selectedRecipient.type === 'user' ? <User size={14} /> : <Mail size={14} />}
                      </div>
                      <span className="font-medium text-foreground">{selectedRecipient.name}</span>
                      <button 
                        onClick={() => { setSelectedRecipient(null); setSearchQuery(''); }}
                        className="ml-auto text-muted-foreground hover:text-destructive"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="relative" ref={searchRef}>
                      <div className="relative">
                        <Input
                          value={searchQuery}
                          onChange={(e) => {
                            setSearchQuery(e.target.value);
                            setShowResults(true);
                          }}
                          onFocus={() => setShowResults(true)}
                          placeholder="Search name or enter email..."
                          className="pl-9"
                        />
                        <Search className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                        {isSearching && (
                          <Loader2 className="absolute right-3 top-2.5 w-4 h-4 text-muted-foreground animate-spin" />
                        )}
                      </div>
                      
                      {showResults && searchResults.length > 0 && (
                        <div className="absolute top-full left-0 right-0 mt-1 bg-popover border border-border rounded-md shadow-lg z-50 max-h-[200px] overflow-y-auto">
                          {searchResults.map((result) => (
                            <button
                              key={result.id || result.email}
                              onClick={() => {
                                setSelectedRecipient(result);
                                setSearchQuery(result.name);
                                setShowResults(false);
                              }}
                              className="w-full text-left px-3 py-2 hover:bg-accent/10 flex items-center gap-2 transition-colors"
                            >
                              <div className="p-1.5 bg-muted rounded-full">
                                {result.type === 'user' ? <User className="w-3 h-3" /> : <Mail className="w-3 h-3" />}
                              </div>
                              <span className="text-sm font-medium">{result.name}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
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
                  disabled={!selectedRecipient || !content.trim() || isSubmitting}
                  className="w-full gap-2"
                >
                  {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  {isSubmitting ? 'Sending...' : 'Save & Send'}
                </Button>
                <p className="text-xs text-center text-muted-foreground">
                  This will save the letter and immediately send it as an email.
                </p>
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
                        Saved on {format(new Date(letter.createdAt), 'MMM d, yyyy')}
                      </p>
                    </div>
                    {letter.isSent && (
                      <span 
                        title={letter.sentAt ? `Sent on ${format(new Date(letter.sentAt), 'MMM d, yyyy, h:mm a')}` : 'Sent'}
                        className="text-xs px-2 py-0.5 rounded-full bg-green-500/10 text-green-600 flex items-center gap-1 cursor-help">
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
                        size="sm"
                        className="gap-2"
                        onClick={() => handleSendRetry(letter.id)}
                        disabled={sendingId === letter.id}
                      >
                        {sendingId === letter.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                        {sendingId === letter.id ? 'Sending...' : 'Send Now'}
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
