import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StaffVisualization } from "./StaffVisualization";
import { cn } from "@/lib/utils";

interface TimePeriodTabsProps {
  dailyCount: number;
  weeklyCount: number;
  monthlyCount: number;
  yearlyCount: number;
  className?: string;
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
          <StaffVisualization
            marks={dailyCount}
            maxMarks={20}
            label="gratitudes today"
          />
        </TabsContent>

        <TabsContent value="weekly" className="mt-0">
          <StaffVisualization
            marks={weeklyCount}
            maxMarks={50}
            label="gratitudes this week"
          />
        </TabsContent>

        <TabsContent value="monthly" className="mt-0">
          <StaffVisualization
            marks={monthlyCount}
            maxMarks={100}
            label="gratitudes this month"
          />
        </TabsContent>

        <TabsContent value="yearly" className="mt-0">
          <StaffVisualization
            marks={yearlyCount}
            maxMarks={365}
            label="gratitudes this year"
          />
        </TabsContent>
      </div>
    </Tabs>
  );
}
