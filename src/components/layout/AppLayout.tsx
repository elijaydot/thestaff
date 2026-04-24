import { ReactNode, useState, useEffect, useRef } from "react";
import { useLocation, Link } from "react-router-dom";
import { Home, TrendingUp, BookOpen, Book, Heart, HandHeart, Users, Settings, MoreHorizontal, Trophy, Sparkles, Mail, Flame, Plus, X, Shield, Bell } from "lucide-react";
import { cn } from "@/lib/utils";
import { useGratitudeLetters } from "@/hooks/useGratitudeLetters";
import { platform } from "@/lib/platform";
import staffLogoImage from "@/assets/staff-logo.png";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { GlobalNotificationBell } from "@/components/GlobalNotificationBell";
import { useGlobalNotifications } from "@/hooks/useGlobalNotifications";

interface NavItem {
  path: string;
  label: string;
  icon: typeof Home;
}

const PRIMARY_LEFT: NavItem[] = [
  { path: "/staff", label: "Staff", icon: TrendingUp },
  { path: "/bible", label: "Bible", icon: Book },
];

const PRIMARY_RIGHT: NavItem[] = [
  { path: "/reflect", label: "Reflect", icon: Heart },
];

const SECONDARY_NAV_ITEMS: NavItem[] = [
  { path: "/entries", label: "Entries", icon: BookOpen },
  { path: "/insights", label: "Insights", icon: Sparkles },
  { path: "/letters", label: "Letters", icon: Mail },
  { path: "/challenges", label: "Challenges", icon: Flame },
  { path: "/prayers", label: "Prayers", icon: HandHeart },
  { path: "/family", label: "Family", icon: Users },
  { path: "/achievements", label: "Achievements", icon: Trophy },
  { path: "/settings", label: "Settings", icon: Settings },
];

