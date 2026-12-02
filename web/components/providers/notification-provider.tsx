"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";

/**
 * In-app notification.
 *
 * This is the frontend notification model for the global inbox.
 * It intentionally mirrors the shape a backend notification might
 * eventually push, but it does not depend on the backend existing.
 */
export type NotificationType = "info" | "success" | "warning" | "error";

/** Icon component type — kept local so we do not depend on a lucide type export. */
type NotificationIcon = ComponentType<{ className?: string }>;

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message?: string;
  read: boolean;
  createdAt: number;
  /** Optional deep-link to a route. */
  href?: string;
  /** Optional icon override. */
  Icon?: NotificationIcon;
}

export interface NotificationContextValue {
  notifications: Notification[];
  unreadCount: number;
  addNotification: (notification: Omit<Notification, "id" | "read" | "createdAt">) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  dismiss: (id: string) => void;
}

const NotificationContext = createContext<NotificationContextValue | null>(null);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  );

  const addNotification = useCallback(
    (notification: Omit<Notification, "id" | "read" | "createdAt">) => {
      const next: Notification = {
        ...notification,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`,
        read: false,
        createdAt: Date.now(),
      };
      setNotifications((prev) => [next, ...prev]);
    },
    [],
  );

  const markAsRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n)),
    );
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const dismiss = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const value = useMemo<NotificationContextValue>(
    () => ({
      notifications,
      unreadCount,
      addNotification,
      markAsRead,
      markAllAsRead,
      dismiss,
    }),
    [notifications, unreadCount, addNotification, markAsRead, markAllAsRead, dismiss],
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications(): NotificationContextValue {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error("useNotifications must be used within a <NotificationProvider />");
  }
  return ctx;
}
