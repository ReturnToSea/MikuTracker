// The Quanah Progress page's display logic (v6.1.0), as plain functions.

// Hours as shown: "—" when something isn't typed yet (a rate or run time), "0 h", one decimal under 10, whole after.
export function hoursText(h: number | null | undefined): string {
  if (h === null || h === undefined) return "—";
  if (h <= 0.05) return "0 h";
  return h < 9.95 ? `${h.toFixed(1)} h` : `${Math.round(h).toLocaleString("en-US")} h`;
}

// How much of a stretch is done, by hours (0–1): 1 when there's nothing to do; null when it isn't known.
export function doneShare(left: number | null, total: number | null): number | null {
  if (left === null || total === null) return null;
  if (total <= 0) return 1;
  return Math.max(0, Math.min(1, 1 - left / total));
}

export const pctText = (share: number | null): string => (share === null ? "—" : `${Math.round(share * 100)}%`);

// The overall bar's stretches: each section's share of all the hours (from the start), so a tick marks where each
// ends, and its done part; equal stretches while any section's hours aren't known (or there are none).
export interface Stretch {
  from: number; // % along the bar
  width: number;
  done: number; // 0–1 of its own stretch
}
export function stretches(sections: { left: number | null; total: number | null }[]): Stretch[] {
  const totals = sections.map((s) => s.total);
  const sum = totals.reduce<number>((a, t) => a + (t ?? 0), 0);
  const even = totals.some((t) => t === null) || sum <= 0;
  let at = 0;
  return sections.map((s) => {
    const width = even ? 100 / sections.length : ((s.total ?? 0) / sum) * 100;
    const out = { from: at, width, done: doneShare(s.left, s.total) ?? 0 };
    at += width;
    return out;
  });
}
