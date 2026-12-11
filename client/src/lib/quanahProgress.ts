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

// "12 h left of 14 h"; just "never" when what's left can't be reached, and no "of never".
export const leftText = (left: Hours, total: Hours): string => (left === "never" ? left : `${hoursText(left)} left${total === "never" ? "" : ` of ${hoursText(total)}`}`);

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
