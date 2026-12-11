import type { QuanahActivity, QuanahResource } from "@miku/shared";

// Quanah's Settings page (v6.1.0): its labels, and a run's time typed as m:ss.

export const RATE_ROWS: readonly [QuanahActivity, string][] = [
  ["proving", "Proving Fields 1-1 / 1-2"],
  ["levelSim", "Levelling Battlesim"],
  ["fragSim", "Fragment-focused Battlesim"],
  ["advanced", "Advanced Fields 3-2 / 3-3"],
];
export const RESOURCE_LABELS: readonly [QuanahResource, string][] = [
  ["exp", "EXP"],
  ["crystals", "Crystals"],
  ["gold", "Gold tickets"],
  ["silver", "Silver tickets"],
  ["grindstones", "Grindstones"],
  ["mapae", "Mapae Fragments"],
  ["hexa", "HEXA fragments"],
];

// What a Settings box allows: its range, whole numbers only (rounded), and whether it can be empty ("not known yet").
export interface BoxRule {
  min?: number;
  max: number;
  whole?: boolean;
  empty?: boolean;
}
// What's typed in a box, read: a number, null (emptied, where that's allowed), or undefined: not allowed, so the box
// goes back to what's saved (v6.1.1).
export function readBox(text: string, { min = 0, max, whole = false, empty = false }: BoxRule, parse: (t: string) => number = Number): number | null | undefined {
  const t = text.trim().replace(/,/g, "");
  if (t === "") return empty ? null : undefined;
  const n = parse(t);
  const v = whole ? Math.round(n) : n;
  return v >= min && v <= max ? v : undefined; // (NaN is neither)
}

// "2:40" ↔ 160 seconds; a bare number is seconds; anything else isn't a time (NaN).
export function parseMinutes(t: string): number {
  const m = /^(\d+):([0-5]?\d)$/.exec(t.trim());
  if (m) return Number(m[1]) * 60 + Number(m[2]);
  return /^\d+$/.test(t.trim()) ? Number(t) : NaN;
}
export function minutesText(seconds: number): string {
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
