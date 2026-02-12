import { useState, useMemo, useEffect } from "react";
import { format, parseISO } from "date-fns";
import { Search, Filter, Calendar as CalendarIcon, List, X, BookOpen, ChevronLeft, ChevronRight, Shield, Scroll, Wine, Quote, CheckCircle2, Circle, Share2 } from "lucide-react";
import { useGratitude } from "@/contexts/GratitudeContext";
import { GratitudeCategory, GratitudeEntry } from "@/types/gratitude";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { EntryDetailModal } from "@/components/EntryDetailModal";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import { TestimonyModal } from "@/components/TestimonyModal";

const CATEGORY_COLORS: Record<GratitudeCategory, string> = {
  'Provision': 'bg-amber-500/20 text-amber-700 dark:text-amber-400',
  'Healing': 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-400',
  'Deliverance': 'bg-sky-500/20 text-sky-700 dark:text-sky-400',
  'Calling': 'bg-violet-500/20 text-violet-700 dark:text-violet-400',
  'Victory': 'bg-red-500/20 text-red-700 dark:text-red-400',
  'Relationships': 'bg-rose-500/20 text-rose-700 dark:text-rose-400',
  'Health': 'bg-green-500/20 text-green-700 dark:text-green-400',
  'Spiritual Growth': 'bg-purple-500/20 text-purple-700 dark:text-purple-400',
  'Answered Prayer': 'bg-blue-500/20 text-blue-700 dark:text-blue-400',
  'Beauty in Creation': 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-400',
  'Other': 'bg-gray-500/20 text-gray-700 dark:text-gray-400',
};

