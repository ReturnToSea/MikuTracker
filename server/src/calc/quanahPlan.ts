import { QUANAH_BOSSES, QUANAH_LINES, QUANAH_ORBS, type QuanahBoss, type QuanahProgressInput, type QuanahResource, type QuanahSettingsInput } from "@miku/shared";
import { EXP_TO_NEXT } from "../gameFigures/expTable";
import { BOX_ITEMS, pitchedKey, QUANAH_BOSS_FIGURES } from "../gameFigures/quanah";
import { type Draw, drawWith, type GearStage, isEasyEternal, isHardEternal, MEAN, nextTarget, type PlanItem, type StarRun, type Target, UPGRADE_KINDS, type Upgrade, type UpgradeKind, type UpgradeLine, upgradeLines, upgradesOf } from "./quanahGoals";
import { percentile, random } from "./starForce";

// The Quanah Progress page's plan (v6.1.0; the stages' gear goals, spares, upgrading and what's carried over: v6.2.0,
// PLAN.md). Pure: the character's level, its items, its HEXA fragments, what's on hand and the Settings come in; each
// stage's needs, which bosses to run and the hours come out. Four stages, one after another, each its activities added:
//   1. 18/18: its typed hours in Proving Fields.
//   2. Lv. 281: levelling Battlesim, for its longest need (the level, the gear's Crystals, Sol Janus).
//   3. 3-2 / 3-3: farming for its longest need (it gives everything at once), the bosses its tickets pay for.
//   4. post-endgame: farming, Normal Malefic Star for the Mapae, fragment-focused Battlesim for the rest of the HEXA.
// and in each from 2 on the time spent upgrading. Only what's on hand counts (v6.2.2, the owner): what the stages before
// don't use of it goes on to the next, and nothing farmed in an earlier stage is counted ahead (until it's typed as on
// hand); within a stage everything farmed at once counts, and what its own boss runs drop. The average is worked out from each random step's mean; the 90% is the time 9 in 10
// players would be done by, from simulated players who each draw every step. Hours: null when a Setting they need isn't
// typed yet, endless (Infinity) when what's typed there can never give what's needed (a rate of 0: v6.1.1).

export type Activity = "Farming" | "Bossing" | "Battlesim" | "Upgrading";
export interface PlanInput {
  level: number;
  items: Record<string, PlanItem>; // the ones the Gear tab shows, by key
  // levels now; fragments of the levels left to 20 of each, and of the rest of what's wanted; owned (they go to Sol Janus,
  // then Sol Hecate, then the rest: v6.2.2); known: the class has HEXA figures (not a SHINE class)
  // restDraw (v6.3.0, Erda Link): a simulated player's rest, its SHINE Stones drawn (they can fail); none: always restFrags
  hexa: { janus: number; hecate: number; janusFrags: number; hecateFrags: number; restFrags: number; owned: number; known: boolean; restDraw?: (rnd: () => number) => number };
  progress: QuanahProgressInput;
  settings: QuanahSettingsInput;
}

export interface PlanRow<H = number | null> {
  name: string;
  have: string; // "37 / 212" (on hand / everything needed up to the end of the stage), "1 Gold · 3 / 7 Pitched · ~240 runs"
  done?: true; // what's needed up to the end of the stage is all done (v6.2.2: ✓)
  bosses?: number; // what the stage's boss runs still to do drop of it (v6.2.2: "from bosses ~12,500")
  hours: H; // null: a rate or run time not typed yet
  along?: true; // no hours of its own: it comes along with the stage
  from?: "gear" | "hexa"; // where its count lives (the page links there)
  typed?: "skills" | "jewels" | "orbs" | "mapaeUsed"; // typed on the Progress page itself, before `have`
  target?: Target["at"]; // the percentile its hours are to
  items?: UpgradeLine[]; // an upgrading line, item by item
}
export interface PlanBlock<H = number | null> {
  activity: Activity;
  where: string;
  hours: H;
  p90: H;
  rows: PlanRow<H>[];
}
export interface PlanSection<H = number | null> {
  key: string;
  title: string;
  left: H; // hours left on average (null: something not typed yet)
  p90: H;
  blocks: PlanBlock<H>[];
}
// What's still to spend on an item and the time upgrading it, every stage together (the Gear tab).
export interface ItemNeed {
  cost: number | null; // Crystals (the Mapae: Mapae Fragments; null: a tap's cost not typed)
  hours: number;
  booms: number; // on average, each using up a copy
}

// EXP from the start of a level to the start of another (the EXP table).
export function expBetween(from: number, to: number): number {
  let e = 0;
  for (let l = from; l < to; l++) e += EXP_TO_NEXT[l - 1] ?? 0;
  return e;
}
// The same from a level and the % into it.
export const expLeft = (level: number, pct: number, to: number): number => (level >= to ? 0 : expBetween(level, to) - (EXP_TO_NEXT[level - 1]! * pct) / 100);

// ── hours ──
const hoursOf = (seconds: number | null) => (seconds === null ? null : seconds / 3600);
// (a rate of 0: endless)
const div = (need: number, rate: number | null): number | null => (need <= 0 ? 0 : rate === null ? null : need / rate);
// Together: endless when any is (whatever the others turn out to be), else unknown when any isn't known.
const known = (xs: (number | null)[], f: (xs: number[]) => number): number | null => (xs.includes(Infinity) ? Infinity : xs.includes(null) ? null : f(xs as number[]));
const maxOf = (xs: (number | null)[]) => known(xs, (n) => Math.max(0, ...n));
export const sumOf = (xs: (number | null)[]) => known(xs, (n) => n.reduce((a, b) => a + b, 0));
// The farming that's sure to be done (what isn't known, or never ends, left out: the stage says so itself).
const sure = (xs: (number | null)[]) => Math.max(0, ...xs.filter((h): h is number => h !== null && h !== Infinity));

