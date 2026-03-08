import { useMemo, useState, useEffect } from "react";
import { GratitudeEntry } from "@/types/gratitude";
import { cn } from "@/lib/utils";
import { Sprout } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface GratitudeGardenProps {
  entries: GratitudeEntry[];
}

// Growth stage based on content richness
type GrowthStage = "seed" | "sprout" | "bud" | "bloom" | "full";

function getGrowthStage(entry: GratitudeEntry): GrowthStage {
  const len = entry.content.length;
  const hasCats = entry.categories.length > 0;
  const hasScripture = !!entry.scripture;
  const score = len / 20 + (hasCats ? 1 : 0) + (hasScripture ? 2 : 0);
  if (score < 2) return "seed";
  if (score < 4) return "sprout";
  if (score < 7) return "bud";
  if (score < 10) return "bloom";
  return "full";
}

const CATEGORY_PALETTE: Record<string, { petal: string; glow: string }> = {
  provision: { petal: "#D4AF37", glow: "rgba(212,175,55,0.3)" },
  health: { petal: "#E8836B", glow: "rgba(232,131,107,0.3)" },
  relationships: { petal: "#E891B9", glow: "rgba(232,145,185,0.3)" },
  spiritual: { petal: "#C4A0E8", glow: "rgba(196,160,232,0.3)" },
  nature: { petal: "#7CB342", glow: "rgba(124,179,66,0.3)" },
  work: { petal: "#64B5F6", glow: "rgba(100,181,246,0.3)" },
  creativity: { petal: "#FFB74D", glow: "rgba(255,183,77,0.3)" },
  learning: { petal: "#FFF176", glow: "rgba(255,241,118,0.3)" },
  other: { petal: "#80CBC4", glow: "rgba(128,203,196,0.3)" },
};

// SVG flower/plant based on growth stage
function PlantSVG({ stage, color, size }: { stage: GrowthStage; color: string; size: number }) {
  const stemH = size * 0.6;
  const headR = size * 0.18;

  if (stage === "seed") {
    return (
      <svg width={size * 0.5} height={size * 0.4} viewBox="0 0 30 24">
        <ellipse cx="15" cy="16" rx="8" ry="6" fill="#8B6914" opacity="0.7" />
        <ellipse cx="15" cy="14" rx="5" ry="4" fill={color} opacity="0.6" />
      </svg>
    );
  }

  if (stage === "sprout") {
    return (
      <svg width={size * 0.4} height={size * 0.7} viewBox="0 0 30 60">
        <line x1="15" y1="55" x2="15" y2="25" stroke="#6B8E3A" strokeWidth="2.5" strokeLinecap="round" />
        <ellipse cx="15" cy="22" rx="6" ry="8" fill="#7CB342" opacity="0.8" />
        <ellipse cx="22" cy="35" rx="5" ry="3" fill="#7CB342" opacity="0.5" transform="rotate(-30 22 35)" />
      </svg>
    );
  }

  if (stage === "bud") {
    return (
      <svg width={size * 0.5} height={size * 0.85} viewBox="0 0 40 70">
        <line x1="20" y1="65" x2="20" y2="22" stroke="#6B8E3A" strokeWidth="2.5" strokeLinecap="round" />
        <ellipse cx="12" cy="40" rx="6" ry="3" fill="#7CB342" opacity="0.6" transform="rotate(-25 12 40)" />
        <ellipse cx="28" cy="45" rx="6" ry="3" fill="#7CB342" opacity="0.6" transform="rotate(25 28 45)" />
        {/* Bud */}
        <ellipse cx="20" cy="18" rx="7" ry="10" fill={color} opacity="0.7" />
        <ellipse cx="20" cy="16" rx="4" ry="7" fill={color} opacity="0.9" />
      </svg>
    );
  }

  // bloom & full — multi-petal flower
  const petals = stage === "full" ? 7 : 5;
  const petalR = stage === "full" ? headR * 1.2 : headR;

  return (
    <svg width={size * 0.6} height={size} viewBox={`0 0 ${size * 0.6} ${size}`}>
      {/* Stem */}
      <line
        x1={size * 0.3} y1={size * 0.95}
        x2={size * 0.3} y2={size * 0.38}
        stroke="#6B8E3A" strokeWidth="2.5" strokeLinecap="round"
      />
      {/* Leaves */}
      <ellipse
        cx={size * 0.18} cy={size * 0.65}
        rx={size * 0.08} ry={size * 0.03}
        fill="#7CB342" opacity="0.7"
        transform={`rotate(-30 ${size * 0.18} ${size * 0.65})`}
      />
      <ellipse
        cx={size * 0.42} cy={size * 0.72}
        rx={size * 0.08} ry={size * 0.03}
        fill="#7CB342" opacity="0.7"
        transform={`rotate(30 ${size * 0.42} ${size * 0.72})`}
      />
      {/* Petals */}
      {Array.from({ length: petals }).map((_, i) => {
        const angle = (360 / petals) * i - 90;
        const rad = (angle * Math.PI) / 180;
        const cx = size * 0.3 + Math.cos(rad) * petalR * 0.8;
        const cy = size * 0.32 + Math.sin(rad) * petalR * 0.8;
        return (
          <ellipse
            key={i}
            cx={cx} cy={cy}
            rx={petalR * 0.55} ry={petalR * 0.35}
            fill={color} opacity={0.85}
            transform={`rotate(${angle} ${cx} ${cy})`}
          />
        );
      })}
      {/* Center */}
      <circle cx={size * 0.3} cy={size * 0.32} r={petalR * 0.3} fill="#D4AF37" opacity="0.9" />
      {stage === "full" && (
        <circle cx={size * 0.3} cy={size * 0.32} r={petalR * 0.15} fill="#FFF8E1" opacity="0.8" />
      )}
    </svg>
  );
}

