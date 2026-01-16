import { useState, useMemo } from "react";
import { format, parseISO } from "date-fns";
import { Search, Filter, Calendar as CalendarIcon, List, X, BookOpen, Trash2 } from "lucide-react";
import { useGratitude } from "@/contexts/GratitudeContext";
import { GratitudeCategory, GratitudeEntry } from "@/types/gratitude";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

const CATEGORY_COLORS: Record<GratitudeCategory, string> = {
  'Provision': 'bg-amber-500/20 text-amber-700 dark:text-amber-400',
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
  const [dateRange, setDateRange] = useState<{ from: Date | undefined; to: Date | undefined }>({
    from: undefined,
    to: undefined,
  });
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [selectedEntry, setSelectedEntry] = useState<GratitudeEntry | null>(null);
  const [entryToDelete, setEntryToDelete] = useState<GratitudeEntry | null>(null);
  
  // Filter entries
  const filteredEntries = useMemo(() => {
    return entries.filter(entry => {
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
      
      return true;
    });
  }, [entries, searchQuery, selectedCategory, dateRange]);
  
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
  
  const hasActiveFilters = searchQuery || selectedCategory || dateRange.from;
  
  const clearFilters = () => {
    setSearchQuery("");
    setSelectedCategory(null);
    setDateRange({ from: undefined, to: undefined });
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

  return (
    <div className="min-h-full">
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
            
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="icon">
                  <Filter className="w-4 h-4" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-64" align="end">
                <div className="space-y-4">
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
              onClick={() => setViewMode(viewMode === 'list' ? 'calendar' : 'list')}
            >
              {viewMode === 'list' ? <CalendarIcon className="w-4 h-4" /> : <List className="w-4 h-4" />}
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
          {filteredEntries.length} entr{filteredEntries.length === 1 ? 'y' : 'ies'} found
        </p>
        
        {/* Entries List */}
        {viewMode === 'list' && (
          <div className="space-y-3">
            {filteredEntries.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground">
                  {entries.length === 0 
                    ? "Begin your journey of gratitude" 
                    : "No entries match your filters"}
                </p>
              </div>
            ) : (
              filteredEntries.map((entry) => (
                <div
                  key={entry.id}
                  onClick={() => setSelectedEntry(entry)}
                  className="p-4 rounded-xl parchment-bg border border-border/30 hover:card-glow transition-all cursor-pointer"
                >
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
      <Dialog open={!!selectedEntry} onOpenChange={(open) => !open && setSelectedEntry(null)}>
        <DialogContent className="max-w-lg">
          {selectedEntry && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display">
                  {format(parseISO(selectedEntry.date), 'EEEE, MMMM d, yyyy')}
                </DialogTitle>
                <DialogDescription>
                  {format(new Date(selectedEntry.timestamp), 'h:mm a')}
                </DialogDescription>
              </DialogHeader>
              
              <ScrollArea className="max-h-[60vh]">
                <div className="space-y-4 pr-4">
                  <p className="text-foreground leading-relaxed whitespace-pre-wrap">
                    {selectedEntry.content}
                  </p>
                  
                  {selectedEntry.categories.length > 0 && (
                    <div className="flex gap-1 flex-wrap">
                      {selectedEntry.categories.map((cat) => (
                        <span
                          key={cat}
                          className={cn("text-xs px-2 py-1 rounded-full", CATEGORY_COLORS[cat])}
                        >
                          {cat}
                        </span>
                      ))}
                    </div>
                  )}
                  
                  {selectedEntry.scripture && (
                    <div className="p-3 rounded-lg bg-accent/10 border border-accent/20">
                      <p className="text-sm font-medium text-accent">
                        📖 {selectedEntry.scripture.reference}
                      </p>
                    </div>
                  )}
                </div>
              </ScrollArea>
              
              <DialogFooter className="flex-row gap-2 sm:justify-between">
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => setEntryToDelete(selectedEntry)}
                >
                  <Trash2 className="w-4 h-4 mr-1" />
                  Delete
                </Button>
                <Button variant="outline" onClick={() => setSelectedEntry(null)}>
                  Close
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
      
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
    </div>
  );
}
