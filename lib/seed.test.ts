import { describe, it, expect } from "vitest";
import { seedTimetable } from "./seed";
import { DEFAULT_HALLS } from "./halls";
import { isWednesday } from "./date";

describe("seed timetable", () => {
  const tt = seedTimetable();

  it("has 10 exam days across the two-week period", () => {
    expect(tt.days).toHaveLength(10);
  });

  it("marks community service on (and only on) Wednesdays", () => {
    for (const day of tt.days) {
      expect(day.communityService).toBe(isWednesday(day.date));
    }
    const wednesdays = tt.days.filter((d) => d.communityService);
    expect(wednesdays).toHaveLength(2);
  });

  it("leaves Wednesday afternoons empty (Community Service block)", () => {
    for (const day of tt.days.filter((d) => d.communityService)) {
      const afternoon = day.entries.filter((e) => e.session === "afternoon");
      expect(afternoon).toHaveLength(0);
    }
  });

  it("references only known halls", () => {
    const known = new Set(DEFAULT_HALLS.map((h) => h.id));
    for (const day of tt.days) {
      for (const entry of day.entries) {
        expect(entry.hallIds.length).toBeGreaterThan(0);
        for (const id of entry.hallIds) expect(known.has(id)).toBe(true);
      }
    }
  });

  it("preserves split-venue entries with two halls", () => {
    const all = tt.days.flatMap((d) => d.entries);
    const split = all.filter((e) => e.hallIds.length === 2);
    const codes = split.map((e) => e.courseCode).sort();
    expect(codes).toEqual(["GST 212", "HDS 202", "PCU-HDS 102/HDS 102"]);
  });

  it("gives every entry a unique id", () => {
    const ids = tt.days.flatMap((d) => d.entries).map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("infers department from the first hall's faculty", () => {
    const all = tt.days.flatMap((d) => d.entries);
    for (const e of all) {
      const expected = e.hallIds[0].startsWith("fsms") ? "FSMS" : "FPAS";
      expect(e.department).toBe(expected);
    }
  });
});
