import { useState, useEffect } from "react";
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
  Heart,
  FileText,
  MessageSquare,
  Loader2,
  PartyPopper,
  Brain
} from "lucide-react";
import { useGratitude } from "@/contexts/GratitudeContext";
import { useAuth } from "@/contexts/AuthContext";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { StaffDesignSelector, StaffDesign } from "@/components/StaffDesignSelector";
import { StaffLogo } from "@/components/StaffLogo";
import { ColorPicker } from "@/components/ColorPicker";
import { ProfileSection } from "@/components/ProfileSection";
import { SmartReminders } from "@/components/settings/SmartReminders";
import { StreakShield } from "@/components/gamification/StreakShield";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { Link } from "react-router-dom";
import { exportToPdf } from "@/lib/pdfExport";
import { BibleVersion } from "@/types/gratitude";
import { CelebrationType } from "@/components/GoalCelebration";

const DAYS_OF_WEEK = [
  { value: 0, label: "Sun" },
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
];

const BIBLE_TRANSLATIONS: { value: BibleVersion; label: string }[] = [
  { value: "ESV", label: "ESV (English Standard Version)" },
  { value: "NIV", label: "NIV (New International Version)" },
  { value: "KJV", label: "KJV (King James Version)" },
  { value: "NKJV", label: "NKJV (New King James Version)" },
  { value: "NLT", label: "NLT (New Living Translation)" },
  { value: "NASB", label: "NASB (New American Standard)" },
  { value: "MSG", label: "MSG (The Message)" },
  { value: "AMP", label: "AMP (Amplified Bible)" },
  { value: "AMPC", label: "AMPC (Amplified Classic)" },
  { value: "TPT", label: "TPT (The Passion Translation)" },
];

