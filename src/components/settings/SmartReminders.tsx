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
import { useNativePushNotifications } from '@/hooks/useNativePushNotifications';
import { cn } from '@/lib/utils';
import { REMINDER_CATEGORY_LABELS, REMINDER_CATEGORY_ORDER } from '@/lib/reminderPreferences';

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
  const { scheduleReminder } = useNativePushNotifications();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<SmartRemindersData | null>(null);
  const [customTime, setCustomTime] = useState(settings.notifications.reminderTime);

  const normalizeTimeValue = (rawValue: string, rawValueAsNumber?: number): string | null => {
    if (typeof rawValueAsNumber === 'number' && Number.isFinite(rawValueAsNumber) && rawValueAsNumber >= 0) {
      const totalMinutes = Math.floor(rawValueAsNumber / 60000);
      const hour = Math.floor(totalMinutes / 60) % 24;
      const minute = totalMinutes % 60;
      return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    }

    if (!/^\d{2}:\d{2}$/.test(rawValue)) return null;
    return rawValue;
  };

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
      const nextNotifications = {
        ...settings.notifications,
        reminderTime: data.suggestedTime,
        enabled: true,
      };

      updateSettings({
        notifications: nextNotifications,
      });

      void scheduleReminder(data.suggestedTime, true, nextNotifications);

      toast({
        title: "Reminder Updated ✨",
        description: `You'll be reminded at ${data.suggestedTime} daily.`,
      });
    }
  };

  const handleSaveCustomTime = () => {
    const nextNotifications = {
      ...settings.notifications,
      reminderTime: customTime,
    };

    updateSettings({
      notifications: nextNotifications,
    });

    if (nextNotifications.enabled) {
      void scheduleReminder(customTime, true, nextNotifications);
    }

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
        <p className="text-xs text-muted-foreground">Use 24-hour format (for example 21:30).</p>
        <div className="flex gap-2">
          <Input
            id="reminderTime"
            type="time"
            value={customTime}
            onInput={(e) => {
              const normalized = normalizeTimeValue(
                (e.target as HTMLInputElement).value,
                (e.target as HTMLInputElement).valueAsNumber
              );
              if (normalized) setCustomTime(normalized);
            }}
            onChange={(e) => {
              const normalized = normalizeTimeValue(
                e.target.value,
                (e.target as HTMLInputElement).valueAsNumber
              );
              if (normalized) setCustomTime(normalized);
            }}
            className="flex-1"
          />
          <Button variant="outline" onClick={handleSaveCustomTime}>
            Save
          </Button>
        </div>
      </div>

      <div className="space-y-3 p-4 rounded-lg bg-muted/30 border border-border/30">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-medium">Daily Reminder Cap</p>
            <p className="text-xs text-muted-foreground">Limit how many daily nudges you receive</p>
          </div>
          <select
            value={settings.notifications.dailyCap}
            onChange={(e) => {
              updateSettings({
                notifications: {
                  ...settings.notifications,
                  dailyCap: Number(e.target.value),
                },
              });
            }}
            className="px-2 py-1 rounded-md border border-input bg-background text-sm"
          >
            <option value={1}>1 / day</option>
            <option value={2}>2 / day</option>
            <option value={3}>3 / day</option>
          </select>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-border/30">
          <div>
            <p className="font-medium">Quiet Hours</p>
            <p className="text-xs text-muted-foreground">Pause reminders overnight</p>
          </div>
          <Switch
            checked={settings.notifications.quietHoursEnabled}
            onCheckedChange={(quietHoursEnabled) => {
              updateSettings({
                notifications: {
                  ...settings.notifications,
                  quietHoursEnabled,
                },
              });
            }}
          />
        </div>

        {settings.notifications.quietHoursEnabled && (
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label htmlFor="quietStart" className="text-xs">Start</Label>
              <Input
                id="quietStart"
                type="time"
                value={settings.notifications.quietHoursStart}
                onChange={(e) =>
                  updateSettings({
                    notifications: {
                      ...settings.notifications,
                      quietHoursStart: e.target.value,
                    },
                  })
                }
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="quietEnd" className="text-xs">End</Label>
              <Input
                id="quietEnd"
                type="time"
                value={settings.notifications.quietHoursEnd}
                onChange={(e) =>
                  updateSettings({
                    notifications: {
                      ...settings.notifications,
                      quietHoursEnd: e.target.value,
                    },
                  })
                }
              />
            </div>
          </div>
        )}
      </div>

      <div className="space-y-3 p-4 rounded-lg bg-muted/20 border border-border/30">
        <div>
          <p className="font-medium">Feature Reminder Categories</p>
          <p className="text-xs text-muted-foreground">Choose which reminders keep you engaged through the week</p>
        </div>

        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
          {REMINDER_CATEGORY_ORDER.map((category) => {
            const label = REMINDER_CATEGORY_LABELS[category];
            return (
              <div key={category} className="flex items-center justify-between gap-3 p-2 rounded-md bg-background/60 border border-border/20">
                <div>
                  <p className="text-sm font-medium">{label.title}</p>
                  <p className="text-xs text-muted-foreground">{label.description}</p>
                </div>
                <Switch
                  checked={settings.notifications.categories[category]}
                  onCheckedChange={(checked) => {
                    updateSettings({
                      notifications: {
                        ...settings.notifications,
                        categories: {
                          ...settings.notifications.categories,
                          [category]: checked,
                        },
                      },
                    });
                  }}
                />
              </div>
            );
          })}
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
