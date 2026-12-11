import type { QuanahActivity, QuanahFlameGoal, QuanahResource } from "@miku/shared";

// Quanah's Settings page (v6.1.0): its labels, and a run's time typed as m:ss.

export const RATE_ROWS: readonly [QuanahActivity, string][] = [
  ["proving", "Proving Fields 1-1 / 1-2"],
  ["levelSim", "Levelling Battlesim"],
  ["fragSim", "Fragment-focused Battlesim"],
  ["a32", "3-2 (solo)"],
  ["a33", "3-3 (party)"],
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

export const FLAME_GOALS: readonly [QuanahFlameGoal, string][] = [
  ["libae", "Stage 2: Libae"],
  ["libaeWeapon", "Stage 2: Libae's weapon"],
  ["stage3", "Stage 3: Pitched, Dawn"],
  ["stage4", "Stage 4: Pitched, Eternals"],
  ["arcaneWeapon", "Stage 4: Arcane weapon"],
  ["arcaneArmor", "Stage 4: Arcane armor"],
];
// A flame goal's scores by item level: "Lv. 160: 171 · Lv. 200: 187" (just the score when there's one level).
export const scoresText = (scores: readonly { level: number; score: number }[]): string =>
  scores.length === 1 ? String(Math.round(scores[0]!.score)) : scores.map((s) => `Lv. ${s.level}: ${Math.round(s.score)}`).join(" · ");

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

// EXP typed short or in full (v6.2.0: "2T", "500B", "2,000,000,000,000"), and shown short when that's exact.
const EXP_UNITS = [["T", 1e12], ["B", 1e9], ["M", 1e6], ["K", 1e3]] as const;
export function parseExp(t: string): number {
  const m = /^(\d+\.?\d*|\.\d+)\s*([KMBT])?$/i.exec(t.trim());
  return m ? Math.round(Number(m[1]) * (EXP_UNITS.find(([u]) => u === m[2]?.toUpperCase())?.[1] ?? 1)) : NaN;
}
export function expText(n: number): string {
  const [unit, size] = EXP_UNITS.find(([, s]) => n >= s) ?? ["", 1];
  const short = String(n / size);
  return unit && short.length <= 6 ? `${short}${unit}` : n.toLocaleString("en-US");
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
