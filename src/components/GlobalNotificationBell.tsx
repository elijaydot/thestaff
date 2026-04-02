import { useState } from 'react';
import { Bell, Check, CheckCheck, Trash2, Users, Flame, Mail, Megaphone, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useGlobalNotifications, GlobalNotification } from '@/hooks/useGlobalNotifications';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';

function getIcon(notif: GlobalNotification) {
  switch (notif.source) {
    case 'challenge':
      return notif.type === 'member_joined'
        ? <Users className="w-4 h-4 text-accent" />
        : <Flame className="w-4 h-4 text-accent" />;
    case 'broadcast':
      return <Megaphone className="w-4 h-4 text-primary" />;
    case 'letter':
      return <Mail className="w-4 h-4 text-amber-500" />;
    case 'achievement':
      return <Trophy className="w-4 h-4 text-yellow-500" />;
    default:
      return <Bell className="w-4 h-4 text-muted-foreground" />;
  }
}

export function GlobalNotificationBell() {
  const { notifications, unreadCount, markAsRead, markAllAsRead, clearAll } = useGlobalNotifications();
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" title="Notifications">
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-[18px] h-[18px] rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <div className="flex items-center justify-between p-3 border-b border-border">
          <h3 className="text-sm font-semibold">Notifications</h3>
          <div className="flex gap-1">
            {unreadCount > 0 && (
              <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={markAllAsRead}>
                <CheckCheck className="w-3 h-3" /> Read all
              </Button>
            )}
            {notifications.length > 0 && (
              <Button variant="ghost" size="sm" className="h-7 text-xs gap-1 text-muted-foreground" onClick={clearAll}>
                <Trash2 className="w-3 h-3" />
              </Button>
            )}
          </div>
        </div>

        <ScrollArea className="max-h-80">
          {notifications.length === 0 ? (
            <div className="text-center py-8 px-4">
              <Bell className="w-8 h-8 mx-auto text-muted-foreground/40 mb-2" />
              <p className="text-sm text-muted-foreground">No notifications yet</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {notifications.slice(0, 50).map(notif => (
                <button
                  key={notif.id}
                  className={cn(
                    "w-full text-left px-3 py-2.5 flex gap-2.5 hover:bg-muted/50 transition-colors",
                    !notif.isRead && "bg-accent/5"
                  )}
                  onClick={() => markAsRead(notif.id)}
                >
                  <div className="mt-0.5 shrink-0">{getIcon(notif)}</div>
                  <div className="flex-1 min-w-0">
                    <p className={cn("text-xs leading-relaxed", !notif.isRead && "font-medium")}>
                      {notif.message}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      {formatDistanceToNow(new Date(notif.createdAt), { addSuffix: true })}
                    </p>
                  </div>
                  {!notif.isRead && (
                    <div className="w-2 h-2 rounded-full bg-accent shrink-0 mt-1.5" />
                  )}
                </button>
              ))}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
