import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, ShieldCheck, ShieldX, Sparkles, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAchievements } from '@/hooks/useAchievements';
import { useGratitude } from '@/contexts/GratitudeContext';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

interface StreakShieldProps {
  className?: string;
  compact?: boolean;
}

export function StreakShield({ className, compact = false }: StreakShieldProps) {
  const { isStreakShieldAvailable, activateStreakShield } = useAchievements();
  const { streak } = useGratitude();
  const [showConfirm, setShowConfirm] = useState(false);
  const [isUsing, setIsUsing] = useState(false);
  
  const shieldAvailable = isStreakShieldAvailable();
  const today = format(new Date(), 'yyyy-MM-dd');
  const hasEntryToday = streak.lastEntryDate === today;
  
  // Only show if user has a streak worth protecting and hasn't journaled today
  const shouldShowWarning = streak.currentStreak >= 3 && !hasEntryToday;

  const handleUseShield = useCallback(async () => {
    setIsUsing(true);
    const success = await activateStreakShield();
    setIsUsing(false);
    setShowConfirm(false);
    
    if (success) {
      // Celebration animation handled by toast
    }
  }, [useStreakShield]);

  if (compact) {
    return (
      <div className={cn("flex items-center gap-2", className)}>
        <div className={cn(
          "w-8 h-8 rounded-full flex items-center justify-center",
          shieldAvailable 
            ? "bg-blue-500/20" 
            : "bg-muted"
        )}>
          {shieldAvailable ? (
            <Shield className="w-4 h-4 text-blue-500" />
          ) : (
            <ShieldX className="w-4 h-4 text-muted-foreground" />
          )}
        </div>
        <div className="text-xs">
          <p className="font-medium">
            {shieldAvailable ? "Shield Ready" : "Shield Used"}
          </p>
          <p className="text-muted-foreground">
            {shieldAvailable ? "1 available" : "Resets weekly"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("space-y-4", className)}>
      {/* Main shield display */}
      <div className={cn(
        "p-4 rounded-xl border transition-all duration-300",
        shieldAvailable
          ? "bg-gradient-to-br from-blue-500/10 to-transparent border-blue-500/30"
          : "bg-muted/30 border-border/30"
      )}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <motion.div
              className={cn(
                "w-12 h-12 rounded-full flex items-center justify-center",
                shieldAvailable ? "bg-blue-500/20" : "bg-muted"
              )}
              animate={shieldAvailable ? {
                boxShadow: [
                  "0 0 0 0 rgba(59, 130, 246, 0)",
                  "0 0 0 8px rgba(59, 130, 246, 0.1)",
                  "0 0 0 0 rgba(59, 130, 246, 0)",
                ],
              } : {}}
              transition={{ duration: 2, repeat: Infinity }}
            >
              {shieldAvailable ? (
                <Shield className="w-6 h-6 text-blue-500" />
              ) : (
                <ShieldX className="w-6 h-6 text-muted-foreground" />
              )}
            </motion.div>
            
            <div>
              <h3 className="font-display font-bold">Streak Shield</h3>
              <p className="text-sm text-muted-foreground">
                {shieldAvailable 
                  ? "Protect your streak once per week"
                  : "Used this week - resets on Sunday"}
              </p>
            </div>
          </div>
          
          <div className={cn(
            "px-3 py-1 rounded-full text-sm font-medium",
            shieldAvailable 
              ? "bg-blue-500/20 text-blue-500" 
              : "bg-muted text-muted-foreground"
          )}>
            {shieldAvailable ? "Available" : "Used"}
          </div>
        </div>
      </div>

      {/* Warning when streak at risk */}
      <AnimatePresence>
        {shouldShowWarning && shieldAvailable && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="p-4 rounded-xl bg-orange-500/10 border border-orange-500/30">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-orange-500 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-medium text-orange-500">
                    Your {streak.currentStreak}-day streak is at risk!
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    You haven't journaled today. Add an entry or use your streak shield.
                  </p>
                  
                  {!showConfirm ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowConfirm(true)}
                      className="mt-3 gap-2"
                    >
                      <Shield className="w-4 h-4" />
                      Use Streak Shield
                    </Button>
                  ) : (
                    <div className="mt-3 flex items-center gap-2">
                      <Button
                        size="sm"
                        onClick={handleUseShield}
                        disabled={isUsing}
                        className="gap-2"
                      >
                        {isUsing ? (
                          <>
                            <Sparkles className="w-4 h-4 animate-spin" />
                            Protecting...
                          </>
                        ) : (
                          <>
                            <ShieldCheck className="w-4 h-4" />
                            Confirm
                          </>
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowConfirm(false)}
                        disabled={isUsing}
                      >
                        Cancel
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* How it works */}
      <div className="text-xs text-muted-foreground space-y-1">
        <p>• Use the shield to protect your streak when you miss a day</p>
        <p>• One shield available per week (resets Sunday)</p>
        <p>• Only works if you have a streak of 3+ days</p>
      </div>
    </div>
  );
}
