import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { 
  Settings as SettingsIcon, 
  Bell, 
  Palette, 
  Shield, 
  Info, 
  Download, 
  Trash2, 
  Moon, 
  Sun, 
  Monitor, 
  LogOut, 
  User, 
  Cloud, 
  BellRing,
  BookOpen,
  Calendar,
  ExternalLink,
  FileText,
  MessageSquare,
  Loader2,
  PartyPopper,
  ChevronRight,
  ChevronLeft,
  Tags,
  Sparkles,
  ShieldCheck
} from "lucide-react";
import { useGratitude } from "@/contexts/GratitudeContext";
import { useSmartFeatures } from "@/contexts/SmartFeaturesContext";
import { useAuth } from "@/contexts/AuthContext";
import { useNativePushNotifications } from "@/hooks/useNativePushNotifications";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { StaffLogo } from "@/components/StaffLogo";
import { ColorPicker } from "@/components/ColorPicker";
import { ProfileSection } from "@/components/ProfileSection";
import { SmartReminders } from "@/components/settings/SmartReminders";
import { StreakShield } from "@/components/gamification/StreakShield";
import { CustomCategoriesManager } from "@/components/settings/CustomCategoriesManager";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { exportToPdf } from "@/lib/pdfExport";
import { downloadCsv } from "@/lib/csvExport";
import { saveBlobFile } from "@/lib/fileSave";
import { BibleVersion } from "@/types/gratitude";
import { BIBLE_TRANSLATIONS, normalizePreferredBibleVersion } from "@/lib/bibleVersions";
import { CelebrationType } from "@/components/GoalCelebration";
import { clearAllStoredStreakShieldUsage } from "@/lib/streakShield";

type SettingsSection = 'main' | 'profile' | 'notifications' | 'appearance' | 'categories' | 'scripture' | 'gamification' | 'data' | 'about';

const DAYS_OF_WEEK = [
  { value: 0, label: "Sun" },
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
];

const SETTINGS_CATEGORIES = [
  { id: 'profile' as const, icon: User, label: 'Profile', description: 'Name, avatar, and account' },
  { id: 'notifications' as const, icon: Bell, label: 'Notifications', description: 'Reminders and alerts' },
  { id: 'appearance' as const, icon: Palette, label: 'Appearance', description: 'Theme, colors, and fonts' },
  { id: 'categories' as const, icon: Tags, label: 'Categories', description: 'Manage gratitude categories' },
  { id: 'scripture' as const, icon: BookOpen, label: 'Scripture', description: 'Bible version and verse settings' },
  { id: 'gamification' as const, icon: Shield, label: 'Streaks & Goals', description: 'Streak shield and celebrations' },
  { id: 'data' as const, icon: Download, label: 'Data & Privacy', description: 'Export, sync, and privacy' },
  { id: 'about' as const, icon: Info, label: 'About', description: 'App info and support' },
];

function AIPrivacyButton() {
  const { openConsent } = useSmartFeatures();
  return (
    <button
      onClick={openConsent}
      className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors"
    >
      <span className="text-sm flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-muted-foreground" />
        AI Privacy Notice
      </span>
      <ChevronRight className="w-4 h-4 text-muted-foreground" />
    </button>
  );
}

function SmartFeaturesToggle() {
  const { isEnabled, toggle } = useSmartFeatures();
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center">
          <Sparkles className="w-5 h-5 text-accent" />
        </div>
        <div>
          <Label htmlFor="smart-features" className="font-medium">Smart Features</Label>
          <p className="text-sm text-muted-foreground">AI-powered insights and personalization</p>
        </div>
      </div>
      <Switch
        id="smart-features"
        checked={isEnabled}
        onCheckedChange={toggle}
      />
    </div>
  );
}

