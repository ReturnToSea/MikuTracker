import { type Condition, type ErdaFigures, type ErdaStone, SHINE_ACTIVATION, type ShineFigure } from "../gameFigures/erdaLink";

// Erda Link (v6.3.0, Erel Light's 6th job tree): each stone's costs, what it needs unlocked first, the cheapest path to a
// stone, what lowering one takes with it, and the totals. Pure: the figures come in (gameFigures/erdaLink.ts), levels go
// in and out. A SHINE Stone's costs are on average (it can fail, and drop a level from 11: its chances are the game's).

export type Kind = "origin" | "skill" | "half" | "ultimate" | "rush" | "rushEnd" | "boost" | "shine";
export interface ErdaNode {
  index: number;
  kind: Kind;
  name: string;
  min: number; // Origin: 1 (the 6th job gives it)
  max: number;
  x: number | null;
  y: number | null;
  and: number[];
  or: number[];
  stone: ErdaStone | null;
  shine: ShineFigure | null; // a SHINE Stone's (null for one not in the game yet: 5 and 6)
  playable: boolean; // false: a SHINE Stone not in the game yet (drawn, never leveled)
}
export interface Tree {
  figures: ErdaFigures;
  nodes: ErdaNode[];
  by: Map<number, ErdaNode>;
}
export type Levels = Record<number, number>;
export interface Spend {
  erda: number; // Sol Erda
  frags: number; // Sol Erda Fragments
  meso: number; // SHINE Stones' only
}
export const zero = (): Spend => ({ erda: 0, frags: 0, meso: 0 });
export const add = (a: Spend, b: Spend): Spend => ({ erda: a.erda + b.erda, frags: a.frags + b.frags, meso: a.meso + b.meso });

const kindOf = (s: ErdaStone): Kind => (s.category === "rush" ? (s.cost === "rushEnd" ? "rushEnd" : "rush") : s.category === "skill" && s.cost === "half" ? "half" : s.category);
export function erdaTree(figures: ErdaFigures): Tree {
  const stones = new Map(figures.stones.map((s) => [s.id, s]));
  const shines = figures.shine;
  const nodes = figures.nodes.map((n): ErdaNode => {
    if (n.sector === "SHINE") {
      const shine = shines.find((s) => s.id === n.stone) ?? null;
      return { index: n.index, kind: "shine", name: `SHINE Stone ${n.stone - 999}`, min: 0, max: shine?.max ?? 20, x: null, y: null, and: [], or: [], stone: null, shine, playable: shine !== null };
    }
    const s = stones.get(n.stone)!;
    return { index: n.index, kind: kindOf(s), name: s.name, min: s.cost === "origin" ? 1 : 0, max: s.max, x: n.x, y: n.y, and: n.and, or: n.or, stone: s, shine: null, playable: true };
  });
  return { figures, nodes: meetings(nodes), by: new Map(nodes.map((n) => [n.index, n])) };
}
// Every stone needs all the stones linked to it on the core's side (the owner, in game: Damage Percentile (3) needs All
// Stats (2) and (3); Boss Damage (2) needs Ignore Defense (6) and Critical Damage (4)), though the datamine lists most
// links as "one of": they run both ways, out and back, so "all of every link" would have each stone waiting for the
// next. The core's side, worked out by growing the whole tree from the core in steps: a link joining in an earlier step.
// Two stones joining in the same step that link each other (two paths the same length, meeting between them): the one
// the branch carries on from (Boss Damage (3) hangs off Boss Damage (2); Critical Damage (4) is a dead end) needs both.
// Changes Abnormal Status Damage Boost (2), Damage Percentile (3), Boss Damage (2) and Normal Enemy Damage (4).
export function meetings(nodes: ErdaNode[]): ErdaNode[] {
  const step = new Map<number, number>();
  for (let round = 0, grew = true; grew; round++) {
    const joining = nodes.filter((n) => !step.has(n.index) && n.and.every((i) => step.has(i)) && (n.or.length === 0 || n.or.some((i) => step.has(i))));
    for (const n of joining) step.set(n.index, round);
    grew = joining.length > 0;
  }
  const at = (i: number) => step.get(i)!;
  // (a stone something further out hangs off)
  const carriesOn = (i: number) => nodes.some((x) => at(x.index) > at(i) && (x.or.includes(i) || x.and.includes(i)));
  for (const n of nodes) {
    const needs = n.or.filter((i) => at(i) < at(n.index) || (at(i) === at(n.index) && carriesOn(n.index) && !carriesOn(i)));
    if (needs.length > 1) Object.assign(n, { and: [...n.and, ...needs], or: [] });
  }
  return nodes;
}

