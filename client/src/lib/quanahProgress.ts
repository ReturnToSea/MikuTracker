import type { Hours } from "../api/types";

// The Quanah Progress page's display logic (v6.1.0), as plain functions. Hours that aren't a number: null, something
// not typed in Settings yet ("—"); "never", nothing typed there can give what's needed (v6.1.1).

// Hours as shown: "—" when something isn't typed yet (a rate or run time), "0 h", one decimal under 10, whole after.
export function hoursText(h: Hours | undefined): string {
  if (h === "never") return h;
  if (h === null || h === undefined) return "—";
  if (h <= 0.05) return "0 h";
  return h < 9.95 ? `${h.toFixed(1)} h` : `${Math.round(h).toLocaleString("en-US")} h`;
}

// What's left of a section: "12 h left", "never".
export const leftText = (left: Hours): string => (left === "never" ? left : `${hoursText(left)} left`);

// How much of a stretch is done, by hours (0–1): 1 when there's nothing to do; null when it isn't known (or the
// whole from the start can't be reached: no share of that); "never" when what's left can't be.
export function doneShare(left: Hours, total: Hours): Hours {
  if (left === "never") return left;
  if (left === null || total === null) return null;
  if (left <= 0) return 1;
  if (total === "never") return null;
  if (total <= 0) return 1;
  return Math.max(0, Math.min(1, 1 - left / total));
}

// A share to draw (a bar, "is it done"): nothing done while it isn't known or can't be reached.
export const drawn = (share: Hours): number => (typeof share === "number" ? share : 0);

export const pctText = (share: Hours): string => (share === "never" ? share : share === null ? "—" : `${Math.round(share * 100)}%`);

// The overall bar's stretches: each section's share of all the hours (from the start), so a tick marks where each
// ends, and its done part; equal stretches while any section's hours aren't known (or there are none).
export interface Stretch {
  from: number; // % along the bar
  width: number;
  done: number; // 0–1 of its own stretch
}
export function stretches(sections: { left: Hours; total: Hours }[]): Stretch[] {
  const totals = sections.map((s) => s.total);
  const sum = totals.reduce<number>((a, t) => a + drawn(t), 0);
  const even = totals.some((t) => typeof t !== "number") || sum <= 0;
  let at = 0;
  return sections.map((s) => {
    const width = even ? 100 / sections.length : (drawn(s.total) / sum) * 100;
    const out = { from: at, width, done: drawn(doneShare(s.left, s.total)) };
    at += width;
    return out;
  });
}

// ── v6.2.0: upgrading's times, the Mapae's percentiles, the time left in the event ──
// A short time: minutes under an hour ("12 min"), else as hoursText.
export const timeText = (h: Hours): string => (typeof h === "number" && h > 0 && h < 0.995 ? `${Math.max(1, Math.round(h * 60))} min` : hoursText(h));

// What a target is called: "average", "75th percentile", "91st percentile", "99.5th percentile".
export function percentileText(at: number | "average"): string {
  if (at === "average") return at;
  const last = Number.isInteger(at) ? at % 10 : 0;
  const teen = Math.floor(at / 10) % 10 === 1;
  return `${at}${!teen && last === 1 ? "st" : !teen && last === 2 ? "nd" : !teen && last === 3 ? "rd" : "th"} percentile`;
}

const DAY = 86_400_000;
// The days left until the event ends (a part of a day counts as one; 0: it's over).
export const daysLeft = (ends: string, now: Date): number => Math.max(0, Math.ceil((Date.parse(ends) - now.getTime()) / DAY));
// The hours a day it takes to be done by then, "—" when it isn't known or the event is over.
export function paceText(left: Hours, ends: string, now: Date): string {
  if (left === "never") return left;
  const ms = Date.parse(ends) - now.getTime();
  return left === null || ms <= 0 ? "—" : `${(left / (ms / DAY)).toFixed(1)} h a day`;
}
// The day it's done playing so many hours a day, and whether that's after the event; null: not known, or no hours typed.
export function finish(left: Hours, hoursADay: number, ends: string, now: Date): { text: string; late: boolean } | null {
  if (typeof left !== "number" || (hoursADay <= 0 && left > 0)) return null;
  const at = new Date(now.getTime() + (left > 0 ? (left / hoursADay) * DAY : 0));
  if (Number.isNaN(at.getTime())) return null; // (too far off to be a date)
  const end = new Date(ends);
  const far = at.getFullYear() > end.getFullYear();
  return { text: at.toLocaleDateString("en-US", { month: "short", day: "numeric", ...(far ? { year: "numeric" } : {}) }), late: at > end };
}

// What a stage's boss runs still to do drop of a line's need (v6.2.2): "from bosses ~12,500" ("" when none).
export const bossText = (n: number | undefined): string => (n && n >= 0.5 ? `from bosses ~${Math.round(n).toLocaleString("en-US")}` : "");
