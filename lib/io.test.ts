import { describe, it, expect } from "vitest";
import { exportJSON, importJSON, suggestFilename } from "./io";
import { seedTimetable } from "./seed";
import { SCHEMA_VERSION } from "./sessions";

describe("io round-trip", () => {
  it("exports and re-imports a timetable losslessly", () => {
    const tt = seedTimetable();
    const result = importJSON(exportJSON(tt));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.timetable).toEqual(tt);
  });

  it("suggests a filename from the academic session", () => {
    expect(suggestFilename(seedTimetable())).toBe(
      "pcu-timetable-2025-2026.json",
    );
  });
});

describe("import validation", () => {
  it("rejects non-JSON", () => {
    const r = importJSON("{not json");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/not valid JSON/i);
  });

  it("rejects a document missing required fields", () => {
    const r = importJSON(JSON.stringify({ version: 1, days: [] }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/Invalid timetable/);
  });

  it("rejects a bad date format", () => {
    const tt = seedTimetable();
    tt.days[0].date = "13/07/2026";
    const r = importJSON(exportJSON(tt));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/date/i);
  });

  it("rejects a split-venue entry with no halls", () => {
    const tt = seedTimetable();
    tt.days[0].entries[0].hallIds = [];
    const r = importJSON(exportJSON(tt));
    expect(r.ok).toBe(false);
  });

  it("rejects documents from a newer schema version", () => {
    const tt = seedTimetable();
    tt.version = SCHEMA_VERSION + 1;
    const r = importJSON(exportJSON(tt));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/newer version/i);
  });
});