export default function SettingsPage() {
  const { settings, updateSettings, entries, syncing } = useGratitude();
  const { user, signOut } = useAuth();
  const { toast } = useToast();
  const {
    isSupported,
    permission,
    scheduleReminder,
    sendTestNotification,
    getNotificationDiagnostics,
  } = useNativePushNotifications();
  const [searchParams] = useSearchParams();
  
  const [activeSection, setActiveSection] = useState<SettingsSection>('main');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingCsv, setExportingCsv] = useState(false);
  const [exportingJson, setExportingJson] = useState(false);

  const [goalAnimation, setGoalAnimation] = useState<CelebrationType>(
    (localStorage.getItem('gratitudeGoalAnimation') as CelebrationType) || 'confetti'
  );
  const showNotificationDebugActions =
    import.meta.env.DEV || import.meta.env.VITE_ENABLE_NOTIFICATION_DEBUG === 'true';

  useEffect(() => {
    const accentColor = settings.appearance.accentColor || '38 70% 50%';
    document.documentElement.style.setProperty('--accent', accentColor);
    document.documentElement.style.setProperty('--ring', accentColor);
    document.documentElement.style.setProperty('--gold-glow', accentColor);
    document.documentElement.style.setProperty('--staff-mark', accentColor);
  }, [settings.appearance.accentColor]);

  useEffect(() => {
    const section = searchParams.get('section');
    if (!section) return;

    const isValidSection = section === 'main' || SETTINGS_CATEGORIES.some((category) => category.id === section);
    if (!isValidSection) return;

    setActiveSection(section as SettingsSection);
  }, [searchParams]);

  useEffect(() => {
    if (settings.notifications.enabled) {
      scheduleReminder(settings.notifications.reminderTime, true, settings.notifications);
    }
  }, [settings.notifications, scheduleReminder]);
  
  const handleExportCsv = async () => {
    setExportingCsv(true);
    try {
      await downloadCsv(entries);
      updateSettings({
        privacy: { ...settings.privacy, exportFormat: 'csv' }
      });
      toast({
        title: "CSV exported",
        description: `Exported ${entries.length} gratitude entries`,
      });
    } catch {
      toast({ title: "Export failed", variant: "destructive" });
    } finally {
      setExportingCsv(false);
    }
  };

  const runNotificationDiagnostics = async () => {
    const diagnostics = await getNotificationDiagnostics();
    console.log('Notification diagnostics:', diagnostics);

    const pendingText =
      typeof diagnostics.pendingCount === 'number'
        ? `pending: ${diagnostics.pendingCount}`
        : 'pending: n/a';

    toast({
      title: 'Notification Diagnostics',
      description: `${diagnostics.platform.os} | native: ${String(diagnostics.platform.isNative)} | push: ${diagnostics.permissions.pushPermission} | local: ${diagnostics.permissions.localDisplayPermission || 'n/a'} | ${pendingText}`,
    });
  };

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

  const applyReminderTime = (rawValue: string, rawValueAsNumber?: number) => {
    const nextTime = normalizeTimeValue(rawValue, rawValueAsNumber);
    if (!nextTime) return;

    const nextNotifications = {
      ...settings.notifications,
      reminderTime: nextTime,
    };

    updateSettings({
      notifications: nextNotifications,
    });

    if (nextNotifications.enabled) {
      void scheduleReminder(nextTime, true, nextNotifications);
    }

    toast({
      title: 'Reminder time updated',
      description: `Daily reminder set to ${nextTime}.`,
    });
  };
  
  const handleClearData = () => {
    localStorage.removeItem('gratitude_entries');
    localStorage.removeItem('user_settings');
    localStorage.removeItem('current_streak');
    clearAllStoredStreakShieldUsage();
    setShowDeleteConfirm(false);
    toast({
      title: "Local data cleared",
      description: "Local cache has been cleared. Cloud data remains intact.",
      variant: "destructive",
    });
  };
  
  const handleThemeChange = (theme: 'light' | 'dark' | 'auto') => {
    updateSettings({
      appearance: { ...settings.appearance, theme }
    });
    
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else if (theme === 'light') {
      root.classList.remove('dark');
    } else {
      if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    }
  };

  const handleAccentColorChange = (color: string) => {
    updateSettings({
      appearance: { ...settings.appearance, accentColor: color }
    });
  };

  const handleBibleVersionChange = (version: BibleVersion) => {
    updateSettings({
      scripture: { ...settings.scripture, preferredVersion: version }
    });
    toast({
      title: "Bible version updated",
      description: `Verse of the Day will now display in ${version}`,
    });
  };

  const selectedBibleVersion = normalizePreferredBibleVersion(settings.scripture.preferredVersion);

  const toggleSabbathDay = (day: number) => {
    const currentDays = settings.notifications.sabbathDays || [];
    const newDays = currentDays.includes(day)
      ? currentDays.filter(d => d !== day)
      : [...currentDays, day].sort();
    
    updateSettings({
      notifications: { ...settings.notifications, sabbathDays: newDays }
    });
  };

  const handleAnimationChange = (value: CelebrationType) => {
    setGoalAnimation(value);
    localStorage.setItem('gratitudeGoalAnimation', value);
    toast({ title: "Saved", description: "Celebration style updated." });
  };

  const handleExportPdf = async () => {
    setExportingPdf(true);
    try {
      await exportToPdf(entries);
      updateSettings({
        privacy: { ...settings.privacy, exportFormat: 'pdf' }
      });
      toast({ title: "PDF exported", description: "Your journal has been saved as PDF." });
    } catch {
      toast({ title: "Export failed", variant: "destructive" });
    } finally {
      setExportingPdf(false);
    }
  };

  const handleExportJson = async () => {
    setExportingJson(true);
    try {
      const payload = {
        exportedAt: new Date().toISOString(),
        entryCount: entries.length,
        entries,
        settings,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      await saveBlobFile(blob, `the-staff-journal-${new Date().toISOString().slice(0, 10)}.json`, {
        title: 'Export JSON',
        dialogTitle: 'Save JSON file',
        mimeType: 'application/json',
      });
      updateSettings({
        privacy: { ...settings.privacy, exportFormat: 'json' }
      });
      toast({ title: "JSON exported", description: "Your journal has been saved as JSON." });
    } catch {
      toast({ title: "Export failed", variant: "destructive" });
    } finally {
      setExportingJson(false);
    }
  };

  const renderMainMenu = () => (
    <div className="space-y-2">
      {SETTINGS_CATEGORIES.map((category) => {
        if (category.id === 'profile' && !user) return null;
        if (category.id === 'gamification' && !user) return null;
        
        return (
          <button
            key={category.id}
            onClick={() => setActiveSection(category.id)}
            className="w-full flex items-center justify-between p-4 rounded-xl parchment-bg border border-border/30 hover:border-accent/50 transition-all group"
          >
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center">
                <category.icon className="w-5 h-5 text-accent" />
              </div>
              <div className="text-left">
                <p className="font-medium">{category.label}</p>
                <p className="text-xs text-muted-foreground">{category.description}</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-accent transition-colors" />
          </button>
        );
      })}

      {user && (
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 text-destructive hover:text-destructive hover:bg-destructive/10 mt-4"
          onClick={signOut}
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </Button>
      )}
    </div>
  );

  const SectionHeader = ({ title }: { title: string }) => (
    <button
      onClick={() => setActiveSection('main')}
      className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-6"
    >
      <ChevronLeft className="w-5 h-5" />
      <span className="text-sm">Back</span>
      <span className="text-sm text-foreground font-medium ml-2">{title}</span>
    </button>
  );

  const renderProfileSection = () => (
    <div className="space-y-6">
      <SectionHeader title="Profile" />
      <ProfileSection />
    </div>
  );

  const renderNotificationsSection = () => (
    <div className="space-y-6">
      <SectionHeader title="Notifications" />
      
      <div className="parchment-bg rounded-xl p-6 border border-border/30 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <Label htmlFor="notifications" className="font-medium">Daily Reminder</Label>
            <p className="text-sm text-muted-foreground">Get reminded to record your gratitude</p>
          </div>
          <Switch
            id="notifications"
            checked={settings.notifications.enabled}
            onCheckedChange={async (checked) => {
              updateSettings({ 
                notifications: { ...settings.notifications, enabled: checked } 
              });

              // Trigger immediate scheduling update so native reminders stay in sync.
              void scheduleReminder(settings.notifications.reminderTime, checked, {
                ...settings.notifications,
                enabled: checked,
              });
            }}
          />
        </div>
        
        {settings.notifications.enabled && (
          <>
            <div className="flex items-center justify-between pt-4 border-t border-border/30">
              <div>
                <Label className="font-medium">Reminder Time</Label>
                <p className="text-sm text-muted-foreground">When to send the reminder</p>
                <p className="text-xs text-muted-foreground">Use 24-hour format (for example 21:30).</p>
              </div>
              <input
                type="time"
                value={settings.notifications.reminderTime}
                onInput={(e) =>
                  applyReminderTime(
                    (e.target as HTMLInputElement).value,
                    (e.target as HTMLInputElement).valueAsNumber
                  )
                }
                onChange={(e) =>
                  applyReminderTime(
                    e.target.value,
                    (e.target as HTMLInputElement).valueAsNumber
                  )
                }
                onBlur={(e) =>
                  applyReminderTime(
                    e.target.value,
                    (e.target as HTMLInputElement).valueAsNumber
                  )
                }
                className="px-3 py-1.5 rounded-md border border-input bg-background text-sm"
              />
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-border/30">
              <div>
                <Label className="font-medium">Reminder Frequency</Label>
                <p className="text-sm text-muted-foreground">How often reminders should repeat from your set time</p>
              </div>
              <Select
                value={settings.notifications.frequency}
                onValueChange={(value: 'daily' | 'every_6_hours') => {
                  const nextNotifications = {
                    ...settings.notifications,
                    frequency: value,
                  };

                  updateSettings({
                    notifications: nextNotifications,
                  });

                  if (nextNotifications.enabled) {
                    void scheduleReminder(nextNotifications.reminderTime, true, nextNotifications);
                  }
                }}
              >
                <SelectTrigger className="w-[190px]">
                  <SelectValue placeholder="Select frequency" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="every_6_hours">Every 6 Hours</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="pt-4 border-t border-border/30 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="sabbath" className="font-medium flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-accent" />
                    Sabbath Mode
                  </Label>
                  <p className="text-sm text-muted-foreground">Disable reminders on certain days</p>
                </div>
                <Switch
                  id="sabbath"
                  checked={settings.notifications.sabbathMode}
                  onCheckedChange={(checked) =>
                    updateSettings({
                      notifications: { ...settings.notifications, sabbathMode: checked }
                    })
                  }
                />
              </div>
              
              {settings.notifications.sabbathMode && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {DAYS_OF_WEEK.map((day) => (
                    <button
                      key={day.value}
                      onClick={() => toggleSabbathDay(day.value)}
                      className={cn(
                        "px-3 py-1.5 rounded-full text-sm font-medium transition-all",
                        (settings.notifications.sabbathDays || []).includes(day.value)
                          ? "bg-accent text-accent-foreground"
                          : "bg-muted/50 text-muted-foreground hover:bg-muted"
                      )}
                    >
                      {day.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            
            {showNotificationDebugActions && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2"
                  onClick={sendTestNotification}
                >
                  <BellRing className="w-4 h-4" />
                  Send Test Notification
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2"
                  onClick={runNotificationDiagnostics}
                >
                  <Info className="w-4 h-4" />
                  Run Notification Diagnostics
                </Button>
              </>
            )}
          </>
        )}
        
        {!isSupported && (
          <p className="text-xs text-muted-foreground">
            Push notifications are not supported in this browser.
          </p>
        )}
      </div>

      {user && settings.notifications.enabled && (
        <div className="parchment-bg rounded-xl p-6 border border-border/30">
          <SmartReminders />
        </div>
      )}
    </div>
  );

  const renderAppearanceSection = () => (
    <div className="space-y-6">
      <SectionHeader title="Appearance" />
      
      <div className="parchment-bg rounded-xl p-6 border border-border/30 space-y-6">
        {/* Theme */}
        <div className="space-y-2">
          <Label className="font-medium">Theme</Label>
          <div className="flex gap-2">
            {[
              { value: 'light', icon: Sun, label: 'Light' },
              { value: 'dark', icon: Moon, label: 'Dark' },
              { value: 'auto', icon: Monitor, label: 'Auto' },
            ].map(({ value, icon: Icon, label }) => (
              <button
                key={value}
                onClick={() => handleThemeChange(value as 'light' | 'dark' | 'auto')}
                className={cn(
                  "flex-1 flex flex-col items-center gap-2 p-4 rounded-lg border transition-all",
                  settings.appearance.theme === value
                    ? "border-accent bg-accent/10"
                    : "border-border/30 hover:border-accent/50"
                )}
              >
                <Icon className={cn(
                  "w-5 h-5",
                  settings.appearance.theme === value ? "text-accent" : "text-muted-foreground"
                )} />
                <span className="text-sm font-medium">{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Accent Color */}
        <div className="pt-4 border-t border-border/30 space-y-3">
          <Label className="font-medium">Accent Color</Label>
          <p className="text-sm text-muted-foreground">Customize the accent color throughout the app</p>
          <ColorPicker
            value={settings.appearance.accentColor || '38 70% 50%'}
            onChange={handleAccentColorChange}
          />
        </div>
        
        {/* Font Size */}
        <div className="pt-4 border-t border-border/30">
          <Label className="font-medium">Font Size</Label>
          <Select 
            value={settings.appearance.fontSize}
            onValueChange={(value) => 
              updateSettings({ 
                appearance: { ...settings.appearance, fontSize: value as 'small' | 'medium' | 'large' } 
              })
            }
          >
            <SelectTrigger className="w-full mt-2">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="small">Small</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="large">Large</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Goal Celebration */}
        <div className="pt-4 border-t border-border/30 space-y-3">
          <Label className="font-medium flex items-center gap-2">
            <PartyPopper className="w-4 h-4 text-accent" />
            Goal Celebration
          </Label>
          <p className="text-sm text-muted-foreground">Choose how to celebrate reaching your daily goal</p>
          <Select 
            value={goalAnimation}
            onValueChange={(value) => handleAnimationChange(value as CelebrationType)}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="confetti">🎉 Confetti Explosion</SelectItem>
              <SelectItem value="sparkles">✨ Gentle Sparkles</SelectItem>
              <SelectItem value="simple">🏆 Simple Dialog</SelectItem>
              <SelectItem value="none">🚫 No Animation</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );

  const renderScriptureSection = () => (
    <div className="space-y-6">
      <SectionHeader title="Scripture" />
      
      <div className="parchment-bg rounded-xl p-6 border border-border/30 space-y-4">
        <div>
          <Label className="font-medium">Preferred Bible Translation</Label>
          <p className="text-sm text-muted-foreground mb-2">Choose your preferred version for the Verse of the Day</p>
          <Select 
            value={selectedBibleVersion}
            onValueChange={(value) => handleBibleVersionChange(value as BibleVersion)}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {BIBLE_TRANSLATIONS.map((t) => (
                <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
        <div className="flex items-center justify-between pt-4 border-t border-border/30">
          <div>
            <Label htmlFor="verse-toggle" className="font-medium">Show Verse of the Day</Label>
            <p className="text-sm text-muted-foreground">Display an inspiring verse on the Today page</p>
          </div>
          <Switch
            id="verse-toggle"
            checked={settings.scripture.showVerseOfTheDay}
            onCheckedChange={(checked) =>
              updateSettings({
                scripture: { ...settings.scripture, showVerseOfTheDay: checked }
              })
            }
          />
        </div>
      </div>
    </div>
  );

  const renderCategoriesSection = () => (
    <div className="space-y-6">
      <SectionHeader title="Categories" />
      
      <div className="parchment-bg rounded-xl p-6 border border-border/30">
        <CustomCategoriesManager />
      </div>
    </div>
  );

  const renderGamificationSection = () => (
    <div className="space-y-6">
      <SectionHeader title="Streaks & Goals" />
      
      <div className="parchment-bg rounded-xl p-6 border border-border/30">
        <StreakShield />
      </div>
    </div>
  );

  const renderDataSection = () => (
    <div className="space-y-6">
      <SectionHeader title="Data & Privacy" />
      
      <div className="parchment-bg rounded-xl p-6 border border-border/30 space-y-4">
        {/* Smart Features Toggle */}
        <SmartFeaturesToggle />
        <Separator />

        {/* Cloud sync status */}
        {user && (
          <>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Cloud className={cn("w-5 h-5", syncing ? "text-accent animate-pulse" : "text-green-500")} />
                <div>
                  <p className="font-medium">Cloud Sync</p>
                  <p className="text-sm text-muted-foreground">
                    {syncing ? "Syncing..." : "All data synced automatically"}
                  </p>
                </div>
              </div>
              <span className="text-xs px-2 py-1 rounded-full bg-green-500/10 text-green-600 font-medium">Active</span>
            </div>
            <p className="text-xs text-muted-foreground pl-8">
              Your entries sync automatically when you're signed in. No setup needed.
            </p>
            <Separator />
          </>
        )}

        <div className="space-y-3">
          <p className="font-medium">Export Data</p>
          <p className="text-xs text-muted-foreground mb-2">
            Download your {entries.length} entries. CSV includes: Date, Content, Categories, Scripture, Prayer status.
          </p>
          <div className="space-y-2">
            <Label className="font-medium">Preferred Export Format</Label>
            <Select
              value={settings.privacy.exportFormat}
              onValueChange={(value) =>
                updateSettings({
                  privacy: { ...settings.privacy, exportFormat: value as 'csv' | 'json' | 'pdf' }
                })
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="csv">CSV</SelectItem>
                <SelectItem value="pdf">PDF</SelectItem>
                <SelectItem value="json">JSON</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1 gap-2" onClick={handleExportCsv} disabled={exportingCsv || entries.length === 0}>
              {exportingCsv ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              CSV
            </Button>
            <Button variant="outline" className="flex-1 gap-2" onClick={handleExportPdf} disabled={exportingPdf || entries.length === 0}>
              {exportingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
              PDF
            </Button>
            <Button variant="outline" className="flex-1 gap-2" onClick={handleExportJson} disabled={exportingJson || entries.length === 0}>
              {exportingJson ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
              JSON
            </Button>
          </div>
        </div>

        <Separator />

        <div className="space-y-3">
          <p className="font-medium text-destructive">Danger Zone</p>
          <Button
            variant="destructive"
            className="w-full gap-2"
            onClick={() => setShowDeleteConfirm(true)}
          >
            <Trash2 className="w-4 h-4" />
            Clear Local Cache
          </Button>
          <p className="text-xs text-muted-foreground">
            Clears locally cached data. Your cloud-synced entries remain safe.
          </p>
        </div>
      </div>
    </div>
  );

  const renderAboutSection = () => (
    <div className="space-y-6">
      <SectionHeader title="About" />
      
      <div className="parchment-bg rounded-xl p-6 border border-border/30 space-y-6">
        <div className="flex flex-col items-center text-center space-y-4">
          <StaffLogo size="lg" />
          <div>
            <h3 className="font-display text-xl font-bold gold-text">THE STAFF</h3>
            <p className="text-sm text-muted-foreground">Gratitude Journal</p>
            <p className="text-xs text-muted-foreground mt-1">Version 2.0.0</p>
          </div>
        </div>

        <Separator />

        <div className="space-y-3">
          <p className="text-sm text-muted-foreground text-center italic">
            "The Lord is my shepherd, I shall not want."
            <br />— Psalm 23:1
          </p>
        </div>

        <div className="space-y-1">
          <Link 
            to="/terms?from=settings-about"
            className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors"
          >
            <span className="text-sm flex items-center gap-2">
              <FileText className="w-4 h-4 text-muted-foreground" />
              Terms of Service
            </span>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </Link>
          <Link 
            to="/privacy?from=settings-about"
            className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors"
          >
            <span className="text-sm flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-muted-foreground" />
              Privacy Policy
            </span>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </Link>
          <a 
            href="mailto:support@thestaffjournal.app?subject=The%20Staff%20Support%20Request" 
            className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors"
          >
            <span className="text-sm flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-muted-foreground" />
              Contact Support (24-48h)
            </span>
            <ExternalLink className="w-4 h-4 text-muted-foreground" />
          </a>
          <AIPrivacyButton />
        </div>

        <div className="rounded-lg border border-border/40 bg-muted/20 p-3 text-xs text-muted-foreground space-y-1.5">
          <p>Need help with billing, account access, export, or privacy requests?</p>
          <p>Email support@thestaffjournal.app with your account email and device details.</p>
        </div>

        <p className="text-xs text-center text-muted-foreground font-medium tracking-wide">
          All rights reserved. LIDEON Technologies for Grateful hearts.
        </p>
      </div>
    </div>
  );

  const renderSection = () => {
    switch (activeSection) {
      case 'profile': return renderProfileSection();
      case 'notifications': return renderNotificationsSection();
      case 'appearance': return renderAppearanceSection();
      case 'categories': return renderCategoriesSection();
      case 'scripture': return renderScriptureSection();
      case 'gamification': return renderGamificationSection();
      case 'data': return renderDataSection();
      case 'about': return renderAboutSection();
      default: return renderMainMenu();
    }
  };

  return (
    <div className="page-shell">
      <header className="page-hero">
        <div className="page-hero-inner max-w-2xl text-center space-y-2">
          <SettingsIcon className="w-8 h-8 text-accent mx-auto mb-2" />
          <h1 className="text-2xl md:text-3xl font-display font-bold">
            <span className="gold-text">Settings</span>
          </h1>
          <p className="text-muted-foreground">
            Customize your gratitude journey
          </p>
        </div>
      </header>
      
      <div className="page-content max-w-2xl">
        {renderSection()}
      </div>

      <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Clear Local Cache?</DialogTitle>
            <DialogDescription>
              This will clear locally cached data. Your {entries.length} cloud-synced entries will remain safe and will re-sync when you open the app.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteConfirm(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleClearData}>
              Clear Cache
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