// ── the Pitched items (the owner): Normal Malefic Star's box gives one of 7 at random (~100 runs a box, 1 Gold a
// run); each of the 7 also from its own boss (~200 runs, 2 Silver a run). Worked out exactly over every set of items
// still missing (2⁷), one of two ways:
//   - Normal Malefic Star first (v6.2.2, the owner), while the Mapae's double prime isn't done: every Star run gives
//     Mapae Fragments it needs anyway, so Star runs are never wasted, and an own-boss run is only for its item, which a box
//     may give anyway. An item goes to its own boss only when that boss is faster than Star for that one item (its runs
//     per drop × its time against ~7 boxes of Star runs: run time only) and the Silver on hand covers the average runs of
//     every remaining item whose boss is (`silver`: only what's on hand, as everything in v6.2.2: none farmed is counted).
//   - Once it's done, Star runs feed nothing: for each set the faster way to the next item, each step's cost its runs'
//     time plus the farming its tickets take. ──
export interface BoxPlan {
  items: string[]; // the items still missing, in BOX_ITEMS order
  act: Int8Array; // for each set of them (a bit each): -1 Normal Star, else the one to farm from its own boss
  starRuns: number; // Normal Star runs on average
  ownRuns: number[]; // each item's own boss's runs on average
  now: number[]; // the items whose own boss is the better way already (places in `items`)
}
export interface BoxWay {
  starFirst: boolean; // the Mapae's double prime isn't done
  silver: number; // Star first: the Silver on hand for own bosses (less what the stage's other Silver runs take)
}
const BOSS_OF = new Map(BOX_ITEMS);
export function boxPlan(missing: readonly string[], s: QuanahSettingsInput, field: QuanahProgressInput["field"], way: BoxWay = { starFirst: false, silver: 0 }): BoxPlan {
  const star = s.bosses.normalStar;
  const { gold, silver } = s.rates[field];
  // a run's cost in hours: its time and the farming its tickets take (what isn't typed counts as nothing, so the
  // choice still follows what is; a ticket that never drops makes that way endless)
  const runCost = (b: QuanahBoss, ticketRate: number | null) => (hoursOf(s.bosses[b].seconds) ?? 0) + (ticketRate === null ? 0 : div(s.bosses[b].tickets, ticketRate)!);
  const starCost = runCost("normalStar", gold);
  const items = BOX_ITEMS.map(([k]) => k).filter((k) => missing.includes(k));
  const n = items.length;
  // E[mask]: the expected cost to get every item in mask; act[mask]: -1 Normal Star, else the item to farm
  const E = new Float64Array(1 << n);
  const act = new Int8Array(1 << n);
  // Star first: the items whose own boss is faster than Star for that one item, and the Silver a set of them takes
  // (a run time not typed never wins: an own boss whose time isn't typed stays on Star; Star's not typed, a typed own boss is
  // the way whose hours can be known)
  const starOne = star.seconds === null ? null : BOX_ITEMS.length * star.runsPerDrop * hoursOf(star.seconds)!;
  const own = items.map((k) => BOSS_OF.get(k)!).map((b) => s.bosses[b].seconds !== null && (starOne === null || s.bosses[b].runsPerDrop * hoursOf(s.bosses[b].seconds)! < starOne - 1e-9));
  const silverOf = (mask: number) => items.reduce((a, k, i) => (mask & (1 << i) && own[i] ? a + s.bosses[BOSS_OF.get(k)!].runsPerDrop * s.bosses[BOSS_OF.get(k)!].tickets : a), 0);
  const firstOwn = (mask: number) => items.findIndex((_, i) => mask & (1 << i) && own[i]);
  const runsStar = new Float64Array(1 << n);
  const runsOwn: number[][] = [Array<number>(n).fill(0)];
  for (let mask = 1; mask < 1 << n; mask++) {
    const k = [...Array(n).keys()].filter((i) => mask & (1 << i));
    // Normal Star: boxes until a missing one (7 / k on average, each ~runsPerDrop runs), then any of them alike
    const boxes = BOX_ITEMS.length / k.length;
    let best = boxes * star.runsPerDrop * starCost + k.reduce((a, i) => a + E[mask & ~(1 << i)]!, 0) / k.length;
    let pick = -1;
    if (way.starFirst) pick = firstOwn(mask) >= 0 && silverOf(mask) <= way.silver + 1e-9 ? firstOwn(mask) : -1;
    else for (const i of k) {
      const b = BOSS_OF.get(items[i]!)!;
      const c = s.bosses[b].runsPerDrop * runCost(b, silver) + E[mask & ~(1 << i)]!;
      if (c < best - 1e-9) {
        best = c;
        pick = i;
      }
    }
    E[mask] = best;
    act[mask] = pick;
    if (pick < 0) {
      runsStar[mask] = boxes * star.runsPerDrop + k.reduce((a, i) => a + runsStar[mask & ~(1 << i)]!, 0) / k.length;
      runsOwn.push(items.map((_, j) => k.reduce((a, i) => a + runsOwn[mask & ~(1 << i)]![j]!, 0) / k.length));
    } else {
      const rest = mask & ~(1 << pick);
      runsStar[mask] = runsStar[rest]!;
      runsOwn.push(runsOwn[rest]!.map((r, j) => (j === pick ? r + s.bosses[BOSS_OF.get(items[j]!)!].runsPerDrop : r)));
    }
  }
  // the own bosses that are the better way now: followed while the plan picks one (no Normal Star in between)
  const all = (1 << n) - 1;
  const now: number[] = [];
  let mask = all;
  while (mask && act[mask]! >= 0) {
    now.push(act[mask]!);
    mask &= ~(1 << act[mask]!);
  }
  return { items, act, starRuns: runsStar[all]!, ownRuns: runsOwn[all]!, now };
}
// One simulated player following the plan (worked out once: every later set of missing items is one of its sets): the
// runs it took (Normal Star, each item's own boss).
function boxDraw(plan: BoxPlan, s: QuanahSettingsInput, rnd: () => number): Pick<BoxPlan, "starRuns" | "ownRuns"> {
  const d = drawWith(rnd);
  let mask = (1 << plan.items.length) - 1;
  let starRuns = 0;
  const ownRuns = plan.items.map(() => 0);
  while (mask) {
    const i = plan.act[mask]!;
    if (i >= 0) {
      ownRuns[i] = d.tries(s.bosses[BOSS_OF.get(plan.items[i]!)!].runsPerDrop);
      mask &= ~(1 << i);
    } else {
      starRuns += d.tries(s.bosses.normalStar.runsPerDrop);
      // the box: one of the 7 at random (one already owned, or not missing here, changes nothing)
      const got = plan.items.indexOf(BOX_ITEMS[Math.floor(rnd() * BOX_ITEMS.length)]![0]);
      if (got >= 0) mask &= ~(1 << got);
    }
  }
  return { starRuns, ownRuns };
}

