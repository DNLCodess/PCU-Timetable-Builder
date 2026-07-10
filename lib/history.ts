import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Timetable } from "./types";

/**
 * Version history — a capped ring of recent timetable snapshots, persisted
 * separately from the working document. Protects against accidental data loss
 * (a stray "New (blank)", a bad bulk edit) by letting the user roll back.
 */

const MAX_SNAPSHOTS = 12;

export interface Snapshot {
  id: string;
  at: number;
  label: string;
  /** How many exam days / entries the snapshot held (for a quick summary). */
  days: number;
  entries: number;
  timetable: Timetable;
}

interface HistoryState {
  snapshots: Snapshot[];
  /** Capture the given timetable (newest first, deduped, capped). */
  push: (timetable: Timetable, label: string) => void;
  remove: (id: string) => void;
  clear: () => void;
}

function summarize(t: Timetable) {
  return {
    days: t.days.length,
    entries: t.days.reduce((n, d) => n + d.entries.length, 0),
  };
}

export const useHistory = create<HistoryState>()(
  persist(
    (set) => ({
      snapshots: [],
      push: (timetable, label) =>
        set((s) => {
          const last = s.snapshots[0];
          // Skip if identical to the newest snapshot (no real change).
          const serialized = JSON.stringify(timetable);
          if (last && JSON.stringify(last.timetable) === serialized) return s;
          const { days, entries } = summarize(timetable);
          const snap: Snapshot = {
            id: crypto.randomUUID(),
            at: Date.now(),
            label,
            days,
            entries,
            timetable,
          };
          return { snapshots: [snap, ...s.snapshots].slice(0, MAX_SNAPSHOTS) };
        }),
      remove: (id) =>
        set((s) => ({ snapshots: s.snapshots.filter((x) => x.id !== id) })),
      clear: () => set({ snapshots: [] }),
    }),
    { name: "pcu-timetable-history", version: 1 },
  ),
);
