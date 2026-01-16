import { useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import { HandHeart, Check, Clock, Sparkles, ChevronDown, ChevronUp } from "lucide-react";
import { useGratitude } from "@/contexts/GratitudeContext";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

export default function PrayersPage() {
  const { getPrayerRequests, getAnsweredPrayers, markPrayerAnswered } = useGratitude();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  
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
          <Tabs defaultValue="waiting" className="w-full">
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
            
            <TabsContent value="waiting" className="mt-6 space-y-3">
              {unansweredPrayers.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Sparkles className="w-8 h-8 mx-auto mb-2 text-accent" />
                  <p>All prayers have been answered!</p>
                </div>
              ) : (
                unansweredPrayers.map((prayer) => (
                  <PrayerCard
                    key={prayer.id}
                    prayer={prayer}
                    expanded={expandedId === prayer.id}
                    onToggle={() => setExpandedId(expandedId === prayer.id ? null : prayer.id)}
                    onMarkAnswered={() => markPrayerAnswered(prayer.id, true)}
                  />
                ))
              )}
            </TabsContent>
            
            <TabsContent value="answered" className="mt-6 space-y-3">
              {answeredPrayers.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Clock className="w-8 h-8 mx-auto mb-2 text-accent" />
                  <p>Keep praying - answers will come!</p>
                </div>
              ) : (
                answeredPrayers.map((prayer) => (
                  <PrayerCard
                    key={prayer.id}
                    prayer={prayer}
                    expanded={expandedId === prayer.id}
                    onToggle={() => setExpandedId(expandedId === prayer.id ? null : prayer.id)}
                    onMarkAnswered={() => markPrayerAnswered(prayer.id, false)}
                    answered
                  />
                ))
              )}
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