// ── farming for a stage's needs ──
type Stock = Record<Exclude<QuanahResource, "exp">, number>;
type Runs = Record<QuanahBoss, number>;
const noRuns = (): Runs => Object.fromEntries(QUANAH_BOSSES.map((b) => [b, 0])) as Runs;
interface Needs {
  exp: number;
  crystals: number | null; // null: a tap's cost not typed
  grindstones: number;
  hexa: number;
  mapae: number | null;
}
interface Farmed {
  hours: Record<"exp" | "crystals" | "gold" | "silver" | "grindstones" | "hexa" | "mapae", number | null>;
  H: number | null; // the longest need
  star: number; // Normal Star runs on top, for Mapae Fragments
  gold: number; // the Gold and Silver tickets the runs take
  silver: number;
}
// `runs`: the bosses the stage runs anyway. Their drops count, as does what's in stock. Mapae Fragments come from the
// farming done anyway and those runs; more Normal Star runs make up the rest, on spare Gold first, then each run's Gold
// adds farming (and with it more Fragments); when runs can't (they give none, or no Gold ever drops), farming alone.
function farming(need: Needs, stock: Stock, runs: Runs, s: QuanahSettingsInput, field: QuanahProgressInput["field"]): Farmed {
  const rate = s.rates[field];
  const of = (pick: "crystals" | "mapae") => QUANAH_BOSSES.reduce((a, b) => a + runs[b] * (s.bosses[b][pick] ?? 0), 0);
  const tickets = (t: "Gold" | "Silver") => QUANAH_BOSSES.reduce((a, b) => a + (QUANAH_BOSS_FIGURES[b].ticket === t ? runs[b] * s.bosses[b].tickets : 0), 0);
  const star = s.bosses.normalStar;
  const silver = tickets("Silver");
  const goldBefore = tickets("Gold");
  const frags = need.mapae === null ? null : Math.max(0, need.mapae - stock.mapae - of("mapae"));
  let extra = 0;
  let out: Farmed | null = null;
  // (the extra runs drop Crystals too, which shortens the farming they count on: a few rounds settle it)
  for (let round = 0; round < 12; round++) {
    const gold = goldBefore + extra * star.tickets;
    const hours: Farmed["hours"] = {
      exp: div(need.exp, rate.exp),
      crystals: need.crystals === null ? null : div(need.crystals - stock.crystals - of("crystals") - extra * (star.crystals ?? 0), rate.crystals),
      gold: div(gold - stock.gold, rate.gold),
      silver: div(silver - stock.silver, rate.silver),
      grindstones: div(need.grindstones - stock.grindstones, rate.grindstones),
      hexa: div(need.hexa - stock.hexa, rate.hexa),
      mapae: 0,
    };
    const { gold: _, mapae: __, ...others } = hours;
    const more = mapaeRuns(frags, goldBefore - stock.gold, s, field, Object.values(others));
    hours.mapae = more.farm;
    hours.gold = div(goldBefore + more.extra * star.tickets - stock.gold, rate.gold);
    out = { hours, H: maxOf(Object.values(hours)), star: more.extra, gold: goldBefore + more.extra * star.tickets, silver };
    if (Math.abs(more.extra - extra) < 1e-6) break;
    extra = more.extra;
  }
  return out!;
}
// The extra Normal Star runs (`extra`), and when they can't give it all the hours of farming it takes in all (`farm`; 0:
// not needed; null: a rate isn't typed; endless: nothing gives them). `goldOwed`: the Gold the stage's bosses need, less
// what's in stock (under 0: spare Gold); `other`: its other farming needs' hours.
function mapaeRuns(frags: number | null, goldOwed: number, s: QuanahSettingsInput, field: QuanahProgressInput["field"], other: (number | null)[]): { extra: number; farm: number | null } {
  if (frags === null) return { extra: 0, farm: null }; // (a star's cost not typed: how long isn't known either)
  if (frags <= 0) return { extra: 0, farm: 0 };
  const { mapae: m, gold: g } = s.rates[field];
  const { tickets: t, mapae: per } = s.bosses.normalStar;
  const farmH = sure([...other, div(goldOwed, g)]);
  let need = frags - (m ?? 0) * farmH;
  // (how long isn't known without farming's own rate, or a run's)
  const along = m === null || per === null ? null : 0;
  if (need <= 0) return { extra: 0, farm: m === null ? null : 0 };
  let extra = 0;
  if (per !== null && per > 0) {
    const free = t > 0 ? Math.max(0, ((g ?? 0) * farmH - goldOwed) / t) : Infinity;
    if (need <= per * free) return { extra: need / per, farm: along };
    need -= per * free;
    if (g !== 0) return { extra: free + need / (per + (g ? ((m ?? 0) * t) / g : 0)), farm: along };
    extra = free;
  }
  if (per === null) return { extra: 0, farm: null };
  const more = div(need, m);
  return { extra, farm: more === null ? null : farmH + more };
}

