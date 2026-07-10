"use client";

import { useCallback, useEffect, useState } from "react";
import { useUI } from "@/lib/ui-store";

const TOUR_SEEN_KEY = "pcu-help-dismissed";

interface Step {
  /** CSS selector of the element to spotlight; null = centered, no spotlight. */
  selector: string | null;
  title: string;
  body: string;
}

const STEPS: Step[] = [
  {
    selector: null,
    title: "Welcome to the Timetable Builder 👋",
    body: "A quick 60-second tour of how to build, check and export the exam timetable. You can replay it any time from the Guide button.",
  },
  {
    selector: '[data-tour="add-day"]',
    title: "1. Add an exam day",
    body: "Pick a date and click Add day. The weekday is worked out automatically, and Wednesdays get a Community Service block added for you.",
  },
  {
    selector: '[data-tour="days"]',
    title: "2. Add exams to each day",
    body: "Expand a day, then use + Add exam under Morning, Afternoon or Evening. Enter the course code, pick a venue (add a second for split venues), and the number.",
  },
  {
    selector: '[data-tour="clashes"]',
    title: "3. Catch conflicts",
    body: "Duplicate course codes and Community-Service overlaps are flagged here as you type. Click any flagged exam to jump straight to it and fix it.",
  },
  {
    selector: '[data-tour="daynav"]',
    title: "Jump around quickly",
    body: "This index lists every day with its exam count. A red dot means that day has a clash. Click a day to jump to it; collapse all to see the whole period at a glance.",
  },
  {
    selector: '[data-tour="details"]',
    title: "Set the semester details",
    body: "Edit the university, semester, academic session and the DRAFT flag here. These appear in the title block of the preview and every export.",
  },
  {
    selector: '[data-tour="preview"]',
    title: "Your live output",
    body: "This preview updates as you type and is exactly what gets exported and printed — matching the official PCU layout.",
  },
  {
    selector: '[data-tour="export"]',
    title: "4. Export & save",
    body: "Export an editable Word (.docx) file, Print / PDF, or save/load JSON to carry a timetable into next semester. Everything auto-saves in this browser.",
  },
];

const PAD = 8;
const CARD_W = 340;
const CARD_H_EST = 210;

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

function markSeen() {
  localStorage.setItem(TOUR_SEEN_KEY, "1");
  window.dispatchEvent(new Event("pcu-help-dismissed-change"));
}

export function Tour() {
  const tourOpen = useUI((s) => s.tourOpen);
  const stopTour = useUI((s) => s.stopTour);
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);

  const current = STEPS[step];

  const measure = useCallback(() => {
    if (!current?.selector) {
      setRect(null);
      return;
    }
    const el = document.querySelector(current.selector);
    if (!el) {
      setRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
  }, [current]);

  // Scroll the target into view and measure it when the step changes.
  useEffect(() => {
    if (!tourOpen) return;
    if (current?.selector) {
      const el = document.querySelector(current.selector);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    // Measure next frame (avoids a synchronous setState in the effect body).
    const raf = requestAnimationFrame(measure);
    const t = setTimeout(measure, 320);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t);
    };
  }, [tourOpen, step, current, measure]);

  // Keep the spotlight aligned during scroll/resize.
  useEffect(() => {
    if (!tourOpen) return;
    window.addEventListener("scroll", measure, true);
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", measure, true);
      window.removeEventListener("resize", measure);
    };
  }, [tourOpen, measure]);

  const close = useCallback(() => {
    markSeen();
    stopTour();
    setStep(0);
  }, [stopTour]);

  const next = useCallback(() => {
    if (step >= STEPS.length - 1) close();
    else setStep((s) => s + 1);
  }, [step, close]);

  const back = useCallback(() => setStep((s) => Math.max(0, s - 1)), []);

  // Keyboard navigation.
  useEffect(() => {
    if (!tourOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight" || e.key === "Enter") next();
      else if (e.key === "ArrowLeft") back();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tourOpen, close, next, back]);

  if (!tourOpen) return null;

  // Card placement: below the target if it fits, otherwise above; else centered.
  let cardStyle: React.CSSProperties;
  if (rect) {
    const below = rect.top + rect.height + PAD + CARD_H_EST < window.innerHeight;
    const top = below
      ? rect.top + rect.height + PAD + 4
      : Math.max(8, rect.top - CARD_H_EST - PAD);
    const left = Math.min(
      Math.max(8, rect.left),
      window.innerWidth - CARD_W - 8,
    );
    cardStyle = { top, left, width: CARD_W };
  } else {
    cardStyle = {
      top: "50%",
      left: "50%",
      width: CARD_W,
      transform: "translate(-50%, -50%)",
    };
  }

  return (
    <div className="no-print fixed inset-0 z-50" role="dialog" aria-modal="true">
      {/* Dimmer + spotlight. The box-shadow trick clears the target area. */}
      {rect ? (
        <div
          className="pointer-events-none absolute rounded-lg transition-all duration-200"
          style={{
            top: rect.top - PAD,
            left: rect.left - PAD,
            width: rect.width + PAD * 2,
            height: rect.height + PAD * 2,
            boxShadow: "0 0 0 9999px rgba(0,0,0,0.55)",
            outline: "2px solid #7d3fb8",
          }}
        />
      ) : (
        <div className="absolute inset-0 bg-black/55" onClick={close} />
      )}

      {/* Click-catcher so clicks outside the card advance nothing but don't leak. */}
      <div className="absolute inset-0" onClick={close} />

      <div
        className="absolute flex flex-col gap-2 rounded-xl border border-zinc-200 bg-white p-4 shadow-2xl dark:border-zinc-700 dark:bg-zinc-900"
        style={cardStyle}
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          {current.title}
        </p>
        <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
          {current.body}
        </p>
        <div className="mt-1 flex items-center justify-between">
          <div className="flex gap-1">
            {STEPS.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 w-1.5 rounded-full ${
                  i === step ? "bg-brand-500" : "bg-zinc-300 dark:bg-zinc-600"
                }`}
              />
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={close}
              className="rounded px-2 py-1 text-xs text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              Skip
            </button>
            {step > 0 && (
              <button
                onClick={back}
                className="rounded px-2 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                Back
              </button>
            )}
            <button
              onClick={next}
              className="rounded-md bg-brand-600 px-3 py-1 text-xs font-medium text-white hover:bg-brand-700"
            >
              {step >= STEPS.length - 1 ? "Done" : "Next"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
