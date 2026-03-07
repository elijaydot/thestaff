import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Shield, Brain, Eye, ToggleRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSmartFeatures } from "@/contexts/SmartFeaturesContext";

export function SmartFeaturesConsent() {
  const { showConsent, accept, decline, closeConsent } = useSmartFeatures();

  return (
    <AnimatePresence>
      {showConsent && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-background/80 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="w-full max-w-md rounded-2xl border border-border/50 bg-card shadow-2xl overflow-hidden"
          >
            {/* Header with gradient */}
            <div className="relative bg-gradient-to-br from-accent/20 via-accent/10 to-transparent px-6 pt-8 pb-6">
              <button
                onClick={closeConsent}
                className="absolute top-4 right-4 text-muted-foreground hover:text-foreground transition-colors p-1"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-xl bg-accent/20 flex items-center justify-center">
                  <Sparkles className="w-6 h-6 text-accent" />
                </div>
                <div>
                  <h2 className="font-display text-xl font-bold">Smart Features</h2>
                  <p className="text-sm text-muted-foreground">Personalized experience</p>
                </div>
              </div>

              <p className="text-sm text-foreground/80 leading-relaxed">
                THE STAFF uses AI-powered Smart Features to enhance your gratitude journey
                with personalized insights, reflections, and encouragement.
              </p>
            </div>

            {/* Feature details */}
            <div className="px-6 py-5 space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                What Smart Features include
              </h3>

              <div className="space-y-3">
                <FeatureRow
                  icon={Brain}
                  title="AI-Powered Insights"
                  description="Weekly summaries, pattern analysis, and spiritual reflections based on your entries"
                />
                <FeatureRow
                  icon={Sparkles}
                  title="Year in Review"
                  description="Annual wrapped report with AI-generated summaries of your gratitude journey"
                />
                <FeatureRow
                  icon={ToggleRight}
                  title="Smart Reminders"
                  description="Personalized notification timing based on your journaling habits"
                />
              </div>

              {/* Privacy notice */}
              <div className="mt-4 p-3 rounded-xl bg-muted/50 border border-border/30">
                <div className="flex gap-2.5">
                  <div className="mt-0.5">
                    <Shield className="w-4 h-4 text-accent" />
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium">Your privacy matters</p>
                    <ul className="text-xs text-muted-foreground space-y-1">
                      <li className="flex items-start gap-1.5">
                        <Eye className="w-3 h-3 mt-0.5 flex-shrink-0" />
                        <span>Your entries are sent securely to generate insights — they are <strong>never stored</strong> by our AI providers</span>
                      </li>
                      <li className="flex items-start gap-1.5">
                        <Shield className="w-3 h-3 mt-0.5 flex-shrink-0" />
                        <span>Your data is <strong>never used to train</strong> AI models</span>
                      </li>
                      <li className="flex items-start gap-1.5">
                        <ToggleRight className="w-3 h-3 mt-0.5 flex-shrink-0" />
                        <span>You can <strong>disable Smart Features</strong> anytime in Settings</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="px-6 pb-6 flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={decline}
              >
                Not Now
              </Button>
              <Button
                className="flex-1 gap-2"
                onClick={accept}
              >
                <Sparkles className="w-4 h-4" />
                Enable
              </Button>
            </div>

            <div className="px-6 pb-4">
              <p className="text-[10px] text-muted-foreground text-center">
                By enabling, you agree to have portions of your journal entries
                processed by AI to provide personalized features. You can change
                this anytime in Settings → Data & Privacy.
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function FeatureRow({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof Brain;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center flex-shrink-0 mt-0.5">
        <Icon className="w-4 h-4 text-accent" />
      </div>
      <div>
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}
