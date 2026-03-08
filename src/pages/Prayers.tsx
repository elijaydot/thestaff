import { useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import { HandHeart, Check, Clock, Sparkles, ChevronDown, ChevronUp, Search, ChevronLeft, ChevronRight, ArrowUpDown, LayoutGrid, List, StickyNote } from "lucide-react";
import { useGratitude } from "@/contexts/GratitudeContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

const ITEMS_PER_PAGE = 6;
type ViewMode = "cards" | "grid" | "list";

export default function PrayersPage() {
  const { getPrayerRequests, getAnsweredPrayers, markPrayerAnswered } = useGratitude();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useState<ViewMode>("cards");
  
  const prayerRequests = useMemo(() => getPrayerRequests(), [getPrayerRequests]);
  const answeredPrayers = useMemo(() => getAnsweredPrayers(), [getAnsweredPrayers]);
  const unansweredPrayers = useMemo(
    () => prayerRequests.filter(p => !p.isAnswered),
    [prayerRequests]
  );
  
  const stats = {
    total: prayerRequests.length,
    answered: answeredPrayers.length,
    waiting: unansweredPrayers.length,
    percentage: prayerRequests.length > 0 
      ? Math.round((answeredPrayers.length / prayerRequests.length) * 100) 
      : 0
  };

  const filteredUnanswered = useMemo(() => {
    const filtered = unansweredPrayers.filter(p => 
      p.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.scripture?.reference.toLowerCase().includes(searchQuery.toLowerCase())
    );
    return filtered.sort((a, b) => {
      const dateA = new Date(a.date).getTime();
      const dateB = new Date(b.date).getTime();
      return sortOrder === 'newest' ? dateB - dateA : dateA - dateB;
    });
  }, [unansweredPrayers, searchQuery, sortOrder]);

  const filteredAnswered = useMemo(() => {
    const filtered = answeredPrayers.filter(p => 
      p.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.scripture?.reference.toLowerCase().includes(searchQuery.toLowerCase())
    );
    return filtered.sort((a, b) => {
      const dateA = new Date(a.date).getTime();
      const dateB = new Date(b.date).getTime();
      return sortOrder === 'newest' ? dateB - dateA : dateA - dateB;
    });
  }, [answeredPrayers, searchQuery, sortOrder]);

  const getPaginatedData = <T,>(data: T[]) => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return data.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  };

  const renderPagination = (totalItems: number) => {
    const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE);
    if (totalPages <= 1) return null;

    return (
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
    );
  };

  const renderPrayers = (prayers: typeof prayerRequests, answered?: boolean) => {
    const paginated = getPaginatedData(prayers);
    
    if (prayers.length === 0) {
      return (
        <div className="text-center py-8 text-muted-foreground">
          {answered ? (
            <>
              <Clock className="w-8 h-8 mx-auto mb-2 text-accent" />
              <p>{searchQuery ? "No matching answered prayers." : "Keep praying — answers will come!"}</p>
            </>
          ) : (
            <>
              <Sparkles className="w-8 h-8 mx-auto mb-2 text-accent" />
              <p>{searchQuery ? "No matching prayers found." : "All prayers have been answered!"}</p>
            </>
          )}
        </div>
      );
    }

    if (viewMode === "grid") {
      return (
        <>
          <div className="grid grid-cols-2 gap-3">
            {paginated.map((prayer) => (
              <div
                key={prayer.id}
                className={cn(
                  "parchment-bg rounded-xl border p-4 cursor-pointer transition-all duration-200 hover:shadow-md hover:-translate-y-0.5",
                  answered ? "border-green-500/30 bg-green-500/5" : "border-border/30"
                )}
                onClick={() => setExpandedId(expandedId === prayer.id ? null : prayer.id)}
              >
                <div className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center mb-3",
                  answered ? "bg-green-500/20" : "bg-accent/20"
                )}>
                  {answered ? <Check className="w-4 h-4 text-green-500" /> : <HandHeart className="w-4 h-4 text-accent" />}
                </div>
                <p className="text-xs text-muted-foreground mb-1">
                  {format(parseISO(prayer.date), "MMM d, yyyy")}
                </p>
                <p className={cn("text-sm leading-relaxed", expandedId !== prayer.id && "line-clamp-3")}>
                  {prayer.content}
                </p>
                {prayer.scripture && (
                  <p className="text-xs text-accent italic mt-2">📖 {prayer.scripture.reference}</p>
                )}
                {expandedId === prayer.id && (
                  <Button
                    size="sm"
                    variant={answered ? "outline" : "default"}
                    onClick={(e) => { e.stopPropagation(); markPrayerAnswered(prayer.id, !answered); }}
                    className="gap-1.5 mt-3 w-full text-xs"
                  >
                    {answered ? <><Clock className="w-3 h-3" /> Mark Waiting</> : <><Check className="w-3 h-3" /> Mark Answered</>}
                  </Button>
                )}
              </div>
            ))}
          </div>
          {renderPagination(prayers.length)}
        </>
      );
    }

    if (viewMode === "list") {
      return (
        <>
          <div className="space-y-1">
            {paginated.map((prayer) => (
              <div
                key={prayer.id}
                className={cn(
                  "flex items-center gap-3 p-3 rounded-lg transition-colors cursor-pointer hover:bg-muted/30",
                  answered && "bg-green-500/5"
                )}
                onClick={() => setExpandedId(expandedId === prayer.id ? null : prayer.id)}
              >
                <div className={cn(
                  "w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0",
                  answered ? "bg-green-500/20" : "bg-accent/20"
                )}>
                  {answered ? <Check className="w-3 h-3 text-green-500" /> : <HandHeart className="w-3 h-3 text-accent" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm line-clamp-1">{prayer.content}</p>
                  {expandedId === prayer.id && (
                    <div className="mt-2 space-y-2">
                      <p className="text-sm text-foreground/80">{prayer.content}</p>
                      {prayer.scripture && (
                        <p className="text-xs text-accent italic">📖 {prayer.scripture.reference}</p>
                      )}
                      <Button
                        size="sm"
                        variant={answered ? "outline" : "default"}
                        onClick={(e) => { e.stopPropagation(); markPrayerAnswered(prayer.id, !answered); }}
                        className="gap-1.5 text-xs"
                      >
                        {answered ? <><Clock className="w-3 h-3" /> Mark Waiting</> : <><Check className="w-3 h-3" /> Mark Answered</>}
                      </Button>
                    </div>
                  )}
                </div>
                <span className="text-xs text-muted-foreground flex-shrink-0">
                  {format(parseISO(prayer.date), "MMM d")}
                </span>
              </div>
            ))}
          </div>
          {renderPagination(prayers.length)}
        </>
      );
    }

    // Default: cards view
    return (
      <>
        <div className="space-y-3">
          {paginated.map((prayer) => (
            <PrayerCard
              key={prayer.id}
              prayer={prayer}
              expanded={expandedId === prayer.id}
              onToggle={() => setExpandedId(expandedId === prayer.id ? null : prayer.id)}
              onMarkAnswered={() => markPrayerAnswered(prayer.id, !answered)}
              answered={answered}
            />
          ))}
        </div>
        {renderPagination(prayers.length)}
      </>
    );
  };

  return (
    <div className="min-h-full">
      {/* Header */}
      <header className="bg-gradient-to-b from-accent/5 to-transparent px-4 py-8 md:py-12">
        <div className="max-w-4xl mx-auto text-center space-y-2">
          <HandHeart className="w-8 h-8 text-accent mx-auto mb-2" />
          <h1 className="text-2xl md:text-3xl font-display font-bold">
            Your <span className="gold-text">Prayers</span>
          </h1>
          <p className="text-muted-foreground">
            Track your prayer requests and celebrate answered prayers
          </p>
        </div>
      </header>
      
      <div className="max-w-4xl mx-auto px-4 pb-8 space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-3 gap-4">
          <div className="parchment-bg rounded-xl p-4 border border-border/30 text-center">
            <p className="text-3xl font-display font-bold gold-text">{stats.total}</p>
            <p className="text-sm text-muted-foreground">Total Prayers</p>
          </div>
          <div className="parchment-bg rounded-xl p-4 border border-border/30 text-center">
            <p className="text-3xl font-display font-bold text-green-500">{stats.answered}</p>
            <p className="text-sm text-muted-foreground">Answered</p>
          </div>
          <div className="parchment-bg rounded-xl p-4 border border-border/30 text-center">
            <p className="text-3xl font-display font-bold text-accent">{stats.waiting}</p>
            <p className="text-sm text-muted-foreground">Waiting</p>
          </div>
        </div>
        
        {prayerRequests.length === 0 ? (
          <div className="text-center py-16 parchment-bg rounded-xl border border-border/30">
            <HandHeart className="w-12 h-12 text-accent/50 mx-auto mb-4" />
            <p className="text-muted-foreground text-lg mb-2">
              No prayer requests yet
            </p>
            <p className="text-sm text-muted-foreground">
              Toggle "Prayer Request" when adding a gratitude to track it here
            </p>
          </div>
        ) : (
          <Tabs defaultValue="waiting" className="w-full" onValueChange={() => setCurrentPage(1)}>
            {/* Search, Sort & View */}
            <div className="flex gap-2 mb-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search prayers..."
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                  className="pl-10 bg-card/50 backdrop-blur-sm"
                />
              </div>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setSortOrder(prev => prev === 'newest' ? 'oldest' : 'newest')}
                title={sortOrder === 'newest' ? "Sort by oldest" : "Sort by newest"}
                className="bg-card/50 backdrop-blur-sm"
              >
                <ArrowUpDown className="w-4 h-4" />
              </Button>
            </div>

            {/* View Mode Switcher */}
            <div className="flex items-center justify-end gap-1 mb-4">
              {([
                { mode: "cards" as ViewMode, icon: StickyNote, label: "Cards" },
                { mode: "grid" as ViewMode, icon: LayoutGrid, label: "Grid" },
                { mode: "list" as ViewMode, icon: List, label: "List" },
              ]).map(({ mode, icon: Icon, label }) => (
                <Button
                  key={mode}
                  variant="ghost"
                  size="sm"
                  onClick={() => setViewMode(mode)}
                  className={cn(
                    "gap-1.5 text-xs rounded-lg px-3",
                    viewMode === mode
                      ? "bg-accent/15 text-accent"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{label}</span>
                </Button>
              ))}
            </div>

            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="waiting" className="gap-2">
                <Clock className="w-4 h-4" />
                Waiting ({unansweredPrayers.length})
              </TabsTrigger>
              <TabsTrigger value="answered" className="gap-2">
                <Check className="w-4 h-4" />
                Answered ({answeredPrayers.length})
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="waiting" className="mt-6">
              {renderPrayers(filteredUnanswered, false)}
            </TabsContent>
            
            <TabsContent value="answered" className="mt-6">
              {renderPrayers(filteredAnswered, true)}
            </TabsContent>
          </Tabs>
        )}
        
        {/* Encouragement */}
        {stats.answered > 0 && (
          <div className="text-center py-4">
            <p className="text-sm text-muted-foreground italic">
              "The Lord has heard my plea; the Lord accepts my prayer." — Psalm 6:9
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

interface PrayerCardProps {
  prayer: {
    id: string;
    date: string;
    content: string;
    scripture?: { reference: string };
    photo?: string;
  };
  expanded: boolean;
  onToggle: () => void;
  onMarkAnswered: () => void;
  answered?: boolean;
}

function PrayerCard({ prayer, expanded, onToggle, onMarkAnswered, answered }: PrayerCardProps) {
  return (
    <div className={cn(
      "parchment-bg rounded-xl border transition-all duration-300",
      answered 
        ? "border-green-500/30 bg-green-500/5" 
        : "border-border/30"
    )}>
      <button
        onClick={onToggle}
        className="w-full p-4 text-left flex items-start gap-3"
      >
        <div className={cn(
          "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5",
          answered ? "bg-green-500/20" : "bg-accent/20"
        )}>
          {answered ? (
            <Check className="w-4 h-4 text-green-500" />
          ) : (
            <HandHeart className="w-4 h-4 text-accent" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm text-muted-foreground">
            {format(parseISO(prayer.date), 'MMMM d, yyyy')}
          </p>
          <p className={cn(
            "mt-1",
            !expanded && "line-clamp-2"
          )}>
            {prayer.content}
          </p>
        </div>
        {expanded ? (
          <ChevronUp className="w-5 h-5 text-muted-foreground flex-shrink-0" />
        ) : (
          <ChevronDown className="w-5 h-5 text-muted-foreground flex-shrink-0" />
        )}
      </button>
      
      {expanded && (
        <div className="px-4 pb-4 space-y-3 border-t border-border/30 pt-3 ml-11">
          {prayer.scripture && (
            <p className="text-sm text-accent italic">📖 {prayer.scripture.reference}</p>
          )}
          {prayer.photo && (
            <img 
              src={prayer.photo} 
              alt="Prayer attachment" 
              className="w-32 h-32 object-cover rounded-lg"
            />
          )}
          <Button
            size="sm"
            variant={answered ? "outline" : "default"}
            onClick={(e) => {
              e.stopPropagation();
              onMarkAnswered();
            }}
            className="gap-2"
          >
            {answered ? (
              <>
                <Clock className="w-4 h-4" />
                Mark as Waiting
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                Mark as Answered
              </>
            )}
          </Button>
        </div>
      )}
    </div>
  );
}
