import type { QuanahItemInput } from "@miku/shared";
import type { QuanahItemView } from "../api/types";

// The Quanah Gear tab's display logic (v6.0.0), as plain functions.

// An item at "22★ 3L": its stars at 22 (or what it can take, if less) and 3 lines that count.
export const finished = (i: QuanahItemView): boolean => i.saved.have && i.saved.stars >= Math.min(22, i.starMax) && (!i.potential || i.lines.lines >= 3);

// Each group's count in its heading: what that group's parts measure.
export function groupCount(group: string, items: QuanahItemView[]): string {
  const of = (n: number) => `${n} / ${items.length}`;
  switch (group) {
    case "libae":
      return `${of(items.filter(finished).length)} at 22★ 3L`;
    case "pitched":
    case "dawn":
    case "eternal":
    case "arcane":
      return `${of(items.filter((i) => i.saved.have).length)} obtained`;
    case "mapae": {
      const m = items[0];
      return m ? `double prime: ${m.doublePrime ? "done" : "not yet"}` : "";
    }
    case "rings":
      return `${of(items.filter((i) => (i.saved.ring ?? 0) >= 5).length)} at Lv. 5`;
    default:
      return "";
  }
}

// What's shown in the Stars column: "22 / 30", or "—" for what takes none.
export const starsText = (i: QuanahItemView): string => (i.ring || i.starMax === 0 ? "—" : `${i.saved.stars} / ${i.starMax}`);

// The flame score as "175 / 240" (rounded, as the Flames page's row), "—" for an item without flames.
export const flameText = (i: QuanahItemView): string => (i.flameScore === null || i.flameBest === null ? "—" : `${Math.round(i.flameScore)} / ${Math.round(i.flameBest)}`);

// The potential column: the rank's letter and the lines that count, as 3 dots ("L ●●○"); "—" without.
export function potentialText(i: QuanahItemView): { rank: string; dots: [boolean, boolean, boolean] } | null {
  if (i.ring || !i.potential || !i.saved.potential) return null;
  const n = i.lines.lines;
  return { rank: i.saved.potential.rank, dots: [n >= 1, n >= 2, n >= 3] };
}

// A ring's level as shown.
export const ringText = (level: number | undefined): string => (level ? `Lv. ${level}` : "Not yet");

// The editor's draft of an item: what's saved (the Mapae's level and Libae weapon's attack filled in, so
// they show in their boxes), and whether it differs from what's saved.
export function draftOf(i: QuanahItemView): QuanahItemInput {
  const d: QuanahItemInput = structuredClone(i.saved);
  if (i.levelBox && d.level === undefined) d.level = i.level;
  if (i.ring) d.ring ??= 0;
  if (i.starMax > 0) d.modes = [...i.modes];
  if (i.spares) d.copies ??= 0;
  if (i.bossBox) d.bossMax ??= 0;
  return d;
}
const norm = (d: QuanahItemInput) => JSON.stringify(Object.fromEntries(Object.entries({ ...d, flames: Object.fromEntries(Object.entries(d.flames).sort(([a], [b]) => a.localeCompare(b))) }).sort(([a], [b]) => a.localeCompare(b))));
export const isDirty = (draft: QuanahItemInput, i: QuanahItemView): boolean => norm(draft) !== norm(draftOf(i));

// What a draft sends: only the fields the item has (the server refuses a level on a hat).
export function toSave(draft: QuanahItemInput, i: QuanahItemView): QuanahItemInput {
  const out: QuanahItemInput = { have: draft.have, stars: i.ring || i.starMax === 0 ? 0 : draft.stars, flames: i.ring ? {} : draft.flames, potential: i.ring ? null : draft.potential };
  // (its ways to tap left as they are: its own picks, or its kind's usual way, not pinned)
  const modes = JSON.stringify(draft.modes) === JSON.stringify(i.modes) ? i.saved.modes : draft.modes;
  if (i.starMax > 0 && modes) out.modes = modes;
  if (i.spares) out.copies = draft.copies ?? 0;
  if (i.bossBox) out.bossMax = draft.bossMax ?? 0;
  if (i.ring) out.ring = draft.ring ?? 0;
  if (i.levelBox && draft.level !== undefined) out.level = draft.level;
  if (i.attBox && draft.att !== undefined) out.att = draft.att;
  return out;
}

// ── v6.2.0: how it's starred, its copies, and what it still takes ──
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
// A way to tap, short (the star table's buttons): "1", "2", "3", "SG", "4".
export const wayShort = (name: string): string => (name === "Safeguard" ? "SG" : name.replace("Mode ", ""));
// The copies it takes: itself when it isn't owned, and what its booms use up on average ("8.4"; a whole number plain).
export const copiesNeeded = (have: boolean, booms: number): number => (have ? 0 : 1) + booms;
export const countText = (n: number): string => (Math.abs(n - Math.round(n)) < 0.05 ? fmt(n) : n.toFixed(1));
// What's still to farm of them, "" when there are enough.
export const toFarmText = (need: number, copies: number): string => (need - copies < 0.05 ? "" : `${countText(need - copies)} more to farm`);
// The Copies column: "2 / 8.4"; an Eternal's copies are the boxes on hand ("box / 8.4"); "—" for what's never short.
export function copiesText(i: QuanahItemView, booms: number): string {
  const need = countText(copiesNeeded(i.saved.have, booms));
  return i.spares ? `${i.saved.copies ?? 0} / ${need}` : i.key.startsWith("eternal-") ? `box / ${need}` : "—";
}
// What items still take together: the hours upgrading, Crystals and Mapae Fragments (null: a tap's cost not typed).
export interface ItemNeed {
  cost: number | null;
  hours: number;
}
export function needSum(keys: string[], needs: Record<string, ItemNeed>): { hours: number; crystals: number | null; mapae: number | null } {
  const add = (a: number | null, b: number | null) => (a === null || b === null ? null : a + b);
  const out = { hours: 0, crystals: 0 as number | null, mapae: 0 as number | null };
  for (const k of keys) {
    const n = needs[k];
    if (!n) continue;
    out.hours += n.hours;
    if (k === "mapae") out.mapae = add(out.mapae, n.cost);
    else out.crystals = add(out.crystals, n.cost);
  }
  return out;
}
export const costText = (n: number | null): string => (n === null ? "—" : fmt(n));

// A draft's potential lines fitted to new options (the Mapae's level changed): each line the item can no
// longer roll becomes the nearest it can (the same kind of line, the closest numbers), or none; the
// server reads saved lines the same way.
export function fitPotential(p: QuanahItemInput["potential"], options: Partial<Record<string, { line: string }[][]>> | null): QuanahItemInput["potential"] {
  const lines = p && options?.[p.rank];
  if (!p || !lines) return p ?? null;
  const shape = (l: string) => l.replace(/\d+/g, "#");
  const nums = (l: string) => (l.match(/\d+/g) ?? []).map(Number);
  return {
    rank: p.rank,
    lines: p.lines.map((l, i) => {
      const choices = [...new Set((lines[i] ?? []).map((o) => o.line))];
      if (l === null || choices.includes(l)) return l;
      const want = nums(l);
      let best: string | null = null;
      let gap = Infinity;
      for (const c of choices) {
        if (shape(c) !== shape(l)) continue;
        const d = nums(c).reduce((sum, n, k) => sum + Math.abs(n - want[k]!), 0);
        if (d < gap) {
          best = c;
          gap = d;
        }
      }
      return best;
    }),
  };
}
