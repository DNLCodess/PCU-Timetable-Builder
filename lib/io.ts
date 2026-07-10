import { z } from "zod";
import type { Timetable } from "./types";
import { SCHEMA_VERSION } from "./sessions";

/**
 * JSON import/export for whole timetables. Import is validated with zod so a
 * hand-edited or older file can't silently corrupt the store; unknown future
 * versions are rejected with a clear message, and migrations hook in here.
 */

const sessionSchema = z.enum(["morning", "afternoon", "evening"]);
const departmentSchema = z.enum(["FPAS", "FSMS"]);

const hallSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  capacity: z.number().finite().nonnegative(),
});

const entrySchema = z.object({
  id: z.string().min(1),
  courseCode: z.string(),
  hallIds: z.array(z.string().min(1)).min(1),
  trailingNumber: z.number().finite(),
  department: departmentSchema,
  session: sessionSchema,
});

const daySchema = z.object({
  id: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date must be yyyy-mm-dd"),
  communityService: z.boolean(),
  entries: z.array(entrySchema),
});

const timetableSchema = z.object({
  version: z.number().int().positive(),
  meta: z.object({
    university: z.string(),
    semester: z.string(),
    session: z.string(),
    faculties: z.string(),
    draft: z.boolean(),
  }),
  halls: z.array(hallSchema),
  days: z.array(daySchema),
});

export type ImportResult =
  | { ok: true; timetable: Timetable }
  | { ok: false; error: string };

/** Serialize a timetable to pretty JSON for download. */
export function exportJSON(tt: Timetable): string {
  return JSON.stringify(tt, null, 2);
}

/**
 * Migrate a parsed-and-validated document up to the current schema version.
 * Currently a no-op (v1 is the only version); future bumps add cases here.
 */
function migrate(tt: Timetable): Timetable {
  return { ...tt, version: SCHEMA_VERSION };
}

/** Parse + validate a JSON string into a Timetable, or return a friendly error. */
export function importJSON(raw: string): ImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: "File is not valid JSON." };
  }

  const result = timetableSchema.safeParse(parsed);
  if (!result.success) {
    const first = result.error.issues[0];
    const path = first?.path.join(".") || "(root)";
    return { ok: false, error: `Invalid timetable: ${path} — ${first?.message}` };
  }

  if (result.data.version > SCHEMA_VERSION) {
    return {
      ok: false,
      error: `This file was created by a newer version (schema v${result.data.version}). Please update the app.`,
    };
  }

  return { ok: true, timetable: migrate(result.data as Timetable) };
}

/** Suggested download filename, e.g. "pcu-timetable-2025-2026.json". */
export function suggestFilename(tt: Timetable): string {
  const session = tt.meta.session.replace(/\//g, "-").replace(/\s+/g, "");
  return `pcu-timetable-${session || "export"}.json`;
}
