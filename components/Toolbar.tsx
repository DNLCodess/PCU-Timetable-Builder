"use client";

import { useRef, useState } from "react";
import type { Timetable } from "@/lib/types";
import { useTimetable } from "@/lib/store";
import { useUI } from "@/lib/ui-store";
import { useHistory } from "@/lib/history";
import { eachWeekday } from "@/lib/date";
import { exportJSON, importJSON, suggestFilename } from "@/lib/io";
import { timetableToBlob } from "@/lib/export/docx";
import { printTimetable } from "@/lib/export/print";
import { Button, TextInput } from "./ui";

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function Toolbar({ timetable }: { timetable: Timetable }) {
  const { addDay, replaceTimetable, resetToSeed, resetToEmpty } = useTimetable();
  const [newDate, setNewDate] = useState(todayISO());
  const [endDate, setEndDate] = useState("");
  const [busy, setBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  // A range (end after start) adds every weekday in it, skipping weekends.
  const rangeDates =
    endDate && endDate > newDate ? eachWeekday(newDate, endDate) : null;

  function addDays() {
    if (rangeDates) {
      rangeDates.forEach((d) => addDay(d));
      useUI.getState().addToast({
        message: `Added ${rangeDates.length} weekday${rangeDates.length === 1 ? "" : "s"} (weekends skipped).`,
      });
      setEndDate("");
    } else if (newDate) {
      addDay(newDate);
    }
  }

  async function exportDocx() {
    setBusy(true);
    try {
      const blob = await timetableToBlob(timetable);
      download(blob, `pcu-timetable-${timetable.meta.session.replace(/\//g, "-")}.docx`);
    } finally {
      setBusy(false);
    }
  }

  function exportJson() {
    download(
      new Blob([exportJSON(timetable)], { type: "application/json" }),
      suggestFilename(timetable),
    );
  }

  // Snapshot the current timetable, run a destructive replace, and offer Undo.
  function replaceWithSafety(label: string, run: () => void) {
    const prev = timetable;
    useHistory.getState().push(prev, label);
    run();
    useUI.getState().addToast({
      message: `${label}. Previous timetable saved to history.`,
      actionLabel: "Undo",
      onAction: () => replaceTimetable(prev),
    });
  }

  async function onImportFile(file: File) {
    const result = importJSON(await file.text());
    if (result.ok) {
      const imported = result.timetable;
      replaceWithSafety("Imported timetable", () => replaceTimetable(imported));
    } else {
      alert(result.error);
    }
    if (fileInput.current) fileInput.current.value = "";
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center gap-1.5" data-tour="add-day">
        <TextInput
          type="date"
          value={newDate}
          onChange={(e) => setNewDate(e.target.value)}
          aria-label="New day date"
        />
        <span className="text-xs text-zinc-400">to</span>
        <TextInput
          type="date"
          value={endDate}
          min={newDate}
          onChange={(e) => setEndDate(e.target.value)}
          aria-label="End date (optional, for a range)"
          title="Optional — add every weekday from the start date to this one"
        />
        <Button variant="primary" onClick={addDays} disabled={!newDate}>
          {rangeDates ? `+ Add ${rangeDates.length} days` : "+ Add day"}
        </Button>
      </div>

      <span className="mx-1 h-5 w-px bg-zinc-300 dark:bg-zinc-700" />

      <div className="flex flex-wrap items-center gap-2" data-tour="export">
        <Button variant="secondary" onClick={exportDocx} disabled={busy}>
          {busy ? "Generating…" : "Export .docx"}
        </Button>
        <Button variant="ghost" onClick={printTimetable}>
          Print / PDF
        </Button>
        <Button variant="ghost" onClick={exportJson}>
          Export JSON
        </Button>
        <Button variant="ghost" onClick={() => fileInput.current?.click()}>
          Import JSON
        </Button>
      </div>
      <input
        ref={fileInput}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onImportFile(f);
        }}
      />

      <span className="mx-1 h-5 w-px bg-zinc-300 dark:bg-zinc-700" />

      <Button
        variant="ghost"
        onClick={() => replaceWithSafety("Reset to blank", resetToEmpty)}
      >
        New (blank)
      </Button>
      <Button
        variant="ghost"
        onClick={() => replaceWithSafety("Loaded sample data", resetToSeed)}
      >
        Load sample
      </Button>
    </div>
  );
}
