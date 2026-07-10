"use client";

import { useEffect, useRef, useState } from "react";
import type { ExamDay, ExamEntry, Hall, SessionId } from "@/lib/types";
import type { NewEntry } from "@/lib/store";
import { useTimetable } from "@/lib/store";
import { useUI } from "@/lib/ui-store";
import { SESSIONS, COMMUNITY_SERVICE } from "@/lib/sessions";
import { formatDayDate, isWednesday, weekdayName } from "@/lib/date";
import { hallName } from "@/lib/halls";
import type { ClashSeverity } from "@/lib/clash";
import { Button } from "./ui";
import { EntryForm } from "./EntryForm";

interface DayEditorProps {
  day: ExamDay;
  halls: Hall[];
  /** Entry ids involved in a clash, bucketed by severity (for badges). */
  flagged: Record<ClashSeverity, Set<string>>;
}

const BADGE: Record<ClashSeverity, string> = {
  error: "border-red-400 bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300",
  warning:
    "border-amber-400 bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  info: "border-brand-300 bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300",
};

/** Accent stripe per session, so morning/afternoon/evening read at a glance. */
const SESSION_ACCENT: Record<SessionId, string> = {
  morning: "border-l-amber-400",
  afternoon: "border-l-sky-400",
  evening: "border-l-violet-400",
};

/** Label colour matching each session's accent stripe. */
const SESSION_LABEL: Record<SessionId, string> = {
  morning: "text-amber-600 dark:text-amber-400",
  afternoon: "text-sky-600 dark:text-sky-400",
  evening: "text-violet-600 dark:text-violet-400",
};

function severityOf(
  id: string,
  flagged: Record<ClashSeverity, Set<string>>,
): ClashSeverity | null {
  if (flagged.error.has(id)) return "error";
  if (flagged.warning.has(id)) return "warning";
  if (flagged.info.has(id)) return "info";
  return null;
}