// ── the Dawn pieces: the bosses that drop each (the ring's is its own boss's drop) ──
const dawnBosses = (name: string): QuanahBoss[] => QUANAH_BOSSES.filter((b) => QUANAH_BOSS_FIGURES[b].dawn === name);
const dawnRuns = (b: QuanahBoss, s: QuanahSettingsInput): number | null => (QUANAH_BOSS_FIGURES[b].own === "dawn" ? s.bosses[b].runsPerDrop : s.bosses[b].dawnRuns);
type DawnPick = Readonly<Record<string, QuanahBoss>>; // by the piece's name: the boss its extra runs go to

// ── the stages ──
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
const of = (have: number, need: number) => `${fmt(Math.min(have, need))} / ${fmt(need)}`;
const UNIT: Record<UpgradeKind, string> = { starForce: "taps", potential: "rolls", flames: "flames" };
const KIND_NAME: Record<UpgradeKind, string> = { starForce: "Star Force", potential: "Potential", flames: "Flames" };

type Block = Omit<PlanBlock, "p90">;
interface Worked {
  sections: { key: string; title: string; left: number | null; blocks: Block[] }[];
  upgrades: Upgrade[];
  silver: number; // the Silver stage 3's other Silver runs take (the Dawn pieces', the spares'): set aside from what's on hand
}
// The whole plan with one way of drawing the random steps. `rows`: with its lines (the average; a simulated player's
// hours are enough).
function work(p: PlanInput, d: Draw, rnd: (() => number) | null, box: BoxPlan, dawn: DawnPick, rows: boolean): Worked {
  const { settings: s, progress: g, items: it } = p;
  const list = Object.values(it);
  const secs: Record<UpgradeKind, number> = { starForce: s.secs.tap, potential: s.secs.roll, flames: s.secs.flame };
  const upgrades = list.flatMap((i) => upgradesOf(i, s, d));

  // the Mapae's double prime on average: to its next target, from the Fragments used on it so far and on its 3 lines
  // (a simulated player draws its rolls instead)
  let target: (Target & { used: number }) | null = null;
  const prime = upgrades.find((u) => u.key === "mapae" && u.stage === 4 && u.kind === "potential");
  if (prime && s.mapaeRoll > 0) {
    const three = upgrades.find((u) => u.key === "mapae" && u.stage === 3 && u.kind === "potential");
    const used = g.mapaeUsed + (three?.atLegendary ?? 0) * s.mapaeRoll;
    target = { ...nextTarget(used, s.mapaeRoll / it.mapae!.rolls!.double), used };
    if (!rnd) {
      prime.n += (target.to - used) / s.mapaeRoll - prime.atLegendary;
      prime.atLegendary = (target.to - used) / s.mapaeRoll;
      prime.cost = prime.n * s.mapaeRoll;
    }
  }
  const inStage = (stage: GearStage) => upgrades.filter((u) => u.stage === stage);
  const crystals = (stage: GearStage) => sumOf(inStage(stage).filter((u) => u.group !== "mapae").map((u) => u.cost));
  const fragments = (stage: GearStage) => sumOf(inStage(stage).filter((u) => u.group === "mapae").map((u) => u.cost));
  const upgrading = (stage: GearStage): Block => {
    const all = inStage(stage);
    const hours = all.reduce((a, u) => a + (u.n * secs[u.kind]) / 3600, 0);
    if (!rows) return { activity: "Upgrading", where: "", hours, rows: [] };
    return {
      activity: "Upgrading",
      where: "",
      hours,
      rows: UPGRADE_KINDS.flatMap((kind) => {
        const us = all.filter((u) => u.kind === kind);
        if (us.length === 0) return [];
        const cost = (m: boolean) => sumOf(us.filter((u) => (u.group === "mapae") === m).map((u) => u.cost));
        const spend = [[cost(false), "Crystals"] as const, [cost(true), "Mapae Frags"] as const].filter(([c]) => c === null || c > 0).map(([c, unit]) => `${c === null ? "—" : fmt(c)} ${unit}`);
        return [{ name: KIND_NAME[kind], have: [`${us.length} ${us.length === 1 ? "item" : "items"}`, `~${fmt(us.reduce((a, u) => a + u.n, 0))} ${UNIT[kind]}`, ...spend].join(" · "), hours: us.reduce((a, u) => a + (u.n * secs[kind]) / 3600, 0), items: upgradeLines(us, secs[kind]) }];
      }),
    };
  };
  // what's on hand that the stages so far haven't used (v6.2.2: nothing farmed is added), and what they need in all
  const stock: Stock = { crystals: g.crystals, gold: g.gold, silver: g.silver, grindstones: g.grindstones, mapae: g.mapae, hexa: p.hexa.owned };
  const use = (used: Partial<Stock>) => {
    for (const r of Object.keys(stock) as (keyof Stock)[]) stock[r] = Math.max(0, stock[r] - (used[r] ?? 0));
  };
  const total: Record<keyof Stock, number | null> = { crystals: 0, gold: 0, silver: 0, grindstones: 0, mapae: 0, hexa: 0 };
  const add = (need: Partial<Record<keyof Stock, number | null>>) => {
    for (const [r, n] of Object.entries(need) as [keyof Stock, number | null][]) total[r] = total[r] === null || n === null ? null : total[r]! + n;
  };
  // a line: on hand / everything needed up to the end of the stage, ✓ once that's all done, what its boss runs drop
  const hand = (r: keyof Stock, bosses = 0, unit = "", before = ""): Pick<PlanRow, "have" | "done" | "bosses"> => {
    const t = total[r];
    if (t === null) return { have: "—" };
    const have = r === "hexa" ? p.hexa.owned : g[r];
    return { have: `${before}${fmt(have)} / ${fmt(t)}${unit}`, ...(t <= 0 && (r !== "hexa" || p.hexa.known) ? { done: true as const } : {}), ...(bosses > 0.5 ? { bosses } : {}) };
  };
  const runH = (runs: number, b: QuanahBoss) => {
    const h = hoursOf(s.bosses[b].seconds);
    return runs <= 0 ? 0 : h === null ? null : runs * h;
  };
  const bossH = (runs: Runs) => sumOf(QUANAH_BOSSES.map((b) => runH(runs[b], b)));
  const ticketsText = (b: QuanahBoss) => `${s.bosses[b].tickets} ${QUANAH_BOSS_FIGURES[b].ticket}`;

  // 1. 18/18: all of its typed hours until it's done (there's no working out a part of it: the owner)
  const h1 = g.skills >= QUANAH_LINES ? 0 : g.skillHours;
  const s1 = { key: "s1", title: "18/18", left: h1, blocks: [{ activity: "Farming" as const, where: "Proving Fields 1-1 / 1-2", hours: h1, rows: [{ name: "Skill lines", have: `/ ${QUANAH_LINES}`, hours: h1, typed: "skills" as const }] }] };

  // 2. Lv. 281: levelling Battlesim pays for everything at once
  const sim = s.rates.levelSim;
  const c2 = crystals(2);
  // (each level the same time, whatever EXP it needs: the owner)
  const level2 = p.level >= 281 ? 0 : (281 - p.level - g.pct / 100) * s.levelHours;
  const janusH = div(p.hexa.janusFrags - stock.hexa, sim.hexa);
  const crystals2 = c2 === null ? null : div(c2 - stock.crystals, sim.crystals);
  add({ crystals: c2, hexa: p.hexa.janusFrags });
  const h2 = maxOf([level2, crystals2, janusH]);
  const up2 = upgrading(2);
  const rings = (level: number) => ["ring-restraint", "ring-continuous"].filter((k) => (it[k]?.ring ?? 0) >= level).length;
  const s2 = {
    key: "s2",
    title: "Lv. 281",
    left: sumOf([h2, up2.hours]),
    blocks: [
      {
        activity: "Battlesim" as const,
        where: "Levelling Battlesim",
        hours: h2,
        rows: rows
          ? [
              { name: "Level", have: `${Math.min(p.level, 281)} / 281`, hours: level2 },
              { name: "Quanah Crystals", ...hand("crystals"), hours: crystals2 },
              { name: "Sol Janus", ...hand("hexa", 0, " frags", `Lv. ${p.hexa.janus} / 20 · `), hours: janusH, from: "hexa" as const },
              { name: "Jewels at max level", have: `/ ${QUANAH_LINES}`, hours: 0, along: true as const, typed: "jewels" as const },
              { name: "Orbs", have: `/ ${QUANAH_ORBS}`, hours: 0, along: true as const, typed: "orbs" as const },
            ]
          : [],
      },
      up2,
      {
        activity: "Bossing" as const,
        where: "",
        hours: 0,
        rows: rows
          ? [
              { name: "Lv. 4 rings", have: of(rings(4), 2), hours: 0, along: true as const, from: "gear" as const },
              { name: "Inspector's Mapae", have: of(it.mapae?.have ? 1 : 0, 1), hours: 0, along: true as const, from: "gear" as const },
            ]
          : [],
      },
    ],
  };
  use({ crystals: c2 ?? 0, hexa: p.hexa.janusFrags });

  // 3. 3-2 / 3-3: the gear got and upgraded, Lv. 285, Sol Hecate, the Lv. 5 rings
  const runs: Runs = noRuns();
  const bossRows: PlanRow[] = [];
  const line = (b: QuanahBoss, what: string, n: number) => {
    if (rows && n > 0.5) bossRows.push({ name: QUANAH_BOSS_FIGURES[b].name, have: `${ticketsText(b)} · ${what} · ~${fmt(n)} runs`, hours: runH(n, b) });
  };
  // the runs for `count` drops of one in `mean` (a simulated player's part of a drop: by chance)
  const drops = (count: number, mean: number): number => {
    if (count <= 0) return 0;
    if (!rnd) return count * mean;
    let n = 0;
    for (let i = Math.floor(count) + (rnd() < count % 1 ? 1 : 0); i > 0; i--) n += d.tries(mean);
    return n;
  };
  const booms = (key: string) => upgrades.filter((u) => u.key === key).reduce((a, u) => a + u.booms, 0);
  // a piece's copies still to find: one when it isn't owned, and what its booms use up, less the spares
  const first = (i: PlanItem) => (i.have || i.copies >= 1 ? 0 : 1);
  const spares = (i: PlanItem) => Math.max(0, booms(i.key) - Math.max(0, i.copies - (i.have ? 0 : 1)));

  const drawn = rnd ? boxDraw(box, s, rnd) : box;
  runs.normalStar += drawn.starRuns;
  drawn.ownRuns.forEach((n, i) => (runs[BOSS_OF.get(box.items[i]!)!] += n));
  for (const i of box.now) line(BOSS_OF.get(box.items[i]!)!, it[box.items[i]!]!.name, drawn.ownRuns[i]!);
  // the own bosses for later (not named yet: which items are left is luck): on Normal Malefic Star's line (v6.2.2)
  const later = box.items.map((_, i) => (box.now.includes(i) ? 0 : drawn.ownRuns[i]!));
  const laterRuns = later.reduce((a, b) => a + b, 0);
  const laterH = sumOf(later.map((n, i) => runH(n, BOSS_OF.get(box.items[i]!)!)));
  const boxSilver = drawn.ownRuns.reduce((a, n, i) => a + n * s.bosses[BOSS_OF.get(box.items[i]!)!].tickets, 0);
  // the hard Eternals from Extreme Kalos (its box is picked), then each Pitched item only a Gold boss gives
  const hardMissing = list.filter((i) => isHardEternal(i.key) && !i.have).length;
  const kalos = drops(hardMissing - g.rareBoxes, s.bosses.extremeKalos.runsPerDrop);
  runs.extremeKalos += kalos;
  line("extremeKalos", `${list.filter((i) => isHardEternal(i.key)).length - hardMissing} / ${list.filter((i) => isHardEternal(i.key)).length} Eternals`, kalos);
  for (const b of ["extremeLotus", "extremeBlackMage", "chosenSeren"] as const) {
    const i = it[pitchedKey(QUANAH_BOSS_FIGURES[b].pitched!)];
    if (!i) continue;
    const n = drops(first(i), s.bosses[b].runsPerDrop);
    runs[b] += n;
    line(b, i.name, n);
  }
  // the copies of Pitched items that booms use up, each from its own boss
  for (const b of QUANAH_BOSSES) {
    const { pitched } = QUANAH_BOSS_FIGURES[b];
    const i = pitched && it[pitchedKey(pitched)];
    if (!i) continue;
    const n = drops(spares(i), s.bosses[b].runsPerDrop);
    runs[b] += n;
    line(b, `${i.name} spares`, n);
  }
  // the Dawn pieces: first from the runs there are, then the rest from the boss picked
  let dawnUnknown = false;
  for (const i of list.filter((x) => x.group === "dawn")) {
    const from = dawnBosses(i.name).reduce((a, b) => a + (runs[b] > 0 ? runs[b] / (dawnRuns(b, s) ?? Infinity) : 0), 0);
    const short = first(i) + spares(i) - from;
    const b = dawn[i.name];
    if (short <= 0 || !b) continue;
    const mean = dawnRuns(b, s);
    if (mean === null) {
      dawnUnknown = true;
      if (rows) bossRows.push({ name: QUANAH_BOSS_FIGURES[b].name, have: `${ticketsText(b)} · ${i.name}`, hours: null });
      continue;
    }
    const n = drops(short, mean);
    runs[b] += n;
    line(b, i.name, n);
  }
  // the easy Eternals: Normal Star's boxes, more runs if its Pitched runs give too few (its rate not typed: they come along)
  const perBox = s.bosses.normalStar.eternalRuns;
  const easyMissing = list.filter((i) => isEasyEternal(i.key) && !i.have).length;
  if (perBox !== null) runs.normalStar += drops(easyMissing - g.boxes - runs.normalStar / perBox, perBox);

  const grind = (2 - rings(5)) * s.grindstonesPerRing;
  const adv = s.rates[g.field];
  const need3: Needs = { exp: expLeft(Math.max(p.level, 281), p.level >= 281 ? g.pct : 0, 285), crystals: crystals(3), grindstones: grind, hexa: p.hexa.hecateFrags, mapae: fragments(3) };
  const farm3 = farming(need3, stock, runs, s, g.field);
  runs.normalStar += farm3.star;
  add({ crystals: need3.crystals, gold: farm3.gold, silver: farm3.silver, grindstones: grind, mapae: need3.mapae, hexa: p.hexa.hecateFrags });
  // the Silver the stage's other Silver runs take (the Dawn pieces', the spares'): it comes first of what's on hand
  const silverRuns = QUANAH_BOSSES.reduce((a, b) => a + (QUANAH_BOSS_FIGURES[b].ticket === "Silver" ? runs[b] * s.bosses[b].tickets : 0), 0);
  const silver = silverRuns - boxSilver;
  if (rows && runs.normalStar > 0.5) {
    const then = laterRuns > 0.5 ? `, then own bosses ~${fmt(laterRuns)} runs` : "";
    bossRows.unshift({ name: QUANAH_BOSS_FIGURES.normalStar.name, have: `${ticketsText("normalStar")} · ${BOX_ITEMS.length - box.items.length} / ${BOX_ITEMS.length} Pitched · ~${fmt(runs.normalStar)} runs${then}`, hours: sumOf([runH(runs.normalStar, "normalStar"), laterRuns > 0.5 ? laterH : 0]) });
  }
  const boss3 = dawnUnknown ? sumOf([null, bossH(runs)]) : bossH(runs);
  const up3 = upgrading(3);
  const given = (r: Runs, what: "crystals" | "mapae") => QUANAH_BOSSES.reduce((a, b) => a + r[b] * (s.bosses[b][what] ?? 0), 0);
  const s3 = {
    key: "s3",
    title: "3-2 / 3-3 farming",
    left: sumOf([farm3.H, boss3, up3.hours]),
    blocks: [
      {
        activity: "Farming" as const,
        where: "Advanced Fields",
        hours: farm3.H,
        rows: rows
          ? [
              { name: "Quanah Crystals", ...hand("crystals", given(runs, "crystals")), hours: farm3.hours.crystals },
              { name: "Gold tickets", ...hand("gold"), hours: farm3.hours.gold },
              { name: "Silver tickets", ...hand("silver"), hours: farm3.hours.silver },
              { name: "Grindstones", ...hand("grindstones"), hours: farm3.hours.grindstones },
              { name: "Level", have: `${Math.max(281, Math.min(p.level, 285))} / 285`, hours: farm3.hours.exp },
              { name: "Sol Hecate", ...hand("hexa", 0, " frags", `Lv. ${p.hexa.hecate} / 20 · `), hours: farm3.hours.hexa, from: "hexa" as const },
              { name: "Mapae Fragments", ...hand("mapae", given(runs, "mapae")), ...(farm3.hours.mapae === 0 ? { hours: 0, along: true as const } : { hours: farm3.hours.mapae }) },
            ]
          : [],
      },
      { activity: "Bossing" as const, where: "", hours: boss3, rows: bossRows },
      up3,
    ],
  };
  use({
    crystals: (need3.crystals ?? 0) - given(runs, "crystals"),
    gold: farm3.gold,
    silver: farm3.silver,
    grindstones: grind,
    mapae: (need3.mapae ?? 0) - given(runs, "mapae"),
    hexa: p.hexa.hecateFrags,
  });
  const boxesLeft = Math.max(0, g.boxes + (perBox === null ? 0 : runs.normalStar / perBox) - easyMissing);
  const rareLeft = Math.max(0, g.rareBoxes - hardMissing);

  // 4. post-endgame: the Eternals upgraded, the double primes, the rest of the HEXA
  const runs4: Runs = noRuns();
  const rows4: PlanRow[] = [];
  const boomsOf = (f: (key: string) => boolean) => list.filter((i) => f(i.key)).reduce((a, i) => a + booms(i.key), 0);
  runs4.extremeKalos = drops(boomsOf(isHardEternal) - rareLeft, s.bosses.extremeKalos.runsPerDrop);
  if (perBox !== null) runs4.normalStar = drops(boomsOf(isEasyEternal) - boxesLeft, perBox);
  const need4: Needs = { exp: 0, crystals: crystals(4), grindstones: 0, hexa: 0, mapae: fragments(4) };
  const farm4 = farming(need4, stock, runs4, s, g.field);
  const spareStar = runs4.normalStar;
  runs4.normalStar += farm4.star;
  add({ crystals: need4.crystals, gold: farm4.gold, mapae: need4.mapae, hexa: p.hexa.restFrags });
  const boss4 = bossH(runs4);
  if (rows) {
    if (prime && target) rows4.push({ name: "Double prime the Mapae", have: `/ ${fmt(target.to)} Mapae Frags used · ${ticketsText("normalStar")} · ~${fmt(farm4.star)} runs`, hours: runH(farm4.star, "normalStar"), typed: "mapaeUsed", target: target.at });
    else if (it.mapae) rows4.push({ name: "Double prime the Mapae", have: it.mapae.double ? "done" : "—", hours: 0, along: true, from: "gear" });
    if (spareStar > 0.5) rows4.push({ name: QUANAH_BOSS_FIGURES.normalStar.name, have: `${ticketsText("normalStar")} · Eternal spares · ~${fmt(spareStar)} runs`, hours: runH(spareStar, "normalStar") });
    if (runs4.extremeKalos > 0.5) rows4.push({ name: QUANAH_BOSS_FIGURES.extremeKalos.name, have: `${ticketsText("extremeKalos")} · Eternal spares · ~${fmt(runs4.extremeKalos)} runs`, hours: runH(runs4.extremeKalos, "extremeKalos") });
  }
  const up4 = upgrading(4);
  // (stage 4's own farming gives HEXA fragments too; and what's on hand that stages 2 and 3 didn't use)
  const restFrags = rnd && p.hexa.restDraw ? p.hexa.restDraw(rnd) : p.hexa.restFrags;
  const rest = Math.max(0, restFrags - stock.hexa - sure(Object.values(farm4.hours)) * (adv.hexa ?? 0));
  const hexaH = div(rest, s.rates.fragSim.hexa);
  const s4 = {
    key: "s4",
    title: "Post-endgame",
    left: sumOf([farm4.H, boss4, hexaH, up4.hours]),
    blocks: [
      {
        activity: "Farming" as const,
        where: "Advanced Fields",
        hours: farm4.H,
        rows: rows
          ? [
              { name: "Quanah Crystals", ...hand("crystals", given(runs4, "crystals")), hours: farm4.hours.crystals },
              { name: "Gold tickets", ...hand("gold"), hours: farm4.hours.gold },
              ...(farm4.hours.mapae === 0 ? [] : [{ name: "Mapae Fragments", ...hand("mapae", given(runs4, "mapae")), hours: farm4.hours.mapae }]),
            ]
          : [],
      },
      { activity: "Bossing" as const, where: "", hours: boss4, rows: rows4 },
      { activity: "Battlesim" as const, where: "Fragment-focused Battlesim", hours: hexaH, rows: rows ? [{ name: "HEXA to the wanted levels", ...hand("hexa", 0, " fragments"), hours: hexaH, from: "hexa" as const }] : [] },
      up4,
    ],
  };
  return { sections: [s1, s2, s3, s4], upgrades, silver };
}