export default function SettingsPage() {
  const { settings, updateSettings, exportData, clearAllData, entries, syncing } = useGratitude();
  const { user, signOut } = useAuth();
  const { toast } = useToast();
  const { isSupported, permission, requestPermission, scheduleReminder, sendTestNotification } = usePushNotifications();
  
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  const [goalAnimation, setGoalAnimation] = useState<CelebrationType>(
    (localStorage.getItem('gratitudeGoalAnimation') as CelebrationType) || 'confetti'
  );

  // Apply accent color to CSS custom property
  useEffect(() => {
    const accentColor = settings.appearance.accentColor || '38 70% 50%';
    document.documentElement.style.setProperty('--accent', accentColor);
    document.documentElement.style.setProperty('--ring', accentColor);
    document.documentElement.style.setProperty('--gold-glow', accentColor);
    document.documentElement.style.setProperty('--staff-mark', accentColor);
  }, [settings.appearance.accentColor]);

  // Schedule notifications when settings change
  useEffect(() => {
    if (settings.notifications.enabled && permission === 'granted') {
      scheduleReminder(settings.notifications.reminderTime, true);
    }
  }, [settings.notifications.enabled, settings.notifications.reminderTime, permission, scheduleReminder]);
  
  const handleExport = () => {
    const data = exportData();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `the-staff-export-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    toast({
      title: "Export complete",
      description: `Exported ${entries.length} gratitude entries`,
    });
  };
  
  const handleClearData = () => {
    clearAllData();
    setShowDeleteConfirm(false);
    toast({
      title: "Data cleared",
      description: "All your data has been removed",
      variant: "destructive",
    });
  };
  
  const handleThemeChange = (theme: 'light' | 'dark' | 'auto') => {
    updateSettings({
      appearance: { ...settings.appearance, theme }
    });
    
    // Apply theme
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else if (theme === 'light') {
      root.classList.remove('dark');
    } else {
      // Auto - check system preference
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

  return (
    <div className="min-h-full">
      {/* Header */}
      <header className="bg-gradient-to-b from-accent/5 to-transparent px-4 py-8 md:py-12">
        <div className="max-w-2xl mx-auto text-center space-y-2">
          <SettingsIcon className="w-8 h-8 text-accent mx-auto mb-2" />
          <h1 className="text-2xl md:text-3xl font-display font-bold">
            <span className="gold-text">Settings</span>
          </h1>
          <p className="text-muted-foreground">
            Customize your gratitude journey
          </p>
        </div>
      </header>
      
      <div className="max-w-2xl mx-auto px-4 pb-8 space-y-6">
        {/* Profile Section - Only show when logged in */}
        {user && (
          <section className="parchment-bg rounded-xl p-6 border border-border/30 space-y-4">
            <div className="flex items-center gap-3 mb-4">
              <User className="w-5 h-5 text-accent" />
              <h2 className="font-display text-lg font-semibold">Your Profile</h2>
            </div>
            
            <ProfileSection />
          </section>
        )}

        {/* Notifications Section */}
        <section className="parchment-bg rounded-xl p-6 border border-border/30 space-y-4">
          <div className="flex items-center gap-3 mb-4">
            <Bell className="w-5 h-5 text-accent" />
            <h2 className="font-display text-lg font-semibold">Notifications</h2>
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="notifications" className="font-medium">Daily Reminder</Label>
              <p className="text-sm text-muted-foreground">Get reminded to record your gratitude</p>
            </div>
            <Switch
              id="notifications"
              checked={settings.notifications.enabled}
              onCheckedChange={async (checked) => {
                if (checked && permission !== 'granted') {
                  const granted = await requestPermission();
                  if (!granted) return;
                }
                updateSettings({ 
                  notifications: { ...settings.notifications, enabled: checked } 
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
                </div>
                <input
                  type="time"
                  value={settings.notifications.reminderTime}
                  onChange={(e) => 
                    updateSettings({ 
                      notifications: { ...settings.notifications, reminderTime: e.target.value } 
                    })
                  }
                  className="px-3 py-1.5 rounded-md border border-input bg-background text-sm"
                />
              </div>
              
              {/* Sabbath Mode */}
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
              
              <Button
                variant="outline"
                size="sm"
                className="gap-2"
                onClick={sendTestNotification}
              >
                <BellRing className="w-4 h-4" />
                Send Test Notification
              </Button>
            </>
          )}
          
          {!isSupported && (
            <p className="text-xs text-muted-foreground">
              Push notifications are not supported in this browser.
            </p>
          )}
          
          {/* Smart Reminders */}
          {user && settings.notifications.enabled && (
            <div className="pt-4 border-t border-border/30">
              <SmartReminders />
            </div>
          )}
        </section>
        
        {/* Streak Protection */}
        {user && (
          <section className="parchment-bg rounded-xl p-6 border border-border/30">
            <div className="flex items-center gap-3 mb-4">
              <Shield className="w-5 h-5 text-blue-500" />
              <h2 className="font-display text-lg font-semibold">Streak Protection</h2>
            </div>
            <StreakShield />
          </section>
        )}
        <section className="parchment-bg rounded-xl p-6 border border-border/30 space-y-4">
          <div className="flex items-center gap-3 mb-4">
            <Palette className="w-5 h-5 text-accent" />
            <h2 className="font-display text-lg font-semibold">Appearance</h2>
          </div>
          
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

          {/* Accent Color Picker */}
          <div className="pt-4 border-t border-border/30 space-y-3">
            <Label className="font-medium">Accent Color</Label>
            <p className="text-sm text-muted-foreground">Customize the accent color throughout the app</p>
            <ColorPicker
              value={settings.appearance.accentColor || '38 70% 50%'}
              onChange={handleAccentColorChange}
            />
          </div>
          
          {/* Staff Design Selection */}
          <div className="pt-4 border-t border-border/30 space-y-3">
            <Label className="font-medium">Staff Design</Label>
            <p className="text-sm text-muted-foreground">Choose your shepherd's staff style</p>
            <StaffDesignSelector
              value={settings.appearance.staffDesign || 'classic'}
              onChange={(design: StaffDesign) => 
                updateSettings({ 
                  appearance: { ...settings.appearance, staffDesign: design } 
                })
              }
            />
          </div>
          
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

          {/* Goal Celebration Settings */}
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
        </section>

        {/* Scripture Section */}
        <section className="parchment-bg rounded-xl p-6 border border-border/30 space-y-4">
          <div className="flex items-center gap-3 mb-4">
            <BookOpen className="w-5 h-5 text-accent" />
            <h2 className="font-display text-lg font-semibold">Scripture</h2>
          </div>
          
          <div className="space-y-4">
            <div>
              <Label className="font-medium">Preferred Bible Translation</Label>
              <p className="text-sm text-muted-foreground mb-2">Choose your preferred version for the Verse of the Day</p>
              <Select 
                value={settings.scripture?.preferredVersion || "ESV"}
                onValueChange={(value) => handleBibleVersionChange(value as BibleVersion)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {BIBLE_TRANSLATIONS.map((translation) => (
                    <SelectItem key={translation.value} value={translation.value}>
                      {translation.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <Separator />
            
            <div className="flex items-center justify-between">
              <div>
                <Label className="font-medium">Verse of the Day</Label>
                <p className="text-sm text-muted-foreground">Show daily scripture on home page</p>
              </div>
              <Switch 
                checked={settings.scripture?.showVerseOfTheDay ?? true}
                onCheckedChange={(checked) => 
                  updateSettings({
                    scripture: { ...settings.scripture, showVerseOfTheDay: checked }
                  })
                }
              />
            </div>
            
            <Link
              to="/"
              className="flex items-center gap-2 text-sm text-accent hover:underline"
            >
              <Heart className="w-4 h-4" />
              View favorite verses
              <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
        </section>
        
        {/* Privacy Section */}
        <section className="parchment-bg rounded-xl p-6 border border-border/30 space-y-4">
          <div className="flex items-center gap-3 mb-4">
            <Shield className="w-5 h-5 text-accent" />
            <h2 className="font-display text-lg font-semibold">Privacy & Data</h2>
          </div>
          
          <div className="space-y-3">
            <Button 
              variant="outline" 
              className="w-full justify-start gap-2" 
              onClick={handleExport}
            >
              <Download className="w-4 h-4" />
              Export All Data (JSON)
            </Button>
            
            <Button 
              variant="outline" 
              className="w-full justify-start gap-2"
              disabled={exportingPdf || entries.length === 0}
              onClick={async () => {
                setExportingPdf(true);
                try {
                  await exportToPdf(entries, "My Gratitude Journal");
                  toast({
                    title: "PDF exported",
                    description: `Created a beautifully formatted PDF with ${entries.length} entries`,
                  });
                } catch (error) {
                  toast({
                    title: "Export failed",
                    description: "Could not generate PDF. Please try again.",
                    variant: "destructive",
                  });
                } finally {
                  setExportingPdf(false);
                }
              }}
            >
              {exportingPdf ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileText className="w-4 h-4" />
              )}
              {exportingPdf ? "Generating PDF..." : "Export as PDF"}
            </Button>
            
            <Separator />
            
            <Button 
              variant="destructive" 
              className="w-full justify-start gap-2"
              onClick={() => setShowDeleteConfirm(true)}
            >
              <Trash2 className="w-4 h-4" />
              Delete All Data
            </Button>
          </div>
          
          <p className="text-xs text-muted-foreground">
            {user ? "Your data syncs to the cloud automatically." : "Your data is stored locally on this device."} Export regularly to back up your entries.
          </p>
        </section>
        
        {/* Account Section - Only show sign in/out, not profile */}
        {!user && (
          <section className="parchment-bg rounded-xl p-6 border border-border/30 space-y-4">
            <div className="flex items-center gap-3 mb-4">
              <User className="w-5 h-5 text-accent" />
              <h2 className="font-display text-lg font-semibold">Account</h2>
            </div>
            
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Sign in to sync your gratitude entries across all your devices.
              </p>
              <Link to="/auth">
                <Button className="w-full gap-2">
                  <User className="w-4 h-4" />
                  Sign In / Sign Up
                </Button>
              </Link>
            </div>
          </section>
        )}

        {/* Sync Status for logged in users */}
        {user && (
          <section className="parchment-bg rounded-xl p-6 border border-border/30 space-y-4">
            <div className="flex items-center gap-3 mb-4">
              <Cloud className="w-5 h-5 text-accent" />
              <h2 className="font-display text-lg font-semibold">Sync & Account</h2>
            </div>
            
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="p-3 rounded-lg bg-muted/30 border border-border/30">
                <p className="text-2xl font-display font-bold">{entries.length}</p>
                <p className="text-xs text-muted-foreground">Entries</p>
              </div>
              <div className="p-3 rounded-lg bg-muted/30 border border-border/30">
                <p className="text-2xl font-display font-bold text-green-500">
                  {syncing ? "..." : "✓"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {syncing ? "Syncing" : "Backed up"}
                </p>
              </div>
            </div>
            
            <Button
              variant="outline"
              className="w-full justify-start gap-2"
              onClick={signOut}
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </Button>
          </section>
        )}
        
        {/* About Section */}
        <section className="parchment-bg rounded-xl p-6 border border-border/30 space-y-4">
          <div className="flex items-center gap-3 mb-4">
            <Info className="w-5 h-5 text-accent" />
            <h2 className="font-display text-lg font-semibold">About</h2>
          </div>
          
          <div className="text-center space-y-4">
            <div className="flex flex-col items-center gap-3">
              <StaffLogo size="lg" />
              <div>
                <h3 className="font-display text-xl font-bold gold-text">THE STAFF</h3>
                <p className="text-sm text-muted-foreground">Version 1.0.0</p>
              </div>
            </div>
            
            <blockquote className="text-sm italic text-muted-foreground max-w-md mx-auto py-4 border-y border-border/30">
              "Your rod and your staff, they comfort me." — Psalm 23:4
            </blockquote>
            
            <p className="text-sm text-muted-foreground">
              A sacred space for thanksgiving. THE STAFF helps you cultivate a heart of gratitude, 
              track your prayer journey, and reflect on God's faithfulness in your life.
            </p>
          </div>
          
          <Separator />
          
          <div className="space-y-2">
            <a 
              href="mailto:feedback@thestaff.app" 
              className="flex items-center gap-2 p-3 rounded-lg hover:bg-muted/30 transition-colors"
            >
              <MessageSquare className="w-4 h-4 text-accent" />
              <span className="text-sm">Send Feedback</span>
              <ExternalLink className="w-3 h-3 ml-auto text-muted-foreground" />
            </a>
            <a 
              href="#" 
              className="flex items-center gap-2 p-3 rounded-lg hover:bg-muted/30 transition-colors"
            >
              <Shield className="w-4 h-4 text-accent" />
              <span className="text-sm">Privacy Policy</span>
              <ExternalLink className="w-3 h-3 ml-auto text-muted-foreground" />
            </a>
            <a 
              href="#" 
              className="flex items-center gap-2 p-3 rounded-lg hover:bg-muted/30 transition-colors"
            >
              <FileText className="w-4 h-4 text-accent" />
              <span className="text-sm">Terms of Service</span>
              <ExternalLink className="w-3 h-3 ml-auto text-muted-foreground" />
            </a>
          </div>
          
          <p className="text-xs text-muted-foreground text-center pt-4">
            Built with reverence, for His glory. ✝️
          </p>
        </section>
      </div>
      
      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete All Data?</DialogTitle>
            <DialogDescription>
              This will permanently delete all {entries.length} gratitude entries and your settings. 
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteConfirm(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleClearData}>
              Delete Everything
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
