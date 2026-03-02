import { useState } from "react";
import { Book } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface ScriptureInputProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

export function ScriptureInput({ value, onChange, className }: ScriptureInputProps) {
  const [isFocused, setIsFocused] = useState(false);
  
  // Basic validation for scripture format - supports ranges and comma-separated references
  const isValidFormat = !value || /^(\d?\s?[A-Za-z]+)\s+\d+:\d+(-\d+)?(,\s*(\d?\s?[A-Za-z]+\s+)?\d+:\d+(-\d+)?)*$/.test(value.trim());

  return (
    <div className={cn("space-y-2", className)}>
      <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
        <Book className="w-4 h-4" />
        Tag with a Bible verse (optional)
      </label>
      <div className="relative">
        <Input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder="e.g., Psalm 23:1"
          className={cn(
            "transition-all duration-200",
            !isValidFormat && value && "border-destructive focus:ring-destructive"
          )}
        />
        {isFocused && (
          <p className="text-xs text-muted-foreground mt-1">
            Format: Book Chapter:Verse (e.g., John 3:16, Matthew 28:18-20, Psalm 23:1, 46:1)
          </p>
        )}
        {!isValidFormat && value && (
          <p className="text-xs text-destructive mt-1">
            Please use the format: Book Chapter:Verse
          </p>
        )}
      </div>
    </div>
  );
}
