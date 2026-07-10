"use client";

import { useUI } from "@/lib/ui-store";

/** Bottom-centre transient notifications with an optional action (e.g. Undo). */
export function Toasts() {
  const toasts = useUI((s) => s.toasts);
  const dismissToast = useUI((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div className="no-print pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className="pointer-events-auto flex items-center gap-3 rounded-lg bg-zinc-900 px-4 py-2.5 text-sm text-white shadow-lg dark:bg-zinc-100 dark:text-zinc-900"
        >
          <span>{toast.message}</span>
          {toast.actionLabel && toast.onAction && (
            <button
              onClick={() => {
                toast.onAction?.();
                dismissToast(toast.id);
              }}
              className="font-semibold text-brand-300 hover:text-brand-200 dark:text-brand-700 dark:hover:text-brand-600"
            >
              {toast.actionLabel}
            </button>
          )}
          <button
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss"
            className="text-zinc-400 hover:text-white dark:hover:text-zinc-900"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
