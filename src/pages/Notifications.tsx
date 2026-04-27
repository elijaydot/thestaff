import { useState } from 'react';
import { Bell, Users, Flame, Mail, Megaphone, Trophy, CheckCheck, ArrowLeft, Trash2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useGlobalNotifications, GlobalNotification } from '@/hooks/useGlobalNotifications';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';
import { useNavigate } from 'react-router-dom';

type FilterType = 'all' | 'challenge' | 'broadcast' | 'letter' | 'achievement';

const FILTERS: { key: FilterType; label: string; icon: typeof Bell }[] = [
  { key: 'all', label: 'All', icon: Bell },
  { key: 'letter', label: 'Letters', icon: Mail },
  { key: 'challenge', label: 'Challenges', icon: Flame },
  { key: 'achievement', label: 'Achievements', icon: Trophy },
  { key: 'broadcast', label: 'Broadcasts', icon: Megaphone },
];

function getIcon(notif: GlobalNotification) {
  switch (notif.source) {
    case 'challenge':
      return notif.type === 'member_joined'
        ? <Users className="w-4 h-4 text-accent" />
        : <Flame className="w-4 h-4 text-accent" />;
    case 'broadcast':
      return <Megaphone className="w-4 h-4 text-primary" />;
    case 'letter':
      return <Mail className="w-4 h-4 text-accent" />;
    case 'achievement':
      return <Trophy className="w-4 h-4 text-accent" />;
    default:
      return <Bell className="w-4 h-4 text-muted-foreground" />;
  }
}

export default function NotificationsPage() {
  const { notifications, unreadCount, loading, markAsRead, markAllAsRead, clearAll } = useGlobalNotifications();
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [openingId, setOpeningId] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleOpenNotification = async (notif: GlobalNotification) => {
    setOpeningId(notif.id);
    if (!notif.isRead) {
      await markAsRead(notif.id);
    }

    if (notif.targetRoute) {
      navigate(notif.targetRoute);
      setOpeningId(null);
      return;
    }

    switch (notif.source) {
      case 'challenge':
        navigate('/challenges');
        break;
      case 'letter':
        navigate('/letters');
        break;
      case 'achievement':
        navigate('/achievements');
        break;
      default:
        navigate('/notifications');
        break;
    }
    setOpeningId(null);
  };

  const filtered = activeFilter === 'all'
    ? notifications
    : notifications.filter(n => n.source === activeFilter);

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" className="md:hidden" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-xl font-display font-bold">Notifications</h1>
            {unreadCount > 0 && (
              <p className="text-xs text-muted-foreground">{unreadCount} unread</p>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          {unreadCount > 0 && (
            <Button variant="outline" size="sm" className="text-xs gap-1.5" onClick={markAllAsRead}>
              <CheckCheck className="w-3.5 h-3.5" /> Mark all read
            </Button>
          )}
          {notifications.length > 0 && (
            <Button variant="ghost" size="sm" className="text-xs gap-1.5 text-muted-foreground" onClick={clearAll}>
              <Trash2 className="w-3.5 h-3.5" /> Clear
            </Button>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-1 scrollbar-none">
        {FILTERS.map(f => {
          const Icon = f.icon;
          const isActive = activeFilter === f.key;
          const count = f.key === 'all'
            ? notifications.length
            : notifications.filter(n => n.source === f.key).length;

          return (
            <button
              key={f.key}
              onClick={() => setActiveFilter(f.key)}
              className={cn(
                "flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-all",
                isActive
                  ? "bg-accent text-accent-foreground shadow-sm"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              {f.label}
              {count > 0 && (
                <span className={cn(
                  "ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold",
                  isActive ? "bg-accent-foreground/20 text-accent-foreground" : "bg-background text-foreground"
                )}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Notification List */}
      {loading ? (
        <div className="py-14 flex justify-center">
          <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16">
          <Bell className="w-12 h-12 mx-auto text-muted-foreground/30 mb-3" />
          <p className="text-sm text-muted-foreground font-medium">
            {activeFilter === 'all' ? 'No notifications yet' : `No ${activeFilter} notifications`}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            You'll see updates here when there's activity.
          </p>
        </div>
      ) : (
        <div className="space-y-1">
          {filtered.map(notif => (
            <button
              key={notif.id}
              className={cn(
                "w-full text-left px-4 py-3 flex gap-3 rounded-xl transition-all",
                !notif.isRead
                  ? "bg-accent/5 hover:bg-accent/10"
                  : "hover:bg-muted/50"
              )}
              onClick={() => void handleOpenNotification(notif)}
            >
              <div className="mt-0.5 shrink-0 w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                {getIcon(notif)}
              </div>
              <div className="flex-1 min-w-0">
                <p className={cn("text-sm leading-relaxed", !notif.isRead && "font-medium")}>
                  {notif.message}
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {formatDistanceToNow(new Date(notif.createdAt), { addSuffix: true })}
                </p>
              </div>
              {!notif.isRead && (
                <div className="w-2.5 h-2.5 rounded-full bg-accent shrink-0 mt-2" />
              )}
              {openingId === notif.id && (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground shrink-0 mt-1.5" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