export default function EntriesPage() {
  const { entries, deleteEntry } = useGratitude();
  
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<GratitudeCategory | null>(null);
  const [filterType, setFilterType] = useState<'all' | 'prayer' | 'answered'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [dateRange, setDateRange] = useState<{ from: Date | undefined; to: Date | undefined }>({
    from: undefined,
    to: undefined,
  });
  const [viewMode, setViewMode] = useState<'list' | 'calendar' | 'legacy'>('list');
  const [isCommunionMode, setIsCommunionMode] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<GratitudeEntry | null>(null);
  const [entryToDelete, setEntryToDelete] = useState<GratitudeEntry | null>(null);
  const [showShieldAnimation, setShowShieldAnimation] = useState(false);
  const [isTestimonyMode, setIsTestimonyMode] = useState(false);
  const [selectedTestimonyIds, setSelectedTestimonyIds] = useState<string[]>([]);
  const [showTestimonyModal, setShowTestimonyModal] = useState(false);
  
  const ITEMS_PER_PAGE = 10;

  // Filter entries
  const filteredEntries = useMemo(() => {
    let baseEntries = entries;

    // Communion Mode: Filter to last 7 days
    if (isCommunionMode) {
      const today = new Date();
      const lastWeek = new Date(today);
      lastWeek.setDate(today.getDate() - 7);
      baseEntries = baseEntries.filter(e => new Date(e.date) >= lastWeek);
    }

    return baseEntries.filter(entry => {
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesContent = entry.content.toLowerCase().includes(query);
        const matchesScripture = entry.scripture?.reference.toLowerCase().includes(query);
        if (!matchesContent && !matchesScripture) return false;
      }
      
      // Category filter
      if (selectedCategory && !entry.categories.includes(selectedCategory)) {
        return false;
      }
      
      // Date range filter
      if (dateRange.from) {
        const entryDate = parseISO(entry.date);
        if (entryDate < dateRange.from) return false;
        if (dateRange.to && entryDate > dateRange.to) return false;
      }
      
      // Type filter
      if (filterType === 'prayer' && !entry.isPrayerRequest) return false;
      if (filterType === 'answered') {
        const isAnsweredPrayer = entry.isPrayerRequest && entry.isAnswered;
        const isVictory = entry.categories.includes('Victory');
        if (!isAnsweredPrayer && !isVictory) return false;
      }

      return true;
    });
  }, [entries, searchQuery, selectedCategory, dateRange, filterType, isCommunionMode]);
  
  // Sort entries based on view mode
  const sortedEntries = useMemo(() => {
    const sorted = [...filteredEntries];
    if (viewMode === 'legacy') {
      // Oldest first for legacy view (chronological story)
      return sorted.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    }
    // Default (usually newest first from context)
    return sorted;
  }, [filteredEntries, viewMode]);
  
  // Pagination
  const totalPages = Math.ceil(sortedEntries.length / ITEMS_PER_PAGE);
  const paginatedEntries = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return sortedEntries.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [sortedEntries, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCategory, dateRange, filterType, isCommunionMode, viewMode]);

  // Group entries by date for calendar view
  const entriesByDate = useMemo(() => {
    const grouped: Record<string, GratitudeEntry[]> = {};
    entries.forEach(entry => {
      if (!grouped[entry.date]) {
        grouped[entry.date] = [];
      }
      grouped[entry.date].push(entry);
    });
    return grouped;
  }, [entries]);
  
  const hasActiveFilters = searchQuery || selectedCategory || dateRange.from || filterType !== 'all' || isCommunionMode;
  
  const clearFilters = () => {
    setSearchQuery("");
    setSelectedCategory(null);
    setDateRange({ from: undefined, to: undefined });
    setFilterType('all');
    setIsCommunionMode(false);
  };

  const toggleTestimonySelection = (id: string) => {
    setSelectedTestimonyIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };
  
  const handleDelete = () => {
    if (entryToDelete) {
      deleteEntry(entryToDelete.id);
      setEntryToDelete(null);
      if (selectedEntry?.id === entryToDelete.id) {
        setSelectedEntry(null);
      }
    }
  };

  const playShieldSound = () => {
    const audio = new Audio('/sounds/shield.mp3');
    audio.volume = 0.5;
    audio.play().catch(e => console.log("Audio play failed", e));
    
    setShowShieldAnimation(true);
    setTimeout(() => setShowShieldAnimation(false), 2000);
  };

  return (
    <div className="min-h-full">
      {/* Testimony Selection Bar */}
      <AnimatePresence>
        {isTestimonyMode && selectedTestimonyIds.length > 0 && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-6 left-0 right-0 z-40 px-4 flex justify-center pointer-events-none"
          >
            <div className="bg-foreground text-background rounded-full px-6 py-3 shadow-xl flex items-center gap-4 pointer-events-auto">
              <span className="font-medium text-sm">
                {selectedTestimonyIds.length} selected
              </span>
              <div className="h-4 w-px bg-background/20" />
              <button 
                onClick={() => setShowTestimonyModal(true)}
                className="font-bold text-sm hover:text-accent transition-colors flex items-center gap-2"
              >
                Create Story <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Shield Animation Overlay */}
      <AnimatePresence>
        {showShieldAnimation && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none bg-background/20 backdrop-blur-[2px]"
          >
            <motion.div
              initial={{ scale: 0.5, opacity: 0, y: 20 }}
              animate={{ 
                scale: [0.5, 1.2, 1], 
                opacity: 1, 
                y: 0,
              }}
              exit={{ scale: 1.5, opacity: 0 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
              className="relative flex flex-col items-center"
            >
               <div className="absolute inset-0 bg-amber-500/30 blur-3xl rounded-full animate-pulse" />
               <Shield className="w-32 h-32 md:w-48 md:h-48 text-amber-600 dark:text-amber-500 drop-shadow-[0_0_15px_rgba(217,119,6,0.5)] fill-amber-500/10 relative z-10" strokeWidth={1.5} />
               <motion.p 
                 initial={{ opacity: 0, y: 10 }}
                 animate={{ opacity: 1, y: 0 }}
                 transition={{ delay: 0.2 }}
                 className="mt-6 text-2xl md:text-3xl font-display font-bold text-amber-700 dark:text-amber-400 drop-shadow-sm relative z-10"
               >
                 Face Your Giant
               </motion.p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <header className="bg-gradient-to-b from-accent/5 to-transparent px-4 py-8 md:py-12">
        <div className="max-w-4xl mx-auto text-center space-y-2">
          <BookOpen className="w-8 h-8 text-accent mx-auto mb-2" />
          <h1 className="text-2xl md:text-3xl font-display font-bold">
            Your <span className="gold-text">Entries</span>
          </h1>
          <p className="text-muted-foreground">
            Browse and reflect on your journey of gratitude
          </p>
        </div>
      </header>
      
      <div className="max-w-4xl mx-auto px-4 pb-8 space-y-6">
        {/* Communion Mode Banner */}
        {isCommunionMode && (
          <div className="bg-accent/10 border border-accent/20 rounded-lg p-4 flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
            <div className="p-2 bg-accent/20 rounded-full">
              <Wine className="w-5 h-5 text-accent" />
            </div>
            <div>
              <h3 className="font-medium text-accent">Communion Mode Active</h3>
              <p className="text-sm text-muted-foreground">Reflecting on God's faithfulness this week.</p>
            </div>
            <Button variant="ghost" size="sm" className="ml-auto" onClick={() => setIsCommunionMode(false)}>
              Exit
            </Button>
          </div>
        )}

        {/* Search & Filters */}
        <div className="space-y-4">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search entries..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            
            {/* Face Your Giant Button */}
            <Button
              variant={filterType === 'answered' ? "default" : "outline"}
              onClick={() => {
                if (filterType !== 'answered') playShieldSound();
                setFilterType(filterType === 'answered' ? 'all' : 'answered');
              }}
              className={cn(
                "gap-2",
                filterType === 'answered' && "bg-amber-600 hover:bg-amber-700 border-amber-600 text-white"
              )}
              title="Face Your Giant: Show Victories & Answered Prayers"
            >
              <Shield className="w-4 h-4" />
              <span className="hidden sm:inline">Face Your Giant</span>
            </Button>

            {/* Testimony Mode Button */}
            <Button
              variant={isTestimonyMode ? "default" : "outline"}
              onClick={() => {
                setIsTestimonyMode(!isTestimonyMode);
                setSelectedTestimonyIds([]);
              }}
              className={cn(
                "gap-2",
                isTestimonyMode && "bg-indigo-600 hover:bg-indigo-700 border-indigo-600 text-white"
              )}
              title="Testimony Mode: Select entries to create a story"
            >
              <Quote className="w-4 h-4" />
              <span className="hidden sm:inline">Testimony Mode</span>
            </Button>

            {/* Communion Mode Button */}
            <Button
              variant={isCommunionMode ? "default" : "outline"}
              onClick={() => setIsCommunionMode(!isCommunionMode)}
              className={cn(
                "gap-2",
                isCommunionMode && "bg-purple-600 hover:bg-purple-700 border-purple-600 text-white"
              )}
              title="Communion Mode: Reboot your heart by reflecting on the past week"
            >
              <Wine className="w-4 h-4" />
              <span className="hidden sm:inline">Communion</span>
            </Button>

            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="icon">
                  <Filter className="w-4 h-4" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-64" align="end">
                <div className="space-y-4">
                  <h4 className="font-medium">Filter by Type</h4>
                  <div className="flex flex-wrap gap-1">
                    {(['all', 'prayer', 'answered'] as const).map((type) => (
                      <button
                        key={type}
                        onClick={() => setFilterType(type)}
                        className={cn(
                          "text-xs px-2 py-1 rounded-full transition-all capitalize",
                          filterType === type
                            ? "bg-accent text-accent-foreground ring-2 ring-offset-1 ring-accent"
                            : "bg-muted text-muted-foreground hover:bg-muted/80"
                        )}
                      >
                        {type === 'prayer' ? 'Prayer Requests' : type === 'answered' ? 'Answered' : 'All'}
                      </button>
                    ))}
                  </div>
                  <div className="h-px bg-border" />
                  <h4 className="font-medium">Filter by Category</h4>
                  <div className="flex flex-wrap gap-1">
                    {(Object.keys(CATEGORY_COLORS) as GratitudeCategory[]).map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setSelectedCategory(selectedCategory === cat ? null : cat)}
                        className={cn(
                          "text-xs px-2 py-1 rounded-full transition-all",
                          selectedCategory === cat
                            ? CATEGORY_COLORS[cat] + " ring-2 ring-offset-1 ring-accent"
                            : "bg-muted text-muted-foreground hover:bg-muted/80"
                        )}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                  
                  <div className="pt-2 border-t">
                    <h4 className="font-medium mb-2">Date Range</h4>
                    <Calendar
                      mode="range"
                      selected={{ from: dateRange.from, to: dateRange.to }}
                      onSelect={(range) => setDateRange({ from: range?.from, to: range?.to })}
                      className="rounded-md border"
                    />
                  </div>
                </div>
              </PopoverContent>
            </Popover>
            
            <Button
              variant="outline"
              size="icon"
              onClick={() => {
                if (viewMode === 'list') setViewMode('calendar');
                else if (viewMode === 'calendar') setViewMode('legacy');
                else setViewMode('list');
              }}
              title={viewMode === 'list' ? "Switch to Calendar" : viewMode === 'calendar' ? "Switch to Legacy View" : "Switch to List"}
            >
              {viewMode === 'list' ? <CalendarIcon className="w-4 h-4" /> : viewMode === 'calendar' ? <Scroll className="w-4 h-4" /> : <List className="w-4 h-4" />}
            </Button>
          </div>
          
          {/* Active Filters */}
          {hasActiveFilters && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm text-muted-foreground">Active filters:</span>
              {searchQuery && (
                <span className="text-xs px-2 py-1 rounded-full bg-muted flex items-center gap-1">
                  "{searchQuery}"
                  <button onClick={() => setSearchQuery("")}>
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {selectedCategory && (
                <span className={cn("text-xs px-2 py-1 rounded-full flex items-center gap-1", CATEGORY_COLORS[selectedCategory])}>
                  {selectedCategory}
                  <button onClick={() => setSelectedCategory(null)}>
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {filterType !== 'all' && (
                <span className={cn(
                  "text-xs px-2 py-1 rounded-full flex items-center gap-1 capitalize",
                  filterType === 'answered' ? "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400" : "bg-muted"
                )}>
                  {filterType === 'prayer' ? 'Prayer Requests' : 'Face Your Giant'}
                  <button onClick={() => setFilterType('all')}>
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {isCommunionMode && (
                <span className="text-xs px-2 py-1 rounded-full bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400 flex items-center gap-1">
                  Communion Mode
                  <button onClick={() => setIsCommunionMode(false)}><X className="w-3 h-3" /></button>
                </span>
              )}
              {dateRange.from && (
                <span className="text-xs px-2 py-1 rounded-full bg-muted flex items-center gap-1">
                  {format(dateRange.from, 'MMM d')} - {dateRange.to ? format(dateRange.to, 'MMM d') : 'now'}
                  <button onClick={() => setDateRange({ from: undefined, to: undefined })}>
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              <Button variant="ghost" size="sm" onClick={clearFilters} className="h-6 text-xs">
                Clear all
              </Button>
            </div>
          )}
        </div>
        
        {/* Results Count */}
        <p className="text-sm text-muted-foreground">
          {sortedEntries.length} entr{sortedEntries.length === 1 ? 'y' : 'ies'} found
        </p>
        
        {/* Entries List */}
        {viewMode === 'list' && (
          <div className="space-y-3">
            {paginatedEntries.length === 0 ? (
              <div className="text-center py-12">
                {entries.length === 0 ? (
                  <div className="flex flex-col items-center gap-3 max-w-md mx-auto px-4">
                    <p className="text-muted-foreground text-lg font-serif italic">
                      "An empty staff is just a life waiting to be filled with God's faithfulness."
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Begin your journey by carving your first remembrance.
                    </p>
                  </div>
                ) : filterType === 'answered' ? (
                  <div className="flex flex-col items-center gap-2 animate-in fade-in zoom-in duration-300">
                    <div className="p-3 rounded-full bg-amber-100 dark:bg-amber-900/20 mb-2">
                      <Shield className="w-6 h-6 text-amber-600 dark:text-amber-500" />
                    </div>
                    <p className="text-foreground font-medium">No victories or answered prayers found yet</p>
                    <p className="text-sm text-muted-foreground max-w-xs mx-auto">
                      Remember, God is working even when you don't see it. Keep standing in faith!
                    </p>
                  </div>
                ) : (
                  <p className="text-muted-foreground">No entries match your filters</p>
                )}
              </div>
            ) : (
              paginatedEntries.map((entry) => (
                <div
                  key={entry.id}
                  onClick={() => {
                    if (isTestimonyMode) {
                      toggleTestimonySelection(entry.id);
                    } else {
                      setSelectedEntry(entry);
                    }
                  }}
                  className={cn(
                    "p-4 rounded-xl parchment-bg border transition-all cursor-pointer relative",
                    isTestimonyMode && selectedTestimonyIds.includes(entry.id) 
                      ? "border-indigo-500 ring-1 ring-indigo-500 bg-indigo-50/50 dark:bg-indigo-900/10" 
                      : "border-border/30 hover:card-glow"
                  )}
                >
                  {isTestimonyMode && (
                    <div className="absolute top-4 right-4 text-indigo-500">
                      {selectedTestimonyIds.includes(entry.id) 
                        ? <CheckCircle2 className="w-5 h-5 fill-indigo-100 dark:fill-indigo-900" />
                        : <Circle className="w-5 h-5 text-muted-foreground" />
                      }
                    </div>
                  )}
                  <div className="flex justify-between items-start mb-2">
                    <p className="text-sm font-medium text-accent">
                      {format(parseISO(entry.date), 'EEEE, MMMM d, yyyy')}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(entry.timestamp), 'h:mm a')}
                    </p>
                  </div>
                  <p className="text-foreground line-clamp-3 mb-3">{entry.content}</p>
                  <div className="flex items-center justify-between">
                    <div className="flex gap-1 flex-wrap">
                      {entry.categories.map((cat) => (
                        <span
                          key={cat}
                          className={cn("text-xs px-2 py-0.5 rounded-full", CATEGORY_COLORS[cat])}
                        >
                          {cat}
                        </span>
                      ))}
                    </div>
                    {entry.scripture && (
                      <span className="text-xs text-muted-foreground italic">
                        {entry.scripture.reference}
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-4 pt-6">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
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
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="rounded-full hover:bg-accent/10 disabled:opacity-30"
                >
                  <ChevronRight className="w-5 h-5" />
                </Button>
              </div>
            )}
          </div>
        )}
        
        {/* Legacy View (Story Mode) */}
        {viewMode === 'legacy' && (
          <div className="space-y-8 py-4">
            {paginatedEntries.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground">Your story is waiting to be written.</p>
              </div>
            ) : (
              <div className="relative max-w-2xl mx-auto space-y-6">
                <div className="flex justify-end">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="gap-2"
                    onClick={() => {
                      setSelectedTestimonyIds(filteredEntries.map(e => e.id));
                      setShowTestimonyModal(true);
                    }}
                  >
                    <Share2 className="w-4 h-4" />
                    Share Full Story
                  </Button>
                </div>

                <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-border" />
                {paginatedEntries.map((entry) => (
                  <div 
                    key={entry.id} 
                    className={cn(
                      "relative pl-10 pb-12 last:pb-0 group cursor-pointer",
                      isTestimonyMode && "hover:opacity-90"
                    )}
                    onClick={() => {
                      if (isTestimonyMode) {
                        toggleTestimonySelection(entry.id);
                      }
                    }}
                  >
                    {/* Timeline dot */}
                    <div className="absolute left-[13px] top-1.5 w-2.5 h-2.5 rounded-full bg-accent border-2 border-background group-hover:scale-125 transition-transform" />
                    
                    <div className="space-y-3">
                      <div className="flex items-center gap-3">
                        <span className="font-display font-bold text-lg text-foreground/80">
                          {format(parseISO(entry.date), 'MMMM d, yyyy')}
                        </span>
                        {entry.categories.includes('Victory') && (
                          <span className="text-[10px] bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 px-2 py-0.5 rounded-full font-medium">
                            Victory
                          </span>
                        )}
                      </div>
                      
                      <div className={cn(
                        "parchment-bg p-6 rounded-xl border shadow-sm relative transition-all",
                        isTestimonyMode && selectedTestimonyIds.includes(entry.id)
                          ? "border-indigo-500 ring-1 ring-indigo-500 bg-indigo-50/50 dark:bg-indigo-900/10"
                          : "border-border/30 hover:shadow-md"
                      )}>
                        {isTestimonyMode && (
                          <div className="absolute top-4 right-4 text-indigo-500">
                            {selectedTestimonyIds.includes(entry.id) 
                              ? <CheckCircle2 className="w-5 h-5 fill-indigo-100 dark:fill-indigo-900" />
                              : <Circle className="w-5 h-5 text-muted-foreground" />
                            }
                          </div>
                        )}
                        <p className="font-serif text-lg leading-relaxed text-foreground/90">
                          {entry.content}
                        </p>
                        {entry.scripture && (
                          <div className="mt-4 pt-4 border-t border-border/20">
                            <p className="text-sm text-muted-foreground italic font-serif">
                              "{entry.scripture.reference}"
                            </p>
                          </div>
                        )}
                        {entry.categories.length > 0 && (
                          <div className="mt-4 flex gap-2">
                            {entry.categories.map(cat => (
                              <span key={cat} className="text-[10px] text-muted-foreground uppercase tracking-wider opacity-60">{cat}</span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {/* Pagination controls reused from list view logic if needed, or we can duplicate the pagination block here */}
             {totalPages > 1 && (
              <div className="flex items-center justify-center gap-4 pt-6">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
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
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="rounded-full hover:bg-accent/10 disabled:opacity-30"
                >
                  <ChevronRight className="w-5 h-5" />
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Calendar View */}
        {viewMode === 'calendar' && (
          <div className="parchment-bg rounded-xl p-4 border border-border/30">
            <Calendar
              mode="single"
              className="w-full"
              modifiers={{
                hasEntry: (date) => {
                  const dateStr = format(date, 'yyyy-MM-dd');
                  return !!entriesByDate[dateStr];
                }
              }}
              modifiersClassNames={{
                hasEntry: "bg-accent/20 font-bold"
              }}
              onDayClick={(date) => {
                const dateStr = format(date, 'yyyy-MM-dd');
                const dayEntries = entriesByDate[dateStr];
                if (dayEntries && dayEntries.length > 0) {
                  setSelectedEntry(dayEntries[0]);
                }
              }}
            />
          </div>
        )}
      </div>
      
      {/* Entry Detail Modal */}
      <EntryDetailModal
        entry={selectedEntry}
        open={!!selectedEntry}
        onOpenChange={(open) => !open && setSelectedEntry(null)}
        onDelete={(entry) => setEntryToDelete(entry)}
      />
      
      {/* Delete Confirmation */}
      <Dialog open={!!entryToDelete} onOpenChange={(open) => !open && setEntryToDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Entry?</DialogTitle>
            <DialogDescription>
              This action cannot be undone. This will permanently delete this gratitude entry.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEntryToDelete(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Testimony Modal */}
      <TestimonyModal 
        isOpen={showTestimonyModal}
        onClose={() => setShowTestimonyModal(false)}
        entries={entries.filter(e => selectedTestimonyIds.includes(e.id))}
      />
    </div>
  );
}
