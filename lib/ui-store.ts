import { create } from "zustand";
import type { Department, SessionId } from "./types";

/** Last venue/department used when adding an entry to a given session. */
export interface EntryDefault {
  hallId: string;
  department: Department;
}

/**
 * Ephemeral UI state (not persisted): which day cards are collapsed, which entry
 * is momentarily highlighted (e.g. after clicking a clash), transient toasts, and
 * a "last saved" timestamp updated whenever the timetable store changes.
 */

export interface Toast {
  id: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface UIState {
  collapsedDays: Record<string, boolean>;
  isCollapsed: (dayId: string) => boolean;
  toggleDay: (dayId: string) => void;
  setAllCollapsed: (collapsed: boolean, dayIds: string[]) => void;

  highlightedEntryId: string | null;
  /** Expand the containing day and briefly highlight an entry. */
  focusEntry: (dayId: string, entryId: string) => void;
  clearHighlight: () => void;

  toasts: Toast[];
  addToast: (toast: Omit<Toast, "id">, ttlMs?: number) => void;
  dismissToast: (id: string) => void;

  lastSavedAt: number | null;
  markSaved: () => void;

  tourOpen: boolean;
  startTour: () => void;
  stopTour: () => void;

  /** Remembered venue/dept per session, to speed up repetitive entry. */
  entryDefaults: Partial<Record<SessionId, EntryDefault>>;
  setEntryDefault: (session: SessionId, value: EntryDefault) => void;

  /** Global course-code search term (highlights matching entries). */
  search: string;
  setSearch: (q: string) => void;
}

let highlightTimer: ReturnType<typeof setTimeout> | null = null;

export const useUI = create<UIState>((set, get) => ({
  collapsedDays: {},
  isCollapsed: (dayId) => Boolean(get().collapsedDays[dayId]),
  toggleDay: (dayId) =>
    set((s) => ({
      collapsedDays: { ...s.collapsedDays, [dayId]: !s.collapsedDays[dayId] },
    })),
  setAllCollapsed: (collapsed, dayIds) =>
    set(() => ({
      collapsedDays: Object.fromEntries(dayIds.map((id) => [id, collapsed])),
    })),

  highlightedEntryId: null,
  focusEntry: (dayId, entryId) => {
    if (highlightTimer) clearTimeout(highlightTimer);
    set((s) => ({
      collapsedDays: { ...s.collapsedDays, [dayId]: false },
      highlightedEntryId: entryId,
    }));
    highlightTimer = setTimeout(() => {
      set({ highlightedEntryId: null });
    }, 2600);
  },
  clearHighlight: () => set({ highlightedEntryId: null }),

  toasts: [],
  addToast: (toast, ttlMs = 6000) => {
    const id = crypto.randomUUID();
    set((s) => ({ toasts: [...s.toasts, { ...toast, id }] }));
    setTimeout(() => get().dismissToast(id), ttlMs);
  },
  dismissToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  lastSavedAt: null,
  markSaved: () => set({ lastSavedAt: Date.now() }),

  tourOpen: false,
  startTour: () => set({ tourOpen: true }),
  stopTour: () => set({ tourOpen: false }),

  entryDefaults: {},
  setEntryDefault: (session, value) =>
    set((s) => ({ entryDefaults: { ...s.entryDefaults, [session]: value } })),

  search: "",
  setSearch: (q) => set({ search: q }),
}));
