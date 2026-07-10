"use client";

import { useHistory } from "@/lib/history";
import { useTimetable } from "@/lib/store";
import { useUI } from "@/lib/ui-store";
import { Button } from "./ui";

function ago(at: number): string {
  const s = Math.round((Date.now() - at) / 1000);
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return new Date(at).toLocaleDateString();
}

/** Restore any recent snapshot. Restoring first snapshots the current state. */
export function HistoryPanel() {
  const snapshots = useHistory((s) => s.snapshots);
  const remove = useHistory((s) => s.remove);
  const replaceTimetable = useTimetable((s) => s.replaceTimetable);

  if (snapshots.length === 0) {
    return (
      <p className="text-xs text-zinc-500">
        No saved versions yet. Snapshots are captured automatically and before any
        reset/import, so you can roll back.
      </p>
    );
  }

  function restore(id: string) {
    const snap = useHistory.getState().snapshots.find((x) => x.id === id);
    if (!snap) return;
    // Snapshot the current state first so a restore is itself reversible.
    useHistory.getState().push(useTimetable.getState(), "Before restore");
    replaceTimetable(snap.timetable);
    useUI.getState().addToast({ message: `Restored version from ${ago(snap.at)}.` });
  }

  return (
    <ul className="flex flex-col gap-1.5">
      {snapshots.map((snap) => (
        <li
          key={snap.id}
          className="flex items-center justify-between gap-2 rounded border border-zinc-200 px-2 py-1.5 text-xs dark:border-zinc-800"
        >
          <div className="min-w-0">
            <p className="truncate font-medium text-zinc-700 dark:text-zinc-300">
              {snap.label}
            </p>
            <p className="text-[10px] text-zinc-400">
              {ago(snap.at)} · {snap.days} days · {snap.entries} exams
            </p>
          </div>
          <div className="flex shrink-0 gap-1">
            <Button variant="secondary" onClick={() => restore(snap.id)}>
              Restore
            </Button>
            <Button
              variant="ghost"
              onClick={() => remove(snap.id)}
              aria-label="Delete this snapshot"
            >
              ✕
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}
