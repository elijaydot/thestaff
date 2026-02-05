 import { Sparkles, Brain, BarChart3, FileText, Lightbulb, HandHeart, CheckCircle2, Clock, Flower, Gift } from "lucide-react";
 import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useGratitude } from "@/contexts/GratitudeContext";
import { AIInsightsPanel } from "@/components/insights/AIInsightsPanel";
import { GratitudeGarden } from "@/components/insights/GratitudeGarden";
import { PrayerWall } from "@/components/insights/PrayerWall";
import { GratitudeReport } from "@/components/reports/GratitudeReport";
import { AnnualWrapped } from "@/components/reports/AnnualWrapped";

export default function InsightsPage() {
  const { entries, exportData } = useGratitude();

  const prayerRequests = entries.filter(e => e.isPrayerRequest);
  const answeredCount = prayerRequests.filter(e => e.isAnswered).length;
  const activeCount = prayerRequests.length - answeredCount;

  const handleExport = () => {
    const data = exportData();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gratitude-report-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-full">
      {/* Header */}
      <header className="bg-gradient-to-b from-accent/5 to-transparent px-4 py-8 md:py-12">
        <div className="max-w-4xl mx-auto text-center space-y-2">
          <Sparkles className="w-8 h-8 text-accent mx-auto mb-2" />
          <h1 className="text-2xl md:text-3xl font-display font-bold">
            <span className="gold-text">AI Insights</span> & Reports
          </h1>
          <p className="text-muted-foreground">
            Discover patterns and receive personalized encouragement
          </p>
        </div>
      </header>

       <div className="max-w-4xl mx-auto px-4 pb-8">
        {entries.length === 0 ? (
          <div className="text-center py-16">
            <Brain className="w-12 h-12 text-accent/50 mx-auto mb-4" />
            <p className="text-muted-foreground text-lg mb-2">
              Start your gratitude journey
            </p>
            <p className="text-sm text-muted-foreground">
              Add entries to unlock AI-powered insights and reports
            </p>
          </div>
        ) : (
           <Tabs defaultValue="ai" className="w-full">
             <TabsList className="grid w-full grid-cols-4 mb-6">
               <TabsTrigger value="ai" className="text-xs gap-1">
                 <Brain className="w-3.5 h-3.5" />
                 <span className="hidden sm:inline">AI</span>
               </TabsTrigger>
               <TabsTrigger value="garden" className="text-xs gap-1">
                 <Flower className="w-3.5 h-3.5" />
                 <span className="hidden sm:inline">Garden</span>
               </TabsTrigger>
               <TabsTrigger value="prayer" className="text-xs gap-1">
                 <HandHeart className="w-3.5 h-3.5" />
                 <span className="hidden sm:inline">Prayer</span>
               </TabsTrigger>
               <TabsTrigger value="reports" className="text-xs gap-1">
                 <FileText className="w-3.5 h-3.5" />
                 <span className="hidden sm:inline">Reports</span>
               </TabsTrigger>
             </TabsList>
 
             {/* AI Tab */}
             <TabsContent value="ai" className="space-y-6 mt-0">
               {/* Annual Wrapped */}
               <section>
                 <div className="flex items-center gap-2 mb-4">
                   <Gift className="w-5 h-5 text-accent" />
                   <h2 className="font-display font-semibold text-lg">Year In Review</h2>
                 </div>
                 <AnnualWrapped />
               </section>
 
               {/* AI Insights Section */}
               <section>
                 <div className="flex items-center gap-2 mb-4">
                   <Sparkles className="w-5 h-5 text-accent" />
                   <h2 className="font-display font-semibold text-lg">AI-Powered Insights</h2>
                 </div>
                 <AIInsightsPanel />
               </section>
 
               {/* Feature Highlights */}
               <section className="grid md:grid-cols-3 gap-3">
                 <div className="parchment-bg rounded-xl border border-border/30 p-4">
                   <Lightbulb className="w-5 h-5 text-accent mb-2" />
                   <h3 className="font-medium text-sm mb-1">Pattern Analysis</h3>
                   <p className="text-xs text-muted-foreground">
                     Discover recurring themes in your practice
                   </p>
                 </div>
                 <div className="parchment-bg rounded-xl border border-border/30 p-4">
                   <Brain className="w-5 h-5 text-accent mb-2" />
                   <h3 className="font-medium text-sm mb-1">Weekly Summaries</h3>
                   <p className="text-xs text-muted-foreground">
                     Personalized summaries of your journey
                   </p>
                 </div>
                 <div className="parchment-bg rounded-xl border border-border/30 p-4">
                   <BarChart3 className="w-5 h-5 text-accent mb-2" />
                   <h3 className="font-medium text-sm mb-1">Spiritual Reflections</h3>
                   <p className="text-xs text-muted-foreground">
                     Guided reflections with Scripture
                   </p>
                 </div>
               </section>
             </TabsContent>
 
             {/* Garden Tab */}
             <TabsContent value="garden" className="space-y-4 mt-0">
               <div className="flex items-center gap-2 mb-4">
                 <Flower className="w-5 h-5 text-accent" />
                 <h2 className="font-display font-semibold text-lg">Gratitude Garden</h2>
               </div>
               <p className="text-sm text-muted-foreground mb-4">
                 Watch your garden bloom with each gratitude entry. Hover over flowers to see your blessings.
               </p>
               <GratitudeGarden entries={entries} />
               <p className="text-xs text-muted-foreground mt-4 text-center italic">
                 "The wilderness and the dry land shall be glad; the desert shall rejoice and blossom like the crocus." — Isaiah 35:1
               </p>
             </TabsContent>
 
             {/* Prayer Tab */}
             <TabsContent value="prayer" className="space-y-6 mt-0">
               <div className="flex items-center gap-2 mb-4">
                 <HandHeart className="w-5 h-5 text-accent" />
                 <h2 className="font-display font-semibold text-lg">Prayer Journey</h2>
               </div>
               
               <div className="grid grid-cols-2 gap-3">
                 <div className="parchment-bg rounded-xl border border-border/30 p-4 flex items-center justify-between">
                   <div>
                     <p className="text-xs text-muted-foreground mb-1">Active</p>
                     <p className="text-2xl font-display font-bold text-accent">{activeCount}</p>
                   </div>
                   <div className="h-10 w-10 rounded-full bg-accent/10 flex items-center justify-center">
                     <Clock className="w-5 h-5 text-accent" />
                   </div>
                 </div>
                 
                 <div className="parchment-bg rounded-xl border border-border/30 p-4 flex items-center justify-between">
                   <div>
                     <p className="text-xs text-muted-foreground mb-1">Answered</p>
                     <p className="text-2xl font-display font-bold text-green-500">{answeredCount}</p>
                   </div>
                   <div className="h-10 w-10 rounded-full bg-green-500/10 flex items-center justify-center">
                     <CheckCircle2 className="w-5 h-5 text-green-500" />
                   </div>
                 </div>
               </div>
 
               <PrayerWall entries={entries} />
 
               {activeCount > 0 && (
                 <div className="parchment-bg rounded-xl border border-border/30 p-4">
                   <h3 className="font-medium text-sm mb-3">Recent Requests</h3>
                   <div className="space-y-3">
                     {prayerRequests
                       .filter(e => !e.isAnswered)
                       .slice(0, 3)
                       .map(request => (
                         <div key={request.id} className="pb-3 border-b border-border/30 last:border-0 last:pb-0">
                           <p className="text-sm mb-1 line-clamp-2">"{request.content}"</p>
                           <p className="text-xs text-muted-foreground">
                             {new Date(request.date).toLocaleDateString()}
                           </p>
                         </div>
                       ))}
                   </div>
                 </div>
               )}
             </TabsContent>
 
             {/* Reports Tab */}
             <TabsContent value="reports" className="space-y-4 mt-0">
               <div className="flex items-center gap-2 mb-4">
                 <FileText className="w-5 h-5 text-accent" />
                 <h2 className="font-display font-semibold text-lg">Gratitude Reports</h2>
               </div>
               <GratitudeReport 
                 entries={entries} 
                 type="weekly" 
                 onExport={handleExport}
               />
               <GratitudeReport 
                 entries={entries} 
                 type="monthly" 
                 onExport={handleExport}
               />
               
               {/* Scripture */}
               <div className="text-center py-4">
                 <p className="text-sm text-muted-foreground italic">
                   "For I know the plans I have for you," declares the Lord, "plans to prosper you and not to harm you, plans to give you hope and a future."
                   <br />
                   — Jeremiah 29:11
                 </p>
               </div>
             </TabsContent>
           </Tabs>
        )}
      </div>
    </div>
  );
}