// The boss each Dawn piece's extra runs go to: the fastest for the whole plan (the owner: a Gold boss against a Silver
// one depends on which tickets are farmed anyway), each way's total hours compared, so every one has to be a number:
// what isn't typed counts as no time, a rate of 0 as nearly none an hour, a drop rate not typed as hardly ever.
function pickDawn(p: PlanInput, box: BoxPlan): DawnPick {
  const names = Object.values(p.items).filter((i) => i.group === "dawn").map((i) => i.name);
  let ways: DawnPick[] = [{}];
  for (const n of names) ways = dawnBosses(n).length ? ways.flatMap((w) => dawnBosses(n).map((b) => ({ ...w, [n]: b }))) : ways;
  if (ways.length === 1) return ways[0]!;
  const settings = structuredClone(p.settings);
  for (const r of Object.values(settings.rates)) for (const k of Object.keys(r) as QuanahResource[]) r[k] = r[k] === 0 ? (k === "exp" ? 1 : 1e-6) : (r[k] ?? 1e30);
  for (const b of Object.values(settings.bosses)) {
    b.seconds ??= 0;
    b.mapae ??= 0;
    b.dawnRuns ??= 1e6;
  }
  const items = Object.fromEntries(
    Object.entries(p.items).map(([k, i]) => [k, { ...i, sf: (from: number, to: number): StarRun => {
      const { avg } = i.sf(from, to);
      return { avg: { ...avg, cost: avg.cost ?? 0 }, sample: () => avg };
    } }]),
  );
  let best = ways[0]!;
  let least = Infinity;
  for (const w of ways) {
    const left = sumOf(work({ ...p, items, settings }, MEAN, null, box, w, false).sections.map((x) => x.left)) ?? Infinity;
    if (left < least - 1e-9) [best, least] = [w, left];
  }
  return best;
}

