import type { QuanahFlameGoal } from "@miku/shared";
import { RANK_UP } from "../gameFigures/cubes";
import { EASY_ETERNALS, HARD_ETERNALS } from "./quanah";

// What every stage asks of every Quanah item (v6.2.0, agreed with the owner 2026-12-11: PLAN.md "Every stage's gear
// goals"), and what reaching it takes: taps, potential rolls and flames, on average or drawn for a simulated player.
// Pure: the items come in with their chances and Star Force runs worked out (services/quanahProgress.ts).

export const RANKS = ["rare", "epic", "unique", "legendary"] as const;
export type Rank = (typeof RANKS)[number];
export type ItemGroup = "libae" | "wse" | "pitched" | "dawn" | "mapae" | "eternal" | "arcane";
export type GearStage = 2 | 3 | 4;
export const GEAR_STAGES = [2, 3, 4] as const;

// A roll's chances at Legendary: at least 2 or 3 lines that count, a double prime; on gloves (v6.2.2) at least 1 Crit
// Damage line, and at least 1 Crit Damage line among 2 that count (their double prime: 2 Crit Damage lines).
export interface RollChances {
  lines2: number;
  lines3: number;
  double: number;
  crit: number;
  crit2: number;
}
// Star Force from one star to another, the item's own way: what it costs, its taps and its booms.
export interface StarSpend {
  cost: number | null; // null: a tap's cost not typed (its taps and booms are known all the same)
  taps: number;
  booms: number;
}
export interface StarRun {
  avg: StarSpend;
  sample: (rnd: () => number) => StarSpend;
}
export interface PlanItem {
  key: string;
  name: string;
  group: ItemGroup;
  have: boolean;
  stars: number;
  sfMax: number; // its limit in Quanah (0: none)
  rank: Rank | null;
  lines: number; // lines that count now
  crits: number; // of them, Crit Damage lines (gloves; 0 on anything else)
  double: boolean; // a double prime already
  rolls: RollChances | null; // null: no potential
  doubleText: string; // "double prime", "double prime, ATT", …
  mixText: string; // what its 3 lines can be, on a weapon or secondary (", ATT or Boss")
  sf: (from: number, to: number) => StarRun;
  score: number; // its flame score now
  flame: ((goal: QuanahFlameGoal) => { score: number; avg: number }) | null; // the score to reach and the flames it takes on average (null: no flames)
  flameNote?: string; // after its flame goal
  copies: number; // spares on hand
  ring?: number; // a ring's level
}

// "crit": a Crit Damage line; "crit2": one and another line that counts (the gloves', v6.2.2, the owner)
type Potential = "2L" | "3L" | "double" | "crit" | "crit2";
interface Goals {
  stars: Partial<Record<GearStage, number>>;
  potential: Partial<Record<GearStage, Potential>>;
  flames: Partial<Record<GearStage, QuanahFlameGoal>>;
}
const none: Goals = { stars: {}, potential: {}, flames: {} };
// Each item's goals by stage. Nothing Eternal or Arcane is enhanced before stage 4 (not worn in Quanah).
export function goalsOf(key: string): Goals {
  // the gloves (v6.2.2, the owner): stage 2 a Crit Damage line, stage 3 one and another that counts; the Eternal gloves'
  // double prime is 2 Crit Damage lines, the Arcane gloves like Libae's in stage 3
  if (key === "libae-gloves") return { stars: { 2: 21, 3: 22 }, potential: { 2: "crit", 3: "crit2" }, flames: { 2: "libae" } };
  if (key === "arcane-gloves") return { stars: { 4: 22 }, potential: { 4: "crit2" }, flames: { 4: "arcaneArmor" } };
  if (key === "libae-weapon") return { stars: { 2: 21, 3: 22 }, potential: { 2: "3L" }, flames: { 2: "libaeWeapon" } };
  if (key.startsWith("libae-")) return { stars: { 2: 21, 3: 22 }, potential: { 2: "2L", 3: "3L" }, flames: { 2: "libae" } };
  if (key === "secondary") return { stars: {}, potential: { 2: "3L", 4: "double" }, flames: {} };
  if (key === "emblem") return { stars: {}, potential: { 2: "2L" }, flames: {} }; // (Mitra's Rage takes its place)
  if (key.startsWith("pitched-")) return { stars: { 3: 22 }, potential: { 3: "3L", 4: "double" }, flames: { 3: "stage3", 4: "stage4" } };
  if (key.startsWith("dawn-")) return { stars: { 3: 22 }, potential: { 3: "3L" }, flames: { 3: "stage3" } };
  if (key === "mapae") return { stars: { 3: 22 }, potential: { 3: "3L", 4: "double" }, flames: {} };
  if (key.startsWith("eternal-")) return { stars: { 4: 22 }, potential: { 4: "double" }, flames: { 4: "stage4" } };
  if (key === "arcane-weapon") return { stars: { 4: 22 }, potential: { 4: "3L" }, flames: { 4: "arcaneWeapon" } };
  if (key.startsWith("arcane-")) return { stars: { 4: 22 }, potential: { 4: "3L" }, flames: { 4: "arcaneArmor" } };
  return none;
}
export const isEasyEternal = (key: string) => EASY_ETERNALS.includes(key);
export const isHardEternal = (key: string) => HARD_ETERNALS.includes(key);

