import { describe, it, expect } from "vitest";
import {
  buildTimetableDoc,
  formatEntryVenue,
  formatVenue,
  timetableToBuffer,
} from "./docx";
import { seedTimetable } from "../seed";
import { defaultHalls } from "../halls";
import type { ExamEntry } from "../types";

const halls = defaultHalls();

function entry(partial: Partial<ExamEntry>): ExamEntry {
  return {
    id: "e",
    courseCode: "BIO 104",
    hallIds: ["fpas-101"],
    trailingNumber: 8,
    department: "FPAS",
    session: "morning",
    ...partial,
  };
}

describe("docx formatting helpers", () => {
  it("formats a single venue", () => {
    expect(formatVenue(halls, ["fpas-101"])).toBe("(FPAS 101 LH)");
  });

  it("joins split venues with a slash", () => {
    expect(formatVenue(halls, ["fsms-101", "fpas-001"])).toBe(
      "(FSMS 101 LH / FPAS 001 LH)",
    );
  });

  it("formats a full entry line", () => {
    expect(formatEntryVenue(halls, entry({}))).toBe("(FPAS 101 LH) - 8");
  });
});

describe("docx document build", () => {
  it("builds a Document without throwing", () => {
    expect(() => buildTimetableDoc(seedTimetable())).not.toThrow();
  });

  it("packs into a non-trivial .docx (zip) buffer", async () => {
    const buf = await timetableToBuffer(seedTimetable());
    expect(buf.length).toBeGreaterThan(1000);
    // .docx is a zip; zip files start with "PK".
    expect(buf.subarray(0, 2).toString("latin1")).toBe("PK");
  });

  it("embeds the expected content in word/document.xml", async () => {
    const { default: JSZip } = await import("jszip");
    const buf = await timetableToBuffer(seedTimetable());
    const zip = await JSZip.loadAsync(buf);
    const xml = await zip.file("word/document.xml")!.async("string");

    // Title block, a sample course + venue, the CS block, and the footer.
    expect(xml).toContain("PRECIOUS CORNERSTONE UNIVERSITY, IBADAN");
    expect(xml).toContain("BIO 104");
    expect(xml).toContain("FPAS 101 LH");
    expect(xml).toContain("COMMUNITY SERVICE");
    expect(xml).toContain("Examination and Timetable Committee");
    // Split-venue entry renders both halls.
    expect(xml).toContain("FSMS 101 LH / FPAS 001 LH");
  });
});
