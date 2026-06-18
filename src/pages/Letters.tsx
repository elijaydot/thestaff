import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Mail, Send, Check, Trash2, Plus, PenLine, Search, User, Loader2, X, Inbox, FileText, ChevronLeft, ChevronRight, Calendar, MailOpen, AtSign, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useGratitudeLetters, LetterTab, GratitudeLetter } from '@/hooks/useGratitudeLetters';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

type Recipient = {
  id?: string;
  name: string;
  email: string;
  type: 'user' | 'email';
};

const ITEMS_PER_PAGE = 6;

export default function LettersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { letters, totalCount, unreadCount, loading, addLetter, sendLetter, deleteLetter, fetchLetters, fetchThread, fetchLetterById, markAsRead } = useGratitudeLetters();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedRecipient, setSelectedRecipient] = useState<Recipient | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [subject, setSubject] = useState('');
  const [content, setContent] = useState('');
  const [activeTab, setActiveTab] = useState<LetterTab>('received');
  const [page, setPage] = useState(1);
  const [isSearching, setIsSearching] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [composeMode, setComposeMode] = useState<'new' | 'reply' | 'forward'>('new');
  const [replyParentId, setReplyParentId] = useState<string | undefined>();
  const [threadId, setThreadId] = useState<string | undefined>();
  const [selectedThread, setSelectedThread] = useState<GratitudeLetter[]>([]);
  const [showThreadDialog, setShowThreadDialog] = useState(false);
  const [activeLetterId, setActiveLetterId] = useState<string | null>(null);
  const [listSearchQuery, setListSearchQuery] = useState('');

  const [searchResults, setSearchResults] = useState<Recipient[]>([]);
  const [showResults, setShowResults] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  const handleOpenThread = useCallback(async (letterId: string, letterThreadId: string) => {
    const threadLetters = await fetchThread(letterThreadId);
    setSelectedThread(threadLetters);
    setShowThreadDialog(true);
    setActiveLetterId(letterId);

    const active = threadLetters.find((l) => l.id === letterId);
    if (active && !active.isRead && activeTab === 'received') {
      await markAsRead(letterId);
    }
  }, [activeTab, fetchThread, markAsRead]);

  useEffect(() => {
    fetchLetters(activeTab, page, ITEMS_PER_PAGE);
  }, [activeTab, page, fetchLetters]);

  useEffect(() => {
    const letterId = searchParams.get('letterId');
    if (!letterId) return;
    const target = letters.find((l) => l.id === letterId);
    if (target) {
      handleOpenThread(target.id, target.threadId || target.id);
      setSearchParams({}, { replace: true });
      return;
    }

    const openDirect = async () => {
      const fetched = await fetchLetterById(letterId);
      if (!fetched) return;
      await handleOpenThread(fetched.id, fetched.threadId || fetched.id);
      setSearchParams({}, { replace: true });
    };

    openDirect();
  }, [fetchLetterById, handleOpenThread, letters, searchParams, setSearchParams]);

  const filteredLetters = useMemo(() => {
    const query = listSearchQuery.trim().toLowerCase();
    if (!query) return letters;

    return letters.filter((letter) => {
      const senderOrRecipient = activeTab === 'received'
        ? (letter.senderName || '')
        : (letter.recipientName || letter.recipientEmail || '');

      return [
        senderOrRecipient,
        letter.subject,
        letter.content,
      ].some((value) => value?.toLowerCase().includes(query));
    });
  }, [activeTab, letters, listSearchQuery]);

  useEffect(() => {
    const searchUsers = async () => {
      if (!searchQuery.trim() || searchQuery.length < 2) {
        setSearchResults([]);
        return;
      }

      setIsSearching(true);
      try {
        // Search by display name using secure RPC function
        const { data: users, error } = await supabase
          .rpc('search_profiles_for_letters', {
            p_query: searchQuery.trim(),
            p_exclude_user_id: user?.id || '',
          });
        
        if (error) throw error;

        const userResults: Recipient[] = (users || [])
          .filter(u => u.id !== user?.id) // exclude self
          .map(u => ({
            id: u.id,
            name: u.display_name || 'Unknown',
            email: '',
            type: 'user' as const,
          }));

        // Allow typing an email directly
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const emailResults: Recipient[] = [];
        if (emailRegex.test(searchQuery.trim())) {
          emailResults.push({
            name: searchQuery.trim(),
            email: searchQuery.trim(),
            type: 'email',
          });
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
  }, [searchQuery, user?.id]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        if (showResults && !selectedRecipient) {
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (emailRegex.test(searchQuery.trim())) {
            setSelectedRecipient({
              name: searchQuery.trim(),
              email: searchQuery.trim(),
              type: 'email',
            });
          }
        }
        setShowResults(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [searchQuery, selectedRecipient, showResults]);

  const resetComposer = () => {
    setSelectedRecipient(null);
    setSearchQuery('');
    setSubject('');
    setContent('');
    setComposeMode('new');
    setReplyParentId(undefined);
    setThreadId(undefined);
  };

  const handleSubmit = async (mode: 'draft' | 'send' = 'send') => {
    if (!selectedRecipient || !content.trim() || !user) return;
    if (content.trim().length < 10) return;
    setIsSubmitting(true);

    const newLetter = await addLetter({
      recipientName: selectedRecipient.name,
      content: content.trim(),
      subject: subject.trim() || 'A Letter of Gratitude',
      recipientEmail: selectedRecipient.email || undefined,
      recipientUserId: selectedRecipient.type === 'user' ? selectedRecipient.id : undefined,
      sendNow: mode === 'send',
      parentId: replyParentId,
      threadId,
      isForwarded: composeMode === 'forward',
    });

    if (newLetter) {
      // Send through edge function for external email and legacy behavior
      if (mode === 'send' && selectedRecipient.email) {
        await sendLetter(newLetter.id);
      }
      resetComposer();
      setIsOpen(false);
      fetchLetters(activeTab, page, ITEMS_PER_PAGE);
    }
    setIsSubmitting(false);
  };

  const openReply = (letter: GratitudeLetter) => {
    setComposeMode('reply');
    setReplyParentId(letter.id);
    setThreadId(letter.threadId || letter.id);
    setSubject(letter.subject?.startsWith('Re:') ? letter.subject : `Re: ${letter.subject || 'A Letter of Gratitude'}`);
    setContent('');
    setSelectedRecipient({
      id: letter.senderUserId,
      name: letter.senderName || letter.recipientName || 'Recipient',
      email: '',
      type: 'user',
    });
    setSearchQuery(letter.senderName || letter.recipientName || 'Recipient');
    setIsOpen(true);
  };

  const openForward = (letter: GratitudeLetter) => {
    setComposeMode('forward');
    setReplyParentId(undefined);
    setThreadId(letter.threadId || letter.id);
    setSubject(letter.subject?.startsWith('Fwd:') ? letter.subject : `Fwd: ${letter.subject || 'A Letter of Gratitude'}`);
    setContent(`\n\n--- Forwarded message ---\n${letter.content}`);
    setSelectedRecipient(null);
    setSearchQuery('');
    setIsOpen(true);
  };

  const handleSendRetry = async (letterId: string) => {
    setSendingId(letterId);
    await sendLetter(letterId);
    fetchLetters(activeTab, page, ITEMS_PER_PAGE);
    setSendingId(null);
  };

  const handleDelete = async (id: string) => {
    await deleteLetter(id);
    fetchLetters(activeTab, page, ITEMS_PER_PAGE);
  };

  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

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
        {/* Tab Bar + New Letter */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="w-full overflow-x-auto">
            <div className="inline-flex min-w-max p-1 bg-muted/30 backdrop-blur-sm rounded-xl border border-border/50">
            {[
              { id: 'received', label: 'Received', icon: Inbox },
              { id: 'sent', label: 'Sent', icon: Send },
              { id: 'drafts', label: 'Drafts', icon: FileText },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => { setActiveTab(tab.id as LetterTab); setPage(1); }}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300",
                  activeTab === tab.id
                    ? "bg-background text-accent shadow-sm"
                    : "text-muted-foreground hover:text-foreground hover:bg-background/50"
                )}
              >
                <tab.icon size={14} />
                {tab.label}
              </button>
            ))}
            </div>
          </div>

          <Dialog open={isOpen} onOpenChange={(open) => {
            setIsOpen(open);
            if (!open) {
              resetComposer();
            }
          }}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-2 w-full sm:w-auto sm:self-auto">
                <Plus className="w-4 h-4" />
                New Letter
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <PenLine className="w-5 h-5 text-accent" />
                  Write a Thank You Letter
                </DialogTitle>
                <DialogDescription>
                  Compose a gratitude letter and send it now or save it as a draft.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                {/* TO Field */}
                <div>
                  <label className="text-sm font-medium mb-1.5 block">To:</label>
                  {selectedRecipient ? (
                    <div className="flex items-center gap-2 p-2.5 bg-accent/10 rounded-lg border border-accent/20">
                      <div className="p-1.5 bg-accent/20 rounded-full">
                        {selectedRecipient.type === 'user' ? <User size={14} /> : <AtSign size={14} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="font-medium text-foreground text-sm">{selectedRecipient.name}</span>
                        {selectedRecipient.email && selectedRecipient.name !== selectedRecipient.email && (
                          <p className="text-xs text-muted-foreground truncate">{selectedRecipient.email}</p>
                        )}
                        {selectedRecipient.type === 'user' && !selectedRecipient.email && (
                          <p className="text-xs text-muted-foreground">App user • Letter saved to their inbox</p>
                        )}
                      </div>
                      <button 
                        onClick={() => { setSelectedRecipient(null); setSearchQuery(''); }}
                        className="text-muted-foreground hover:text-destructive p-1"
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
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                              if (emailRegex.test(searchQuery.trim())) {
                                setSelectedRecipient({
                                  name: searchQuery.trim(),
                                  email: searchQuery.trim(),
                                  type: 'email',
                                });
                                setShowResults(false);
                              }
                            }
                          }}
                          placeholder="Search by name or type an email address..."
                          className="pl-9"
                        />
                        <Search className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                        {isSearching && (
                          <Loader2 className="absolute right-3 top-2.5 w-4 h-4 text-muted-foreground animate-spin" />
                        )}
                      </div>
                      
                      {showResults && searchResults.length > 0 && (
                        <div className="absolute top-full left-0 right-0 mt-1 bg-popover border border-border rounded-lg shadow-lg z-50 max-h-[200px] overflow-y-auto">
                          {searchResults.map((result, idx) => (
                            <button
                              key={result.id || result.email || idx}
                              onClick={() => {
                                setSelectedRecipient(result);
                                setSearchQuery(result.name);
                                setShowResults(false);
                              }}
                              className="w-full text-left px-3 py-2.5 hover:bg-accent/10 flex items-center gap-3 transition-colors border-b border-border/30 last:border-0"
                            >
                              <div className={cn(
                                "p-1.5 rounded-full",
                                result.type === 'user' ? "bg-accent/20" : "bg-muted"
                              )}>
                                {result.type === 'user' ? <User className="w-3.5 h-3.5 text-accent" /> : <AtSign className="w-3.5 h-3.5 text-muted-foreground" />}
                              </div>
                              <div>
                                <p className="text-sm font-medium">{result.name}</p>
                                <p className="text-xs text-muted-foreground">
                                  {result.type === 'user' ? 'App user' : 'Send via email'}
                                </p>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}

                      {showResults && searchQuery.length >= 2 && searchResults.length === 0 && !isSearching && (
                        <div className="absolute top-full left-0 right-0 mt-1 bg-popover border border-border rounded-lg shadow-lg z-50 p-3">
                          <p className="text-sm text-muted-foreground text-center">
                            No users found. Type a full email to send externally.
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Subject Field */}
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Subject:</label>
                  <Input
                    value={subject}
                    onChange={(e) => setSubject(e.target.value.slice(0, 120))}
                    placeholder="A Letter of Gratitude"
                    maxLength={120}
                  />
                  <p className="text-xs text-muted-foreground mt-1 text-right">
                    {subject.length}/120
                  </p>
                </div>

                {/* Letter Content */}
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Your letter:</label>
                  <Textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value.slice(0, 5000))}
                    placeholder="Dear friend, I want you to know how grateful I am for..."
                    className="min-h-[180px] resize-none font-serif leading-relaxed"
                    maxLength={5000}
                  />
                  <p className={cn(
                    "text-xs mt-1 text-right",
                    content.length > 4500 ? "text-destructive" : "text-muted-foreground"
                  )}>
                    {content.length}/5,000 characters
                  </p>
                </div>

                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="flex-1"
                      onClick={() => handleSubmit('draft')}
                      disabled={!selectedRecipient || !content.trim() || content.trim().length < 10 || isSubmitting}
                    >
                      Save Draft
                    </Button>
                    <Button
                      onClick={() => handleSubmit('send')}
                      disabled={!selectedRecipient || !content.trim() || content.trim().length < 10 || isSubmitting}
                      className="flex-1 gap-2"
                    >
                      {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                      {isSubmitting ? 'Submitting...' : 'Send'}
                    </Button>
                  </div>
                  <p className="text-xs text-center text-muted-foreground">
                    {composeMode === 'reply'
                      ? 'Reply keeps this message in the same conversation thread.'
                      : composeMode === 'forward'
                      ? 'Forward starts a routed copy while preserving thread traceability.'
                      : selectedRecipient?.type === 'email'
                      ? 'This will save the letter and send it as a branded email.'
                      : selectedRecipient?.type === 'user'
                      ? "This letter will appear in the recipient's Letters inbox."
                      : 'Choose a recipient to continue.'
                    }
                  </p>
               </div>
             </DialogContent>
           </Dialog>
        </div>

        {/* Letters List */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div className="rounded-lg border border-border/40 bg-card/60 px-3 py-2">
            <p className="text-[11px] text-muted-foreground uppercase tracking-wide">Current Tab</p>
            <p className="text-sm font-semibold">{totalCount}</p>
          </div>
          <div className="rounded-lg border border-border/40 bg-card/60 px-3 py-2">
            <p className="text-[11px] text-muted-foreground uppercase tracking-wide">Unread</p>
            <p className="text-sm font-semibold">{unreadCount}</p>
          </div>
          <div className="rounded-lg border border-border/40 bg-card/60 px-3 py-2 col-span-2">
            <p className="text-[11px] text-muted-foreground uppercase tracking-wide mb-1">Search Visible Letters</p>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-muted-foreground" />
              <Input
                value={listSearchQuery}
                onChange={(e) => setListSearchQuery(e.target.value)}
                placeholder="Find by person, subject, or content"
                className="pl-8 h-8 text-xs"
              />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12 text-muted-foreground animate-pulse">Loading letters...</div>
        ) : filteredLetters.length === 0 ? (
          <div className="text-center py-12 space-y-3">
            <Mail className="w-12 h-12 mx-auto text-muted-foreground/40" />
            <p className="text-muted-foreground">
              {letters.length === 0
                ? (activeTab === 'received' ? "No letters received yet." : `No ${activeTab} letters found.`)
                : 'No letters match your search on this page.'}
            </p>
            {activeTab === 'received' && (
              <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                When someone sends you a gratitude letter, it will appear here.
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-4">
             {filteredLetters.map((letter) => (
              <Card key={letter.id} className={cn(
                "transition-all hover:shadow-md border-border/50 backdrop-blur-sm",
                activeTab === 'received' ? "bg-accent/5 border-accent/20" : "bg-card/50",
                letter.isSent && activeTab !== 'received' && "opacity-80"
              )}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-accent/10 text-accent flex items-center gap-1">
                          <Calendar size={10} />
                          {format(new Date(letter.createdAt), 'MMM d, yyyy')}
                        </span>
                      </div>
                      <p className="font-medium text-sm flex items-center gap-1.5">
                        <User size={14} className="text-muted-foreground" />
                        {activeTab === 'received' 
                          ? <span>From: <span className="text-foreground">{letter.senderName || 'Anonymous'}</span></span>
                          : <span>To: <span className="text-foreground">{letter.recipientName || letter.recipientEmail}</span></span>
                        }
                      </p>
                      {letter.subject && letter.subject !== 'A Letter of Gratitude' && (
                        <p className="text-xs text-muted-foreground font-medium">
                          Re: {letter.subject}
                        </p>
                      )}
                    </div>
                    {letter.isSent && activeTab !== 'received' && (
                      <span 
                        title={letter.sentAt ? `Sent on ${format(new Date(letter.sentAt), 'MMM d, yyyy, h:mm a')}` : 'Sent'}
                        className="text-xs px-2 py-0.5 rounded-full bg-green-500/10 text-green-600 flex items-center gap-1 cursor-help shrink-0">
                        <Check className="w-3 h-3" /> Sent
                      </span>
                    )}
                    {activeTab === 'received' && !letter.isRead && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-accent/10 text-accent flex items-center gap-1 cursor-help shrink-0">
                        <MailOpen className="w-3 h-3" /> New
                      </span>
                    )}
                  </div>
                  <button
                    className="w-full text-left text-sm leading-relaxed whitespace-pre-wrap font-serif italic text-foreground/90 pl-3 border-l-2 border-accent/20 cursor-pointer line-clamp-3"
                    onClick={() => handleOpenThread(letter.id, letter.threadId || letter.id)}
                    title="Open full conversation"
                  >
                    "{letter.content}"
                  </button>
                  {letter.parentId && (
                    <p className="text-xs text-muted-foreground">Part of a thread</p>
                  )}
                  
                   <div className="flex flex-wrap items-center justify-start sm:justify-end gap-2 pt-2 border-t border-border/30">
                     {activeTab === 'received' && (
                       <>
                         <Button
                           size="sm"
                           variant="outline"
                           className="h-8 gap-2 text-xs"
                          onClick={() => handleOpenThread(letter.id, letter.threadId || letter.id)}
                        >
                          <Eye className="w-3 h-3" />
                          Open
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 gap-2 text-xs"
                           onClick={() => openReply(letter)}
                         >
                           Reply
                         </Button>
                         <Button
                           size="sm"
                           variant="outline"
                           className="h-8 gap-2 text-xs"
                           onClick={() => openForward(letter)}
                         >
                           Forward
                         </Button>
                         {!letter.isRead && (
                           <Button
                             size="sm"
                             variant="outline"
                             className="h-8 gap-2 text-xs"
                             onClick={() => {
                               void markAsRead(letter.id);
                             }}
                           >
                             Mark as Read
                           </Button>
                         )}
                       </>
                     )}
                     {activeTab !== 'received' && (
                       <>
                       {!letter.isSent && (
                         <Button 
                           size="sm"
                          variant="outline"
                          className="h-8 gap-2 text-xs"
                          onClick={() => handleSendRetry(letter.id)}
                          disabled={sendingId === letter.id}
                         >
                           {sendingId === letter.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
                           {sendingId === letter.id ? 'Sending...' : 'Send Now'}
                         </Button>
                       )}
                       </>
                     )}
                       <Button 
                         variant="ghost"
                         size="sm"
                        className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        onClick={() => handleDelete(letter.id)}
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

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-4 pt-4">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="p-2 rounded-full hover:bg-accent/10 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
            >
              <ChevronLeft size={20} />
            </button>
            
            <span className="text-sm font-medium text-muted-foreground">
              Page <span className="text-foreground">{page}</span> of {totalPages}
            </span>

            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="p-2 rounded-full hover:bg-accent/10 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        )}
      </div>

      <Dialog open={showThreadDialog} onOpenChange={setShowThreadDialog}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Conversation Trail</DialogTitle>
            <DialogDescription>
              Read the full message history for this gratitude letter thread.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            {selectedThread.map((message) => (
              <div
                key={message.id}
                className={cn(
                  'rounded-lg border p-3',
                  message.id === activeLetterId ? 'border-accent bg-accent/5' : 'border-border/50 bg-card/40'
                )}
              >
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs text-muted-foreground">
                    {message.senderName || 'Unknown'} • {format(new Date(message.createdAt), 'MMM d, yyyy h:mm a')}
                  </p>
                  {message.parentId && <span className="text-[10px] text-muted-foreground">Reply</span>}
                </div>
                <p className="text-sm whitespace-pre-wrap">{message.content}</p>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