// ── the random steps, two ways: their means (the average), or one draw each (a simulated player) ──
export interface Draw {
  tries: (mean: number) => number; // tries until a success with chance 1 / mean
  unless: (p: number) => number; // 0 when something of chance p has happened, else 1 (its mean: 1 − p)
  sf: (run: StarRun) => StarSpend;
}
export const MEAN: Draw = { tries: (m) => m, unless: (p) => 1 - p, sf: (r) => r.avg };
export const drawWith = (rnd: () => number): Draw => ({
  tries: (m) => (m <= 1 || m === Infinity ? m : Math.max(1, Math.ceil(Math.log(1 - rnd()) / Math.log(1 - 1 / m)))),
  unless: (p) => (rnd() < p ? 0 : 1),
  sf: (r) => r.sample(rnd),
});

// ── what an item takes, stage by stage ──
export type UpgradeKind = "starForce" | "potential" | "flames";
export const UPGRADE_KINDS = ["starForce", "potential", "flames"] as const;
export interface Upgrade {
  key: string;
  name: string;
  group: ItemGroup;
  kind: UpgradeKind;
  stage: GearStage;
  goal: string; // "21 → 22★", "3L, ATT or Boss", "96 / 132"
  n: number; // taps, rolls or flames
  booms: number;
  cost: number | null; // Crystals (the Mapae: Mapae Fragments; null: a tap's cost not typed)
  atLegendary: number; // of a potential goal's rolls, those at Legendary (the rest rank it up)
}
export interface RollCosts {
  cube: number;
  flame: number;
  mapaeRoll: number;
}
const chanceOf = (r: RollChances, want: Potential) => ({ "2L": r.lines2, "3L": r.lines3, double: r.double, crit: r.crit, crit2: r.crit2 })[want];
// Whether an item's lines now reach a goal.
const reached = (item: PlanItem, want: Potential): boolean => {
  const now = item.have ? item.lines : 0;
  const crits = item.have ? item.crits : 0;
  return { "2L": now >= 2, "3L": now >= 3, double: item.have && item.double, crit: crits >= 1, crit2: crits >= 1 && now >= 2 }[want];
};
const GOAL_TEXT: Record<"crit" | "crit2", string> = { crit: "1 Crit Damage", crit2: "Crit Damage + 1" };

