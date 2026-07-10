/**
 * Date helpers. All parsing is done in a timezone-safe way by constructing the
 * Date from y/m/d integers (avoids the UTC-shift bug of `new Date("yyyy-mm-dd")`).
 */

const WEEKDAY_NAMES = [
  "SUNDAY",
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
] as const;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Parse an ISO `yyyy-mm-dd` string into a local-time Date. */
export function parseISODate(iso: string): Date {
  if (!ISO_DATE.test(iso)) throw new Error(`Invalid ISO date: ${iso}`);
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** 0 = Sunday … 6 = Saturday, derived from the real date. */
export function weekdayIndex(iso: string): number {
  return parseISODate(iso).getDay();
}

/** Uppercase weekday name, e.g. "WEDNESDAY". */
export function weekdayName(iso: string): string {
  return WEEKDAY_NAMES[weekdayIndex(iso)];
}

export function isWednesday(iso: string): boolean {
  return weekdayIndex(iso) === 3;
}

/** Format as `dd/mm/yyyy`, the style used in the reference PDF's day column. */
export function formatDayDate(iso: string): string {
  const d = parseISODate(iso);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${d.getFullYear()}`;
}

/** Serialize a Date to ISO `yyyy-mm-dd` in local time. */
export function toISODate(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Every weekday (Mon–Fri) between two ISO dates, inclusive, weekends skipped.
 * Returns an empty array if `endISO` precedes `startISO`.
 */
export function eachWeekday(startISO: string, endISO: string): string[] {
  const out: string[] = [];
  const end = parseISODate(endISO);
  for (let d = parseISODate(startISO); d <= end; d.setDate(d.getDate() + 1)) {
    const wd = d.getDay();
    if (wd >= 1 && wd <= 5) out.push(toISODate(d));
  }
  return out;
}
