import { useState, useEffect } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ColorPickerProps {
  value: string;
  onChange: (color: string) => void;
  className?: string;
}

const PRESET_COLORS = [
  { name: "Gold", hsl: "38 70% 50%" },
  { name: "Amber", hsl: "43 96% 56%" },
  { name: "Rose", hsl: "350 80% 65%" },
  { name: "Emerald", hsl: "152 60% 50%" },
  { name: "Purple", hsl: "270 60% 60%" },
  { name: "Blue", hsl: "200 80% 55%" },
  { name: "Teal", hsl: "180 60% 45%" },
  { name: "Orange", hsl: "25 90% 55%" },
  { name: "Pink", hsl: "330 80% 65%" },
  { name: "Indigo", hsl: "240 60% 55%" },
];

export function ColorPicker({ value, onChange, className }: ColorPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [customHue, setCustomHue] = useState(38);
  const [customSat, setCustomSat] = useState(70);
  const [customLight, setCustomLight] = useState(50);

  // Parse the current value to set slider defaults
  useEffect(() => {
    if (value) {
      const parts = value.split(" ");
      if (parts.length >= 3) {
        setCustomHue(parseInt(parts[0]) || 38);
        setCustomSat(parseInt(parts[1]) || 70);
        setCustomLight(parseInt(parts[2]) || 50);
      }
    }
  }, [value]);

  const customColor = `${customHue} ${customSat}% ${customLight}%`;

  const handleCustomChange = () => {
    onChange(customColor);
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn("w-full justify-start gap-2", className)}
        >
          <span
            className="w-5 h-5 rounded-full border border-border/50"
            style={{ backgroundColor: `hsl(${value || "38 70% 50%"})` }}
          />
          <span className="text-sm">Accent Color</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-4 space-y-4" align="start">
        <div className="space-y-2">
          <label className="text-sm font-medium">Preset Colors</label>
          <div className="grid grid-cols-5 gap-2">
            {PRESET_COLORS.map((color) => (
              <button
                key={color.name}
                title={color.name}
                onClick={() => {
                  onChange(color.hsl);
                  setIsOpen(false);
                }}
                className={cn(
                  "w-8 h-8 rounded-full border-2 transition-all hover:scale-110",
                  value === color.hsl
                    ? "border-foreground ring-2 ring-offset-2 ring-accent"
                    : "border-transparent"
                )}
                style={{ backgroundColor: `hsl(${color.hsl})` }}
              />
            ))}
          </div>
        </div>

        <div className="space-y-3 pt-3 border-t border-border/30">
          <label className="text-sm font-medium">Custom Color</label>
          
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">Hue</span>
              <span className="text-xs text-muted-foreground">{customHue}°</span>
            </div>
            <input
              type="range"
              min="0"
              max="360"
              value={customHue}
              onChange={(e) => setCustomHue(parseInt(e.target.value))}
              className="w-full h-2 rounded-full appearance-none cursor-pointer"
              style={{
                background: `linear-gradient(to right, 
                  hsl(0, ${customSat}%, ${customLight}%),
                  hsl(60, ${customSat}%, ${customLight}%),
                  hsl(120, ${customSat}%, ${customLight}%),
                  hsl(180, ${customSat}%, ${customLight}%),
                  hsl(240, ${customSat}%, ${customLight}%),
                  hsl(300, ${customSat}%, ${customLight}%),
                  hsl(360, ${customSat}%, ${customLight}%)
                )`,
              }}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">Saturation</span>
              <span className="text-xs text-muted-foreground">{customSat}%</span>
            </div>
            <input
              type="range"
              min="20"
              max="100"
              value={customSat}
              onChange={(e) => setCustomSat(parseInt(e.target.value))}
              className="w-full h-2 rounded-full appearance-none cursor-pointer"
              style={{
                background: `linear-gradient(to right, 
                  hsl(${customHue}, 20%, ${customLight}%),
                  hsl(${customHue}, 100%, ${customLight}%)
                )`,
              }}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">Lightness</span>
              <span className="text-xs text-muted-foreground">{customLight}%</span>
            </div>
            <input
              type="range"
              min="30"
              max="70"
              value={customLight}
              onChange={(e) => setCustomLight(parseInt(e.target.value))}
              className="w-full h-2 rounded-full appearance-none cursor-pointer"
              style={{
                background: `linear-gradient(to right, 
                  hsl(${customHue}, ${customSat}%, 30%),
                  hsl(${customHue}, ${customSat}%, 50%),
                  hsl(${customHue}, ${customSat}%, 70%)
                )`,
              }}
            />
          </div>

          <div className="flex items-center gap-2 pt-2">
            <span
              className="w-8 h-8 rounded-full border border-border/50"
              style={{ backgroundColor: `hsl(${customColor})` }}
            />
            <Button size="sm" onClick={handleCustomChange} className="flex-1">
              Apply Custom Color
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
