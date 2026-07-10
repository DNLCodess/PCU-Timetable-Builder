import type { ExamDay, ExamEntry, Timetable } from "./types";

export type ClashSeverity = "error" | "warning" | "info";
export type ClashKind = "duplicate-code" | "community-service-overlap";

/** A single reference to where an entry lives, for badging in the UI. */
export interface ClashLocation {
  dayId: string;
  date: string;
  entryId: string;
  session: ExamEntry["session"];
  courseCode: string;
}

export interface Clash {
  id: string;
  kind: ClashKind;
  severity: ClashSeverity;
  message: string;
  /** Every entry involved in the clash (>= 1). */
  locations: ClashLocation[];
}

/** Normalize a course code for duplicate comparison: trim, collapse spaces, uppercase. */
export function normalizeCourseCode(code: string): string {
  return code.trim().replace(/\s+/g, " ").toUpperCase();
}

function loc(day: ExamDay, entry: ExamEntry): ClashLocation {
  return {
    dayId: day.id,
    date: day.date,
    entryId: entry.id,
    session: entry.session,
    courseCode: entry.courseCode,
  };
}

/**
 * Rule 1 — Duplicate course code anywhere in the timetable.
 * Empty/blank codes are ignored (they are in-progress data, not a real clash).
 */
function detectDuplicateCodes(tt: Timetable): Clash[] {
  const byCode = new Map<string, ClashLocation[]>();
  for (const day of tt.days) {
    for (const entry of day.entries) {
      const key = normalizeCourseCode(entry.courseCode);
      if (!key) continue;
      const list = byCode.get(key) ?? [];
      list.push(loc(day, entry));
      byCode.set(key, list);
    }
  }

  const clashes: Clash[] = [];
  for (const [key, locations] of byCode) {
    if (locations.length < 2) continue;
    clashes.push({
      id: `dup:${key}`,
      kind: "duplicate-code",
      severity: "error",
      message: `Course "${locations[0].courseCode}" is scheduled ${locations.length} times.`,
      locations,
    });
  }
  return clashes;
}

/**
 * Rule 2 — Community-Service overlap (informational).
 * Any afternoon entry on a day whose Community Service block is active collides
 * with the standing 12:00noon–1:00pm block.
 */
function detectCommunityServiceOverlap(tt: Timetable): Clash[] {
  const clashes: Clash[] = [];
  for (const day of tt.days) {
    if (!day.communityService) continue;
    const afternoon = day.entries.filter((e) => e.session === "afternoon");
    if (afternoon.length === 0) continue;
    clashes.push({
      id: `cs:${day.id}`,
      kind: "community-service-overlap",
      severity: "info",
      message: `Afternoon exams on this day overlap the Community Service block (12:00noon–1:00pm).`,
      locations: afternoon.map((e) => loc(day, e)),
    });
  }
  return clashes;
}

/**
 * NOTE — Hall-overflow detection is intentionally NOT implemented yet.
 * It would sum a per-entry number against `Hall.capacity`, but the number printed
 * after each venue ("-8"…) has unconfirmed meaning (it is NOT capacity/headcount).
 * Once the user confirms the field's semantics, add a `detectHallOverflow(tt)`
 * function here and include it in `detectClashes` — no other module changes.
 */

/** Run every active clash rule and return findings, errors first. */
export function detectClashes(tt: Timetable): Clash[] {
  const clashes = [
    ...detectDuplicateCodes(tt),
    ...detectCommunityServiceOverlap(tt),
  ];
  const order: Record<ClashSeverity, number> = { error: 0, warning: 1, info: 2 };
  return clashes.sort((a, b) => order[a.severity] - order[b.severity]);
}

/** Set of entry ids involved in any clash of the given severity (for inline badges). */
export function entryIdsBySeverity(
  clashes: Clash[],
): Record<ClashSeverity, Set<string>> {
  const result: Record<ClashSeverity, Set<string>> = {
    error: new Set(),
    warning: new Set(),
    info: new Set(),
  };
  for (const clash of clashes) {
    for (const l of clash.locations) result[clash.severity].add(l.entryId);
  }
  return result;
}
