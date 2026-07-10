import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  Department,
  ExamDay,
  ExamEntry,
  Hall,
  SessionId,
  Timetable,
  TimetableMeta,
} from "./types";
import { SCHEMA_VERSION } from "./sessions";
import { isWednesday } from "./date";
import { seedTimetable, emptyTimetable } from "./seed";

const STORAGE_KEY = "pcu-timetable";

function newId(): string {
  return crypto.randomUUID();
}

/** Draft shape for a new entry (id assigned by the store). */
export type NewEntry = Omit<ExamEntry, "id">;

interface TimetableActions {
  // Whole-document
  replaceTimetable: (t: Timetable) => void;
  resetToSeed: () => void;
  resetToEmpty: () => void;
  updateMeta: (patch: Partial<TimetableMeta>) => void;

  // Halls
  addHall: (name: string, capacity: number) => void;
  updateHall: (id: string, patch: Partial<Omit<Hall, "id">>) => void;
  removeHall: (id: string) => void;

  // Days — communityService defaults to isWednesday(date)
  addDay: (date: string) => void;
  /** Re-insert a whole day (preserving id/entries) — used to undo a deletion. */
  insertDay: (day: ExamDay) => void;
  updateDayDate: (dayId: string, date: string) => void;
  setCommunityService: (dayId: string, on: boolean) => void;
  removeDay: (dayId: string) => void;

  // Entries
  addEntry: (dayId: string, entry: NewEntry) => void;
  /** Re-insert a whole entry (preserving id) — used to undo a deletion. */
  insertEntry: (dayId: string, entry: ExamEntry) => void;
  updateEntry: (dayId: string, entryId: string, patch: Partial<NewEntry>) => void;
  removeEntry: (dayId: string, entryId: string) => void;
  /** Move an entry up (-1) or down (+1) among the entries in its own session. */
  moveEntry: (dayId: string, entryId: string, dir: -1 | 1) => void;
}

export type TimetableState = Timetable & TimetableActions;

function sortDays(days: ExamDay[]): ExamDay[] {
  return [...days].sort((a, b) => a.date.localeCompare(b.date));
}

export const useTimetable = create<TimetableState>()(
  persist(
    (set) => ({
      ...seedTimetable(),

      replaceTimetable: (t) => set({ ...t, days: sortDays(t.days) }),
      resetToSeed: () => set({ ...seedTimetable() }),
      resetToEmpty: () => set({ ...emptyTimetable() }),
      updateMeta: (patch) => set((s) => ({ meta: { ...s.meta, ...patch } })),

      addHall: (name, capacity) =>
        set((s) => ({
          halls: [...s.halls, { id: newId(), name, capacity }],
        })),
      updateHall: (id, patch) =>
        set((s) => ({
          halls: s.halls.map((h) => (h.id === id ? { ...h, ...patch } : h)),
        })),
      removeHall: (id) =>
        set((s) => ({ halls: s.halls.filter((h) => h.id !== id) })),

      addDay: (date) =>
        set((s) => {
          if (s.days.some((d) => d.date === date)) return s;
          const day: ExamDay = {
            id: newId(),
            date,
            communityService: isWednesday(date),
            entries: [],
          };
          return { days: sortDays([...s.days, day]) };
        }),
      insertDay: (day) =>
        set((s) =>
          s.days.some((d) => d.id === day.id)
            ? s
            : { days: sortDays([...s.days, day]) },
        ),
      updateDayDate: (dayId, date) =>
        set((s) => ({
          days: sortDays(
            s.days.map((d) =>
              d.id === dayId
                ? { ...d, date, communityService: isWednesday(date) }
                : d,
            ),
          ),
        })),
      setCommunityService: (dayId, on) =>
        set((s) => ({
          days: s.days.map((d) =>
            d.id === dayId ? { ...d, communityService: on } : d,
          ),
        })),
      removeDay: (dayId) =>
        set((s) => ({ days: s.days.filter((d) => d.id !== dayId) })),

      addEntry: (dayId, entry) =>
        set((s) => ({
          days: s.days.map((d) =>
            d.id === dayId
              ? { ...d, entries: [...d.entries, { ...entry, id: newId() }] }
              : d,
          ),
        })),
      insertEntry: (dayId, entry) =>
        set((s) => ({
          days: s.days.map((d) =>
            d.id === dayId && !d.entries.some((e) => e.id === entry.id)
              ? { ...d, entries: [...d.entries, entry] }
              : d,
          ),
        })),
      updateEntry: (dayId, entryId, patch) =>
        set((s) => ({
          days: s.days.map((d) =>
            d.id === dayId
              ? {
                  ...d,
                  entries: d.entries.map((e) =>
                    e.id === entryId ? { ...e, ...patch } : e,
                  ),
                }
              : d,
          ),
        })),
      removeEntry: (dayId, entryId) =>
        set((s) => ({
          days: s.days.map((d) =>
            d.id === dayId
              ? { ...d, entries: d.entries.filter((e) => e.id !== entryId) }
              : d,
          ),
        })),
      moveEntry: (dayId, entryId, dir) =>
        set((s) => ({
          days: s.days.map((d) => {
            if (d.id !== dayId) return d;
            const entries = d.entries;
            const idx = entries.findIndex((e) => e.id === entryId);
            if (idx === -1) return d;
            // Find the nearest neighbour in the same session in `dir`.
            const session = entries[idx].session;
            let j = idx + dir;
            while (j >= 0 && j < entries.length && entries[j].session !== session)
              j += dir;
            if (j < 0 || j >= entries.length) return d;
            const next = [...entries];
            [next[idx], next[j]] = [next[j], next[idx]];
            return { ...d, entries: next };
          }),
        })),
    }),
    {
      name: STORAGE_KEY,
      version: SCHEMA_VERSION,
      // Persist only document data, never the action functions.
      partialize: (s) => ({
        version: s.version,
        meta: s.meta,
        halls: s.halls,
        days: s.days,
      }),
      // Future schema changes migrate here.
      migrate: (persisted) => persisted as Timetable,
    },
  ),
);

export type { Department, ExamDay, ExamEntry, Hall, SessionId, Timetable };
