import { ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import {
  Home,
  BookOpen,
  Book,
  Heart,
  HandHeart,
  Users,
  Settings,
  Trophy,
  Sparkles,
  Mail,
  Flame,
  Shield,
  Bell,
  Newspaper,
  Plus,
} from "lucide-react";
import { Capacitor } from "@capacitor/core";
import { Haptics, ImpactStyle } from "@capacitor/haptics";
import { cn } from "@/lib/utils";
import { useGratitudeLetters } from "@/hooks/useGratitudeLetters";
import { useGratitude } from "@/contexts/GratitudeContext";
import { useAuth } from "@/contexts/AuthContext";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { useGlobalNotifications } from "@/hooks/useGlobalNotifications";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ShepherdStaffIcon } from "@/components/icons/ShepherdStaffIcon";
import { supabase } from "@/integrations/supabase/client";
import staffLogoImage from "@/assets/staff-logo.png";

type PillarKey = "daily" | "sanctuary" | "reflection" | "fellowship";

interface NavItem {
  path: string;
  label: string;
  shortLabel?: string;
  icon: React.ComponentType<{ className?: string }>;
  matchPrefixes?: string[];
}

interface NavPillar {
  key: PillarKey;
  heading: string;
  items: NavItem[];
}

const NAV_PILLARS: NavPillar[] = [
  {
    key: "daily",
    heading: "DAILY",
    items: [{ path: "/", label: "Today", icon: Home }],
  },
  {
    key: "sanctuary",
    heading: "SANCTUARY",
    items: [
      { path: "/bible", label: "Bible", icon: Book },
      { path: "/staff", label: "The Staff", shortLabel: "Staff", icon: ShepherdStaffIcon },
      { path: "/prayers", label: "Prayers", icon: HandHeart },
    ],
  },
  {
    key: "reflection",
    heading: "REFLECTION",
    items: [
      { path: "/entries", label: "Entries", icon: BookOpen },
      { path: "/reflect", label: "Reflect", icon: Heart },
      { path: "/insights", label: "Insights", icon: Sparkles },
      { path: "/achievements", label: "Achievements", shortLabel: "Badges", icon: Trophy },
    ],
  },
  {
    key: "fellowship",
    heading: "FELLOWSHIP",
    items: [
      { path: "/family", label: "Family", icon: Users },
      { path: "/challenges", label: "Challenges", icon: Flame, matchPrefixes: ["/challenges"] },
      { path: "/letters", label: "Letters", icon: Mail },
      { path: "/blog", label: "Blog", icon: Newspaper, matchPrefixes: ["/blog"] },
    ],
  },
];

function isRouteActive(pathname: string, item: NavItem): boolean {
  if (item.path === "/") return pathname === "/";
  if (pathname === item.path) return true;
  if (item.matchPrefixes?.some((prefix) => pathname.startsWith(`${prefix}/`))) return true;
  return false;
}

function getActivePillar(pathname: string): PillarKey | null {
  for (const pillar of NAV_PILLARS) {
    if (pillar.items.some((item) => isRouteActive(pathname, item))) {
      return pillar.key;
    }
  }
  return null;
}

