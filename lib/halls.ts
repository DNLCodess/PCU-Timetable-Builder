import type { Hall } from "./types";

/**
 * Master list of examination venues, derived from the reference PDF.
 * `capacity` values are placeholders (editable in the app) — they are reserved
 * for the parked hall-overflow clash check and are not yet used for anything.
 */
export const DEFAULT_HALLS: readonly Hall[] = [
  { id: "fpas-101", name: "FPAS 101 LH", capacity: 100 },
  { id: "fsms-101", name: "FSMS 101 LH", capacity: 100 },
  { id: "fpas-001", name: "FPAS 001 LH", capacity: 100 },
  { id: "fsms-001", name: "FSMS 001 LH", capacity: 100 },
  { id: "fpas-bch", name: "FPAS BCH LH", capacity: 100 },
  { id: "fpas-mcb", name: "FPAS MCB LH", capacity: 100 },
] as const;

export function defaultHalls(): Hall[] {
  return DEFAULT_HALLS.map((h) => ({ ...h }));
}

export function hallName(halls: Hall[], id: string): string {
  return halls.find((h) => h.id === id)?.name ?? id;
}
