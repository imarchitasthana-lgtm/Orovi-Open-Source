"use client";

import { Bell, Check, CheckCheck, X } from "lucide-react";

import { useGlobalUI } from "@/components/providers/global-ui-provider";
import { useNotifications } from "@/components/providers/notification-provider";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils/cn";
import { formatRelative } from "@/lib/utils/date";

/**
 * Notification center trigger + inbox.
 *
 * Renders a bell button in the topbar. Clicking it opens a popover
 * with the list of in-app notifications. Unread items are marked with
 * a small accent dot.
 *
 * Phase 1.4 is infrastructure only; notifications are added via
 * `useNotifications().addNotification()` from other features.
 */
export function NotificationCenter() {
  const {
    isNotificationCenterOpen,
    openNotificationCenter,
    closeNotificationCenter,
  } = useGlobalUI();
  const { notifications, unreadCount, markAsRead, markAllAsRead, dismiss } = useNotifications();

  return (
    <Popover open={isNotificationCenterOpen} onOpenChange={(open) => (open ? openNotificationCenter() : closeNotificationCenter())}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          iconLabel={unreadCount > 0 ? `${unreadCount} unread notifications` : "Open notifications"}
          className="relative"
        >
          <Bell aria-hidden="true" />
          {unreadCount > 0 ? (
            <span
              aria-hidden="true"
              className="absolute right-1.5 top-1.5 flex h-2.5 w-2.5 items-center justify-center rounded-full bg-primary text-[10px] font-medium text-primary-foreground"
            />
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <h2 className="text-sm font-semibold">Notifications</h2>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              iconLabel="Mark all as read"
              onClick={markAllAsRead}
              disabled={unreadCount === 0}
            >
              <CheckCheck aria-hidden="true" className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <ScrollArea className="h-72">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center text-sm text-muted-foreground">
              <p>No notifications yet.</p>
            </div>
          ) : (
            <ul className="flex flex-col divide-y divide-border">
              {notifications.map((n) => (
                <li
                  key={n.id}
                  className={cn(
                    "relative flex flex-col gap-1 px-4 py-3 transition-colors hover:bg-accent/50",
                    !n.read && "bg-accent/30",
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-medium">{n.title}</span>
                    <div className="flex items-center gap-1">
                      {!n.read ? (
                        <span
                          aria-label="Unread"
                          className="h-2 w-2 rounded-full bg-primary"
                        />
                      ) : null}
                      <Button
                        variant="ghost"
                        size="icon"
                        iconLabel="Dismiss notification"
                        onClick={() => dismiss(n.id)}
                        className="h-5 w-5"
                      >
                        <X aria-hidden="true" className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                  {n.message ? (
                    <p className="text-xs text-muted-foreground">{n.message}</p>
                  ) : null}
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-muted-foreground">
                      {formatRelative(n.createdAt)}
                    </span>
                    {!n.read ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => markAsRead(n.id)}
                        className="h-6 px-2 text-xs"
                      >
                        <Check aria-hidden="true" className="mr-1 h-3 w-3" />
                        Mark read
                      </Button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