const triggerHaptic = async (style: ImpactStyle = ImpactStyle.Light) => {
  if (!Capacitor.isNativePlatform()) return;
  await Haptics.impact({ style }).catch(() => {});
};

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { streak } = useGratitude();
  const { unreadCount } = useGratitudeLetters();
  const { isAdmin } = useAdminAuth();
  const { unreadCount: notifUnreadCount } = useGlobalNotifications();
  const prevUnreadCount = useRef(unreadCount);

  const [profileDisplayName, setProfileDisplayName] = useState<string | null>(null);
  const [profileAvatarUrl, setProfileAvatarUrl] = useState<string | null>(null);

  // Play notification sound when new letters arrive
  useEffect(() => {
    if (unreadCount > prevUnreadCount.current) {
      const audio = new Audio("/sounds/notification.mp3");
      audio.play().catch(() => {});
    }
    prevUnreadCount.current = unreadCount;
  }, [unreadCount]);

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      if (!user?.id) {
        if (active) {
          setProfileDisplayName(null);
          setProfileAvatarUrl(null);
        }
        return;
      }

      const { data } = await supabase
        .from("profiles")
        .select("display_name, avatar_url")
        .eq("id", user.id)
        .maybeSingle();

      if (active) {
        setProfileDisplayName(data?.display_name || null);
        setProfileAvatarUrl(data?.avatar_url || null);
      }
    };

    void loadProfile();
    return () => {
      active = false;
    };
  }, [user?.id]);

  const profileName =
    profileDisplayName ||
    (user?.user_metadata?.display_name as string | undefined) ||
    user?.email?.split("@")[0] ||
    "Shepherd";

  const profileAvatarIsImage =
    !!profileAvatarUrl &&
    (profileAvatarUrl.startsWith("http://") ||
      profileAvatarUrl.startsWith("https://") ||
      profileAvatarUrl.startsWith("data:image/"));

  const profileInitials =
    profileName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "TS";

  const profileAvatarFallback = profileAvatarIsImage
    ? profileInitials
    : profileAvatarUrl || profileInitials;

  const activePillarKey = useMemo(() => getActivePillar(location.pathname), [location.pathname]);

  const contextualPillar = useMemo(() => {
    if (
      activePillarKey === "sanctuary" ||
      activePillarKey === "reflection" ||
      activePillarKey === "fellowship"
    ) {
      return NAV_PILLARS.find((p) => p.key === activePillarKey) || null;
    }
    return null;
  }, [activePillarKey]);

  const currentStreak = streak?.currentStreak ?? 0;

  const handleQuickCarve = async () => {
    await triggerHaptic(ImpactStyle.Medium);
    navigate("/?quickAdd=true");
  };

  return (
    <div className="min-h-screen app-shell-bg flex flex-col lg:flex-row safe-area-x">
      {/* ══════════════════════════════════════════════════════════════════
          DESKTOP SIDEBAR (lg: — 248px Editorial Rail)
          ══════════════════════════════════════════════════════════════════ */}
      <aside className="hidden lg:flex lg:flex-col w-[248px] shrink-0 lg:sticky lg:top-0 lg:h-screen border-r border-border/60 bg-parchment/92 dark:bg-card/92 backdrop-blur-xl">
        {/* Brand Header */}
        <div className="px-5 py-5 border-b border-border/60">
          <Link to="/" className="flex items-center gap-3 group">
            <img
              src={staffLogoImage}
              alt="THE STAFF Logo"
              className="h-10 w-auto object-contain transition-transform duration-200 group-hover:scale-[1.03]"
            />
            <div className="min-w-0">
              <p className="font-display text-base font-bold tracking-tight gold-text leading-tight">
                THE STAFF
              </p>
              <p className="text-[11px] text-muted-foreground tracking-wide">
                Gratitude Journal
              </p>
            </div>
          </Link>
        </div>

        {/* 4-Pillar Navigation Rail */}
        <nav className="flex-1 overflow-y-auto px-3.5 py-4 space-y-5" aria-label="Primary navigation">
          {NAV_PILLARS.map((pillar) => (
            <section key={pillar.key} aria-label={pillar.heading}>
              <h2 className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground/80">
                {pillar.heading}
              </h2>
              <ul className="space-y-0.5">
                {pillar.items.map((item) => {
                  const active = isRouteActive(location.pathname, item);
                  const Icon = item.icon;
                  return (
                    <li key={item.path}>
                      <Link
                        to={item.path}
                        className={cn(
                          "flex items-center gap-3 px-3 min-h-[40px] rounded-xl border transition-all duration-200 text-sm",
                          active
                            ? "bg-primary/10 text-primary font-semibold border-primary/15 shadow-xs"
                            : "border-transparent text-muted-foreground hover:text-foreground hover:bg-background/60"
                        )}
                      >
                        <Icon
                          className={cn(
                            "w-[18px] h-[18px] shrink-0 transition-colors",
                            active ? "text-primary" : "text-muted-foreground/80"
                          )}
                        />
                        <span className="font-body truncate">{item.label}</span>
                        {item.path === "/letters" && unreadCount > 0 && (
                          <span className="ml-auto inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand-gold text-primary-foreground px-1.5 text-[10px] font-bold">
                            {unreadCount > 99 ? "99+" : unreadCount}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </nav>

        {/* Pinned User Profile & System Footer */}
        <div className="border-t border-border/60 bg-background/40 dark:bg-background/25 p-3 space-y-2">
          <div className="flex items-center gap-2.5 px-2 py-1.5 rounded-xl">
            <Avatar className="h-9 w-9 shrink-0 border border-border/70">
              {profileAvatarIsImage ? (
                <AvatarImage src={profileAvatarUrl || undefined} alt={profileName} />
              ) : null}
              <AvatarFallback className="text-xs font-semibold bg-brand-gold/15 text-brand-gold">
                {profileAvatarFallback}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-foreground truncate leading-tight">
                {profileName}
              </p>
              <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                <Flame className="w-3 h-3 text-brand-gold shrink-0" />
                <span>
                  {currentStreak} day{currentStreak === 1 ? "" : "s"}
                </span>
              </p>
            </div>
            <Link
              to="/notifications"
              aria-label="Notifications"
              title="Notifications"
              className={cn(
                "relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors",
                location.pathname === "/notifications"
                  ? "bg-primary/10 border-primary/15 text-primary"
                  : "border-transparent text-muted-foreground hover:bg-background/80 hover:text-foreground"
              )}
            >
              <Bell className="w-[18px] h-[18px]" />
              {notifUnreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-destructive text-destructive-foreground px-1 text-[9px] font-bold">
                  {notifUnreadCount > 99 ? "99+" : notifUnreadCount}
                </span>
              )}
            </Link>
          </div>

          <div className="flex items-center gap-1.5">
            <Link
              to="/settings"
              className={cn(
                "flex-1 flex items-center justify-center gap-2 min-h-[38px] px-3 rounded-xl border text-xs font-semibold transition-colors",
                location.pathname === "/settings"
                  ? "bg-primary/10 border-primary/15 text-primary"
                  : "border-border/50 bg-background/60 text-muted-foreground hover:text-foreground hover:bg-background"
              )}
            >
              <Settings className="w-3.5 h-3.5" />
              Settings
            </Link>

            {isAdmin && (
              <Link
                to="/admin"
                className={cn(
                  "flex items-center justify-center gap-1.5 min-h-[38px] px-3 rounded-xl border text-xs font-semibold transition-colors",
                  location.pathname === "/admin"
                    ? "bg-primary/10 border-primary/15 text-primary"
                    : "border-border/50 bg-background/60 text-muted-foreground hover:text-foreground hover:bg-background"
                )}
              >
                <Shield className="w-3.5 h-3.5 text-brand-gold" />
                Admin
              </Link>
            )}
          </div>
        </div>
      </aside>

      {/* ══════════════════════════════════════════════════════════════════
          RIGHT PANE: Mobile Sticky Header + Contextual Sub-Nav + Main Content
          ══════════════════════════════════════════════════════════════════ */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Top Header (<lg) */}
        <header className="lg:hidden sticky top-0 z-40 bg-parchment/92 dark:bg-background/92 backdrop-blur-xl border-b border-border/60 pt-[env(safe-area-inset-top,0px)]">
          <div className="flex items-center justify-between gap-2 h-14 px-3.5">
            <Link
              to="/"
              onClick={() => void triggerHaptic(ImpactStyle.Light)}
              className="flex items-center gap-2 min-w-0"
            >
              <img
                src={staffLogoImage}
                alt="THE STAFF"
                className="h-8 w-auto object-contain shrink-0"
              />
              <span className="font-display text-sm font-bold tracking-tight gold-text truncate">
                THE STAFF
              </span>
            </Link>

            <div className="flex items-center gap-1.5 shrink-0">
              {/* Live Streak Pill */}
              <Link
                to="/staff"
                onClick={() => void triggerHaptic(ImpactStyle.Light)}
                aria-label={`${currentStreak} day streak`}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-brand-gold/30 bg-brand-gold/10 px-2.5 text-xs font-bold text-brand-gold"
              >
                <Flame className="w-3.5 h-3.5 shrink-0" />
                <span>{currentStreak}</span>
              </Link>

              {/* Notifications Bell */}
              <Link
                to="/notifications"
                onClick={() => void triggerHaptic(ImpactStyle.Light)}
                aria-label="Notifications"
                className={cn(
                  "relative inline-flex h-10 w-10 items-center justify-center rounded-full border transition-colors",
                  location.pathname === "/notifications"
                    ? "border-primary/25 bg-primary/10 text-primary"
                    : "border-transparent text-muted-foreground hover:bg-background/60 hover:text-foreground"
                )}
              >
                <Bell className="w-[18px] h-[18px]" />
                {notifUnreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-destructive text-destructive-foreground px-1 text-[9px] font-bold">
                    {notifUnreadCount > 99 ? "99+" : notifUnreadCount}
                  </span>
                )}
              </Link>

              {/* Profile Avatar -> /settings */}
              <Link
                to="/settings"
                onClick={() => void triggerHaptic(ImpactStyle.Light)}
                aria-label="Profile and settings"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full"
              >
                <Avatar className="h-8 w-8 border border-border/70">
                  {profileAvatarIsImage ? (
                    <AvatarImage src={profileAvatarUrl || undefined} alt={profileName} />
                  ) : null}
                  <AvatarFallback className="text-[11px] font-semibold bg-brand-gold/15 text-brand-gold">
                    {profileAvatarFallback}
                  </AvatarFallback>
                </Avatar>
              </Link>
            </div>
          </div>

          {/* Contextual Sub-Navigation Pill Bar (Sanctuary / Reflection / Fellowship) */}
          {contextualPillar && (
            <nav
              aria-label={`${contextualPillar.heading} sections`}
              className="border-t border-border/45 bg-background/55 dark:bg-card/55"
            >
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none h-[44px] px-3">
                {contextualPillar.items.map((item) => {
                  const active = isRouteActive(location.pathname, item);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={() => void triggerHaptic(ImpactStyle.Light)}
                      className={cn(
                        "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold whitespace-nowrap border transition-all duration-200",
                        active
                          ? "bg-primary text-primary-foreground border-primary shadow-xs"
                          : "bg-card/70 text-muted-foreground border-border/60 hover:text-foreground"
                      )}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{item.shortLabel || item.label}</span>
                      {item.path === "/letters" && unreadCount > 0 && (
                        <span
                          className={cn(
                            "ml-0.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[9px] font-bold",
                            active
                              ? "bg-brand-gold text-primary-foreground"
                              : "bg-brand-gold/20 text-brand-gold"
                          )}
                        >
                          {unreadCount > 99 ? "99+" : unreadCount}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </nav>
          )}
        </header>

        {/* Main Scrollable Viewport */}
        <main className="flex-1 min-w-0 pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))] lg:pb-0">
          {children}
        </main>
      </div>

      {/* ══════════════════════════════════════════════════════════════════
          MOBILE BOTTOM TAB BAR (<lg — 5 Fixed Slots + Center + Carve CTA)
          ══════════════════════════════════════════════════════════════════ */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 lg:hidden z-50 mobile-bottom-nav border-t border-border/60 bg-parchment/94 dark:bg-card/94 backdrop-blur-xl pb-[env(safe-area-inset-bottom,0px)] shadow-[0_-8px_28px_-14px_hsl(var(--staff-wood)/0.25)]"
      >
        <ul className="grid grid-cols-5 items-end h-[64px] px-1 max-w-lg mx-auto">
          {/* Slot 1: Today */}
          <li className="h-full flex items-center justify-center">
            <Link
              to="/"
              onClick={() => void triggerHaptic(ImpactStyle.Light)}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 w-full min-h-[48px] rounded-xl transition-colors",
                activePillarKey === "daily"
                  ? "text-primary font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Home
                className={cn(
                  "w-5 h-5 transition-transform",
                  activePillarKey === "daily" && "scale-105"
                )}
              />
              <span className="text-[11px] leading-tight">Today</span>
            </Link>
          </li>

          {/* Slot 2: Bible (Sanctuary Pillar) */}
          <li className="h-full flex items-center justify-center">
            <Link
              to="/bible"
              onClick={() => void triggerHaptic(ImpactStyle.Light)}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 w-full min-h-[48px] rounded-xl transition-colors",
                activePillarKey === "sanctuary"
                  ? "text-primary font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Book
                className={cn(
                  "w-5 h-5 transition-transform",
                  activePillarKey === "sanctuary" && "scale-105"
                )}
              />
              <span className="text-[11px] leading-tight">Bible</span>
            </Link>
          </li>

          {/* Slot 3: Center Elevated + Carve Quick-Capture Button */}
          <li className="h-full flex flex-col items-center justify-end pb-1.5">
            <button
              type="button"
              onClick={() => void handleQuickCarve()}
              aria-label="Carve a remembrance"
              className="group flex flex-col items-center gap-0.5 -mt-5 focus-visible:outline-none"
            >
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground ring-2 ring-brand-gold/80 ring-offset-2 ring-offset-parchment dark:ring-offset-card shadow-[0_8px_22px_-6px_hsl(var(--staff-wood)/0.65)] transition-transform duration-150 group-active:scale-95">
                <Plus className="w-6 h-6 stroke-[2.5]" />
              </span>
              <span className="text-[10px] font-semibold tracking-tight text-primary leading-tight">
                Carve
              </span>
            </button>
          </li>

          {/* Slot 4: Journal (Reflection Pillar) */}
          <li className="h-full flex items-center justify-center">
            <Link
              to="/entries"
              onClick={() => void triggerHaptic(ImpactStyle.Light)}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 w-full min-h-[48px] rounded-xl transition-colors",
                activePillarKey === "reflection"
                  ? "text-primary font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <BookOpen
                className={cn(
                  "w-5 h-5 transition-transform",
                  activePillarKey === "reflection" && "scale-105"
                )}
              />
              <span className="text-[11px] leading-tight">Journal</span>
            </Link>
          </li>

          {/* Slot 5: Community (Fellowship Pillar) */}
          <li className="h-full flex items-center justify-center">
            <Link
              to="/family"
              onClick={() => void triggerHaptic(ImpactStyle.Light)}
              className={cn(
                "relative flex flex-col items-center justify-center gap-0.5 w-full min-h-[48px] rounded-xl transition-colors",
                activePillarKey === "fellowship"
                  ? "text-primary font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <div className="relative">
                <Users
                  className={cn(
                    "w-5 h-5 transition-transform",
                    activePillarKey === "fellowship" && "scale-105"
                  )}
                />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-gold text-primary-foreground px-1 text-[9px] font-bold">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </div>
              <span className="text-[11px] leading-tight">Community</span>
            </Link>
          </li>
        </ul>
      </nav>
    </div>
  );
}
