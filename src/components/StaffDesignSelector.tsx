import { cn } from "@/lib/utils";
import { Check } from "lucide-react";

export type StaffDesign = "classic" | "minimalist" | "ornate";

interface StaffDesignSelectorProps {
  value: StaffDesign;
  onChange: (design: StaffDesign) => void;
  className?: string;
}

const designs: { id: StaffDesign; name: string; description: string }[] = [
  { 
    id: "classic", 
    name: "Classic",
    description: "Traditional wooden shepherd's staff"
  },
  { 
    id: "minimalist", 
    name: "Minimalist",
    description: "Clean, simple lines"
  },
  { 
    id: "ornate", 
    name: "Ornate",
    description: "Decorative carved details"
  },
];

// SVG designs for each staff style
function ClassicStaff({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 100" className={cn("w-full h-full", className)} fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="classicGradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="hsl(25 50% 28%)" />
          <stop offset="50%" stopColor="hsl(30 40% 42%)" />
          <stop offset="100%" stopColor="hsl(25 50% 28%)" />
        </linearGradient>
      </defs>
      <path
        d="M20 5 C30 5, 35 12.5, 35 22.5 C35 32.5, 27.5 37.5, 20 37.5"
        stroke="url(#classicGradient)"
        strokeWidth="5"
        strokeLinecap="round"
        fill="none"
      />
      <line x1="20" y1="37.5" x2="20" y2="95" stroke="url(#classicGradient)" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

function MinimalistStaff({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 100" className={cn("w-full h-full", className)} fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="minimalistGradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="hsl(220 10% 40%)" />
          <stop offset="50%" stopColor="hsl(220 10% 55%)" />
          <stop offset="100%" stopColor="hsl(220 10% 40%)" />
        </linearGradient>
      </defs>
      <path
        d="M20 8 C28 8, 32 15, 32 22 C32 29, 26 33, 20 33"
        stroke="url(#minimalistGradient)"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
      <line x1="20" y1="33" x2="20" y2="92" stroke="url(#minimalistGradient)" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function OrnateStaff({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 100" className={cn("w-full h-full", className)} fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="ornateGradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="hsl(38 65% 35%)" />
          <stop offset="30%" stopColor="hsl(45 70% 50%)" />
          <stop offset="70%" stopColor="hsl(45 70% 50%)" />
          <stop offset="100%" stopColor="hsl(38 65% 35%)" />
        </linearGradient>
      </defs>
      {/* Ornate crook with decorative spiral */}
      <path
        d="M20 5 C33 5, 38 14, 38 24 C38 34, 28 40, 20 40"
        stroke="url(#ornateGradient)"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
      {/* Inner spiral decoration */}
      <path
        d="M23 15 C28 15, 30 19, 30 23 C30 27, 27 29, 23 29"
        stroke="url(#ornateGradient)"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
        opacity="0.7"
      />
      {/* Main shaft */}
      <line x1="20" y1="40" x2="20" y2="95" stroke="url(#ornateGradient)" strokeWidth="4" strokeLinecap="round" />
      {/* Decorative bands */}
      <ellipse cx="20" cy="50" rx="4" ry="1.5" fill="url(#ornateGradient)" opacity="0.8" />
      <ellipse cx="20" cy="65" rx="3.5" ry="1.5" fill="url(#ornateGradient)" opacity="0.6" />
      <ellipse cx="20" cy="80" rx="4" ry="1.5" fill="url(#ornateGradient)" opacity="0.8" />
    </svg>
  );
}

export function StaffDesignPreview({ design, className }: { design: StaffDesign; className?: string }) {
  switch (design) {
    case "minimalist":
      return <MinimalistStaff className={className} />;
    case "ornate":
      return <OrnateStaff className={className} />;
    default:
      return <ClassicStaff className={className} />;
  }
}

export function StaffDesignSelector({ value, onChange, className }: StaffDesignSelectorProps) {
  return (
    <div className={cn("grid grid-cols-3 gap-3", className)}>
      {designs.map((design) => (
        <button
          key={design.id}
          onClick={() => onChange(design.id)}
          className={cn(
            "relative flex flex-col items-center gap-2 p-4 rounded-lg border transition-all",
            value === design.id
              ? "border-accent bg-accent/10 ring-2 ring-accent/20"
              : "border-border/30 hover:border-accent/50"
          )}
        >
          {value === design.id && (
            <div className="absolute top-2 right-2">
              <Check className="w-4 h-4 text-accent" />
            </div>
          )}
          <div className="w-10 h-20">
            <StaffDesignPreview design={design.id} />
          </div>
          <div className="text-center">
            <p className="text-sm font-medium">{design.name}</p>
            <p className="text-xs text-muted-foreground">{design.description}</p>
          </div>
        </button>
      ))}
    </div>
  );
}
