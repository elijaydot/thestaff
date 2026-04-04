import { useMemo, useState } from "react";
import { GratitudeEntry } from "@/types/gratitude";
import { ACHIEVEMENTS, STREAK_MILESTONES, ENTRY_MILESTONES } from "@/hooks/useAchievements";
import { UserAchievement } from "@/types/gratitude";
import { format, parseISO } from "date-fns";
import { cn } from "@/lib/utils";
import { Trophy, Flame, BookOpen, Star, Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface JourneyTimelineProps {
  entries: GratitudeEntry[];
  achievements: UserAchievement[];
  currentStreak: number;
}

interface TimelineEvent {
  id: string;
  date: string;
  type: 'achievement' | 'milestone' | 'streak' | 'first_entry';
  title: string;
  description: string;
  icon: React.ReactNode;
  color: string;
}

const ITEMS_PER_PAGE = 8;

export function JourneyTimeline({ entries, achievements, currentStreak }: JourneyTimelineProps) {
  const [page, setPage] = useState(1);

  const events = useMemo(() => {
    const timelineEvents: TimelineEvent[] = [];

    if (entries.length > 0) {
      const sortedEntries = [...entries].sort((a, b) => a.timestamp - b.timestamp);
      const firstEntry = sortedEntries[0];
      timelineEvents.push({
        id: 'first_entry',
        date: firstEntry.date,
        type: 'first_entry',
        title: 'Journey Began',
        description: 'You started your gratitude journey',
        icon: <Star className="w-4 h-4" />,
        color: 'text-yellow-500 bg-yellow-100 dark:bg-yellow-900/30',
      });
    }

    achievements.forEach((ua) => {
      const achievement = ACHIEVEMENTS.find(a => a.id === ua.achievementId);
      if (achievement) {
        timelineEvents.push({
          id: ua.id,
          date: ua.unlockedAt,
          type: 'achievement',
          title: achievement.name,
          description: achievement.description,
          icon: <span className="text-base">{achievement.icon}</span>,
          color: 'text-accent bg-accent/10',
        });
      }
    });

    ENTRY_MILESTONES.forEach((milestone) => {
      if (entries.length >= milestone) {
        const sortedEntries = [...entries].sort((a, b) => a.timestamp - b.timestamp);
        const milestoneEntry = sortedEntries[milestone - 1];
        if (milestoneEntry) {
          timelineEvents.push({
            id: `entries_${milestone}`,
            date: milestoneEntry.date,
            type: 'milestone',
            title: `${milestone} Entries`,
            description: `You've recorded ${milestone} gratitudes!`,
            icon: <BookOpen className="w-4 h-4" />,
            color: 'text-emerald-500 bg-emerald-100 dark:bg-emerald-900/30',
          });
        }
      }
    });

    return timelineEvents.sort((a, b) =>
      new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  }, [entries, achievements]);

  const totalPages = Math.ceil(events.length / ITEMS_PER_PAGE);
  const paginatedEvents = events.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  if (events.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <Calendar className="w-10 h-10 mx-auto mb-2 opacity-50" />
        <p>Your journey timeline will appear here</p>
        <p className="text-sm">Start recording gratitude to see your progress!</p>
      </div>
    );
  }

  return (
    <div className="relative">
      {/* Timeline line */}
      <div className="absolute left-5 top-0 bottom-0 w-0.5 bg-border" />

      <div className="space-y-4">
        {paginatedEvents.map((event) => (
          <div key={event.id} className="relative flex gap-4 items-start">
            <div className={cn(
              "relative z-10 w-10 h-10 rounded-full flex items-center justify-center shadow-sm border-2 border-background",
              event.color
            )}>
              {event.icon}
            </div>
            <div className="flex-1 pb-4">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="font-semibold text-sm">{event.title}</h4>
                <span className="text-xs text-muted-foreground">
                  {format(parseISO(event.date), 'MMM d, yyyy')}
                </span>
              </div>
              <p className="text-sm text-muted-foreground mt-0.5">
                {event.description}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-6 border-t border-border/30 mt-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            className="gap-1"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </Button>

          <div className="flex items-center gap-1">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                onClick={() => setPage(p)}
                className={cn(
                  "w-8 h-8 rounded-full text-xs font-medium transition-all",
                  p === page
                    ? "bg-accent text-accent-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {p}
              </button>
            ))}
          </div>

          <Button
            variant="ghost"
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

      {/* Summary */}
      <p className="text-center text-xs text-muted-foreground pt-3">
        {events.length} milestone{events.length !== 1 ? 's' : ''} in your journey
      </p>
    </div>
  );
}
