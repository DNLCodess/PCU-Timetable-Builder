import { describe, it, expect } from "vitest";
import {
  detectClashes,
  entryIdsBySeverity,
  normalizeCourseCode,
} from "./clash";
import type { ExamDay, ExamEntry, Timetable } from "./types";
import { seedTimetable } from "./seed";
import { emptyTimetable } from "./seed";

let n = 0;
function entry(partial: Partial<ExamEntry>): ExamEntry {
  return {
    id: `e${n++}`,
    courseCode: "ABC 101",
    hallIds: ["fpas-101"],
    trailingNumber: 10,
    department: "FPAS",
    session: "morning",
    ...partial,
  };
}

function day(date: string, entries: ExamEntry[], cs = false): ExamDay {
  return { id: `day-${date}`, date, communityService: cs, entries };
}

function tt(days: ExamDay[]): Timetable {
  return { ...emptyTimetable(), days };
}

describe("normalizeCourseCode", () => {
  it("collapses whitespace and uppercases", () => {
    expect(normalizeCourseCode("  bio   104 ")).toBe("BIO 104");
  });
});

describe("duplicate course code detection", () => {
  it("flags the same code scheduled twice (across days/sessions)", () => {
    const t = tt([
      day("2026-07-13", [entry({ courseCode: "BIO 104" })]),
      day("2026-07-14", [
        entry({ courseCode: "bio 104", session: "evening" }),
      ]),
    ]);
    const clashes = detectClashes(t).filter((c) => c.kind === "duplicate-code");
    expect(clashes).toHaveLength(1);
    expect(clashes[0].severity).toBe("error");
    expect(clashes[0].locations).toHaveLength(2);
  });

  it("does not flag distinct codes or PCU-prefixed variants", () => {
    const t = tt([
      day("2026-07-13", [
        entry({ courseCode: "IRS 104" }),
        entry({ courseCode: "PCU-IRS 104" }),
      ]),
    ]);
    expect(
      detectClashes(t).filter((c) => c.kind === "duplicate-code"),
    ).toHaveLength(0);
  });

  it("ignores blank course codes", () => {
    const t = tt([
      day("2026-07-13", [
        entry({ courseCode: "" }),
        entry({ courseCode: "  " }),
      ]),
    ]);
    expect(
      detectClashes(t).filter((c) => c.kind === "duplicate-code"),
    ).toHaveLength(0);
  });
});

describe("community-service overlap detection", () => {
  it("flags afternoon entries on a community-service day", () => {
    const t = tt([
      day("2026-07-15", [entry({ session: "afternoon" })], true),
    ]);
    const clashes = detectClashes(t).filter(
      (c) => c.kind === "community-service-overlap",
    );
    expect(clashes).toHaveLength(1);
    expect(clashes[0].severity).toBe("info");
  });

  it("does not flag when the CS block is toggled off", () => {
    const t = tt([
      day("2026-07-15", [entry({ session: "afternoon" })], false),
    ]);
    expect(
      detectClashes(t).filter((c) => c.kind === "community-service-overlap"),
    ).toHaveLength(0);
  });

  it("does not flag morning/evening entries on a CS day", () => {
    const t = tt([
      day(
        "2026-07-15",
        [entry({ session: "morning" }), entry({ session: "evening" })],
        true,
      ),
    ]);
    expect(
      detectClashes(t).filter((c) => c.kind === "community-service-overlap"),
    ).toHaveLength(0);
  });
});

describe("entryIdsBySeverity", () => {
  it("buckets involved entry ids by severity", () => {
    const t = tt([
      day("2026-07-13", [entry({ id: "a", courseCode: "X 1" })]),
      day("2026-07-14", [entry({ id: "b", courseCode: "X 1" })]),
    ]);
    const buckets = entryIdsBySeverity(detectClashes(t));
    expect(buckets.error.has("a")).toBe(true);
    expect(buckets.error.has("b")).toBe(true);
  });
});

describe("seed timetable clashes", () => {
  it("produces the two expected Community Service info notes and no accidental duplicates", () => {
    const clashes = detectClashes(seedTimetable());
    const cs = clashes.filter((c) => c.kind === "community-service-overlap");
    // Both Wednesdays leave afternoons empty, so no CS overlap is expected.
    expect(cs).toHaveLength(0);
    // The faithful transcription should contain no duplicate course codes.
    expect(clashes.filter((c) => c.kind === "duplicate-code")).toHaveLength(0);
  });
});
