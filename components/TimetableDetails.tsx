"use client";

import type { TimetableMeta } from "@/lib/types";
import { useTimetable } from "@/lib/store";
import { Field, TextInput } from "./ui";

/** Edit the title-block details that appear at the top of the exported timetable. */
export function TimetableDetails({ meta }: { meta: TimetableMeta }) {
  const updateMeta = useTimetable((s) => s.updateMeta);

  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-zinc-500">
        These appear in the title block of the preview and exports.
      </p>
      <Field label="University">
        <TextInput
          value={meta.university}
          onChange={(e) => updateMeta({ university: e.target.value })}
        />
      </Field>
      <Field label="Semester / heading">
        <TextInput
          value={meta.semester}
          onChange={(e) => updateMeta({ semester: e.target.value })}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Academic session">
          <TextInput
            value={meta.session}
            onChange={(e) => updateMeta({ session: e.target.value })}
            placeholder="2025/2026"
          />
        </Field>
        <Field label="Faculties">
          <TextInput
            value={meta.faculties}
            onChange={(e) => updateMeta({ faculties: e.target.value })}
            placeholder="FPAS AND FSMS"
          />
        </Field>
      </div>
      <label className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
        <input
          type="checkbox"
          checked={meta.draft}
          onChange={(e) => updateMeta({ draft: e.target.checked })}
        />
        Show <span className="font-semibold">(DRAFT)</span> in the title
      </label>
    </div>
  );
}
