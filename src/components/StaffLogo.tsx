import staffLogoImage from "@/assets/staff-logo.png";
import { cn } from "@/lib/utils";

interface StaffLogoProps {
  className?: string;
  size?: "sm" | "md" | "lg" | "xl";
  showText?: boolean;
}

const sizeMap = {
  sm: "h-8",
  md: "h-12",
  lg: "h-20",
  xl: "h-32",
};

export function StaffLogo({ className, size = "md", showText = false }: StaffLogoProps) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <img 
        src={staffLogoImage} 
        alt="THE STAFF Logo" 
        className={cn(sizeMap[size], "object-contain")}
      />
      {showText && (
        <div>
          <h1 className="font-display text-lg font-bold gold-text">THE STAFF</h1>
          <p className="text-xs text-muted-foreground">Gratitude Journal</p>
        </div>
      )}
    </div>
  );
}
