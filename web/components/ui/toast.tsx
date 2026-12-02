"use client";

import { useEffect, useState, createContext, useContext, useCallback, useMemo, type ReactNode } from "react";
import { X, CheckCircle, AlertCircle, Info, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface Toast {
  id: string;
  type: "success" | "error" | "info" | "loading";
  title: string;
  description?: string;
  duration?: number;
  action?: {
    label: string;
    onClick: () => void;
  };
}

interface ToastContextValue {
  toasts: Toast[];
  toast: (toast: Omit<Toast, "id">) => string;
  dismiss: (id: string) => void;
  dismissAll: () => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback((newToast: Omit<Toast, "id">) => {
    const id = crypto.randomUUID();
    const duration = newToast.duration ?? (newToast.type === "loading" ? 0 : 4000);

    setToasts((prev) => [...prev, { ...newToast, id }]);

    if (duration > 0) {
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, duration);
    }

    return id;
  }, []);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const dismissAll = useCallback(() => {
    setToasts([]);
  }, []);

  return (
    <ToastContext.Provider value={useMemo(() => ({ toasts, toast, dismiss, dismissAll }), [toasts, toast, dismiss, dismissAll])}>
      {children}
      <ToastViewport toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a <ToastProvider />");
  }
  return ctx;
}

function ToastViewport({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: string) => void }) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 pointer-events-none" aria-live="polite" aria-label="Notifications">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: (id: string) => void }) {
  const [isExiting, setIsExiting] = useState(false);

  const handleDismiss = () => {
    setIsExiting(true);
    setTimeout(() => onDismiss(toast.id), 150);
  };

  const icons = {
    success: CheckCircle,
    error: AlertCircle,
    info: Info,
    loading: Loader2,
  };

  const Icon = icons[toast.type];
  const baseClasses = "flex items-start gap-3 w-full max-w-sm rounded-lg border p-4 shadow-lg pointer-events-auto animate-in slide-in-from-right-full duration-200";
  const exitClasses = isExiting ? "animate-out slide-out-to-right-full duration-150 opacity-0" : "";

  const typeStyles = {
    success: "border-success/30 bg-card text-card-foreground",
    error: "border-destructive/30 bg-card text-card-foreground",
    info: "border-info/30 bg-card text-card-foreground",
    loading: "border-primary/30 bg-card text-card-foreground",
  };

  return (
    <div className={cn(baseClasses, typeStyles[toast.type], exitClasses)}>
      <div className="flex-shrink-0 mt-0.5">
        {toast.type === "loading" ? (
          <Icon className="h-5 w-5 text-primary animate-spin" aria-hidden="true" />
        ) : (
          <Icon className={cn("h-5 w-5", {
            "text-success": toast.type === "success",
            "text-destructive": toast.type === "error",
            "text-info": toast.type === "info",
          })} aria-hidden="true" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground">{toast.title}</p>
        {toast.description && (
          <p className="mt-1 text-sm text-muted-foreground">{toast.description}</p>
        )}
      </div>
      <div className="flex items-center gap-2">
        {toast.action && (
          <button
            onClick={toast.action.onClick}
            className="text-xs font-medium underline-offset-2 hover:underline text-primary"
          >
            {toast.action.label}
          </button>
        )}
        <button
          onClick={handleDismiss}
          className="flex-shrink-0 rounded-md p-1 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          aria-label="Dismiss notification"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

// Convenience hooks
export function useToastHelpers() {
  const { toast, dismiss, dismissAll } = useToast();

  const success = useCallback((title: string, description?: string, action?: Toast["action"]) =>
    toast({ type: "success", title, description, action }), [toast]);

  const error = useCallback((title: string, description?: string, action?: Toast["action"]) =>
    toast({ type: "error", title, description, action }), [toast]);

  const info = useCallback((title: string, description?: string, action?: Toast["action"]) =>
    toast({ type: "info", title, description, action }), [toast]);

  const loading = useCallback((title: string, description?: string) =>
    toast({ type: "loading", title, description, duration: 0 }), [toast]);

  return { toast, dismiss, dismissAll, success, error, info, loading };
}
