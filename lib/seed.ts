import type { Department, ExamDay, ExamEntry, SessionId, Timetable } from "./types";
import { defaultHalls } from "./halls";
import { isWednesday } from "./date";
import { SCHEMA_VERSION } from "./sessions";

/**
 * Seed timetable — a faithful transcription of
 * `docs/FINAL_2ND_ SEMESTER  2025-26 Exam Time-Table.pdf`.
 *
 * Notes:
 * - Dates use 2026 (July 13 2026 really is a Monday). The source PDF stamps every
 *   day "…/2023" — an obvious typo. This tool derives the weekday from the real
 *   date, so the seed demonstrates that fix directly.
 * - Course codes are kept verbatim, including source oddities like "PCU_IRS 102"
 *   and "PCU--IRS 204", so the preview can be diffed against the PDF as sample data.
 * - `trailingNumber` is stored as a plain magnitude; its meaning is TBD (not capacity).
 * - Department is inferred from the first hall's faculty prefix (FPAS/FSMS) as a
 *   reasonable default for sample data; the committee can correct any entry.
 */

/** A hall id, or `[a, b]` for a split-venue entry. */
type HallSpec = string | string[];
/** [courseCode, hall(s), trailingNumber]. */
type Row = [string, HallSpec, number];

interface DaySeed {
  date: string;
  morning: Row[];
  afternoon: Row[];
  evening: Row[];
}

function deptForHall(hallId: string): Department {
  return hallId.startsWith("fsms") ? "FSMS" : "FPAS";
}

function buildEntries(date: string, session: SessionId, rows: Row[]): ExamEntry[] {
  return rows.map(([courseCode, hall, trailingNumber], i) => {
    const hallIds = Array.isArray(hall) ? hall : [hall];
    return {
      id: `${date}:${session}:${i}`,
      courseCode,
      hallIds,
      trailingNumber,
      department: deptForHall(hallIds[0]),
      session,
    };
  });
}