const ALL_NAV_ITEMS: NavItem[] = [
  { path: "/", label: "Today", icon: Home },
  ...PRIMARY_LEFT,
  ...PRIMARY_RIGHT,
  ...SECONDARY_NAV_ITEMS,
];

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const location = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);
  const { unreadCount } = useGratitudeLetters();
  const { isAdmin } = useAdminAuth();
  const { unreadCount: notifUnreadCount } = useGlobalNotifications();
  const prevUnreadCount = useRef(unreadCount);

  // Play a sound when new letters are received
  useEffect(() => {
    if (unreadCount > prevUnreadCount.current) {
      const audio = new Audio('/sounds/notification.mp3');
      audio.play().catch(() => {});
    }
    prevUnreadCount.current = unreadCount;
  }, [unreadCount]);

  const isSecondaryActive = SECONDARY_NAV_ITEMS.some(item => item.path === location.pathname);
  const isTodayActive = location.pathname === "/";

  const renderNavItem = (item: NavItem) => {
    const isActive = location.pathname === item.path;
    const Icon = item.icon;

    return (
      <li key={item.path} className="flex-1">
        <Link
          to={item.path}
          className={cn(
            "flex flex-col items-center justify-center gap-0.5 py-2 transition-colors",
            isActive
              ? "text-accent"
              : "text-muted-foreground"
          )}
        >
          <Icon className={cn("w-5 h-5 transition-transform", isActive && "scale-110")} />
          <span className="text-[10px] font-medium">{item.label}</span>
        </Link>
      </li>
    );
  };

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row safe-area-x">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 border-r border-border bg-sidebar">
        <div className="p-6 border-b border-border flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <img
              src={staffLogoImage}
              alt="THE STAFF Logo"
              className="h-12 object-contain"
            />
            <div>
              <h1 className="font-display text-lg font-bold gold-text">THE STAFF</h1>
              <p className="text-xs text-foreground/60">Gratitude Journal</p>
            </div>
          </Link>
          <GlobalNotificationBell />
        </div>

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
                        ? "bg-accent/20 text-foreground font-medium"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="font-body text-sm">{item.label}</span>
                    {item.label === "Letters" && unreadCount > 0 && (
                      <span className="ml-auto flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                        {unreadCount}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
            {isAdmin && (
              <li>
                <Link
                  to="/admin"
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200",
                    "hover:bg-accent/10",
                    location.pathname === "/admin"
                      ? "bg-accent/20 text-accent font-medium"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Shield className="w-5 h-5" />
                  <span className="font-body">Admin</span>
                </Link>
              </li>
            )}
          </ul>
        </nav>

        <div className="p-4 border-t border-border">
          <p className="text-xs text-foreground/60 text-center italic">
            "Your rod and your staff, they comfort me."
          </p>
        </div>
      </aside>

      {/* Main Content */}
      <main className={cn("flex-1 pb-24 md:pb-0 overflow-y-auto", platform.isNative && "safe-area-top")}>
        {children}
      </main>

      {/* Mobile Bottom Navigation — Glassmorphism + Centered FAB */}
      <nav className="fixed bottom-0 left-0 right-0 md:hidden z-50 mobile-bottom-nav transition-all duration-300">
        {/* Backdrop for More Menu */}
        {moreOpen && (
          <div 
            className="fixed inset-0 bg-background/60 backdrop-blur-sm z-[-1]"
            onClick={() => setMoreOpen(false)}
          />
        )}

        {/* More Menu - Custom Glassmorphism Popup */}
        <div
          className={cn(
            "absolute bottom-24 right-2 w-52 rounded-2xl border border-border/50 shadow-2xl overflow-hidden transition-all duration-300 origin-bottom-right",
            moreOpen 
              ? "opacity-100 scale-100 translate-y-0" 
              : "opacity-0 scale-95 translate-y-8 pointer-events-none"
          )}
          style={{
            background: 'hsl(var(--background) / 0.9)',
            backdropFilter: 'blur(20px) saturate(180%)',
          }}
        >
          <div className="p-2 flex flex-col gap-1 max-h-[60vh] overflow-y-auto">
            <div className="px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider border-b border-border/50 mb-1">
              More Options
            </div>
            {/* Reflect goes here on mobile */}
            {[{ path: "/reflect", label: "Reflect", icon: Heart }, ...SECONDARY_NAV_ITEMS].map((item, index) => {
              const isActive = location.pathname === item.path;
              const Icon = item.icon;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMoreOpen(false)}
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300",
                    isActive
                      ? "bg-accent/20 text-accent font-medium translate-x-1"
                      : "text-foreground/80 hover:bg-accent/10 hover:text-foreground hover:translate-x-1",
                    moreOpen ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
                  )}
                  style={{
                    transitionDelay: moreOpen ? `${index * 35 + 50}ms` : '0ms'
                  }}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-body text-sm">{item.label}</span>
                  {item.label === "Letters" && unreadCount > 0 && (
                    <span className="ml-auto flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>

        {/* FAB — raised above the bar */}
        <div className="absolute left-1/2 -translate-x-1/2 -top-6 z-10">
          <Link
            to="/"
            className={cn(
              "flex items-center justify-center w-14 h-14 rounded-full shadow-lg transition-all duration-300 ease-out",
              "border-2",
              isTodayActive
                ? "bg-accent border-accent text-accent-foreground scale-110 shadow-accent/40"
                : "bg-card border-border text-accent hover:bg-accent hover:text-accent-foreground hover:border-accent hover:scale-105 hover:-translate-y-1"
            )}
            style={{
              boxShadow: isTodayActive
                ? '0 4px 20px hsl(var(--accent) / 0.4)'
                : '0 4px 12px hsl(var(--foreground) / 0.1)',
            }}
          >
            <Plus className="w-6 h-6" strokeWidth={2.5} />
          </Link>
        </div>

        {/* Glassmorphism bar */}
        <div
          className="mx-2 rounded-2xl border border-border/50 safe-area-bottom"
          style={{
            background: 'hsl(var(--background) / 0.7)',
            backdropFilter: 'blur(16px) saturate(180%)',
            WebkitBackdropFilter: 'blur(16px) saturate(180%)',
            marginBottom: platform.isNative ? '0px' : '8px',
          }}
        >
          <ul className="flex items-center h-16">
            {/* Left side: Staff, Entries */}
            {PRIMARY_LEFT.map(renderNavItem)}

            {/* Center spacer for FAB */}
            <li className="flex-1" />

            {/* Right side: Notifications */}
            <li className="flex-1">
              <Link
                to="/notifications"
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 py-2 transition-colors",
                  location.pathname === "/notifications"
                    ? "text-accent"
                    : "text-muted-foreground"
                )}
              >
                <div className="relative">
                  <Bell className={cn("w-5 h-5 transition-transform", location.pathname === "/notifications" && "scale-110")} />
                  {notifUnreadCount > 0 && (
                    <span className="absolute -top-1 -right-1.5 w-[14px] h-[14px] rounded-full bg-destructive text-destructive-foreground text-[8px] font-bold flex items-center justify-center">
                      {notifUnreadCount > 9 ? '9+' : notifUnreadCount}
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-medium">Alerts</span>
              </Link>
            </li>

            {/* More Menu */}
            <li className="flex-1">
              <button
                onClick={() => setMoreOpen(!moreOpen)}
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 py-2 w-full transition-colors",
                  moreOpen || isSecondaryActive || location.pathname === "/reflect"
                    ? "text-accent"
                    : "text-muted-foreground"
                )}
              >
                {moreOpen ? (
                   <X className="w-5 h-5 transition-transform scale-110" />
                ) : (
                   <MoreHorizontal className={cn("w-5 h-5 transition-transform", (isSecondaryActive || location.pathname === "/reflect") && "scale-110")} />
                )}
                <span className="text-[10px] font-medium">{moreOpen ? "Close" : "More"}</span>
              </button>
            </li>
          </ul>
        </div>
      </nav>
    </div>
  );
}