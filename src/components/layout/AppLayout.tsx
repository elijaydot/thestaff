import { ReactNode } from "react";
import { useLocation, Link } from "react-router-dom";
import { Home, TrendingUp, BookOpen, Heart, HandHeart, Users, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

interface NavItem {
  path: string;
  label: string;
  icon: typeof Home;
}

const NAV_ITEMS: NavItem[] = [
  { path: "/", label: "Today", icon: Home },
  { path: "/staff", label: "Staff", icon: TrendingUp },
  { path: "/entries", label: "Entries", icon: BookOpen },
  { path: "/prayers", label: "Prayers", icon: HandHeart },
  { path: "/family", label: "Family", icon: Users },
  { path: "/settings", label: "Settings", icon: Settings },
];

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 border-r border-border bg-sidebar">
        {/* Logo */}
        <div className="p-6 border-b border-border">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-8 h-12">
              <svg viewBox="0 0 80 200" className="w-full h-full" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path
                  d="M40 10 C60 10, 70 25, 70 45 C70 65, 55 75, 40 75"
                  stroke="url(#sidebarStaffGradient)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  fill="none"
                />
                <line x1="40" y1="75" x2="40" y2="190" stroke="url(#sidebarStaffGradient)" strokeWidth="8" strokeLinecap="round" />
                <defs>
                  <linearGradient id="sidebarStaffGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="hsl(25 50% 30%)" />
                    <stop offset="50%" stopColor="hsl(30 40% 45%)" />
                    <stop offset="100%" stopColor="hsl(25 50% 30%)" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
            <div>
              <h1 className="font-display text-lg font-bold gold-text">THE STAFF</h1>
              <p className="text-xs text-muted-foreground">Gratitude Journal</p>
            </div>
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4">
          <ul className="space-y-2">
            {NAV_ITEMS.map((item) => {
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
          {NAV_ITEMS.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            
            return (
              <li key={item.path}>
                <Link
                  to={item.path}
                  className={cn(
                    "flex flex-col items-center justify-center w-16 h-full transition-colors",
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
        </ul>
      </nav>
    </div>
  );
}
