import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import staffImage from "@/assets/staff-logo.png";
import { cn } from "@/lib/utils";

interface TimePeriodTabsProps {
  dailyCount: number;
  weeklyCount: number;
  monthlyCount: number;
  yearlyCount: number;
  className?: string;
}

interface CountDisplayProps {
  count: number;
  label: string;
}

function CountDisplay({ count, label }: CountDisplayProps) {
  return (
    <div className="flex flex-col items-center gap-4">
      {/* Mini Staff with marks visualization */}
      <div className="relative" style={{ width: '80px', height: '200px' }}>
        <img 
          src={staffImage} 
          alt="Staff" 
          className="absolute inset-0 w-full h-full object-contain opacity-80"
        />
        {/* Marks on the staff */}
        {Array.from({ length: Math.min(count, 20) }).map((_, i) => {
          const top = 25 + (i / Math.max(Math.min(count, 20) - 1, 1)) * 60;
          const left = 50 + (i % 2 === 0 ? -3 : 3);
          return (
            <div
              key={i}
              className="absolute w-3 h-1 bg-amber-900/80 rounded-sm animate-mark-appear"
              style={{ 
                top: `${top}%`, 
                left: `${left}%`,
                transform: 'translateX(-50%)',
                animationDelay: `${i * 0.03}s`
              }}
            />
          );
        })}
      </div>
      
      {/* Count */}
      <div className="text-center">
        <p className="text-3xl font-display font-bold gold-text">{count}</p>
        <p className="text-sm text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

export function TimePeriodTabs({
  dailyCount,
  weeklyCount,
  monthlyCount,
  yearlyCount,
  className,
}: TimePeriodTabsProps) {
  return (
    <Tabs defaultValue="daily" className={cn("w-full", className)}>
      <TabsList className="grid w-full grid-cols-4 bg-muted/50 p-1">
        <TabsTrigger 
          value="daily"
          className="font-display text-sm data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-sm"
        >
          Daily
        </TabsTrigger>
        <TabsTrigger 
          value="weekly"
          className="font-display text-sm data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-sm"
        >
          Weekly
        </TabsTrigger>
        <TabsTrigger 
          value="monthly"
          className="font-display text-sm data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-sm"
        >
          Monthly
        </TabsTrigger>
        <TabsTrigger 
          value="yearly"
          className="font-display text-sm data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-sm"
        >
          Yearly
        </TabsTrigger>
      </TabsList>

      <div className="mt-6">
        <TabsContent value="daily" className="mt-0">
          <CountDisplay count={dailyCount} label="gratitudes today" />
        </TabsContent>

        <TabsContent value="weekly" className="mt-0">
          <CountDisplay count={weeklyCount} label="gratitudes this week" />
        </TabsContent>

        <TabsContent value="monthly" className="mt-0">
          <CountDisplay count={monthlyCount} label="gratitudes this month" />
        </TabsContent>

        <TabsContent value="yearly" className="mt-0">
          <CountDisplay count={yearlyCount} label="gratitudes this year" />
        </TabsContent>
      </div>
    </Tabs>
  );
}