const DAYS: DaySeed[] = [
  {
    date: "2026-07-13", // MONDAY
    morning: [
      ["BIO 104", "fpas-101", 8],
      ["BCH 202", "fpas-101", 4],
      ["PCU-CYB 212", "fpas-101", 7],
      ["ECO 102", "fsms-101", 21],
      ["PCU-ACC 208", "fsms-101", 12],
      ["PCU-ECO 302", "fsms-101", 8],
      ["IRS 308", "fsms-101", 12],
      ["MCM 210", "fpas-001", 24],
      ["MAC 404", "fpas-001", 26],
      ["BUS 402", "fpas-001", 12],
    ],
    afternoon: [
      ["MCB 402", "fsms-101", 17],
      ["PCU-COS 110", "fsms-101", 33],
      ["PCU-ACC 312", "fpas-101", 6],
      ["CYB 416", "fpas-101", 10],
      ["MCM 108", "fpas-101", 17],
      ["ECO 410", "fpas-001", 4],
      ["ACC 402", "fpas-001", 14],
      ["SSC 202", "fpas-001", 15],
    ],
    evening: [
      ["CSC 402", "fsms-101", 25],
      ["MCM 212", "fsms-101", 24],
      ["MCM 302", "fpas-101", 28],
      ["PCU-IRS 104", "fpas-101", 11],
      ["BCH 402", "fpas-bch", 12],
      ["SEN 402", "fpas-bch", 8],
      ["PCU-MCB 214", "fpas-001", 13],
      ["PCU-BUA 204", "fpas-001", 7],
      ["BUA 306", "fpas-001", 6],
    ],
  },
  {
    date: "2026-07-14", // TUESDAY
    morning: [
      ["MTH 102", "fsms-101", 40],
      ["BUA 218", "fsms-101", 17],
      ["MAC 408", "fpas-bch", 26],
      ["PCU-SEN 202", "fpas-bch", 3],
      ["ECO 306", "fpas-001", 6],
      ["PCU-MCB 206", "fpas-101", 13],
      ["PCU-ECO 208", "fpas-101", 5],
      ["AMS 102", "fpas-101", 13],
    ],
    afternoon: [
      ["PCU-CSC 206", "fsms-101", 28],
      ["IRS 416", "fsms-101", 11],
      ["IRS 206", "fsms-101", 13],
      ["MCB 404", "fpas-001", 17],
      ["BUA 310", "fpas-001", 17],
      ["PCU-ECO 104", "fpas-101", 1],
      ["CSC 404", "fpas-101", 25],
      ["ECO 414", "fpas-101", 4],
    ],
    evening: [
      ["BCH 408", "fsms-101", 12],
      ["PCU-MCB 102", "fsms-101", 8],
      ["PCU-BCH 206", "fsms-101", 4],
      ["MCM 216", "fsms-101", 24],
      ["PCU-IRS 106", "fpas-101", 11],
      ["MCM 304", "fpas-101", 28],
      ["COS 102", "fpas-001", 33],
      ["ACC 206", "fpas-001", 12],
    ],
  },
  {
    date: "2026-07-15", // WEDNESDAY (Community Service)
    morning: [
      ["ECO 104", "fsms-101", 1],
      ["IRS 306", "fsms-101", 12],
      ["CSC 406", "fsms-101", 25],
      ["SEN 414", "fpas-101", 8],
      ["ENT 312", "fpas-101", 10],
      ["PCU-CHM 102", "fpas-101", 10],
      ["MAC 412", "fpas-001", 26],
      ["PHY 218", "fpas-001", 3],
    ],
    afternoon: [], // Community Service block
    evening: [
      ["PCU-COS 104", "fsms-101", 25],
      ["MCM 312", "fsms-101", 28],
      ["BUS 408", "fpas-001", 12],
      ["BUS 204", "fpas-001", 6],
      ["ACC 306", "fpas-001", 6],
      ["PCU-CSC 204", "fpas-001", 10],
      ["CHM 208", "fpas-101", 6],
      ["MCM 204", "fpas-101", 24],
    ],
  },
  {
    date: "2026-07-16", // THURSDAY
    morning: [
      ["INS 204", "fsms-101", 28],
      ["IRS 414", "fsms-101", 11],
      ["MCM 106", "fsms-101", 17],
      ["ECO 402", "fpas-101", 4],
      ["ECO 206", "fpas-101", 5],
      ["PCU-COS 106", "fpas-101", 33],
    ],
    afternoon: [
      ["CSC 412", "fsms-101", 40],
      ["PCU-BUA 104", "fsms-101", 10],
      ["MCM 214", "fpas-001", 24],
      ["IRS 202", "fpas-001", 13],
      ["MCM 308", "fpas-bch", 28],
      ["GST 202", "fpas-bch", 1],
      ["PCU-IRS 304", "fpas-101", 12],
      ["ACC 204", "fpas-101", 16],
    ],
    evening: [
      ["PHY 102", "fsms-101", 40],
      ["ACC 408", "fpas-001", 25],
      ["STA 202", "fpas-101", 4],
      ["BUA 304", "fpas-101", 6],
      ["PCU_IRS 102", "fpas-101", 11],
      ["PCU-MCB 204", "fsms-101", 12],
    ],
  },
  {
    date: "2026-07-17", // FRIDAY
    morning: [
      ["BIO 102", "fsms-101", 8],
      ["ECO 302", "fsms-101", 8],
      ["AMS 104", "fsms-101", 10],
      ["BUS 202", "fsms-101", 7],
      ["MCM 202", "fpas-001", 24],
      ["MCB 408", "fpas-001", 17],
      ["IFT 212", "fpas-101", 28],
    ],
    afternoon: [
      ["ACC 410", "fsms-101", 14],
      ["BUS 410", "fsms-101", 12],
      ["BCH 404", "fsms-001", 12],
      ["PCUI-MCM 302", "fpas-001", 28],
      ["CYB 404", "fpas-101", 10],
      ["ACC 308", "fpas-101", 6],
      ["ECO 408", "fpas-101", 4],
      ["ECO 202", "fpas-101", 4],
    ],
    evening: [
      ["CMS 102", "fsms-101", 20],
      ["CSC 416", "fsms-101", 25],
      ["PCU-ACC 210", "fpas-101", 16],
      ["PHY 104", "fpas-001", 3],
      ["PCU-CYB 210", "fpas-001", 7],
      ["IRS 310", "fpas-001", 12],
      ["MCM 208", "fpas-101", 24],
    ],
  },
  {
    date: "2026-07-20", // MONDAY
    morning: [
      ["ECO 416", "fsms-101", 4],
      ["ACC 302", "fsms-101", 6],
      ["ECO 204", "fsms-101", 5],
      ["PCU-ECO 102", "fsms-101", 1],
      ["MCM 104", "fsms-101", 17],
      ["PCUI-MCM 202", "fpas-001", 24],
      ["ECO 304", "fpas-001", 8],
      ["PCU-MTH 202", "fpas-101", 28],
    ],
    afternoon: [
      ["MCM 314", "fsms-101", 28],
      ["CSC 410", "fsms-101", 25],
      ["CMS 302", "fpas-101", 28],
      ["IRS 312", "fpas-101", 12],
      ["ACC 202", "fpas-001", 16],
      ["MAC 410", "fpas-001", 26],
    ],
    evening: [
      ["ACC 102", "fsms-101", 16],
      ["PCU--IRS 204", "fsms-101", 13],
      ["IRS 104", "fsms-101", 11],
      ["CYB 402", "fpas-001", 18],
      ["ACC 404", "fpas-001", 14],
      ["BUA 302", "fpas-101", 6],
      ["PCUI-MCM 204", "fpas-101", 24],
    ],
  },
  {
    date: "2026-07-21", // TUESDAY
    morning: [
      ["GST 112", "fsms-101", 98],
      ["PHY 214", "fpas-101", 3],
      ["MCM 310", "fpas-101", 28],
      ["MCM 206", "fpas-101", 10],
      ["BUS 102", "fpas-bch", 5],
      ["IRS 410", "fpas-bch", 11],
      ["PCU-ACC 310", "fpas-bch", 6],
      ["PCU-ECO 204", "fpas-101", 5],
    ],
    afternoon: [
      ["CSC 408", "fsms-101", 25],
      ["PCU-COS 108", "fsms-101", 33],
      ["PCU-IRS 302", "fpas-001", 12],
      ["PCU-BUA 302", "fpas-001", 20],
      ["PCU-BUA 202", "fpas-101", 7],
      ["ECO 412", "fpas-101", 4],
      ["MCB 406", "fpas-101", 17],
    ],
    evening: [
      ["PCU-HDS 102/HDS 102", ["fsms-101", "fpas-001"], 95],
      ["BCH 406", "fpas-101", 12],
      ["PCU-ECO 304", "fpas-101", 8],
      ["CYB 408", "fpas-101", 10],
      ["SEN 404", "fpas-001", 8],
      ["BUS 404", "fpas-001", 26],
    ],
  },
  {
    date: "2026-07-22", // WEDNESDAY (Community Service)
    morning: [
      ["SMC 202", "fsms-101", 60],
      ["ECO 404", "fsms-101", 4],
      ["COS 202", "fpas-101", 38],
      ["IRS 102", "fpas-001", 11],
      ["CYB 406", "fpas-001", 10],
      ["BCH 410", "fpas-001", 12],
      ["PCUI-MCM 304", "fpas-mcb", 28],
      ["BUA 312", "fpas-bch", 6],
      ["PCUI-MCM 206", "fpas-bch", 24],
    ],
    afternoon: [], // Community Service block
    evening: [
      ["MCM 102", "fsms-101", 17],
      ["PHY 206", "fsms-101", 3],
      ["SSC 302", "fsms-101", 25],
      ["PCU-MCB 210", "fpas-001", 13],
      ["SEN 406", "fpas-001", 8],
      ["PCU-CYB 208", "fpas-001", 7],
      ["BUA 216", "fpas-101", 7],
      ["PCU-ACC 104", "fpas-101", 13],
      ["IRS 404", "fpas-101", 11],
    ],
  },
  {
    date: "2026-07-23", // THURSDAY
    morning: [
      ["BOT 406", "fsms-101", 12],
      ["CYB 410", "fsms-101", 10],
      ["PCU-MCB 202", "fsms-101", 12],
      ["SEN 408", "fpas-101", 8],
      ["ECO 310", "fpas-101", 8],
      ["PHY 216", "fpas-101", 3],
      ["IRS 304", "fpas-101", 12],
    ],
    afternoon: [
      ["HDS 202", ["fsms-101", "fpas-001"], 98],
      ["ACC 406", "fpas-bch", 14],
      ["IRS 402", "fpas-bch", 11],
      ["MAC 418", "fpas-101", 26],
    ],
    evening: [
      ["PCU_BUA 106", "fpas-001", 30],
      ["MCM 306", "fpas-101", 28],
      ["MCB 410", "fsms-101", 17],
      ["BUS 406", "fsms-101", 12],
    ],
  },
  {
    date: "2026-07-24", // FRIDAY
    morning: [
      ["GST 212", ["fsms-001", "fpas-001"], 98],
      ["SMC 104", "fpas-101", 30],
    ],
    afternoon: [],
    evening: [],
  },
];

