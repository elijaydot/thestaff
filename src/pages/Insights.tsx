import { Sparkles, Brain, BarChart3, FileText, Lightbulb, HandHeart, CheckCircle2, Clock, Flower, Gift } from "lucide-react";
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

      <div className="max-w-4xl mx-auto px-4 pb-8 space-y-8">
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
          <>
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
                <Brain className="w-5 h-5 text-accent" />
                <h2 className="font-display font-semibold text-lg">AI-Powered Insights</h2>
              </div>
              <AIInsightsPanel />
            </section>

            {/* Feature Highlights */}
            <section className="grid md:grid-cols-3 gap-4">
              <div className="parchment-bg rounded-xl border border-border/30 p-4">
                <Lightbulb className="w-6 h-6 text-accent mb-2" />
                <h3 className="font-medium mb-1">Pattern Analysis</h3>
                <p className="text-xs text-muted-foreground">
                  Discover recurring themes and growth areas in your gratitude practice
                </p>
              </div>
              <div className="parchment-bg rounded-xl border border-border/30 p-4">
                <Brain className="w-6 h-6 text-accent mb-2" />
                <h3 className="font-medium mb-1">Weekly Summaries</h3>
                <p className="text-xs text-muted-foreground">
                  Get personalized summaries of your gratitude journey each week
                </p>
              </div>
              <div className="parchment-bg rounded-xl border border-border/30 p-4">
                <BarChart3 className="w-6 h-6 text-accent mb-2" />
                <h3 className="font-medium mb-1">Spiritual Reflections</h3>
                <p className="text-xs text-muted-foreground">
                  Receive guided reflections with relevant Scripture passages
                </p>
              </div>
            </section>

            {/* Gratitude Garden Section */}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <Flower className="w-5 h-5 text-accent" />
                <h2 className="font-display font-semibold text-lg">Gratitude Garden</h2>
              </div>
              <GratitudeGarden entries={entries} />
              <p className="text-xs text-muted-foreground mt-2 text-center italic">
                "The wilderness and the dry land shall be glad; the desert shall rejoice and blossom like the crocus." — Isaiah 35:1
              </p>
            </section>

            {/* Prayer Requests Section */}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <HandHeart className="w-5 h-5 text-accent" />
                <h2 className="font-display font-semibold text-lg">Prayer Journey</h2>
              </div>
              
              <div className="grid md:grid-cols-2 gap-4 mb-6">
                <div className="parchment-bg rounded-xl border border-border/30 p-6 flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Active Requests</p>
                    <p className="text-3xl font-display font-bold text-accent">{activeCount}</p>
                  </div>
                  <div className="h-12 w-12 rounded-full bg-accent/10 flex items-center justify-center">
                    <Clock className="w-6 h-6 text-accent" />
                  </div>
                </div>
                
                <div className="parchment-bg rounded-xl border border-border/30 p-6 flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Answered Prayers</p>
                    <p className="text-3xl font-display font-bold text-green-500">{answeredCount}</p>
                  </div>
                  <div className="h-12 w-12 rounded-full bg-green-500/10 flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6 text-green-500" />
                  </div>
                </div>
              </div>

              <div className="mb-6">
                <PrayerWall entries={entries} />
              </div>

              {activeCount > 0 && (
                <div className="parchment-bg rounded-xl border border-border/30 p-6">
                  <h3 className="font-medium mb-4">Recent Requests</h3>
                  <div className="space-y-4">
                    {prayerRequests
                      .filter(e => !e.isAnswered)
                      .slice(0, 3)
                      .map(request => (
                        <div key={request.id} className="pb-4 border-b border-border/30 last:border-0 last:pb-0">
                          <p className="text-sm mb-1 line-clamp-2">"{request.content}"</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(request.date).toLocaleDateString()}
                          </p>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </section>

            {/* Reports Section */}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <FileText className="w-5 h-5 text-accent" />
                <h2 className="font-display font-semibold text-lg">Gratitude Reports</h2>
              </div>
              <div className="space-y-4">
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
              </div>
            </section>

            {/* Scripture */}
            <div className="text-center py-4">
              <p className="text-sm text-muted-foreground italic">
                "For I know the plans I have for you," declares the Lord, "plans to prosper you and not to harm you, plans to give you hope and a future."
                <br />
                — Jeremiah 29:11
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
