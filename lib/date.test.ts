import { describe, it, expect } from "vitest";
import {
  eachWeekday,
  formatDayDate,
  isWednesday,
  parseISODate,
  toISODate,
  weekdayName,
} from "./date";

describe("date utils", () => {
  it("derives the correct weekday from the real date (source PDF typo fix)", () => {
    // The PDF stamps this Monday as 13/07/2023; the true 2025/2026 date is a Monday.
    expect(weekdayName("2026-07-13")).toBe("MONDAY");
    expect(weekdayName("2026-07-15")).toBe("WEDNESDAY");
    expect(weekdayName("2026-07-24")).toBe("FRIDAY");
  });

  it("detects Wednesdays", () => {
    expect(isWednesday("2026-07-15")).toBe(true);
    expect(isWednesday("2026-07-22")).toBe(true);
    expect(isWednesday("2026-07-13")).toBe(false);
  });

  it("formats the day date as dd/mm/yyyy", () => {
    expect(formatDayDate("2026-07-13")).toBe("13/07/2026");
    expect(formatDayDate("2026-07-01")).toBe("01/07/2026");
  });

  it("parses dates in local time (no UTC off-by-one)", () => {
    const d = parseISODate("2026-07-13");
    expect(d.getFullYear()).toBe(2026);
    expect(d.getMonth()).toBe(6); // July = 6
    expect(d.getDate()).toBe(13);
  });

  it("rejects malformed dates", () => {
    expect(() => parseISODate("2026/07/13")).toThrow();
    expect(() => parseISODate("not-a-date")).toThrow();
  });

  it("round-trips through toISODate", () => {
    expect(toISODate(parseISODate("2026-07-13"))).toBe("2026-07-13");
  });

  it("lists weekdays in a range, skipping weekends", () => {
    // Mon 13 Jul → Sun 19 Jul 2026 → Mon–Fri only.
    expect(eachWeekday("2026-07-13", "2026-07-19")).toEqual([
      "2026-07-13",
      "2026-07-14",
      "2026-07-15",
      "2026-07-16",
      "2026-07-17",
    ]);
  });

  it("is inclusive of both ends and handles a single weekday", () => {
    expect(eachWeekday("2026-07-13", "2026-07-13")).toEqual(["2026-07-13"]);
  });

  it("returns nothing when the range is a weekend or reversed", () => {
    expect(eachWeekday("2026-07-18", "2026-07-19")).toEqual([]); // Sat–Sun
    expect(eachWeekday("2026-07-17", "2026-07-13")).toEqual([]); // reversed
  });
});