const missingOf = (p: PlanInput) => BOX_ITEMS.map(([k]) => k).filter((k) => p.items[k] && !p.items[k]!.have && p.items[k]!.copies < 1);
// The Pitched items' way (v6.2.2): Normal Malefic Star first while the Mapae's double prime isn't done, an item's own boss
// once the Silver on hand covers them (what the stage's other Silver runs take set aside first: worked out once, from a
// plan with Star for them all, which runs no fewer of those).
const prepared = (p: PlanInput) => {
  const missing = missingOf(p);
  const starFirst = !p.items.mapae?.double;
  const onHand = p.progress.silver;
  let box = boxPlan(missing, p.settings, p.progress.field, { starFirst, silver: onHand });
  if (starFirst && missing.length > 0) {
    const other = work(p, MEAN, null, boxPlan(missing, p.settings, p.progress.field, { starFirst, silver: -1 }), pickDawn(p, box), false).silver;
    if (other > 0) box = boxPlan(missing, p.settings, p.progress.field, { starFirst, silver: Math.max(0, onHand - other) });
  }
  return { box, dawn: pickDawn(p, box) };
};
// The plan: each stage's averages, and the 90% from `runs` simulated players (seeded, so the page shows the same
// numbers each time); what each item still takes.
export function quanahPlan(p: PlanInput, runs = 600, seed = 6100): { sections: PlanSection[]; p90: number | null; items: Record<string, ItemNeed> } {
  const { box, dawn } = prepared(p);
  const avg = work(p, MEAN, null, box, dawn, true);
  const rnd = random(seed);
  const samples = Array.from({ length: runs }, () => work(p, drawWith(rnd), rnd, box, dawn, false).sections);
  // (a player who never gets there comes last: endless only when that's more than 1 in 10)
  const q90 = (pick: (w: Worked["sections"]) => number | null): number | null => {
    const xs = samples.map(pick);
    return xs.includes(null) ? null : percentile(Float64Array.from(xs as number[]).sort(), 0.9);
  };
  const secs: Record<UpgradeKind, number> = { starForce: p.settings.secs.tap, potential: p.settings.secs.roll, flames: p.settings.secs.flame };
  const items: Record<string, ItemNeed> = {};
  for (const u of avg.upgrades) {
    const i = (items[u.key] ??= { cost: 0, hours: 0, booms: 0 });
    i.cost = sumOf([i.cost, u.cost]);
    i.hours += (u.n * secs[u.kind]) / 3600;
    i.booms += u.booms;
  }
  return {
    sections: avg.sections.map((sec, i) => ({
      ...sec,
      p90: q90((w) => w[i]!.left),
      blocks: sec.blocks.map((b, j) => ({ ...b, p90: q90((w) => w[i]!.blocks[j]!.hours) })),
    })),
    // the whole plan's: the stages' times added for each of the same simulated players
    p90: q90((w) => sumOf(w.map((s) => s.left))),
    items,
  };
}
// Each stage's hours on average only: the hours from the start (no simulated players needed).
export function planStart(p: PlanInput): (number | null)[] {
  const { box, dawn } = prepared(p);
  return work(p, MEAN, null, box, dawn, false).sections.map((s) => s.left);
}
