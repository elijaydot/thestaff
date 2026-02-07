import { useState } from 'react';
import { Lightbulb, RefreshCw, BookOpen, Heart, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { getTodayPrompt, getWeeklyPrompt, getDeepPrompt, getScripturePrompt, JournalingPrompt } from '@/data/prompts';
import { cn } from '@/lib/utils';

interface DailyPromptProps {
  onUsePrompt: (text: string) => void;
}

const PROMPT_TYPES = [
  { id: 'daily', label: 'Daily', icon: Lightbulb, getter: getTodayPrompt },
  { id: 'weekly', label: 'Weekly', icon: Heart, getter: getWeeklyPrompt },
  { id: 'deep', label: 'Deep', icon: BookOpen, getter: getDeepPrompt },
  { id: 'scripture', label: 'Scripture', icon: Sparkles, getter: getScripturePrompt },
] as const;

export function DailyPrompt({ onUsePrompt }: DailyPromptProps) {
  const [activeType, setActiveType] = useState<string>('daily');
  const [prompt, setPrompt] = useState<JournalingPrompt>(getTodayPrompt());
  const [isAnimating, setIsAnimating] = useState(false);

  const refreshPrompt = () => {
    setIsAnimating(true);
    const type = PROMPT_TYPES.find(t => t.id === activeType);
    if (type) {
      setPrompt(type.getter());
    }
    setTimeout(() => setIsAnimating(false), 300);
  };

  const switchType = (typeId: string) => {
    setActiveType(typeId);
    setIsAnimating(true);
    const type = PROMPT_TYPES.find(t => t.id === typeId);
    if (type) {
      setPrompt(type.getter());
    }
    setTimeout(() => setIsAnimating(false), 300);
  };

  return (
    <Card className="border-accent/20 bg-accent/5">
      <CardContent className="p-4 space-y-3">
        {/* Type Tabs */}
        <div className="flex gap-1 overflow-x-auto pb-1">
          {PROMPT_TYPES.map((type) => {
            const Icon = type.icon;
            return (
              <button
                key={type.id}
                onClick={() => switchType(type.id)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all",
                  activeType === type.id
                    ? "bg-accent text-accent-foreground"
                    : "bg-muted/50 text-muted-foreground hover:bg-muted"
                )}
              >
                <Icon className="w-3 h-3" />
                {type.label}
              </button>
            );
          })}
        </div>

        {/* Prompt Text */}
        <p className={cn(
          "text-sm font-medium italic leading-relaxed transition-opacity duration-300",
          isAnimating ? "opacity-0" : "opacity-100"
        )}>
          💡 {prompt.text}
        </p>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="text-xs gap-1.5 flex-1"
            onClick={() => onUsePrompt(prompt.text)}
          >
            Use This Prompt
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={refreshPrompt}
          >
            <RefreshCw className={cn("w-3.5 h-3.5", isAnimating && "animate-spin")} />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
