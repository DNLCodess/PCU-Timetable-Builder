"use client";

import { useSyncExternalStore } from "react";
import { useUI } from "@/lib/ui-store";

const KEY = "pcu-help-dismissed";
const EVENT = "pcu-help-dismissed-change";

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

/** True until the user reads storage on the client; server renders it hidden. */
function useDismissed(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(KEY) === "1",
    () => true,
  );
}

/** One-time, dismissible "how this works" banner for first-time users. */
export function HelpBanner() {
  const dismissed = useDismissed();
  const startTour = useUI((s) => s.startTour);
  if (dismissed) return null;

  function dismiss() {
    localStorage.setItem(KEY, "1");
    window.dispatchEvent(new Event(EVENT));
  }

  return (
    <div className="no-print rounded-lg border border-brand-200 bg-brand-50 p-3 text-sm text-brand-900 dark:border-brand-900 dark:bg-brand-950 dark:text-brand-100">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold">Welcome — here&apos;s the quick version</p>
          <ol className="mt-1 list-inside list-decimal space-y-0.5 text-xs text-brand-800 dark:text-brand-200">
            <li>
              Pick a date and <span className="font-medium">Add day</span> (Wednesdays
              get a Community Service block automatically).
            </li>
            <li>
              Expand a day and <span className="font-medium">+ Add exam</span> under
              Morning / Afternoon / Evening.
            </li>
            <li>
              Watch the <span className="font-medium">live preview</span> on the right and
              fix any <span className="font-medium">clashes</span> flagged above.
            </li>
            <li>
              <span className="font-medium">Export .docx</span> for Word, or Print / PDF.
              Everything auto-saves in this browser.
            </li>
          </ol>
          <p className="mt-1 text-xs text-brand-700 dark:text-brand-300">
            New here? Use <span className="font-medium">Load sample</span> to explore real
            data, or <span className="font-medium">New (blank)</span> to start fresh.
          </p>
        </div>
        <div className="flex shrink-0 flex-col gap-1.5">
          <button
            onClick={startTour}
            className="rounded-md bg-brand-600 px-3 py-1 text-xs font-medium text-white hover:bg-brand-700"
          >
            Take the tour
          </button>
          <button
            onClick={dismiss}
            className="rounded px-2 py-1 text-xs font-medium text-brand-700 hover:bg-brand-100 dark:text-brand-300 dark:hover:bg-brand-900"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
