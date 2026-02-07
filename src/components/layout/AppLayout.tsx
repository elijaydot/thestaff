import { ReactNode, useState } from "react";
import { useLocation, Link } from "react-router-dom";
import { Home, TrendingUp, BookOpen, Heart, HandHeart, Users, Settings, MoreHorizontal, Trophy, Sparkles, Mail, Flame } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

interface NavItem {
  path: string;
  label: string;
  icon: typeof Home;
}

// Primary items shown in mobile bottom nav (max 5 including "More")
const PRIMARY_NAV_ITEMS: NavItem[] = [
  { path: "/", label: "Today", icon: Home },
  { path: "/staff", label: "Staff", icon: TrendingUp },
  { path: "/entries", label: "Entries", icon: BookOpen },
  { path: "/reflect", label: "Reflect", icon: Heart },
];

// Secondary items shown in "More" menu on mobile
const SECONDARY_NAV_ITEMS: NavItem[] = [
  { path: "/insights", label: "Insights", icon: Sparkles },
  { path: "/letters", label: "Letters", icon: Mail },
  { path: "/challenges", label: "Challenges", icon: Flame },
  { path: "/prayers", label: "Prayers", icon: HandHeart },
  { path: "/family", label: "Family", icon: Users },
  { path: "/achievements", label: "Achievements", icon: Trophy },
  { path: "/settings", label: "Settings", icon: Settings },
];

// All items for desktop sidebar
const ALL_NAV_ITEMS: NavItem[] = [...PRIMARY_NAV_ITEMS, ...SECONDARY_NAV_ITEMS];

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const location = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);
  
  const isSecondaryActive = SECONDARY_NAV_ITEMS.some(item => item.path === location.pathname);

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 border-r border-border bg-sidebar">
        {/* Logo */}
        <div className="p-6 border-b border-border">
          <Link to="/" className="flex items-center gap-3">
            <img 
              src="/staff-favicon.png" 
              alt="THE STAFF" 
              className="h-12 object-contain"
            />
            <div>
              <h1 className="font-display text-lg font-bold gold-text">THE STAFF</h1>
              <p className="text-xs text-muted-foreground">Gratitude Journal</p>
            </div>
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4">
          <ul className="space-y-2">
            {ALL_NAV_ITEMS.map((item) => {
              const isActive = location.pathname === item.path;
              const Icon = item.icon;
              
              return (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    className={cn(
                      "flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200",
                      "hover:bg-accent/10",
                      isActive 
                        ? "bg-accent/20 text-accent font-medium" 
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="font-body">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-border">
          <p className="text-xs text-muted-foreground text-center italic">
            "Your rod and your staff, they comfort me."
          </p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 pb-20 md:pb-0 overflow-y-auto">
        {children}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 md:hidden bg-background border-t border-border z-50">
        <ul className="flex justify-around items-center h-16">
          {PRIMARY_NAV_ITEMS.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            
            return (
              <li key={item.path}>
                <Link
                  to={item.path}
                  className={cn(
                    "flex flex-col items-center justify-center w-14 h-full transition-colors",
                    isActive 
                      ? "text-accent" 
                      : "text-muted-foreground"
                  )}
                >
                  <Icon className={cn("w-5 h-5", isActive && "animate-pulse")} />
                  <span className="text-[10px] mt-1 font-medium">{item.label}</span>
                </Link>
              </li>
            );
          })}
          
          {/* More Menu */}
          <li>
            <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
              <SheetTrigger asChild>
                <button
                  className={cn(
                    "flex flex-col items-center justify-center w-14 h-full transition-colors",
                    isSecondaryActive 
                      ? "text-accent" 
                      : "text-muted-foreground"
                  )}
                >
                  <MoreHorizontal className={cn("w-5 h-5", isSecondaryActive && "animate-pulse")} />
                  <span className="text-[10px] mt-1 font-medium">More</span>
                </button>
              </SheetTrigger>
              <SheetContent side="bottom" className="h-auto max-h-[50vh]">
                <SheetHeader className="mb-4">
                  <SheetTitle className="font-display gold-text">More Options</SheetTitle>
                </SheetHeader>
                <nav>
                  <ul className="space-y-2">
                    {SECONDARY_NAV_ITEMS.map((item) => {
                      const isActive = location.pathname === item.path;
                      const Icon = item.icon;
                      
                      return (
                        <li key={item.path}>
                          <Link
                            to={item.path}
                            onClick={() => setMoreOpen(false)}
                            className={cn(
                              "flex items-center gap-4 px-4 py-4 rounded-lg transition-all duration-200",
                              "hover:bg-accent/10",
                              isActive 
                                ? "bg-accent/20 text-accent font-medium" 
                                : "text-muted-foreground hover:text-foreground"
                            )}
                          >
                            <Icon className="w-6 h-6" />
                            <span className="font-body text-base">{item.label}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </nav>
              </SheetContent>
            </Sheet>
          </li>
        </ul>
      </nav>
    </div>
  );
}