// ── costs ──
// A SHINE Stone's marginal cost to each level on average: to reach level L from L − 1, an attempt costs c and succeeds
// with chance p, else stays (fail) or drops to L − 2 (drop chance d, from level 11), from where L − 1 has to be reached
// again: E(L) = c + (1 − p − d) E(L) + d (E(L − 1) + E(L)), so E(L) = (c + d E(L − 1)) / p. Level 1 is its activation.
const shineKept = new WeakMap<ShineFigure, Spend[]>();
export function shineMarginal(t: Tree, shine: ShineFigure): Spend[] {
  const kept = shineKept.get(shine);
  if (kept) return kept;
  const out: Spend[] = [zero(), { erda: SHINE_ACTIVATION.solErda, frags: SHINE_ACTIVATION.fragments, meso: 0 }]; // (index: the level reached; 0 unused)
  for (let level = 2; level <= shine.max; level++) {
    const c = t.figures.costs.enforcement.SHINE?.[String(level - 1)]?.default ?? { fragments: 0 };
    const [p, , d] = shine.chances[level - 1]!.map((x) => x / 100) as [number, number, number];
    const prev = out[level - 1]!;
    out.push({ erda: 0, frags: (c.fragments + d * (level > 2 ? prev.frags : 0)) / p, meso: ((c.meso ?? 0) + d * (level > 2 ? prev.meso : 0)) / p });
  }
  shineKept.set(shine, out);
  return out;
}
// One level's cost: its activation (level 1) or that level's, by the stone's category and cost table.
export function levelCost(t: Tree, n: ErdaNode, level: number): Spend {
  if (n.kind === "shine") return n.shine ? shineMarginal(t, n.shine)[level]! : zero();
  const s = n.stone!;
  if (level <= n.min) return zero();
  const c = level === 1 ? t.figures.costs.activation[s.category]?.[s.cost] : t.figures.costs.enforcement[s.category]?.[String(level - 1)]?.[s.cost];
  return { erda: c?.solErda ?? 0, frags: c?.fragments ?? 0, meso: c?.meso ?? 0 };
}
export function between(t: Tree, n: ErdaNode, from: number, to: number): Spend {
  let out = zero();
  for (let level = Math.max(from, n.min) + 1; level <= to; level++) out = add(out, levelCost(t, n, level));
  return out;
}
// One simulated try of a SHINE Stone from a level to another: each attempt's cost, success, stay or drop drawn, up to
// `DRAWN`; past it the average (17 and up take thousands of attempts each: drawing them for 600 players was seconds of a
// Progress load, the review).
export const DRAWN = 16;
export function shineDraw(t: Tree, shine: ShineFigure, from: number, to: number, rnd: () => number): Spend {
  let out = zero();
  let level = from;
  if (to > DRAWN) {
    out = shineMarginal(t, shine).slice(Math.max(from, DRAWN) + 1, to + 1).reduce(add, zero());
    to = DRAWN;
  }
  for (let guard = 0; level < to; guard++) {
    if (level === 0) {
      out = add(out, { erda: SHINE_ACTIVATION.solErda, frags: SHINE_ACTIVATION.fragments, meso: 0 });
      level = 1;
      continue;
    }
    const target = level + 1;
    if (guard > 20_000) return add(out, shineMarginal(t, shine).slice(target, to + 1).reduce(add, zero()));
    const c = t.figures.costs.enforcement.SHINE?.[String(level)]?.default ?? { fragments: 0 };
    out = add(out, { erda: 0, frags: c.fragments, meso: c.meso ?? 0 });
    const [p, , d] = shine.chances[target - 1]!.map((x) => x / 100) as [number, number, number];
    const r = rnd();
    if (r < p) level = target;
    else if (r < p + d && level > 1) level -= 1;
  }
  return out;
}

