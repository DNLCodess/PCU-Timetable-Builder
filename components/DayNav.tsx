"use client";

import type { ExamDay } from "@/lib/types";
import { useUI } from "@/lib/ui-store";
import { formatDayDate, weekdayName } from "@/lib/date";
import { Button } from "./ui";

/** Compact index of every exam day with its exam count; click to jump + expand. */
export function DayNav({
  days,
  flaggedDayIds,
}: {
  days: ExamDay[];
  flaggedDayIds: Set<string>;
}) {
  const { collapsedDays, setAllCollapsed, toggleDay } = useUI();
  if (days.length === 0) return null;

  const dayIds = days.map((d) => d.id);
  const allCollapsed = dayIds.every((id) => collapsedDays[id]);
  const totalExams = days.reduce((n, d) => n + d.entries.length, 0);

  function jump(dayId: string) {
    if (collapsedDays[dayId]) toggleDay(dayId);
    document
      .getElementById(`day-${dayId}`)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
          Days ({days.length})
          <span className="ml-1.5 font-normal text-zinc-400">
            · {totalExams} exam{totalExams === 1 ? "" : "s"}
          </span>
        </p>
        <Button
          variant="ghost"
          onClick={() => setAllCollapsed(!allCollapsed, dayIds)}
        >
          {allCollapsed ? "Expand all" : "Collapse all"}
        </Button>
      </div>
      <ul className="flex flex-wrap gap-1.5">
        {days.map((day) => {
          const count = day.entries.length;
          const flagged = flaggedDayIds.has(day.id);
          return (
            <li key={day.id}>
              <button
                onClick={() => jump(day.id)}
                className="flex items-center gap-1.5 rounded-md border border-zinc-200 px-2 py-1 text-xs hover:border-brand-400 hover:bg-brand-50 dark:border-zinc-700 dark:hover:border-brand-500 dark:hover:bg-brand-950"
                title={`${weekdayName(day.date)} ${formatDayDate(day.date)} — ${count} exam${count === 1 ? "" : "s"}`}
              >
                {flagged && (
                  <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                )}
                <span className="font-medium text-zinc-700 dark:text-zinc-300">
                  {weekdayName(day.date).slice(0, 3)}
                </span>
                <span className="text-zinc-400">{formatDayDate(day.date).slice(0, 5)}</span>
                <span className="rounded-full bg-zinc-100 px-1.5 text-[10px] text-zinc-500 dark:bg-zinc-800">
                  {count}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
