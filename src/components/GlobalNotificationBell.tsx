import { Bell } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useGlobalNotifications } from '@/hooks/useGlobalNotifications';

export function GlobalNotificationBell() {
  const { unreadCount } = useGlobalNotifications();

  return (
    <Link
      to="/notifications"
      className="relative inline-flex items-center justify-center w-10 h-10 rounded-lg hover:bg-muted/50 transition-colors"
      title="Notifications"
    >
      <Bell className="w-5 h-5" />
      {unreadCount > 0 && (
        <span className="absolute -top-0.5 -right-0.5 w-[18px] h-[18px] rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center">
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      )}
    </Link>
  );
}
