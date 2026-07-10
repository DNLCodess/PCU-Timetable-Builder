"use client";

import { useState } from "react";
import type { Department, Hall, SessionId } from "@/lib/types";
import type { NewEntry } from "@/lib/store";
import { useUI } from "@/lib/ui-store";
import { Button, Field, Select, TextInput } from "./ui";

const DEPARTMENTS: Department[] = ["FPAS", "FSMS"];
const NONE = "";

interface EntryFormProps {
  halls: Hall[];
  session: SessionId;
  /** Present when editing; absent when adding. */
  initial?: NewEntry;
  onSubmit: (entry: NewEntry) => void;
  onCancel?: () => void;
}

/** Add or edit a single exam entry. Supports an optional split second venue. */
export function EntryForm({
  halls,
  session,
  initial,
  onSubmit,
  onCancel,
}: EntryFormProps) {
  // When adding (no `initial`), pre-fill venue/dept with the last-used values
  // for this session so repetitive entry is faster.
  const remembered = useUI((s) => s.entryDefaults[session]);
  const setEntryDefault = useUI((s) => s.setEntryDefault);

  const [courseCode, setCourseCode] = useState(initial?.courseCode ?? "");
  const [primaryHall, setPrimaryHall] = useState(
    initial?.hallIds[0] ?? remembered?.hallId ?? halls[0]?.id ?? "",
  );
  const [secondHall, setSecondHall] = useState(initial?.hallIds[1] ?? NONE);
  const [trailingNumber, setTrailingNumber] = useState(
    String(initial?.trailingNumber ?? ""),
  );
  const [department, setDepartment] = useState<Department>(
    initial?.department ?? remembered?.department ?? "FPAS",
  );

  const codeTrimmed = courseCode.trim();
  const numValid = trailingNumber.trim() !== "" && !Number.isNaN(Number(trailingNumber));
  const canSubmit = codeTrimmed !== "" && primaryHall !== "" && numValid;

  function submit() {
    if (!canSubmit) return;
    const hallIds = secondHall && secondHall !== primaryHall
      ? [primaryHall, secondHall]
      : [primaryHall];
    onSubmit({
      courseCode: codeTrimmed,
      hallIds,
      trailingNumber: Number(trailingNumber),
      department,
      session,
    });
    if (!initial) {
      // Remember venue/dept and reset the code/number for rapid entry.
      setEntryDefault(session, { hallId: primaryHall, department });
      setCourseCode("");
      setTrailingNumber("");
    }
  }

  return (
    <div className="flex flex-wrap items-end gap-2 rounded-md border border-dashed border-zinc-300 bg-zinc-50 p-2 dark:border-zinc-700 dark:bg-zinc-900/50">
      <Field label="Course code" className="min-w-32 flex-1">
        <TextInput
          value={courseCode}
          onChange={(e) => setCourseCode(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          placeholder="e.g. BIO 104"
          aria-label="Course code"
        />
      </Field>
      <Field label="Venue">
        <Select
          value={primaryHall}
          onChange={(e) => setPrimaryHall(e.target.value)}
          aria-label="Venue"
        >
          {halls.map((h) => (
            <option key={h.id} value={h.id}>
              {h.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Split venue (opt.)">
        <Select
          value={secondHall}
          onChange={(e) => setSecondHall(e.target.value)}
          aria-label="Second venue (optional)"
          title="Only for an exam that runs across two halls, e.g. GST 212 in FSMS 001 LH / FPAS 001 LH. Leave as — for a single venue."
        >
          <option value={NONE}>—</option>
          {halls
            .filter((h) => h.id !== primaryHall)
            .map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
        </Select>
      </Field>
      <Field label="No. ⓘ" className="w-20">
        <TextInput
          value={trailingNumber}
          onChange={(e) => setTrailingNumber(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          inputMode="numeric"
          placeholder="8"
          aria-label="Trailing number"
          title="The number printed after the venue, e.g. (FPAS 101 LH) - 8. Its meaning is still to be confirmed — it is NOT hall capacity."
        />
      </Field>
      <Field label="Dept">
        <Select
          value={department}
          onChange={(e) => setDepartment(e.target.value as Department)}
          aria-label="Department"
        >
          {DEPARTMENTS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </Select>
      </Field>
      <div className="flex gap-1">
        <Button variant="primary" onClick={submit} disabled={!canSubmit}>
          {initial ? "Save" : "Add"}
        </Button>
        {onCancel && (
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </div>
  );
}
