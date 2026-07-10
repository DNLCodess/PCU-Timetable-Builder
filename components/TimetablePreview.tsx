"use client";

import type { ExamDay, Hall, Timetable } from "@/lib/types";
import { SESSIONS, COMMUNITY_SERVICE } from "@/lib/sessions";
import { formatDayDate, weekdayName } from "@/lib/date";
import { hallName } from "@/lib/halls";

/**
 * On-screen replica of the PCU timetable, doubling as the print-to-PDF target
 * (id="print-root" + print CSS in globals.css). Kept visually close to the
 * reference PDF: centered title block, 3 session columns, Wednesday CS block,
 * signature footer.
 */
export function TimetablePreview({
  timetable,
  zoom = 1,
}: {
  timetable: Timetable;
  /** On-screen scale only; print always renders at 100% (see globals.css). */
  zoom?: number;
}) {
  const { meta, halls, days } = timetable;
  const sessionLine = `${meta.session} ACADEMIC SESSION${meta.draft ? " (DRAFT)" : ""}`;

  return (
    <div
      id="print-root"
      style={{ zoom }}
      className="mx-auto bg-white p-6 text-black shadow-sm dark:bg-white"
    >
      <div className="mb-3 text-center leading-tight">
        <p className="text-sm font-bold uppercase">{meta.university}</p>
        <p className="text-xs font-bold uppercase">{meta.semester}</p>
        <p className="text-xs font-bold uppercase">{sessionLine}</p>
        <p className="text-xs font-bold uppercase">({meta.faculties})</p>
      </div>

      {days.length === 0 ? (
        <p className="py-12 text-center text-sm text-zinc-400">
          No exam days yet. Add a day to start building the timetable.
        </p>
      ) : (
        <table className="w-full table-fixed border-collapse text-[10px]">
          <thead>
            <tr>
              <th className="w-[10%] border border-black p-1 align-middle">DAYS</th>
              {SESSIONS.map((s) => (
                <th key={s.id} className="border border-black p-1 align-middle font-bold">
                  COURSE CODE / VENUE
                </th>
              ))}
            </tr>
            <tr>
              <th className="border border-black p-1" />
              {SESSIONS.map((s) => (
                <th key={s.id} className="border border-black p-1 align-middle">
                  <div className="font-bold">{s.label}</div>
                  <div className="font-normal">{s.time}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {days.map((day) => (
              <DayRow key={day.id} day={day} halls={halls} />
            ))}
          </tbody>
        </table>
      )}

      <div className="mt-8 text-xs">
        <p>Signed:</p>
        <p className="mt-6">Examination and Timetable Committee</p>
      </div>
    </div>
  );
}

function DayRow({ day, halls }: { day: ExamDay; halls: Hall[] }) {
  return (
    <tr>
      <td className="border border-black p-2 align-top">
        <div className="font-bold uppercase">{weekdayName(day.date)}</div>
        <div>{formatDayDate(day.date)}</div>
      </td>
      {SESSIONS.map((session) => {
        const entries = day.entries.filter((e) => e.session === session.id);
        const showCS =
          session.id === COMMUNITY_SERVICE.session && day.communityService;
        return (
          <td key={session.id} className="border border-black p-2 align-top">
            {showCS && (
              <div className="my-3 text-center font-bold">
                {COMMUNITY_SERVICE.label}
                <div className="font-normal">({COMMUNITY_SERVICE.time})</div>
              </div>
            )}
            {entries.map((entry, i) => {
              // Extra breathing room between venue groups, mirroring the PDF.
              const groupStart =
                i > 0 && entry.hallIds[0] !== entries[i - 1].hallIds[0];
              return (
                <div
                  key={entry.id}
                  className={`flex justify-between gap-3 py-0.75 leading-relaxed ${
                    groupStart ? "mt-3" : ""
                  }`}
                >
                  <span className="font-medium">{entry.courseCode}</span>
                  <span className="whitespace-nowrap">
                    ({entry.hallIds.map((id) => hallName(halls, id)).join(" / ")}) -{" "}
                    {entry.trailingNumber}
                  </span>
                </div>
              );
            })}
          </td>
        );
      })}
    </tr>
  );
}
