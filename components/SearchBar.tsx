"use client";

import { useTimetable } from "@/lib/store";
import { useUI } from "@/lib/ui-store";
import { Button, TextInput } from "./ui";

/** Global course-code search — highlights matches and jumps to the first. */
export function SearchBar() {
  const days = useTimetable((s) => s.days);
  const search = useUI((s) => s.search);
  const setSearch = useUI((s) => s.setSearch);
  const focusEntry = useUI((s) => s.focusEntry);

  const q = search.trim().toLowerCase();
  const matches =
    q === ""
      ? []
      : days.flatMap((d) =>
          d.entries
            .filter((e) => e.courseCode.toLowerCase().includes(q))
            .map((e) => ({ dayId: d.id, entryId: e.id })),
        );

  return (
    <div className="flex items-center gap-2">
      <TextInput
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="🔍 Search course code across all days…"
        aria-label="Search course code"
        className="flex-1"
      />
      {q !== "" && (
        <>
          <span className="whitespace-nowrap text-xs text-zinc-500">
            {matches.length} match{matches.length === 1 ? "" : "es"}
          </span>
          {matches[0] && (
            <Button
              variant="secondary"
              onClick={() => focusEntry(matches[0].dayId, matches[0].entryId)}
            >
              Jump
            </Button>
          )}
          <Button variant="ghost" onClick={() => setSearch("")}>
            Clear
          </Button>
        </>
      )}
    </div>
  );
}