export function DayEditor({ day, halls, flagged }: DayEditorProps) {
  const {
    updateDayDate,
    setCommunityService,
    removeDay,
    addEntry,
    insertEntry,
    updateEntry,
    removeEntry,
    moveEntry,
  } = useTimetable();
  const collapsed = useUI((s) => Boolean(s.collapsedDays[day.id]));
  const toggleDay = useUI((s) => s.toggleDay);
  const addToast = useUI((s) => s.addToast);
  const [editingId, setEditingId] = useState<string | null>(null);

  const dayErrors = day.entries.filter((e) => flagged.error.has(e.id)).length;

  function deleteDay() {
    const snapshot = day;
    removeDay(day.id);
    addToast({
      message: `Deleted ${weekdayName(day.date)} ${formatDayDate(day.date)} (${day.entries.length} exams).`,
      actionLabel: "Undo",
      onAction: () => useTimetable.getState().insertDay(snapshot),
    });
  }

  function deleteEntry(entry: ExamEntry) {
    removeEntry(day.id, entry.id);
    addToast({
      message: `Removed ${entry.courseCode}.`,
      actionLabel: "Undo",
      onAction: () => insertEntry(day.id, entry),
    });
  }

  return (
    <section
      id={`day-${day.id}`}
      className="scroll-mt-32 rounded-lg border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 p-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => toggleDay(day.id)}
            aria-label={collapsed ? "Expand day" : "Collapse day"}
            aria-expanded={!collapsed}
            className="rounded p-1 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <span className={`inline-block transition-transform ${collapsed ? "" : "rotate-90"}`}>
              ▶
            </span>
          </button>
          <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {weekdayName(day.date)}
          </span>
          <input
            type="date"
            value={day.date}
            onChange={(e) => e.target.value && updateDayDate(day.id, e.target.value)}
            className="rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm dark:border-zinc-600 dark:bg-zinc-800"
            aria-label="Exam date"
          />
          <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-500 dark:bg-zinc-800">
            {day.entries.length} exam{day.entries.length === 1 ? "" : "s"}
          </span>
          {dayErrors > 0 && (
            <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700 dark:bg-red-950 dark:text-red-300">
              {dayErrors} clash{dayErrors === 1 ? "" : "es"}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          {isWednesday(day.date) && (
            <label
              className="flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-400"
              title="Standing Wednesday block (12:00noon–1:00pm) shown in the Afternoon column. On by default for Wednesdays — untick to drop it for this week."
            >
              <input
                type="checkbox"
                checked={day.communityService}
                onChange={(e) => setCommunityService(day.id, e.target.checked)}
              />
              Community Service ⓘ
            </label>
          )}
          <Button variant="danger" onClick={deleteDay}>
            Delete day
          </Button>
        </div>
      </header>

      {!collapsed && (
        <div className="grid gap-3 border-t border-zinc-100 p-3 dark:border-zinc-800 md:grid-cols-3">
          {SESSIONS.map((session) => {
            const entries = day.entries.filter((e) => e.session === session.id);
            const showCS =
              session.id === COMMUNITY_SERVICE.session && day.communityService;
            return (
              <div
                key={session.id}
                className={`flex flex-col gap-2 border-l-2 pl-2 ${SESSION_ACCENT[session.id]}`}
              >
                <div className="pb-1">
                  <p className="flex items-center gap-1.5 text-xs font-bold">
                    <span className={SESSION_LABEL[session.id]}>
                      {session.label}
                    </span>
                    {entries.length > 0 && (
                      <span className="rounded-full bg-zinc-100 px-1.5 text-[10px] font-normal text-zinc-500 dark:bg-zinc-800">
                        {entries.length}
                      </span>
                    )}
                  </p>
                  <p className="text-[10px] text-zinc-400">{session.time}</p>
                </div>

                {showCS && (
                  <p className="rounded bg-zinc-100 px-2 py-1 text-center text-[11px] font-medium text-zinc-500 dark:bg-zinc-800">
                    {COMMUNITY_SERVICE.label} ({COMMUNITY_SERVICE.time})
                  </p>
                )}

                <ul className="flex flex-col gap-1">
                  {entries.map((entry, i) =>
                    editingId === entry.id ? (
                      <li key={entry.id}>
                        <EntryForm
                          halls={halls}
                          session={session.id}
                          initial={toNewEntry(entry)}
                          onSubmit={(patch) => {
                            updateEntry(day.id, entry.id, patch);
                            setEditingId(null);
                          }}
                          onCancel={() => setEditingId(null)}
                        />
                      </li>
                    ) : (
                      <EntryRow
                        key={entry.id}
                        entry={entry}
                        halls={halls}
                        severity={severityOf(entry.id, flagged)}
                        canMoveUp={i > 0}
                        canMoveDown={i < entries.length - 1}
                        onMoveUp={() => moveEntry(day.id, entry.id, -1)}
                        onMoveDown={() => moveEntry(day.id, entry.id, 1)}
                        onEdit={() => setEditingId(entry.id)}
                        onDelete={() => deleteEntry(entry)}
                      />
                    ),
                  )}
                  {entries.length === 0 && !showCS && (
                    <li className="rounded border border-dashed border-zinc-200 px-2 py-1 text-center text-[11px] text-zinc-300 dark:border-zinc-800 dark:text-zinc-600">
                      No exams
                    </li>
                  )}
                </ul>

                <AddEntry
                  halls={halls}
                  session={session.id}
                  lastEntry={entries[entries.length - 1]}
                  onAdd={(entry: NewEntry) => addEntry(day.id, entry)}
                />
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function toNewEntry(e: ExamEntry): NewEntry {
  return {
    courseCode: e.courseCode,
    hallIds: e.hallIds,
    trailingNumber: e.trailingNumber,
    department: e.department,
    session: e.session,
  };
}

function EntryRow({
  entry,
  halls,
  severity,
  canMoveUp,
  canMoveDown,
  onMoveUp,
  onMoveDown,
  onEdit,
  onDelete,
}: {
  entry: ExamEntry;
  halls: Hall[];
  severity: ClashSeverity | null;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const highlighted = useUI((s) => s.highlightedEntryId === entry.id);
  const search = useUI((s) => s.search).trim().toLowerCase();
  const matched = search !== "" && entry.courseCode.toLowerCase().includes(search);
  const dimmed = search !== "" && !matched;
  const ref = useRef<HTMLLIElement>(null);

  useEffect(() => {
    if (highlighted)
      ref.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [highlighted]);

  const venue = entry.hallIds.map((id) => hallName(halls, id)).join(" / ");
  return (
    <li
      ref={ref}
      className={`flex items-center justify-between gap-2 rounded border px-2 py-1 text-xs transition-colors ${
        highlighted
          ? "border-brand-500 bg-brand-50 ring-2 ring-brand-400 dark:bg-brand-950"
          : matched
            ? "border-brand-400 bg-brand-50 dark:bg-brand-950"
            : severity
              ? BADGE[severity]
              : "border-transparent hover:bg-zinc-50 dark:hover:bg-zinc-800"
      } ${dimmed ? "opacity-40" : ""}`}
    >
      <span className="min-w-0 truncate">
        <span className="font-semibold">{entry.courseCode}</span>{" "}
        <span className="text-zinc-500">
          ({venue}) - {entry.trailingNumber}
        </span>
      </span>
      <span className="flex shrink-0 gap-0.5">
        <button
          onClick={onMoveUp}
          disabled={!canMoveUp}
          className="rounded px-1 text-zinc-400 hover:bg-zinc-200 hover:text-brand-700 disabled:opacity-30 disabled:hover:bg-transparent dark:hover:bg-zinc-700"
          aria-label={`Move ${entry.courseCode} up`}
          title="Move up"
        >
          ▲
        </button>
        <button
          onClick={onMoveDown}
          disabled={!canMoveDown}
          className="rounded px-1 text-zinc-400 hover:bg-zinc-200 hover:text-brand-700 disabled:opacity-30 disabled:hover:bg-transparent dark:hover:bg-zinc-700"
          aria-label={`Move ${entry.courseCode} down`}
          title="Move down"
        >
          ▼
        </button>
        <button
          onClick={onEdit}
          className="rounded px-1 text-zinc-400 hover:bg-zinc-200 hover:text-brand-700 dark:hover:bg-zinc-700"
          aria-label={`Edit ${entry.courseCode}`}
          title="Edit"
        >
          ✎
        </button>
        <button
          onClick={onDelete}
          className="rounded px-1 text-zinc-400 hover:bg-zinc-200 hover:text-red-600 dark:hover:bg-zinc-700"
          aria-label={`Delete ${entry.courseCode}`}
          title="Delete"
        >
          ✕
        </button>
      </span>
    </li>
  );
}

function AddEntry({
  halls,
  session,
  lastEntry,
  onAdd,
}: {
  halls: Hall[];
  session: SessionId;
  lastEntry?: ExamEntry;
  onAdd: (entry: NewEntry) => void;
}) {
  const [open, setOpen] = useState(false);
  if (!open)
    return (
      <div className="flex flex-wrap gap-1">
        <Button variant="ghost" onClick={() => setOpen(true)}>
          + Add exam
        </Button>
        {lastEntry && (
          <Button
            variant="ghost"
            onClick={() => onAdd(toNewEntry(lastEntry))}
            title={`Add a copy of ${lastEntry.courseCode}`}
          >
            ⧉ Duplicate last
          </Button>
        )}
      </div>
    );
  return (
    <EntryForm
      halls={halls}
      session={session}
      onSubmit={onAdd}
      onCancel={() => setOpen(false)}
    />
  );
}
