import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Heart, Send } from "lucide-react";
import { cn } from "@/lib/utils";

interface GratitudeEntryProps {
  onSubmit: (text: string) => void;
  className?: string;
}

export function GratitudeEntry({ onSubmit, className }: GratitudeEntryProps) {
  const [text, setText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = () => {
    if (!text.trim()) return;
    
    setIsSubmitting(true);
    setTimeout(() => {
      onSubmit(text);
      setText("");
      setIsSubmitting(false);
    }, 300);
  };

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-center gap-2 mb-2">
        <Heart className="w-5 h-5 text-accent" />
        <h3 className="font-display text-lg font-medium">What are you grateful for today?</h3>
      </div>
      
      <div className="relative">
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Today I am thankful for..."
          className="min-h-[120px] resize-none parchment-bg border-border/50 focus:border-accent focus:ring-accent/20 font-body text-base leading-relaxed"
        />
        
        <div className="absolute bottom-3 right-3">
          <Button
            onClick={handleSubmit}
            disabled={!text.trim() || isSubmitting}
            size="sm"
            className="bg-primary hover:bg-primary/90 text-primary-foreground gap-2 transition-all duration-300"
          >
            <Send className="w-4 h-4" />
            Add to Staff
          </Button>
        </div>
      </div>

      <p className="text-sm text-muted-foreground italic">
        "Give thanks in all circumstances; for this is God's will for you in Christ Jesus." — 1 Thessalonians 5:18
      </p>
    </div>
  );
}
