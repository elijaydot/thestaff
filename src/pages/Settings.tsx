import { useState, useEffect } from "react";
import { Settings as SettingsIcon, Bell, Palette, Shield, Info, Download, Trash2, Moon, Sun, Monitor, LogOut, User, Cloud, BellRing } from "lucide-react";
import { useGratitude } from "@/contexts/GratitudeContext";
import { useAuth } from "@/contexts/AuthContext";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StaffDesignSelector, StaffDesign } from "@/components/StaffDesignSelector";
import { StaffLogo } from "@/components/StaffLogo";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

export default function SettingsPage() {
  const { settings, updateSettings, exportData, clearAllData, entries, syncing } = useGratitude();
  const { user, signOut } = useAuth();
  const { toast } = useToast();
  const { isSupported, permission, requestPermission, scheduleReminder, sendTestNotification } = usePushNotifications();
  
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  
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
              <div className="flex items-center justify-between pt-2 border-t border-border/30">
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
                  className="px-3 py-1 rounded-md border border-input bg-background text-sm"
                />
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
        </section>
        
        {/* Appearance Section */}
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
        </section>
        
        {/* Privacy Section */}
        <section className="parchment-bg rounded-xl p-6 border border-border/30 space-y-4">
          <div className="flex items-center gap-3 mb-4">
            <Shield className="w-5 h-5 text-accent" />
            <h2 className="font-display text-lg font-semibold">Privacy & Data</h2>
          </div>
          
          <div className="space-y-4">
            <Button 
              variant="outline" 
              className="w-full justify-start gap-2" 
              onClick={handleExport}
            >
              <Download className="w-4 h-4" />
              Export All Data (JSON)
            </Button>
            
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
        
        {/* Account Section */}
        <section className="parchment-bg rounded-xl p-6 border border-border/30 space-y-4">
          <div className="flex items-center gap-3 mb-4">
            <User className="w-5 h-5 text-accent" />
            <h2 className="font-display text-lg font-semibold">Account</h2>
          </div>
          
          {user && (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border/30">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center">
                    <User className="w-5 h-5 text-accent" />
                  </div>
                  <div>
                    <p className="font-medium">{user.email}</p>
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <Cloud className="w-3 h-3" />
                      {syncing ? "Syncing..." : "Synced to cloud"}
                    </p>
                  </div>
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
            </div>
          )}
        </section>
        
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
                <p className="text-sm text-muted-foreground">Version 1.0</p>
              </div>
            </div>
            
            <blockquote className="text-sm italic text-muted-foreground max-w-md mx-auto">
              "Your rod and your staff, they comfort me." — Psalm 23:4
            </blockquote>
            
            <p className="text-xs text-muted-foreground">
              A sacred space for thanksgiving. Built with reverence, for His glory.
            </p>
          </div>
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