// ── unlocking ──
const countOf = (t: Tree, L: Levels, category: string) => t.nodes.filter((o) => o.stone?.category === category && (L[o.index] ?? 0) > 0).length;
function meets(t: Tree, n: ErdaNode, c: Condition, L: Levels, charLevel: number): boolean {
  if (c.type === "level") return charLevel >= Number(c.level);
  if (c.type === "stonelevel") return t.nodes.some((o) => o.kind === "shine" && o !== n && (L[o.index] ?? 0) >= (c.lv ?? 0));
  return countOf(t, L, c.stoneType ?? "") >= (c.count ?? 0);
}
// Whether a stone's own requirements are met by the stones counted as there (`on`): all of its `and`, one of its `or`
// (none: from the core); a SHINE Stone its conditions; the Ultimates have none here (the owner: the game's light system,
// not modelled).
function needsMet(t: Tree, n: ErdaNode, on: Levels, charLevel: number): boolean {
  if (!n.playable) return false;
  if (n.kind === "shine") return n.shine!.conditions.every((c) => meets(t, n, c, on, charLevel));
  return n.and.every((i) => (on[i] ?? 0) > 0) && (n.or.length === 0 || n.or.some((i) => (on[i] ?? 0) > 0));
}
// The leveled stones that link back to the core: grown out from it, a stone joining once its requirements are met by
// those already in. Two leveled stones that only need each other (a ring cut off from the core) never join (the owner
// found such a ring staying lit: v6.3.0's review).
export function connected(t: Tree, L: Levels, charLevel: number): Levels {
  const on: Levels = {};
  for (let grew = true; grew; ) {
    grew = false;
    for (const n of t.nodes) {
      if ((L[n.index] ?? 0) > 0 && on[n.index] === undefined && needsMet(t, n, on, charLevel)) {
        on[n.index] = L[n.index]!;
        grew = true;
      }
    }
  }
  return on;
}
// Whether a stone can be leveled with these levels: its requirements met by stones that link back to the core (`on`: those
// stones, worked out once for many stones).
export const unlocked = (t: Tree, n: ErdaNode, L: Levels, charLevel: number, on: Levels = connected(t, L, charLevel)): boolean => needsMet(t, n, on, charLevel);
// Brings a stone to level 1 with everything it needs on the way, each "one of" the way with the fewest fragments (then
// Sol Erda, then the tree's order): the levels then and what that costs. Null when it can't be (a level condition not met,
// a SHINE Stone not in the game).
export function reach(t: Tree, n: ErdaNode, L: Levels, charLevel: number, seen: ReadonlySet<number> = new Set()): { levels: Levels; cost: Spend } | null {
  if ((L[n.index] ?? 0) > 0) return { levels: L, cost: zero() };
  if (!n.playable || seen.has(n.index)) return null;
  const path = new Set(seen).add(n.index);
  let M: Levels = { ...L };
  let cost = zero();
  const take = (r: { levels: Levels; cost: Spend } | null) => {
    if (!r) return false;
    M = r.levels;
    cost = add(cost, r.cost);
    return true;
  };
  const cheapest = (options: ErdaNode[]) =>
    options
      .map((o) => ({ o, r: reach(t, o, M, charLevel, path) }))
      .filter((x): x is { o: ErdaNode; r: { levels: Levels; cost: Spend } } => x.r !== null)
      .sort((a, b) => a.r.cost.frags - b.r.cost.frags || a.r.cost.erda - b.r.cost.erda || a.o.index - b.o.index)[0]?.r ?? null;
  if (n.kind === "shine") {
    for (const c of n.shine!.conditions) {
      if (meets(t, n, c, M, charLevel)) continue;
      if (c.type === "level") return null;
      if (c.type === "stonelevel") {
        // another SHINE Stone to that level: the highest already (then the first) that can be reached, with what it needs
        const others = t.nodes.filter((x) => x.kind === "shine" && x !== n && x.playable && !path.has(x.index)).sort((a, b) => (M[b.index] ?? 0) - (M[a.index] ?? 0) || a.index - b.index);
        const o = others.find((x) => reach(t, x, M, charLevel, path) !== null);
        if (!o || !take(reach(t, o, M, charLevel, path))) return null;
        cost = add(cost, between(t, o, M[o.index]!, c.lv ?? 0));
        M = { ...M, [o.index]: Math.max(M[o.index]!, c.lv ?? 0) };
        continue;
      }
      while (!meets(t, n, c, M, charLevel)) if (!take(cheapest(t.nodes.filter((o) => o.stone?.category === c.stoneType && (M[o.index] ?? 0) === 0)))) return null;
    }
  } else {
    for (const i of n.and) if (!take(reach(t, t.by.get(i)!, M, charLevel, path))) return null;
    if (n.or.length > 0 && !n.or.some((i) => (M[i] ?? 0) > 0) && !take(cheapest(n.or.map((i) => t.by.get(i)!)))) return null;
  }
  M[n.index] = Math.max(1, n.min);
  return { levels: M, cost: add(cost, levelCost(t, n, 1)) };
}
// The stones leveled past their minimum that don't link back to the core with these levels (they need something lowered).
export function broken(t: Tree, L: Levels, charLevel: number): ErdaNode[] {
  const on = connected(t, L, charLevel);
  return t.nodes.filter((n) => (L[n.index] ?? 0) > n.min && on[n.index] === undefined);
}
// A stone set to a level: raising it from nothing brings in its path; lowering one others need lowers those too (to their
// minimum, and what needs them in turn). The levels then, and the stones that went down with it (to ask about first).
// Null when it can't be raised (see `reach`).
export function setLevel(t: Tree, L: Levels, n: ErdaNode, level: number, charLevel: number): { levels: Levels; lowered: ErdaNode[] } | null {
  const v = Math.max(n.min, Math.min(n.max, Math.round(level)));
  let M: Levels = { ...L };
  if (v > 0 && (M[n.index] ?? 0) === 0) {
    const r = reach(t, n, M, charLevel);
    if (!r) return null;
    M = r.levels;
  }
  M[n.index] = v;
  return cascade(t, M, charLevel);
}
// Every stone that no longer links back to the core lowered to its minimum (and what needed those, in turn): the levels then,
// and the stones lowered.
export function cascade(t: Tree, L: Levels, charLevel: number): { levels: Levels; lowered: ErdaNode[] } {
  const M: Levels = { ...L };
  const lowered: ErdaNode[] = [];
  for (let gone = broken(t, M, charLevel); gone.length > 0; gone = broken(t, M, charLevel)) {
    for (const g of gone) {
      M[g.index] = g.min;
      lowered.push(g);
    }
  }
  return { levels: M, lowered };
}

// ── levels to start, and the totals ──
// Every stone at its minimum now; wanted: everything (SHINE Stones to `shineWant`), or as now.
export const startLevels = (t: Tree): Levels => Object.fromEntries(t.nodes.map((n) => [n.index, n.min]));
export const wantEverything = (t: Tree, now: Levels, shineWant: number): Levels => Object.fromEntries(t.nodes.map((n) => [n.index, n.playable ? Math.max(now[n.index] ?? n.min, n.kind === "shine" ? shineWant : n.max) : 0]));
// What's spent (from each stone's minimum to now) and what's left (now to wanted).
export function totals(t: Tree, now: Levels, want: Levels): { spent: Spend; left: Spend } {
  let spent = zero();
  let left = zero();
  for (const n of t.nodes) {
    if (!n.playable) continue;
    const a = now[n.index] ?? n.min;
    spent = add(spent, between(t, n, n.min, a));
    left = add(left, between(t, n, a, Math.max(a, want[n.index] ?? a)));
  }
  return { spent, left };
}
