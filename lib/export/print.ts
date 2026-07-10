/**
 * Print-to-PDF path (secondary export). The on-screen TimetablePreview carries a
 * `print-root` marker and print CSS (see app/globals.css) so the browser's native
 * print dialog produces a clean landscape PDF that matches the preview.
 */

/** Trigger the browser print dialog (user picks "Save as PDF"). */
export function printTimetable(): void {
  if (typeof window !== "undefined") window.print();
}
