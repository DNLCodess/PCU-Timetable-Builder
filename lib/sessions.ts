import type { SessionId } from "./types";

/** Current schema version — bump when the persisted shape changes. */
export const SCHEMA_VERSION = 1;

export interface SessionDef {
  id: SessionId;
  /** Column heading, e.g. "MORNING". */
  label: string;
  /** Time range exactly as printed in the reference PDF. */
  time: string;
}

/** The three fixed daily sessions, in display order. */
export const SESSIONS: readonly SessionDef[] = [
  { id: "morning", label: "MORNING", time: "8:30a.m – 11:30a.m" },
  { id: "afternoon", label: "AFTERNOON", time: "12:00noon – 3:00p.m" },
  { id: "evening", label: "EVENING", time: "3:30 p.m. – 6:30p.m" },
] as const;

export const SESSION_IDS: readonly SessionId[] = SESSIONS.map((s) => s.id);

export function getSession(id: SessionId): SessionDef {
  const found = SESSIONS.find((s) => s.id === id);
  if (!found) throw new Error(`Unknown session id: ${id}`);
  return found;
}

/**
 * The standing Wednesday Community Service block. It occupies the AFTERNOON
 * column (12:00noon–1:00pm) and interrupts that session.
 */
export const COMMUNITY_SERVICE = {
  session: "afternoon" as SessionId,
  label: "COMMUNITY SERVICE",
  time: "12:00 noon – 1:00pm",
} as const;
