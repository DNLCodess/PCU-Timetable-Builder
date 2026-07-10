import { describe, it, expect, beforeEach } from "vitest";
import { useTimetable } from "./store";
import { emptyTimetable } from "./seed";
import type { ExamEntry, SessionId, Timetable } from "./types";

let n = 0;
function entry(courseCode: string, session: SessionId): ExamEntry {
  return {
    id: `e${n++}`,
    courseCode,
    hallIds: ["fpas-101"],
    trailingNumber: 1,
    department: "FPAS",
    session,
  };
}

/** Build a one-day timetable with the given entries and load it into the store. */
function load(entries: ExamEntry[]): void {
  const tt: Timetable = {
    ...emptyTimetable(),
    days: [{ id: "day1", date: "2026-07-13", communityService: false, entries }],
  };
  useTimetable.getState().replaceTimetable(tt);
}

function codes(session: SessionId): string[] {
  return useTimetable
    .getState()
    .days[0].entries.filter((e) => e.session === session)
    .map((e) => e.courseCode);
}

describe("moveEntry", () => {
  beforeEach(() => {
    n = 0;
  });

  it("moves an entry up within its session", () => {
    const a = entry("A", "morning");
    const b = entry("B", "morning");
    const c = entry("C", "morning");
    load([a, b, c]);
    useTimetable.getState().moveEntry("day1", b.id, -1);
    expect(codes("morning")).toEqual(["B", "A", "C"]);
  });

  it("moves an entry down within its session", () => {
    const a = entry("A", "morning");
    const b = entry("B", "morning");
    load([a, b]);
    useTimetable.getState().moveEntry("day1", a.id, 1);
    expect(codes("morning")).toEqual(["B", "A"]);
  });

  it("only reorders within the same session, skipping other sessions", () => {
    // Interleaved: morning A, evening X, morning B → moving B up swaps past X.
    const a = entry("A", "morning");
    const x = entry("X", "evening");
    const b = entry("B", "morning");
    load([a, x, b]);
    useTimetable.getState().moveEntry("day1", b.id, -1);
    expect(codes("morning")).toEqual(["B", "A"]);
    expect(codes("evening")).toEqual(["X"]); // untouched
  });

  it("is a no-op at the boundary of a session", () => {
    const a = entry("A", "morning");
    const b = entry("B", "morning");
    load([a, b]);
    useTimetable.getState().moveEntry("day1", a.id, -1); // already first
    expect(codes("morning")).toEqual(["A", "B"]);
  });
});
