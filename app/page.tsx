"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTimetable } from "@/lib/store";
import { useUI } from "@/lib/ui-store";
import { useHistory } from "@/lib/history";
import { useHydrated } from "@/lib/useHydrated";
import { detectClashes, entryIdsBySeverity } from "@/lib/clash";
import { Toolbar } from "@/components/Toolbar";
import { DayNav } from "@/components/DayNav";
import { DayEditor } from "@/components/DayEditor";
import { HallManager } from "@/components/HallManager";
import { TimetableDetails } from "@/components/TimetableDetails";
import { ClashPanel } from "@/components/ClashPanel";
import { TimetablePreview } from "@/components/TimetablePreview";
import { HelpBanner } from "@/components/HelpBanner";
import { SearchBar } from "@/components/SearchBar";
import { HistoryPanel } from "@/components/HistoryPanel";
import { Toasts } from "@/components/Toasts";
import { Tour } from "@/components/Tour";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui";

const SPLIT_KEY = "pcu-split";

function initialSplit(): number {
  if (typeof window === "undefined") return 50;
  const v = Number(localStorage.getItem(SPLIT_KEY));
  return v >= 20 && v <= 80 ? v : 50;
}

export default function Home() {
  const hydrated = useHydrated();
  const timetable = useTimetable();
  const { meta, halls, days } = timetable;

  const snapshotCount = useHistory((s) => s.snapshots.length);
  const clashes = useMemo(() => detectClashes(timetable), [timetable]);
  const flagged = useMemo(() => entryIdsBySeverity(clashes), [clashes]);
  const flaggedDayIds = useMemo(() => {
    const ids = new Set<string>();
    for (const c of clashes)
      if (c.severity === "error") for (const l of c.locations) ids.add(l.dayId);
    return ids;
  }, [clashes]);

  // Reflect persistence + capture periodic version snapshots.
  useEffect(() => {
    useUI.getState().markSaved();
    useHistory.getState().push(useTimetable.getState(), "Opened");
    let lastSnap = Date.now();
    return useTimetable.subscribe(() => {
      useUI.getState().markSaved();
      const now = Date.now();
      if (now - lastSnap >= 120_000) {
        lastSnap = now;
        useHistory.getState().push(useTimetable.getState(), "Autosave");
      }
    });
  }, []);

  // Resizable split between builder and preview (desktop only), persisted.
  const splitRef = useRef<HTMLElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const [leftPct, setLeftPct] = useState(initialSplit);
  const leftRef = useRef(leftPct);

  const startDrag = useCallback(() => {
    const el = splitRef.current;
    if (!el) return;
    gutterRef.current?.setAttribute("data-dragging", "true");

    function move(ev: PointerEvent) {
      const r = el!.getBoundingClientRect();
      const pct = ((ev.clientX - r.left) / r.width) * 100;
      const clamped = Math.min(80, Math.max(20, pct));
      leftRef.current = clamped;
      setLeftPct(clamped);
    }
    function up() {
      gutterRef.current?.removeAttribute("data-dragging");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      try {
        localStorage.setItem(SPLIT_KEY, String(Math.round(leftRef.current)));
      } catch {
        /* ignore */
      }
    }
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }, []);

  // Full-screen preview + on-screen zoom.
  const [fullPreview, setFullPreview] = useState(false);
  const [zoom, setZoom] = useState(1);
  const zoomBy = (delta: number) =>
    setZoom((z) => Math.min(2, Math.max(0.5, Math.round((z + delta) * 100) / 100)));
  useEffect(() => {
    if (!fullPreview) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setFullPreview(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullPreview]);

  if (!hydrated) {
    return (
      <div className="flex flex-1 items-center justify-center text-sm text-zinc-400">
        Loading timetable…
      </div>
    );
  }

  return (
    <div className="flex min-h-full flex-col bg-zinc-50 dark:bg-zinc-950">
      <header className="no-print sticky top-0 z-20">
        {/* Thin brand accent instead of a heavy purple bar */}
        <div className="h-1 bg-brand-600" />
        <div className="border-b border-zinc-200 bg-white/90 px-4 py-3 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/90">
          <div className="mb-2 flex items-baseline gap-3">
            <h1 className="text-lg font-bold text-brand-700 dark:text-brand-300">
              PCU Exam Timetable Builder
            </h1>
            <span className="text-xs text-zinc-400">{meta.session}</span>
            <div className="ml-auto flex items-center gap-2">
              <SavedIndicator />
              <ThemeToggle />
              <Button
                variant="secondary"
                onClick={() => useUI.getState().startTour()}
                title="Take a guided tour of the app"
              >
                ⦿ Guide
              </Button>
            </div>
          </div>
          <Toolbar timetable={timetable} />
        </div>
      </header>

      <main
        ref={splitRef}
        data-fullpreview={fullPreview}
        style={{ "--left": `${leftPct}%` } as React.CSSProperties}
        className="split flex-1 p-4"
      >
        {/* Builder */}
        <div className="split-builder no-print flex min-w-0 flex-col gap-4">
          <HelpBanner />
          <div data-tour="clashes">
            <ClashPanel clashes={clashes} />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <details
              data-tour="details"
              className="rounded-lg border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <summary className="cursor-pointer text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                Timetable details
              </summary>
              <div className="mt-3">
                <TimetableDetails meta={meta} />
              </div>
            </details>

            <details className="rounded-lg border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
              <summary className="cursor-pointer text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                Venues &amp; capacity ({halls.length})
              </summary>
              <div className="mt-3">
                <HallManager halls={halls} />
              </div>
            </details>

            <details className="rounded-lg border border-zinc-200 bg-white p-3 sm:col-span-2 dark:border-zinc-800 dark:bg-zinc-900">
              <summary className="cursor-pointer text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                Version history ({snapshotCount})
              </summary>
              <div className="mt-3">
                <HistoryPanel />
              </div>
            </details>
          </div>

          {days.length > 0 && <SearchBar />}

          <div data-tour="daynav">
            <DayNav days={days} flaggedDayIds={flaggedDayIds} />
          </div>

          <div data-tour="days">
            {days.length === 0 ? (
              <p className="rounded-lg border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-400 dark:border-zinc-700">
                No exam days yet. Pick a date above and click{" "}
                <span className="font-medium">Add day</span> — or{" "}
                <span className="font-medium">Load sample</span> to explore the
                2025/2026 data.
              </p>
            ) : (
              <div className="flex flex-col gap-4">
                {days.map((day) => (
                  <DayEditor
                    key={day.id}
                    day={day}
                    halls={halls}
                    flagged={flagged}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Drag handle */}
        <div
          ref={gutterRef}
          className="split-gutter no-print"
          onPointerDown={startDrag}
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize panels"
        />

        {/* Live preview */}
        <div
          data-tour="preview"
          className={
            fullPreview
              ? "min-w-0"
              : "min-w-0 lg:sticky lg:top-28 lg:h-[calc(100vh-8rem)] lg:overflow-auto"
          }
        >
          <div className="no-print mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-400">
              Live preview — this is what exports &amp; prints
            </p>
            <div className="flex items-center gap-1">
              <div className="mr-1 flex items-center rounded-md border border-zinc-200 dark:border-zinc-700">
                <button
                  onClick={() => zoomBy(-0.1)}
                  className="px-2 py-1 text-sm text-zinc-500 hover:bg-zinc-100 disabled:opacity-40 dark:hover:bg-zinc-800"
                  disabled={zoom <= 0.5}
                  aria-label="Zoom out"
                >
                  −
                </button>
                <button
                  onClick={() => setZoom(1)}
                  className="min-w-12 px-1 py-1 text-xs tabular-nums text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  title="Reset zoom to 100%"
                >
                  {Math.round(zoom * 100)}%
                </button>
                <button
                  onClick={() => zoomBy(0.1)}
                  className="px-2 py-1 text-sm text-zinc-500 hover:bg-zinc-100 disabled:opacity-40 dark:hover:bg-zinc-800"
                  disabled={zoom >= 2}
                  aria-label="Zoom in"
                >
                  +
                </button>
              </div>
              <Button
                variant="ghost"
                onClick={() => setFullPreview((v) => !v)}
                title={fullPreview ? "Exit full screen (Esc)" : "Expand preview to full width"}
              >
                {fullPreview ? "✕ Exit full screen" : "⤢ Full screen"}
              </Button>
            </div>
          </div>
          <TimetablePreview timetable={timetable} zoom={zoom} />
        </div>
      </main>

      <Toasts />
      <Tour />
    </div>
  );
}

function SavedIndicator() {
  const lastSavedAt = useUI((s) => s.lastSavedAt);
  if (!lastSavedAt) return null;
  const time = new Date(lastSavedAt).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  return (
    <span className="hidden items-center gap-1 text-xs text-green-600 sm:flex dark:text-green-400">
      <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
      Saved · {time}
    </span>
  );
}
