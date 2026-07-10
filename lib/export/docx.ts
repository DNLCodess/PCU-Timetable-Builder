import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  PageOrientation,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TabStopPosition,
  TabStopType,
  TextRun,
  VerticalAlign,
  WidthType,
} from "docx";
import type { ExamDay, ExamEntry, Hall, Timetable } from "../types";
import { SESSIONS, COMMUNITY_SERVICE } from "../sessions";
import { hallName } from "../halls";
import { formatDayDate, weekdayName } from "../date";

/**
 * Builds a .docx that mirrors the PCU exam timetable layout (landscape A4,
 * 3 session columns, Wednesday Community Service block, signature footer).
 * Reopens in Word so the committee can still hand-tweak.
 *
 * The pure formatting helpers below are exported for unit testing.
 */

/** "(FSMS 101 LH / FPAS 001 LH)" — venue names joined for split entries. */
export function formatVenue(halls: Hall[], hallIds: string[]): string {
  return `(${hallIds.map((id) => hallName(halls, id)).join(" / ")})`;
}

/** Right-hand side of an entry line, e.g. "(FPAS 101 LH) - 8". */
export function formatEntryVenue(halls: Hall[], entry: ExamEntry): string {
  return `${formatVenue(halls, entry.hallIds)} - ${entry.trailingNumber}`;
}

const THIN = { style: BorderStyle.SINGLE, size: 4, color: "000000" } as const;

/**
 * One entry as a paragraph: course code (left) + venue/number (right tab).
 * `groupStart` adds extra space above, separating venue groups (mirrors the PDF).
 */
function entryParagraph(
  halls: Hall[],
  entry: ExamEntry,
  groupStart = false,
): Paragraph {
  return new Paragraph({
    tabStops: [{ type: TabStopType.RIGHT, position: TabStopPosition.MAX }],
    spacing: { before: groupStart ? 180 : 0, after: 90, line: 264 },
    children: [
      new TextRun({ text: entry.courseCode, size: 18 }),
      new TextRun({ text: `\t${formatEntryVenue(halls, entry)}`, size: 18 }),
    ],
  });
}

/** Map a session's entries to paragraphs, adding a gap when the venue changes. */
function entryParagraphs(halls: Hall[], entries: ExamEntry[]): Paragraph[] {
  return entries.map((e, i) =>
    entryParagraph(halls, e, i > 0 && e.hallIds[0] !== entries[i - 1].hallIds[0]),
  );
}

function communityServiceParagraphs(): Paragraph[] {
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 40 },
      children: [
        new TextRun({ text: COMMUNITY_SERVICE.label, bold: true, size: 20 }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ text: `(${COMMUNITY_SERVICE.time})`, size: 18 })],
    }),
  ];
}

/** Cell content for one (day, session): entry lines, or the CS block. */
function sessionCellChildren(halls: Hall[], day: ExamDay, sessionId: string): Paragraph[] {
  if (sessionId === COMMUNITY_SERVICE.session && day.communityService) {
    // On CS days the afternoon column shows the standing block. If exams were
    // also placed there they still render (clash surfaced elsewhere).
    const extra = entryParagraphs(
      halls,
      day.entries.filter((e) => e.session === sessionId),
    );
    return [...communityServiceParagraphs(), ...extra];
  }
  const entries = day.entries.filter((e) => e.session === sessionId);
  if (entries.length === 0) return [new Paragraph({ text: "" })];
  return entryParagraphs(halls, entries);
}

function cell(children: Paragraph[], width: number): TableCell {
  return new TableCell({
    width: { size: width, type: WidthType.PERCENTAGE },
    verticalAlign: VerticalAlign.TOP,
    margins: { top: 80, bottom: 80, left: 120, right: 120 },
    children,
  });
}

const DAYS_COL = 12;
const SESSION_COL = 29.33;

function headerRows(): TableRow[] {
  const label = (text: string) =>
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ text, bold: true, size: 18 })],
    });

  const row1 = new TableRow({
    tableHeader: true,
    children: [
      cell([label("DAYS")], DAYS_COL),
      ...SESSIONS.map(() => cell([label("COURSE CODE / VENUE")], SESSION_COL)),
    ],
  });

  const row2 = new TableRow({
    tableHeader: true,
    children: [
      cell([label("")], DAYS_COL),
      ...SESSIONS.map((s) =>
        cell([label(s.label), label(s.time)], SESSION_COL),
      ),
    ],
  });

  return [row1, row2];
}

function dayRow(halls: Hall[], day: ExamDay): TableRow {
  const dayCell = cell(
    [
      new Paragraph({
        children: [new TextRun({ text: weekdayName(day.date), bold: true, size: 18 })],
      }),
      new Paragraph({
        children: [new TextRun({ text: formatDayDate(day.date), size: 18 })],
      }),
    ],
    DAYS_COL,
  );

  return new TableRow({
    // Keep a day's whole row on one page instead of splitting mid-day.
    cantSplit: true,
    children: [
      dayCell,
      ...SESSIONS.map((s) =>
        cell(sessionCellChildren(halls, day, s.id), SESSION_COL),
      ),
    ],
  });
}

function titleBlock(tt: Timetable): Paragraph[] {
  const center = (text: string, bold = true) =>
    new Paragraph({
      alignment: AlignmentType.CENTER,
      heading: HeadingLevel.HEADING_2,
      spacing: { after: 40 },
      children: [new TextRun({ text, bold, size: 22 })],
    });
  const sessionLine = `${tt.meta.session} ACADEMIC SESSION${tt.meta.draft ? " (DRAFT)" : ""}`;
  return [
    center(tt.meta.university),
    center(tt.meta.semester),
    center(sessionLine),
    center(`(${tt.meta.faculties})`),
    new Paragraph({ text: "" }),
  ];
}

function footerBlock(): Paragraph[] {
  return [
    new Paragraph({ text: "", spacing: { before: 200 } }),
    new Paragraph({ children: [new TextRun({ text: "Signed:", size: 20 })] }),
    new Paragraph({
      children: [
        new TextRun({ text: "Examination and Timetable Committee", size: 20 }),
      ],
    }),
  ];
}

/** Build the docx Document object for a timetable. */
export function buildTimetableDoc(tt: Timetable): Document {
  const table = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: THIN,
      bottom: THIN,
      left: THIN,
      right: THIN,
      insideHorizontal: THIN,
      insideVertical: THIN,
    },
    rows: [...headerRows(), ...tt.days.map((d) => dayRow(tt.halls, d))],
  });

  return new Document({
    sections: [
      {
        properties: {
          page: {
            size: { orientation: PageOrientation.LANDSCAPE },
            margin: { top: 720, bottom: 720, left: 720, right: 720 },
          },
        },
        children: [...titleBlock(tt), table, ...footerBlock()],
      },
    ],
  });
}

/** Browser: produce a Blob suitable for download. */
export async function timetableToBlob(tt: Timetable): Promise<Blob> {
  return Packer.toBlob(buildTimetableDoc(tt));
}

/** Node/tests: produce the raw .docx (zip) buffer. */
export async function timetableToBuffer(tt: Timetable): Promise<Buffer> {
  return Packer.toBuffer(buildTimetableDoc(tt));
}

