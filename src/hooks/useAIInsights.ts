import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { GratitudeEntry } from '@/types/gratitude';
import { useToast } from '@/hooks/use-toast';

export type InsightType = 'weekly_summary' | 'pattern_analysis' | 'personalized_encouragement' | 'spiritual_reflection';

export interface AIInsight {
  insight: string;
  type: InsightType;
  generatedAt: string;
}

export function useAIInsights() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [insights, setInsights] = useState<Record<InsightType, AIInsight | null>>({
    weekly_summary: null,
    pattern_analysis: null,
    personalized_encouragement: null,
    spiritual_reflection: null,
  });

  const generateInsight = useCallback(async (
    type: InsightType,
    entries: GratitudeEntry[],
    streakDays?: number,
    totalEntries?: number
  ): Promise<AIInsight | null> => {
    if (entries.length === 0) {
      toast({
        title: "No entries to analyze",
        description: "Add some gratitude entries first to get AI insights.",
        variant: "destructive",
      });
      return null;
    }

    setLoading(true);
    
    try {
      // Format entries for the API
      const formattedEntries = entries.map(e => ({
        content: e.content,
        date: e.date,
        categories: e.categories,
        isPrayerRequest: e.isPrayerRequest,
        isAnswered: e.isAnswered,
      }));

      const { data, error } = await supabase.functions.invoke('ai-insights', {
        body: {
          type,
          entries: formattedEntries,
          streakDays,
          totalEntries,
        },
      });

      if (error) {
        console.error('Error generating insight:', error);
        throw new Error(error.message || 'Failed to generate insight');
      }

      if (data.error) {
        if (data.code === 'RATE_LIMITED') {
          toast({
            title: "Please wait",
            description: "AI is busy. Try again in a moment.",
          });
        } else if (data.code === 'CREDITS_EXHAUSTED') {
          toast({
            title: "AI Credits Exhausted",
            description: "Please try again later.",
            variant: "destructive",
          });
        } else {
          throw new Error(data.error);
        }
        return null;
      }

      const insight: AIInsight = {
        insight: data.insight,
        type: data.type,
        generatedAt: data.generatedAt,
      };

      setInsights(prev => ({
        ...prev,
        [type]: insight,
      }));

      return insight;
    } catch (err) {
      console.error('Error generating insight:', err);
      toast({
        title: "Error generating insight",
        description: err instanceof Error ? err.message : "Please try again later.",
        variant: "destructive",
      });
      return null;
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const clearInsights = useCallback(() => {
    setInsights({
      weekly_summary: null,
      pattern_analysis: null,
      personalized_encouragement: null,
      spiritual_reflection: null,
    });
  }, []);

  return {
    insights,
    loading,
    generateInsight,
    clearInsights,
  };
}