// Every stage's upgrades still to do on one item. A later stage goes on from where an earlier one leaves it. Every
// Legendary roll is a try for the later goals too (the owner: 3 lines happen on the way to a double prime), so a roll
// that reaches 3 lines may be a double prime already; the same for flames. A piece with its lines at Unique still ranks
// up, in the first stage that has to roll it.
export function upgradesOf(item: PlanItem, c: RollCosts, d: Draw): Upgrade[] {
  const goals = goalsOf(item.key);
  const out: Upgrade[] = [];
  const base = { key: item.key, name: item.name, group: item.group };
  const roll = item.key === "mapae" ? c.mapaeRoll : c.cube;
  let star = item.have ? item.stars : 0;
  let rank = item.have && item.rank ? RANKS.indexOf(item.rank) : 0;
  let before = 0; // the chance of the goal an earlier stage rolled for (0: none)
  let flamed = 0; // the flames an earlier stage's goal takes on average (0: none)
  const score = item.have ? item.score : 0;
  for (const stage of GEAR_STAGES) {
    const to = Math.min(goals.stars[stage] ?? 0, item.sfMax);
    if (to > star) {
      const s = d.sf(item.sf(star, to));
      out.push({ ...base, kind: "starForce", stage, goal: `${star} → ${to}★`, n: s.taps, booms: s.booms, cost: s.cost, atLegendary: 0 });
      star = to;
    }
    const want = goals.potential[stage];
    if (want && item.rolls) {
      if (!reached(item, want)) {
        let ups = 0;
        for (; rank < 3; rank++) ups += d.tries(1 / RANK_UP.bright[rank]!);
        const p = chanceOf(item.rolls, want);
        const legendary = (before > 0 ? d.unless(p / before) : 1) * d.tries(1 / p);
        const goal = want === "double" ? item.doubleText : want === "crit" || want === "crit2" ? GOAL_TEXT[want] : `${want}${want === "3L" ? item.mixText : ""}`;
        out.push({ ...base, kind: "potential", stage, goal, n: ups + legendary, booms: 0, cost: (ups + legendary) * roll, atLegendary: legendary });
        before = p;
      }
    }
    const f = goals.flames[stage] && item.flame ? item.flame(goals.flames[stage]) : null;
    if (f && score < f.score) {
      const n = (flamed > 0 ? d.unless(Math.min(1, flamed / f.avg)) : 1) * d.tries(f.avg);
      out.push({ ...base, kind: "flames", stage, goal: `${Math.round(score)} / ${Math.round(f.score)}${item.flameNote ?? ""}`, n, booms: 0, cost: n * c.flame, atLegendary: 0 });
      flamed = f.avg;
    }
  }
  return out;
}

// ── the Mapae's double prime, by percentile (the owner, v6.2.0) ──
// Rolling without luck gets no closer, so its target is a total of Fragments used: the average first, then the totals
// where 70%, 75%, … of players have it (a share p is −average × ln(1 − p)), until it's got.
export const PERCENTILES = [70, 75, 80, 85, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 99.5, 99.9] as const;
export interface Target {
  to: number; // Fragments used in all
  at: number | "average";
}
export function nextTarget(used: number, average: number): Target {
  if (used < average) return { to: average, at: "average" };
  for (const at of PERCENTILES) {
    const to = -average * Math.log(1 - at / 100);
    if (used < to) return { to, at };
  }
  return { to: used + average, at: 99.9 };
}

// ── shown: items alike as one line ──
export interface UpgradeLine {
  name: string; // "Libae × 8"
  of: string[]; // the items in it
  goal: string;
  n: number;
  cost: number | null;
  fragments: boolean; // its cost is Mapae Fragments
  hours: number;
}
const GROUPS: readonly [ItemGroup, string][] = [["libae", "Libae"], ["wse", "Secondary, emblem"], ["pitched", "Pitched"], ["dawn", "Dawn"], ["mapae", "Mapae"], ["eternal", "Eternal"], ["arcane", "Arcane"]];
// By kind of gear, then the longest first; items of a kind with the same goal and as much to do joined into one.
export function upgradeLines(list: readonly Upgrade[], secondsEach: number): UpgradeLine[] {
  return GROUPS.flatMap(([group, title]) => {
    const alike = new Map<string, Upgrade[]>();
    for (const u of list.filter((x) => x.group === group)) {
      const k = `${u.goal}|${Math.round(u.n)}|${u.cost === null ? "" : Math.round(u.cost)}`;
      alike.set(k, [...(alike.get(k) ?? []), u]);
    }
    return [...alike.values()]
      .map((us): UpgradeLine => {
        const n = us.reduce((a, u) => a + u.n, 0);
        return {
          name: us.length > 1 ? `${title} × ${us.length}` : us[0]!.name,
          of: us.map((u) => u.name),
          goal: us[0]!.goal,
          n,
          cost: us[0]!.cost === null ? null : us.reduce((a, u) => a + u.cost!, 0),
          fragments: group === "mapae",
          hours: (n * secondsEach) / 3600,
        };
      })
      .sort((a, b) => b.n - a.n);
  });
}
