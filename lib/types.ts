/**
 * Domain types — single source of truth for the PCU Exam Timetable Builder.
 *
 * Design notes:
 * - `ExamEntry.trailingNumber` is the number printed after each venue (the "-8",
 *   "-17"…). Its real meaning is UNCONFIRMED and is NOT hall capacity/headcount, so
 *   we only ever store and render it verbatim — nothing is computed from it yet.
 *   See docs/PCU_Timetable_Builder_PRD.md and the plan's "Open questions".
 * - Day-of-week is always DERIVED from `ExamDay.date` (never stored), which sidesteps
 *   the kind of source typos seen in the reference PDF (dates stamped "13/07/2023").
 */

export type SessionId = "morning" | "afternoon" | "evening";

export type Department = "FPAS" | "FSMS";

/** A physical examination venue (lecture hall). */
export interface Hall {
  id: string;
  /** Display name exactly as printed, e.g. "FPAS 101 LH". */
  name: string;
  /** Editable capacity. Reserved for the (currently parked) hall-overflow check. */
  capacity: number;
}

/** A single exam booking within one session of one day. */
export interface ExamEntry {
  id: string;
  /** Free text so split codes like "PCU-HDS 102/HDS 102" are preserved. */
  courseCode: string;
  /** Usually one hall; two for split-venue entries. References Hall.id. */
  hallIds: string[];
  /** The "-8" suffix. Meaning TBD — stored & shown verbatim, never computed on. */
  trailingNumber: number;
  department: Department;
  session: SessionId;
}

/** A calendar date and every exam scheduled on it. */
export interface ExamDay {
  id: string;
  /** ISO yyyy-mm-dd. Day-of-week is derived, not stored. */
  date: string;
  /**
   * Whether the standing Wednesday Community Service block (12:00noon–1:00pm)
   * applies. Defaults to true on Wednesdays; toggleable per day.
   */
  communityService: boolean;
  entries: ExamEntry[];
}

export interface TimetableMeta {
  university: string;
  semester: string;
  /** Academic session, e.g. "2025/2026". */
  session: string;
  /** Faculties covered, e.g. "FPAS AND FSMS". */
  faculties: string;
  /** Whether "(DRAFT)" is shown in the title block. */
  draft: boolean;
}

/** The full document — the unit that is persisted, exported and imported. */
export interface Timetable {
  /** Schema version, drives persist/import migrations. */
  version: number;
  meta: TimetableMeta;
  halls: Hall[];
  days: ExamDay[];
}
