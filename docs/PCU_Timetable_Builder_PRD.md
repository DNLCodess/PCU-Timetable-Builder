# PCU Exam Timetable Builder — PRD

## Problem

Exam Timetable Committee currently builds the semester exam timetable manually in Microsoft Word (nested tables, manual copy-paste per course/venue/session). Error-prone, slow to edit, no clash detection.

## Goal

A single-user local web tool (no backend, no accounts) that lets the committee member input exam data via forms and auto-generates a formatted timetable matching the existing PCU layout, with clash detection.

## Users

One person: the timetable committee admin. No student/public-facing side.

## Core data model

- **Session**: a fixed slot in a day — `Morning (8:30am–11:30am)`, `Afternoon (12:00noon–3:00pm)`, `Evening (3:30pm–6:30pm)`.
- **Day**: a calendar date + list of sessions. Every Wednesday automatically includes a **Community Service block (12:00noon–1:00pm)**, which shortens/interrupts that day's Afternoon session — this is a standing rule, not a one-off, and should be built in as a default (auto-applied whenever a Wednesday is added), with an option to toggle it off for a specific week if needed.
- **Exam entry**: course code, venue/lecture hall, class size (number shown after venue in current sheet, e.g. "-8"), department tag (FPAS/FSMS), session it belongs to.

## Features (v1)

1. **Add/edit days** — pick date, auto-detects day of week, auto-inserts Community Service block if Wednesday.
2. **Add exam entries** — dropdown for session, text fields for course code, venue, class size, department.
3. **Clash detection**:
   - Same course code scheduled twice → flag.
   - Same venue + same day + same session with combined class sizes exceeding a configurable hall capacity → flag.
4. **Live preview** — renders in the same 3-column (Morning/Afternoon/Evening) table layout as the current PDF.
5. **Export** — generate a Word (.docx) file matching current formatting, or PDF, one click.
6. **Edit existing timetable** — load a previous timetable (JSON or by re-importing) to modify for the next semester instead of starting blank.

## Non-goals (v1)

- No multi-user accounts, no login, no server/database.
- No student-facing view.
- No automatic scheduling/optimization (admin still manually assigns slots — tool just structures, validates, and formats).

## Tech suggestion

Simple local web app: React or plain HTML/JS, data stored in browser (localStorage or exportable JSON file), export via a docx-generation library (e.g. `docx` npm package) matching the existing table structure/style (see attached sample PDF for exact formatting: hall LH names, numbering after venue, bold headers).

## Reference

Use the `FINAL_2ND__SEMESTER__2025-26_Exam_Time-Table.pdf` present in the docs folder as the exact target output format and sample data.
