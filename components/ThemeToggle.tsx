"use client";

import { useState } from "react";
import { Button } from "./ui";

const KEY = "pcu-theme";

function currentIsDark(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.classList.contains("dark");
}

/** Manual light/dark toggle. Persists the choice; defaults to the system theme. */
export function ThemeToggle() {
  const [dark, setDark] = useState(currentIsDark);

  function toggle() {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem(KEY, next ? "dark" : "light");
    } catch {
      /* ignore storage errors */
    }
    setDark(next);
  }

  return (
    <Button
      variant="ghost"
      onClick={toggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Switch to light mode" : "Switch to dark mode"}
    >
      {dark ? "☀️ Light" : "🌙 Dark"}
    </Button>
  );
}
