# PCU Exam Timetable Builder

A local, single‑user web app that lets the Precious Cornerstone University Exam Timetable
Committee **build, validate, and export** the semester examination timetable — replacing a
slow, error‑prone process of hand‑editing nested tables in Microsoft Word.

Enter exam data through simple forms, get **automatic clash detection**, see a **live preview
that matches the official PCU layout**, and export a ready‑to‑use **Word (`.docx`)** document
in one click. No servers, no accounts, no database — everything runs and saves in the browser.

**Tech:** Next.js 16 · React 19 · TypeScript (strict) · Tailwind CSS v4 · Zustand · `docx` · Vitest (50 tests)

---

## Why it exists

Each semester the committee assembles the exam timetable manually: nested Word tables,
copy‑pasting every course/venue/session by hand, with no way to catch conflicts. It's tedious,
slow to revise, and mistakes slip through (the source document even stamps every day with the
wrong year).

This tool keeps the committee in control of *what* goes where, but takes over the mechanical,
error‑prone parts — **structuring, validating, and formatting** — and produces an output file
that's visually identical to the timetable they already publish.

## What it does

| Area | Capability |
| --- | --- |
| **Data entry** | Add exam days by date (weekday is derived automatically); add exams per session (Morning / Afternoon / Evening) with course code, venue, department, and a per‑exam number. |
| **Standing rules** | Every **Wednesday** automatically gets the **Community Service** block (12:00–1:00 pm); toggleable per week. |
| **Clash detection** | Flags **duplicate course codes** and **Community‑Service overlaps** live, with clickable issues that jump straight to the offending exam. |
| **Live preview** | An on‑screen replica of the official PCU layout that updates as you type — this *is* the exported document. |
| **Export** | One‑click **editable `.docx`** (opens in Word for any final tweaks) and **Print / PDF**. Days never split across pages; headers repeat on every page. |
| **Save / restore** | Auto‑saves to the browser; **JSON export/import** to carry a timetable into the next semester; **version history** with one‑click restore and **undo** on destructive actions. |
| **Fast bulk entry** | Add a whole **weekday range** at once (weekends skipped), remembered venue/department per session, duplicate‑last‑exam, and **global course search**. |
| **Usability** | Light/dark theme, PCU brand colour, resizable split view, full‑screen + zoomable preview, an interactive **guided tour**, and inline help. |

## Screenshots

<!-- Add screenshots here, e.g.:
![Builder and live preview](docs/screenshot-builder.png)
![Exported Word document](docs/screenshot-docx.png)
-->
_Run it locally (below) to see the builder alongside the live, print‑accurate preview._

## Getting started

Requires Node.js 20+.

```bash
npm install
npm run dev        # http://localhost:3000
```

The app opens with the **2025/2026 sample data** so you can explore immediately. Use
**New (blank)** to start fresh, or **Load sample** to bring the demo data back.

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm test` | Run the unit + component test suite (Vitest) |
| `npm run lint` | Lint (ESLint) |

## Engineering highlights

- **Type‑safe, tested core.** All domain logic (clash detection, date handling, JSON
  import/export, `.docx` generation, version history) lives in framework‑free modules under
  [`lib/`](lib/) and is covered by **50 Vitest unit/component tests** — including a test that
  unzips the generated `.docx` and asserts its contents.
- **Clean separation.** Pure logic in [`lib/`](lib/); thin React components in
  [`components/`](components/); a single client page composes them. State is a single
  versioned document in a Zustand store, persisted to `localStorage`.
- **Print‑accurate output.** The on‑screen preview and the Word export are driven by the same
  data and layout rules, so "what you see" really is "what you print."
- **Resilient by design.** Weekday is always derived from the real date (so a mistyped year
  can't produce the wrong day); destructive actions are undoable; snapshots guard against data
  loss.
- **Accessibility & polish.** Keyboard‑navigable forms and tour, ARIA labels, light/dark
  theming, and a no‑flash theme boot script.

## Architecture

```
app/            Next.js App Router entry, global styles, the client page
lib/            Framework‑free domain logic (single source of truth)
  types.ts        Domain model
  store.ts        Zustand store + localStorage persistence
  clash.ts        Clash‑detection rules (pure)
  date.ts         Weekday derivation, ranges, formatting
  seed.ts         2025/2026 sample data (transcribed from the official PDF)
  io.ts           JSON export/import with schema validation (zod)
  history.ts      Version‑history snapshots
  export/docx.ts  Builds the Word document matching the PCU layout
components/     Presentational + interactive UI (Toolbar, DayEditor, preview, tour, …)
docs/           Reference material (official PDF, product requirements)
```

## Testing

Vitest + Testing Library. Coverage spans the clash rules, date utilities, JSON round‑trip and
validation, seed‑data integrity, entry reordering, version history, the entry form, and `.docx`
generation (verified by unzipping the output).

```bash
npm test
```

## Status & roadmap

**v1 is complete** and covers the full product scope. Known next step:

- **Hall‑overflow clash check** — deliberately parked. The number printed after each venue
  (e.g. `(FPAS 101 LH) - 8`) has an unconfirmed meaning, so it is stored and displayed verbatim
  but not yet used for capacity math. Once its meaning is confirmed, the overflow check drops in
  as a single pure function.

**Non‑goals (v1):** no multi‑user accounts, no server/database, no student‑facing view, and no
automatic scheduling — the committee still assigns slots; the tool structures, validates, and
formats.

## Notes

The `docs/` folder contains real reference material (the official draft timetable and the
product requirements) used to match the exact output format.
