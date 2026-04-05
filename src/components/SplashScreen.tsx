import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import staffLogoImage from "@/assets/staff-logo.png";

interface SplashScreenProps {
  onComplete: () => void;
}

export function SplashScreen({ onComplete }: SplashScreenProps) {
  const [phase, setPhase] = useState<"enter" | "shimmer" | "exit">("enter");

  useEffect(() => {
    // Logo lands ~0.8s, shimmer for ~1.7s, then exit
    const shimmerTimer = setTimeout(() => setPhase("shimmer"), 800);
    const exitTimer = setTimeout(() => setPhase("exit"), 2500);
    const doneTimer = setTimeout(() => onComplete(), 3200);

    return () => {
      clearTimeout(shimmerTimer);
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
    };
  }, [onComplete]);

  return (
    <AnimatePresence>
      {phase !== "exit" ? (
        <motion.div
          key="splash"
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-background"
          aria-busy="true"
          aria-label="Loading The Staff Journal"
          exit={{ opacity: 0 }}
          transition={{ duration: 0.7, ease: "easeInOut" }}
        >
          {/* Skip button for screen readers */}
          <button
            onClick={onComplete}
            className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[10000] focus:px-4 focus:py-2 focus:rounded-md focus:bg-primary focus:text-primary-foreground"
          >
            Skip animation
          </button>

          <motion.div
            className="relative flex flex-col items-center gap-4"
            initial={{ x: "-100vw", scale: 0.8, opacity: 0 }}
            animate={{
              x: 0,
              scale: [0.8, 1.1, 1],
              opacity: 1,
            }}
            transition={{
              x: { type: "spring", stiffness: 120, damping: 14, mass: 1 },
              scale: { duration: 0.9, times: [0, 0.7, 1], ease: "easeOut" },
              opacity: { duration: 0.4 },
            }}
          >
            {/* Logo with shimmer overlay */}
            <div className="relative">
              <img
                src={staffLogoImage}
                alt="The Staff Journal"
                className="h-28 w-auto object-contain sm:h-36 md:h-44"
              />
              {/* Shimmer overlay */}
              {phase === "shimmer" && (
                <motion.div
                  className="pointer-events-none absolute inset-0 overflow-hidden rounded-lg"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3 }}
                >
                  <motion.div
                    className="absolute inset-y-0 w-1/3"
                    style={{
                      background:
                        "linear-gradient(90deg, transparent, hsla(var(--accent) / 0.4), transparent)",
                    }}
                    initial={{ x: "-100%" }}
                    animate={{ x: "400%" }}
                    transition={{
                      duration: 1.4,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                  />
                </motion.div>
              )}
            </div>

            {/* Title text with shimmer */}
            <div className="relative overflow-hidden">
              <motion.h1
                className="font-display text-2xl font-bold tracking-wider text-foreground sm:text-3xl md:text-4xl"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6, duration: 0.5 }}
              >
                THE STAFF JOURNAL
              </motion.h1>
              {phase === "shimmer" && (
                <motion.div
                  className="pointer-events-none absolute inset-y-0 w-1/4"
                  style={{
                    background:
                      "linear-gradient(90deg, transparent, hsla(var(--accent) / 0.5), transparent)",
                  }}
                  initial={{ x: "-100%" }}
                  animate={{ x: "500%" }}
                  transition={{
                    duration: 1.6,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: 0.2,
                  }}
                />
              )}
            </div>

            <motion.p
              className="text-sm text-muted-foreground"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.9, duration: 0.5 }}
            >
              Gratitude Journal
            </motion.p>
          </motion.div>
        </motion.div>
      ) : (
        <motion.div
          key="splash-exit"
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-background"
          initial={{ opacity: 1 }}
          animate={{ opacity: 0, scale: 1.5 }}
          transition={{ duration: 0.7, ease: "easeInOut" }}
          onAnimationComplete={onComplete}
        >
          <div className="flex flex-col items-center gap-4">
            <img
              src={staffLogoImage}
              alt=""
              className="h-28 w-auto object-contain sm:h-36 md:h-44"
            />
            <h1 className="font-display text-2xl font-bold tracking-wider text-foreground sm:text-3xl md:text-4xl">
              THE STAFF JOURNAL
            </h1>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
