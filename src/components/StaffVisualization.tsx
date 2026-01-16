import { cn } from "@/lib/utils";

interface StaffVisualizationProps {
  marks: number;
  maxMarks: number;
  label: string;
  className?: string;
}

export function StaffVisualization({ 
  marks, 
  maxMarks, 
  label,
  className 
}: StaffVisualizationProps) {
  const displayMarks = Math.min(marks, maxMarks);
  const rows = Math.ceil(displayMarks / 10);

  return (
    <div className={cn("flex flex-col items-center gap-4", className)}>
      {/* Horizontal staff visualization */}
      <div className="relative w-full max-w-md">
        {/* Staff body */}
        <div className="staff-body h-8 w-full relative overflow-hidden">
          {/* Marks container */}
          <div className="absolute inset-0 flex items-center justify-start px-4 gap-1.5">
            {Array.from({ length: displayMarks }).map((_, i) => (
              <div
                key={i}
                className="staff-mark w-1.5 h-5 animate-mark-appear"
                style={{ animationDelay: `${i * 0.05}s` }}
              />
            ))}
          </div>
          
          {/* Decorative curved end (left) */}
          <div className="absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-12 rounded-l-full staff-body" />
        </div>
      </div>

      {/* Count display */}
      <div className="text-center">
        <p className="text-3xl font-display font-bold gold-text">{marks}</p>
        <p className="text-sm text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}
