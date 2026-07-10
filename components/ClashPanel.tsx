"use client";

import type { Clash, ClashSeverity } from "@/lib/clash";
import { weekdayName, formatDayDate } from "@/lib/date";
import { useUI } from "@/lib/ui-store";

const DOT: Record<ClashSeverity, string> = {
  error: "bg-red-500",
  warning: "bg-amber-500",
  info: "bg-brand-500",
};

const LABEL: Record<ClashSeverity, string> = {
  error: "Error",
  warning: "Warning",
  info: "Info",
};

export function ClashPanel({ clashes }: { clashes: Clash[] }) {
  const focusEntry = useUI((s) => s.focusEntry);
  const errors = clashes.filter((c) => c.severity === "error").length;

  if (clashes.length === 0) {
    return (
      <div className="flex items-center gap-2 rounded-md border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-700 dark:border-green-800 dark:bg-green-950 dark:text-green-300">
        <span className="h-2 w-2 rounded-full bg-green-500" />
        No clashes detected.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
        {clashes.length} {clashes.length === 1 ? "issue" : "issues"}
        {errors > 0 && (
          <span className="ml-1 text-red-600 dark:text-red-400">
            ({errors} to fix)
          </span>
        )}
      </p>
      <ul className="flex flex-col gap-1.5">
        {clashes.map((clash) => (
          <li
            key={clash.id}
            className="rounded-md border border-zinc-200 bg-white p-2 text-xs dark:border-zinc-800 dark:bg-zinc-900"
          >
            <div className="flex items-center gap-1.5">
              <span className={`h-2 w-2 shrink-0 rounded-full ${DOT[clash.severity]}`} />
              <span className="font-medium text-zinc-500">
                {LABEL[clash.severity]}
              </span>
            </div>
            <p className="mt-0.5 text-zinc-800 dark:text-zinc-200">{clash.message}</p>
            <ul className="mt-1 flex flex-wrap gap-1">
              {clash.locations.map((l) => (
                <li key={l.entryId}>
                  <button
                    onClick={() => focusEntry(l.dayId, l.entryId)}
                    className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] text-zinc-600 hover:bg-brand-100 hover:text-brand-700 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-brand-950 dark:hover:text-brand-300"
                    title="Jump to this exam"
                  >
                    {l.courseCode} · {weekdayName(l.date)} {formatDayDate(l.date)} · {l.session}
                  </button>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}