// Floating golden particle
function GoldenParticle({ delay, x }: { delay: number; x: number }) {
  return (
    <motion.div
      className="absolute w-1.5 h-1.5 rounded-full"
      style={{
        left: `${x}%`,
        background: "radial-gradient(circle, rgba(212,175,55,0.8) 0%, rgba(212,175,55,0) 70%)",
        boxShadow: "0 0 6px rgba(212,175,55,0.5)",
      }}
      initial={{ bottom: "5%", opacity: 0, scale: 0 }}
      animate={{
        bottom: ["5%", "60%", "85%"],
        opacity: [0, 0.8, 0],
        scale: [0, 1, 0.5],
        x: [0, (Math.random() - 0.5) * 40, (Math.random() - 0.5) * 60],
      }}
      transition={{
        duration: 6 + Math.random() * 4,
        delay: delay,
        repeat: Infinity,
        ease: "easeOut",
      }}
    />
  );
}

// Floating leaf
function FloatingLeaf({ delay, startX }: { delay: number; startX: number }) {
  return (
    <motion.div
      className="absolute text-[10px] pointer-events-none select-none"
      style={{ left: `${startX}%` }}
      initial={{ top: "-5%", opacity: 0, rotate: 0 }}
      animate={{
        top: ["−5%", "50%", "105%"],
        opacity: [0, 0.6, 0],
        rotate: [0, 180, 360],
        x: [0, 30, -20],
      }}
      transition={{
        duration: 10 + Math.random() * 5,
        delay,
        repeat: Infinity,
        ease: "linear",
      }}
    >
      🍃
    </motion.div>
  );
}

