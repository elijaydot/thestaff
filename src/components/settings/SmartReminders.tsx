import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Bell, Clock, Sparkles, Loader2, BrainCircuit } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { useGratitude } from '@/contexts/GratitudeContext';
import { cn } from '@/lib/utils';

interface SmartRemindersData {
  suggestedTime: string;
  bestHours: Array<{ hour: number; count: number; label: string }>;
  bestDayHours: Array<{ dayOfWeek: number; hour: number; count: number; label: string }>;
  totalEntriesAnalyzed: number;
  aiRecommendation: string;
}

interface SmartRemindersProps {
  className?: string;
}

export function SmartReminders({ className }: SmartRemindersProps) {
  const { toast } = useToast();
  const { settings, updateSettings } = useGratitude();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<SmartRemindersData | null>(null);
  const [customTime, setCustomTime] = useState(settings.notifications.reminderTime);

  const fetchSmartSuggestion = useCallback(async () => {
    setLoading(true);
    try {
      const { data: result, error } = await supabase.functions.invoke('smart-reminders');
      
      if (error) throw error;
      setData(result);
      
      // Auto-apply suggested time
      if (result.suggestedTime) {
        setCustomTime(result.suggestedTime);
      }
    } catch (err) {
      console.error('Error fetching smart reminders:', err);
      toast({
        title: "Couldn't analyze patterns",
        description: "We need more entries to suggest optimal times.",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchSmartSuggestion();
  }, []);

  const handleApplySuggestion = () => {
    if (data?.suggestedTime) {
      updateSettings({
        notifications: {
          ...settings.notifications,
          reminderTime: data.suggestedTime,
          enabled: true,
        },
      });
      toast({
        title: "Reminder Updated ✨",
        description: `You'll be reminded at ${data.suggestedTime} daily.`,
      });
    }
  };

  const handleSaveCustomTime = () => {
    updateSettings({
      notifications: {
        ...settings.notifications,
        reminderTime: customTime,
      },
    });
    toast({
      title: "Reminder Time Saved",
      description: `Reminder set for ${customTime}`,
    });
  };

  return (
    <div className={cn("space-y-6", className)}>
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center">
          <BrainCircuit className="w-5 h-5 text-accent" />
        </div>
        <div>
          <h3 className="font-display text-lg font-bold">Smart Reminders</h3>
          <p className="text-sm text-muted-foreground">
            AI-powered optimal journaling times
          </p>
        </div>
      </div>

      {/* Enable toggle */}
      <div className="flex items-center justify-between p-4 rounded-lg bg-muted/30 border border-border/30">
        <div className="flex items-center gap-3">
          <Bell className="w-5 h-5 text-accent" />
          <div>
            <p className="font-medium">Daily Reminders</p>
            <p className="text-xs text-muted-foreground">Get notified to journal</p>
          </div>
        </div>
        <Switch
          checked={settings.notifications.enabled}
          onCheckedChange={(enabled) => {
            updateSettings({
              notifications: {
                ...settings.notifications,
                enabled,
              },
            });
          }}
        />
      </div>

      {/* AI Suggestion */}
      {loading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-accent" />
          <span className="ml-2 text-muted-foreground">Analyzing your patterns...</span>
        </div>
      ) : data && data.totalEntriesAnalyzed >= 10 ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 rounded-xl bg-gradient-to-br from-accent/10 to-transparent border border-accent/30"
        >
          <div className="flex items-start gap-3 mb-4">
            <Sparkles className="w-5 h-5 text-accent mt-0.5" />
            <div>
              <p className="font-medium">AI Recommendation</p>
              <p className="text-sm text-muted-foreground mt-1">
                {data.aiRecommendation || `Based on your journaling patterns, ${data.suggestedTime} is your optimal time.`}
              </p>
            </div>
          </div>

          {/* Best times */}
          <div className="flex gap-2 mb-4">
            {data.bestHours.slice(0, 3).map((hour, i) => (
              <div
                key={hour.hour}
                className={cn(
                  "flex-1 p-2 rounded-lg text-center border",
                  i === 0 
                    ? "bg-accent/20 border-accent/30" 
                    : "bg-muted/30 border-border/30"
                )}
              >
                <Clock className="w-4 h-4 mx-auto mb-1 text-accent" />
                <p className="text-sm font-medium">{hour.label}</p>
                <p className="text-xs text-muted-foreground">{hour.count} entries</p>
              </div>
            ))}
          </div>

          <Button 
            onClick={handleApplySuggestion}
            className="w-full gap-2"
          >
            <Bell className="w-4 h-4" />
            Set Reminder for {data.suggestedTime}
          </Button>
        </motion.div>
      ) : (
        <div className="text-center py-6 text-muted-foreground">
          <p>Keep journaling! We need at least 10 entries to suggest optimal times.</p>
          <p className="text-sm mt-1">
            You have {data?.totalEntriesAnalyzed || 0} entries so far.
          </p>
        </div>
      )}

      {/* Manual time picker */}
      <div className="space-y-3">
        <Label htmlFor="reminderTime">Or set a custom time</Label>
        <div className="flex gap-2">
          <Input
            id="reminderTime"
            type="time"
            value={customTime}
            onChange={(e) => setCustomTime(e.target.value)}
            className="flex-1"
          />
          <Button variant="outline" onClick={handleSaveCustomTime}>
            Save
          </Button>
        </div>
      </div>

      {/* Current setting */}
      <div className="text-center text-sm text-muted-foreground">
        Current reminder: <span className="font-medium">{settings.notifications.reminderTime}</span>
        {!settings.notifications.enabled && " (disabled)"}
      </div>
    </div>
  );
}
