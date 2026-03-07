 import { useState } from "react";
 import ReactMarkdown from "react-markdown";
 import { 
   Sparkles, 
   TrendingUp, 
   Heart, 
   BookOpen, 
   RefreshCw,
   Calendar,
   Loader2,
   Share2,
   Lock
 } from "lucide-react";
 import { useAIInsights, InsightType } from "@/hooks/useAIInsights";
 import { useGratitude } from "@/contexts/GratitudeContext";
 import { useSmartFeatures } from "@/contexts/SmartFeaturesContext";
 import { Button } from "@/components/ui/button";
 import { cn } from "@/lib/utils";
 import { format, subDays, parseISO } from "date-fns";
 import { ShareInsightCard } from "@/components/insights/ShareInsightCard";
 
 const INSIGHT_TYPES: { 
   key: InsightType; 
   label: string; 
   icon: typeof Sparkles; 
   description: string;
 }[] = [
   { 
     key: 'weekly_summary', 
     label: 'Weekly Summary', 
     icon: Calendar,
     description: 'Get a warm summary of your gratitude journey this week'
   },
   { 
     key: 'pattern_analysis', 
     label: 'Pattern Analysis', 
     icon: TrendingUp,
     description: 'Discover themes and patterns in your gratitude practice'
   },
   { 
     key: 'personalized_encouragement', 
     label: 'Encouragement', 
     icon: Heart,
     description: 'Receive personalized encouragement based on your journey'
   },
   { 
     key: 'spiritual_reflection', 
     label: 'Spiritual Reflection', 
     icon: BookOpen,
     description: 'Deepen your practice with guided reflection'
   },
 ];
 
 export function AIInsightsPanel() {
   const { entries, streak } = useGratitude();
   const { insights, loading, generateInsight } = useAIInsights();
   const { isEnabled, openConsent } = useSmartFeatures();
   const [activeType, setActiveType] = useState<InsightType>('weekly_summary');
   const [shareDialogOpen, setShareDialogOpen] = useState(false);

   if (!isEnabled) {
     return (
       <div className="parchment-bg rounded-xl border border-border/30 p-8 text-center space-y-3">
         <div className="w-12 h-12 rounded-full bg-muted/50 flex items-center justify-center mx-auto">
           <Lock className="w-6 h-6 text-muted-foreground" />
         </div>
         <h3 className="font-display font-semibold">Smart Features Disabled</h3>
         <p className="text-sm text-muted-foreground max-w-xs mx-auto">
           Enable Smart Features to unlock AI-powered insights, pattern analysis, and personalized encouragement.
         </p>
         <Button variant="outline" className="gap-2" onClick={openConsent}>
           <Sparkles className="w-4 h-4" />
           Enable Smart Features
         </Button>
       </div>
     );
   }
 
   const getRecentEntries = () => {
     const weekAgo = subDays(new Date(), 7);
     return entries.filter(e => {
       const entryDate = parseISO(e.date);
       return entryDate >= weekAgo;
     });
   };
 
   const handleGenerate = async (type: InsightType) => {
     setActiveType(type);
     const recentEntries = type === 'pattern_analysis' ? entries : getRecentEntries();
     await generateInsight(
       type, 
       recentEntries.length > 0 ? recentEntries : entries.slice(0, 20),
       streak.currentStreak,
       entries.length
     );
   };
 
   const currentInsight = insights[activeType];
   const currentTypeConfig = INSIGHT_TYPES.find(t => t.key === activeType);
 
   return (
     <div className="space-y-4">
       {/* Type Selection */}
       <div className="grid grid-cols-2 gap-2">
         {INSIGHT_TYPES.map(({ key, label, icon: Icon }) => (
           <button
             key={key}
             onClick={() => handleGenerate(key)}
             disabled={loading}
             className={cn(
               "flex items-center gap-2 px-3 py-3 rounded-lg border transition-all",
               activeType === key
                 ? "border-accent bg-accent/10 text-accent"
                 : "border-border/50 hover:border-accent/50 text-muted-foreground hover:text-foreground",
               loading && "opacity-50 cursor-wait"
             )}
           >
             {loading && activeType === key ? (
               <Loader2 className="w-4 h-4 animate-spin" />
             ) : (
               <Icon className="w-4 h-4" />
             )}
             <span className="text-sm font-medium">{label}</span>
           </button>
         ))}
       </div>
 
       {/* Insight Display */}
       <div className="parchment-bg rounded-xl border border-border/30 overflow-hidden">
         <div className="px-4 py-3 border-b border-border/30 bg-accent/5">
           <div className="flex items-center justify-between">
             <div className="flex items-center gap-2">
               <Sparkles className="w-5 h-5 text-accent" />
               <h3 className="font-display font-semibold">{currentTypeConfig?.label}</h3>
             </div>
             <div className="flex items-center gap-1">
               <Button
                 variant="ghost"
                 size="sm"
                 onClick={() => handleGenerate(activeType)}
                 disabled={loading}
                 className="gap-1"
               >
                 {loading ? (
                   <Loader2 className="w-3 h-3 animate-spin" />
                 ) : (
                   <RefreshCw className="w-3 h-3" />
                 )}
                 Refresh
               </Button>
               {currentInsight && (
                 <Button
                   variant="ghost"
                   size="sm"
                   onClick={() => setShareDialogOpen(true)}
                   className="gap-1"
                 >
                   <Share2 className="w-3 h-3" />
                   Share
                 </Button>
               )}
             </div>
           </div>
           <p className="text-xs text-muted-foreground mt-1">
             {currentTypeConfig?.description}
           </p>
         </div>
 
         <div className="p-4">
           {loading && !currentInsight ? (
             <div className="flex flex-col items-center justify-center py-8 gap-3">
               <Loader2 className="w-8 h-8 animate-spin text-accent" />
               <p className="text-sm text-muted-foreground">Generating insight...</p>
             </div>
           ) : currentInsight ? (
             <div className="space-y-3">
               <div className="prose prose-sm max-w-none dark:prose-invert prose-headings:text-foreground prose-headings:font-display prose-headings:mt-4 prose-headings:mb-2 prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-strong:text-foreground prose-ul:my-2 prose-ol:my-2">
                 <ReactMarkdown>{currentInsight.insight}</ReactMarkdown>
               </div>
               <p className="text-[10px] text-muted-foreground text-right">
                 Generated {format(new Date(currentInsight.generatedAt), 'MMM d, h:mm a')}
               </p>
             </div>
           ) : (
             <div className="text-center py-8">
               <Sparkles className="w-10 h-10 text-accent/30 mx-auto mb-3" />
               <p className="text-muted-foreground text-sm">
                 Click a category above to generate AI insights
               </p>
               <p className="text-xs text-muted-foreground mt-1">
                 Powered by AI to help you reflect on your journey
               </p>
             </div>
           )}
         </div>
       </div>
       
       {currentInsight && (
         <ShareInsightCard
           insight={currentInsight.insight}
           type={activeType}
           open={shareDialogOpen}
           onOpenChange={setShareDialogOpen}
         />
       )}
     </div>
   );
 }