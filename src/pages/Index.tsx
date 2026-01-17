import { useState, useMemo } from "react";
import { GratitudeEntry } from "@/components/GratitudeEntry";
import { GratitudeList, GratitudeItem } from "@/components/GratitudeList";
import { TimePeriodTabs } from "@/components/TimePeriodTabs";
import { isToday, isThisWeek, isThisMonth, isThisYear } from "date-fns";
import heroPastoral from "@/assets/hero-pastoral.jpg";
import staffLogoImage from "@/assets/staff-logo.png";

const Index = () => {
  const [gratitudes, setGratitudes] = useState<GratitudeItem[]>([
    {
      id: "1",
      text: "Grateful for the morning sunrise and the peace it brought to my heart.",
      date: new Date(),
    },
    {
      id: "2", 
      text: "Thankful for my family's health and the laughter we shared at dinner.",
      date: new Date(Date.now() - 86400000),
    },
    {
      id: "3",
      text: "Blessed by a stranger's kindness today - a small act that meant so much.",
      date: new Date(Date.now() - 172800000),
    },
  ]);

  const handleAddGratitude = (text: string) => {
    const newGratitude: GratitudeItem = {
      id: Date.now().toString(),
      text,
      date: new Date(),
    };
    setGratitudes((prev) => [newGratitude, ...prev]);
  };

  const counts = useMemo(() => {
    return {
      daily: gratitudes.filter((g) => isToday(g.date)).length,
      weekly: gratitudes.filter((g) => isThisWeek(g.date)).length,
      monthly: gratitudes.filter((g) => isThisMonth(g.date)).length,
      yearly: gratitudes.filter((g) => isThisYear(g.date)).length,
    };
  }, [gratitudes]);

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <header className="relative overflow-hidden">
        {/* Background Image */}
        <div className="absolute inset-0">
          <img
            src={heroPastoral}
            alt="Pastoral landscape"
            className="w-full h-full object-cover opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-background/60 via-background/80 to-background" />
        </div>

        {/* Hero Content */}
        <div className="relative z-10 container mx-auto px-4 py-12 md:py-20">
          <div className="flex flex-col items-center text-center space-y-6">
            {/* Logo/Staff Image */}
            <div className="animate-float">
              <img 
                src={staffLogoImage} 
                alt="The Staff" 
                className="h-28 md:h-36 object-contain drop-shadow-lg"
              />
            </div>

            {/* Title */}
            <div className="space-y-2">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-display font-bold tracking-wide">
                <span className="gold-text">THE STAFF</span>
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground font-body max-w-md mx-auto">
                A shepherd's journal of gratitude
              </p>
            </div>

            {/* Scripture */}
            <blockquote className="max-w-lg mx-auto text-center">
              <p className="text-base md:text-lg italic text-foreground/80">
                "Your rod and your staff, they comfort me."
              </p>
              <cite className="text-sm text-muted-foreground mt-1 block">
                — Psalm 23:4
              </cite>
            </blockquote>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 md:py-12">
        <div className="grid lg:grid-cols-2 gap-8 lg:gap-12">
          {/* Left Column - Entry & Staff View */}
          <div className="space-y-8">
            {/* Gratitude Entry Card */}
            <section className="parchment-bg rounded-xl p-6 card-glow border border-border/30">
              <GratitudeEntry onSubmit={handleAddGratitude} />
            </section>

            {/* Staff Visualization */}
            <section className="parchment-bg rounded-xl p-6 card-glow border border-border/30">
              <h2 className="font-display text-xl font-semibold mb-6 text-center">
                Your Staff of Gratitude
              </h2>
              <TimePeriodTabs
                dailyCount={counts.daily}
                weeklyCount={counts.weekly}
                monthlyCount={counts.monthly}
                yearlyCount={counts.yearly}
              />
            </section>
          </div>

          {/* Right Column - Gratitude List */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold">
                Recent Blessings
              </h2>
              <span className="text-sm text-muted-foreground">
                {gratitudes.length} total marks
              </span>
            </div>
            <GratitudeList items={gratitudes} />
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/30 mt-12">
        <div className="container mx-auto px-4 py-6 text-center">
          <p className="text-sm text-muted-foreground">
            Count your blessings, name them one by one.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