function buildDay(seed: DaySeed): ExamDay {
  return {
    id: seed.date,
    date: seed.date,
    communityService: isWednesday(seed.date),
    entries: [
      ...buildEntries(seed.date, "morning", seed.morning),
      ...buildEntries(seed.date, "afternoon", seed.afternoon),
      ...buildEntries(seed.date, "evening", seed.evening),
    ],
  };
}

/** Build a fresh, deeply-independent copy of the seed timetable. */
export function seedTimetable(): Timetable {
  return {
    version: SCHEMA_VERSION,
    meta: {
      university: "PRECIOUS CORNERSTONE UNIVERSITY, IBADAN",
      semester: "SECOND SEMESTER EXAMINATION TIME-TABLE",
      session: "2025/2026",
      faculties: "FPAS AND FSMS",
      draft: true,
    },
    halls: defaultHalls(),
    days: DAYS.map(buildDay),
  };
}

/** A brand-new empty timetable (used by "New" / reset). */
export function emptyTimetable(): Timetable {
  return {
    version: SCHEMA_VERSION,
    meta: {
      university: "PRECIOUS CORNERSTONE UNIVERSITY, IBADAN",
      semester: "SECOND SEMESTER EXAMINATION TIME-TABLE",
      session: "2025/2026",
      faculties: "FPAS AND FSMS",
      draft: true,
    },
    halls: defaultHalls(),
    days: [],
  };
}
