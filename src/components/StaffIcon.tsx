import { cn } from "@/lib/utils";

interface StaffIconProps {
  className?: string;
  marks?: number;
  maxMarks?: number;
  animate?: boolean;
}

export function StaffIcon({ 
  className, 
  marks = 0, 
  maxMarks = 7,
  animate = false 
}: StaffIconProps) {
  const displayMarks = Math.min(marks, maxMarks);

  return (
    <div className={cn("relative flex items-center justify-center", className)}>
      {/* Staff SVG */}
      <svg
        viewBox="0 0 80 200"
        className="w-full h-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Staff curved top (crook) */}
        <path
          d="M40 10 C60 10, 70 25, 70 45 C70 65, 55 75, 40 75"
          stroke="url(#staffGradient)"
          strokeWidth="8"
          strokeLinecap="round"
          fill="none"
        />
        
        {/* Staff body */}
        <line
          x1="40"
          y1="75"
          x2="40"
          y2="190"
          stroke="url(#staffGradient)"
          strokeWidth="8"
          strokeLinecap="round"
        />

        {/* Gradient definition */}
        <defs>
          <linearGradient id="staffGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="hsl(25 50% 30%)" />
            <stop offset="50%" stopColor="hsl(30 40% 45%)" />
            <stop offset="100%" stopColor="hsl(25 50% 30%)" />
          </linearGradient>
        </defs>
      </svg>

      {/* Gratitude marks on the staff */}
      <div className="absolute left-1/2 -translate-x-1/2 top-[45%] flex flex-col gap-2">
        {Array.from({ length: displayMarks }).map((_, i) => (
          <div
            key={i}
            className={cn(
              "staff-mark h-4",
              animate && "animate-mark-appear",
              animate && "animate-glow-pulse"
            )}
            style={{ 
              animationDelay: animate ? `${i * 0.1}s` : '0s',
              width: '6px'
            }}
          />
        ))}
      </div>
    </div>
  );
}
