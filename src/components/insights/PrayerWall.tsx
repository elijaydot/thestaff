import { useState, useMemo } from "react";
import { GratitudeEntry } from "@/types/gratitude";
import { cn } from "@/lib/utils";
import { 
  Scroll, CheckCircle2, Clock, LayoutGrid, List, Grid3X3,
  ChevronLeft, ChevronRight 
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { EntryDetailModal } from "@/components/EntryDetailModal";
import { useGratitude } from "@/contexts/GratitudeContext";
import { format, parseISO } from "date-fns";

type ViewMode = "wall" | "list" | "grid";
type FilterMode = "all" | "active" | "answered";

const ITEMS_PER_PAGE = 12;

interface PrayerWallProps {
  entries: GratitudeEntry[];
}

export function PrayerWall({ entries }: PrayerWallProps) {
  const { deleteEntry } = useGratitude();
  const [viewMode, setViewMode] = useState<ViewMode>("wall");
  const [filter, setFilter] = useState<FilterMode>("all");
  const [page, setPage] = useState(1);
  const [selectedEntry, setSelectedEntry] = useState<GratitudeEntry | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const prayerEntries = useMemo(() => {
    return entries
      .filter(e => e.isPrayerRequest)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [entries]);

  const filteredEntries = useMemo(() => {
    if (filter === "active") return prayerEntries.filter(e => !e.isAnswered);
    if (filter === "answered") return prayerEntries.filter(e => e.isAnswered);
    return prayerEntries;
  }, [prayerEntries, filter]);

  const activeCount = prayerEntries.filter(e => !e.isAnswered).length;
  const answeredCount = prayerEntries.filter(e => e.isAnswered).length;

  const totalPages = Math.max(1, Math.ceil(filteredEntries.length / ITEMS_PER_PAGE));
  const paginatedEntries = filteredEntries.slice(
    (page - 1) * ITEMS_PER_PAGE,
    page * ITEMS_PER_PAGE
  );

  // Reset page when filter changes
  const handleFilterChange = (newFilter: FilterMode) => {
    setFilter(newFilter);
    setPage(1);
  };

  const openEntry = (entry: GratitudeEntry) => {
    setSelectedEntry(entry);
    setModalOpen(true);
  };

  const handleDelete = (entry: GratitudeEntry) => {
    deleteEntry(entry.id);
    setModalOpen(false);
    setSelectedEntry(null);
  };

  if (prayerEntries.length === 0) {
    return (
      <div className="h-64 flex flex-col items-center justify-center text-muted-foreground border border-dashed border-border/50 rounded-xl bg-muted/10">
        <Scroll className="w-12 h-12 mb-2 opacity-50" />
        <p>Add a prayer request to build your wall</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filter Tabs */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => handleFilterChange("all")}
          className={cn(
            "px-4 py-2 rounded-full text-sm font-medium transition-all",
            filter === "all"
              ? "bg-accent text-accent-foreground shadow-sm"
              : "bg-muted/50 text-muted-foreground hover:bg-muted"
          )}
        >
          All ({prayerEntries.length})
        </button>
        <button
          onClick={() => handleFilterChange("active")}
          className={cn(
            "px-4 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-1.5",
            filter === "active"
              ? "bg-accent text-accent-foreground shadow-sm"
              : "bg-muted/50 text-muted-foreground hover:bg-muted"
          )}
        >
          <Clock className="w-3.5 h-3.5" />
          Active ({activeCount})
        </button>
        <button
          onClick={() => handleFilterChange("answered")}
          className={cn(
            "px-4 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-1.5",
            filter === "answered"
              ? "bg-green-600 text-white shadow-sm"
              : "bg-muted/50 text-muted-foreground hover:bg-muted"
          )}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          Answered ({answeredCount})
        </button>
      </div>

      {/* View Mode Toggle */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {filteredEntries.length} prayer{filteredEntries.length !== 1 ? "s" : ""}
        </p>
        <div className="flex items-center gap-1 p-1 rounded-lg bg-muted/50 border border-border/30">
          <button
            onClick={() => setViewMode("wall")}
            className={cn(
              "p-1.5 rounded-md transition-all",
              viewMode === "wall" ? "bg-background shadow-sm text-accent" : "text-muted-foreground hover:text-foreground"
            )}
            title="Wall view"
          >
            <Grid3X3 className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode("grid")}
            className={cn(
              "p-1.5 rounded-md transition-all",
              viewMode === "grid" ? "bg-background shadow-sm text-accent" : "text-muted-foreground hover:text-foreground"
            )}
            title="Card view"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode("list")}
            className={cn(
              "p-1.5 rounded-md transition-all",
              viewMode === "list" ? "bg-background shadow-sm text-accent" : "text-muted-foreground hover:text-foreground"
            )}
            title="List view"
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Empty filter state */}
      {filteredEntries.length === 0 && (
        <div className="h-40 flex flex-col items-center justify-center text-muted-foreground rounded-xl bg-muted/10 border border-dashed border-border/50">
          <p className="text-sm">No {filter} prayers found</p>
        </div>
      )}

      {/* Wall View — Pinned sticky notes */}
      {viewMode === "wall" && filteredEntries.length > 0 && (
        <div className="relative w-full rounded-xl border border-border/30 bg-gradient-to-b from-stone-50/50 to-stone-100/50 dark:from-stone-900/20 dark:to-stone-950/20 p-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {paginatedEntries.map((entry, index) => {
              const isAnswered = entry.isAnswered;
              const delay = index * 80;

              return (
                <button
                  key={entry.id}
                  onClick={() => openEntry(entry)}
                  className={cn(
                    "group relative aspect-[4/3] p-3 rounded-lg border shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md cursor-pointer text-left animate-in fade-in slide-in-from-bottom-4",
                    isAnswered
                      ? "bg-amber-50 border-amber-200/60 dark:bg-amber-950/30 dark:border-amber-800/50"
                      : "bg-card border-border"
                  )}
                  style={{ animationDelay: `${delay}ms`, animationFillMode: "both" }}
                >
                  {/* Pin */}
                  <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-stone-300 dark:bg-stone-600 shadow-sm z-10" />

                  <div className="h-full flex flex-col items-center justify-center text-center gap-2">
                    {isAnswered ? (
                      <CheckCircle2 className="w-5 h-5 text-amber-500 shrink-0" />
                    ) : (
                      <Scroll className="w-5 h-5 text-muted-foreground shrink-0" />
                    )}
                    <p className="text-[10px] text-muted-foreground line-clamp-3 italic leading-relaxed">
                      "{entry.content}"
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Grid View — Cards */}
      {viewMode === "grid" && filteredEntries.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {paginatedEntries.map((entry) => (
            <button
              key={entry.id}
              onClick={() => openEntry(entry)}
              className={cn(
                "text-left p-4 rounded-xl border transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 cursor-pointer",
                entry.isAnswered
                  ? "bg-amber-50/50 border-amber-200/50 dark:bg-amber-950/20 dark:border-amber-800/40"
                  : "bg-card border-border/50 hover:border-accent/30"
              )}
            >
              <div className="flex items-start gap-3">
                <div className={cn(
                  "shrink-0 mt-0.5 w-8 h-8 rounded-full flex items-center justify-center",
                  entry.isAnswered ? "bg-amber-100 dark:bg-amber-900/40" : "bg-muted"
                )}>
                  {entry.isAnswered ? (
                    <CheckCircle2 className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  ) : (
                    <Clock className="w-4 h-4 text-muted-foreground" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm line-clamp-3 leading-relaxed text-foreground">
                    {entry.content}
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-[11px] text-muted-foreground">
                      {format(parseISO(entry.date), "MMM d, yyyy")}
                    </span>
                    {entry.isAnswered && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-400 font-medium">
                        Answered
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* List View — Compact rows */}
      {viewMode === "list" && filteredEntries.length > 0 && (
        <div className="rounded-xl border border-border/30 overflow-hidden divide-y divide-border/30">
          {paginatedEntries.map((entry) => (
            <button
              key={entry.id}
              onClick={() => openEntry(entry)}
              className={cn(
                "w-full text-left px-4 py-3 flex items-center gap-3 transition-colors hover:bg-muted/50 cursor-pointer",
                entry.isAnswered && "bg-amber-50/30 dark:bg-amber-950/10"
              )}
            >
              {entry.isAnswered ? (
                <CheckCircle2 className="w-4 h-4 text-amber-500 shrink-0" />
              ) : (
                <Clock className="w-4 h-4 text-muted-foreground shrink-0" />
              )}
              <p className="flex-1 text-sm line-clamp-1 text-foreground">{entry.content}</p>
              <span className="text-[11px] text-muted-foreground whitespace-nowrap">
                {format(parseISO(entry.date), "MMM d")}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            className="gap-1"
          >
            <ChevronLeft className="w-4 h-4" />
            Prev
          </Button>
          <span className="text-sm text-muted-foreground px-3">
            {page} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="gap-1"
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      )}

      {/* Entry Detail Modal */}
      <EntryDetailModal
        entry={selectedEntry}
        open={modalOpen}
        onOpenChange={setModalOpen}
        onDelete={handleDelete}
      />
    </div>
  );
}