export function GratitudeGarden({ entries }: GratitudeGardenProps) {
  const [selectedEntry, setSelectedEntry] = useState<GratitudeEntry | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setLoaded(true), 100);
    return () => clearTimeout(t);
  }, []);

  const recentEntries = useMemo(() => {
    return [...entries]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 30)
      .reverse();
  }, [entries]);

  // Place plants in two staggered rows: back (shorter/smaller) and front (taller)
  const plantLayout = useMemo(() => {
    return recentEntries.map((entry, i) => {
      const isBackRow = i % 2 === 0;
      const half = Math.ceil(recentEntries.length / 2);
      const rowIndex = Math.floor(i / 2);
      const rowTotal = isBackRow ? half : recentEntries.length - half;
      const base = (rowIndex / Math.max(rowTotal - 1, 1)) * 82 + 6;
      const jitter = ((i * 7 + 3) % 9 - 4) * 1.0;
      return {
        x: Math.max(3, Math.min(94, base + jitter)),
        isBackRow,
        // Back row plants are smaller, front row taller
        sizeScale: isBackRow ? 0.6 : 1.0,
        bottomOffset: isBackRow ? 20 : 0, // back row sits higher (further away)
      };
    });
  }, [recentEntries]);

  if (entries.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="h-72 flex flex-col items-center justify-center text-muted-foreground border border-dashed border-border/50 rounded-2xl bg-gradient-to-b from-accent/5 to-muted/20"
      >
        <Sprout className="w-14 h-14 mb-3 text-accent/40" />
        <p className="font-display text-lg">Plant your first gratitude seed</p>
        <p className="text-sm mt-1 text-muted-foreground/60">Each entry grows a flower in your sacred garden</p>
      </motion.div>
    );
  }

  return (
    <>
      <div className="relative w-full rounded-2xl overflow-hidden border border-border/30" style={{ height: "380px" }}>
        {/* Sky gradient */}
        <div
          className="absolute inset-0"
          style={{
            background: "linear-gradient(180deg, hsl(36 33% 97%) 0%, hsl(38 40% 93%) 40%, hsl(85 30% 88%) 80%, hsl(85 35% 78%) 100%)",
          }}
        />

        {/* Dark mode overlay */}
        <div
          className="absolute inset-0 dark:block hidden"
          style={{
            background: "linear-gradient(180deg, hsl(25 30% 10%) 0%, hsl(25 25% 14%) 40%, hsl(85 15% 18%) 80%, hsl(85 20% 14%) 100%)",
          }}
        />

        {/* Golden light rays from top-right */}
        <motion.div
          className="absolute top-0 right-0 w-2/3 h-2/3 pointer-events-none"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 2, delay: 0.5 }}
        >
          <div
            className="w-full h-full"
            style={{
              background: "radial-gradient(ellipse at top right, rgba(212,175,55,0.15) 0%, rgba(212,175,55,0.05) 40%, transparent 70%)",
            }}
          />
          {/* Individual rays */}
          {[15, 35, 55].map((angle, i) => (
            <motion.div
              key={i}
              className="absolute top-0 right-12"
              style={{
                width: "2px",
                height: "200px",
                background: "linear-gradient(180deg, rgba(212,175,55,0.2) 0%, transparent 100%)",
                transformOrigin: "top center",
                transform: `rotate(${angle}deg)`,
              }}
              animate={{ opacity: [0.3, 0.6, 0.3] }}
              transition={{ duration: 3 + i, repeat: Infinity, ease: "easeInOut" }}
            />
          ))}
        </motion.div>

        {/* Floating golden particles */}
        {Array.from({ length: 8 }).map((_, i) => (
          <GoldenParticle key={`p-${i}`} delay={i * 1.2} x={10 + (i * 11) % 80} />
        ))}

        {/* Floating leaves */}
        {Array.from({ length: 3 }).map((_, i) => (
          <FloatingLeaf key={`l-${i}`} delay={i * 4 + 2} startX={20 + i * 25} />
        ))}

        {/* Ground layers */}
        <div className="absolute bottom-0 left-0 right-0">
          {/* Soil/earth base */}
          <div
            className="h-10"
            style={{
              background: "linear-gradient(180deg, hsl(25 35% 32% / 0.3) 0%, hsl(25 40% 25% / 0.4) 100%)",
              borderRadius: "60% 60% 0 0 / 100% 100% 0 0",
            }}
          />
          {/* Grass layer */}
          <svg className="absolute bottom-6 left-0 w-full" height="30" viewBox="0 0 400 30" preserveAspectRatio="none">
            {Array.from({ length: 50 }).map((_, i) => (
              <line
                key={i}
                x1={i * 8 + 2}
                y1="30"
                x2={i * 8 + (i % 3 === 0 ? -3 : 3)}
                y2={10 + (i % 5) * 3}
                stroke={i % 3 === 0 ? "#6B8E3A" : "#7CB342"}
                strokeWidth="1.5"
                opacity={0.4 + (i % 3) * 0.15}
              />
            ))}
          </svg>
        </div>

        {/* Plants */}
        <div className="absolute bottom-8 left-0 right-0 h-[calc(100%-40px)]">
          <AnimatePresence>
            {recentEntries.map((entry, index) => {
              const stage = getGrowthStage(entry);
              const category = entry.categories[0]?.toLowerCase() || "other";
              const palette = CATEGORY_PALETTE[category] || CATEGORY_PALETTE.other;
              const stageMultiplier = { seed: 0.4, sprout: 0.55, bud: 0.7, bloom: 0.85, full: 1 }[stage];
              const layout = plantLayout[index];
              const plantSize = (50 + stageMultiplier * 45) * layout.sizeScale;

              return (
                <motion.div
                  key={entry.id}
                  className="absolute cursor-pointer"
                  style={{
                    left: `${layout.x}%`,
                    bottom: `${layout.bottomOffset}px`,
                    transform: "translateX(-50%)",
                    zIndex: layout.isBackRow ? 3 : (stage === "full" ? 10 : stage === "bloom" ? 8 : 5),
                    filter: `drop-shadow(0 0 ${stage === "full" ? "8px" : "4px"} ${palette.glow})`,
                    opacity: layout.isBackRow ? 0.75 : 1,
                  }}
                  initial={loaded ? { scale: 1, opacity: layout.isBackRow ? 0.75 : 1 } : { scale: 0, opacity: 0, y: 20 }}
                  animate={{ scale: 1, opacity: layout.isBackRow ? 0.75 : 1, y: 0 }}
                  transition={{
                    type: "spring",
                    stiffness: 200,
                    damping: 15,
                    delay: index * 0.06,
                  }}
                  whileHover={{
                    scale: 1.15,
                    y: -5,
                    transition: { duration: 0.2 },
                  }}
                  onClick={() => setSelectedEntry(entry)}
                >
                  {/* Glow behind bloom/full flowers */}
                  {(stage === "bloom" || stage === "full") && (
                    <motion.div
                      className="absolute -inset-2 rounded-full"
                      style={{
                        background: `radial-gradient(circle, ${palette.glow} 0%, transparent 70%)`,
                      }}
                      animate={{ scale: [1, 1.1, 1], opacity: [0.5, 0.8, 0.5] }}
                      transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                    />
                  )}
                  <PlantSVG stage={stage} color={palette.petal} size={plantSize} />
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        {/* Legend overlay — bottom-left */}
        <div className="absolute bottom-12 left-3 flex items-center gap-3 bg-background/60 dark:bg-background/40 backdrop-blur-sm rounded-lg px-3 py-1.5 text-[10px] text-muted-foreground border border-border/20">
          <span className="flex items-center gap-1">🌱 Seed</span>
          <span className="flex items-center gap-1">🌿 Sprout</span>
          <span className="flex items-center gap-1">🌷 Bud</span>
          <span className="flex items-center gap-1">🌸 Bloom</span>
          <span className="flex items-center gap-1">🌻 Full</span>
        </div>

        {/* Entry count badge */}
        <div className="absolute top-3 left-3 bg-background/60 dark:bg-background/40 backdrop-blur-sm rounded-lg px-3 py-1.5 text-xs font-display text-foreground border border-border/20">
          <span className="text-accent font-bold">{entries.length}</span> blessings planted
        </div>
      </div>

      {/* Entry Detail Dialog */}
      <Dialog open={!!selectedEntry} onOpenChange={(open) => !open && setSelectedEntry(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-accent font-display">
              {selectedEntry && new Date(selectedEntry.date).toLocaleDateString("en-US", {
                weekday: "long",
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {/* Growth stage badge */}
            {selectedEntry && (
              <div className="flex items-center gap-2">
                <span className="text-xs px-2 py-0.5 rounded-full bg-accent/10 text-accent font-display">
                  {getGrowthStage(selectedEntry) === "full" ? "🌻 Full Bloom" :
                   getGrowthStage(selectedEntry) === "bloom" ? "🌸 Blooming" :
                   getGrowthStage(selectedEntry) === "bud" ? "🌷 Budding" :
                   getGrowthStage(selectedEntry) === "sprout" ? "🌿 Sprouting" :
                   "🌱 Seed"}
                </span>
              </div>
            )}
            <p className="text-sm leading-relaxed font-body">{selectedEntry?.content}</p>
            {selectedEntry?.categories && selectedEntry.categories.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {selectedEntry.categories.map((cat) => (
                  <span
                    key={cat}
                    className="text-xs px-2 py-0.5 rounded-full bg-accent/10 text-accent"
                  >
                    {cat}
                  </span>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
