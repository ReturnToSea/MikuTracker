import type { QuanahBoss, QuanahProgressInput, QuanahSettingsInput } from "@miku/shared";
import { RANK_UP } from "../gameFigures/cubes";
import { EXP_TO_NEXT } from "../gameFigures/expTable";
import { PITCHED_ITEMS } from "../gameFigures/pitched";
import { BOX_ITEMS, pitchedKey, QUANAH_BOSS_FIGURES } from "../gameFigures/quanah";
import { percentile, random } from "./starForce";

// The Quanah Progress page's plan (v6.1.0, the owner's design: tempdata/v61/PLANNING.md). Pure: the character's
// level, its items (stars, the lines that count, what a roll gives), its HEXA fragments and the Settings come in;
// each section's needs (Crystals, tickets, Grindstones, fragments, EXP), which bosses to farm and the hours come
// out. The time is counted by activity: Farming (3-2 / 3-3 gives every resource at once: the longest need),
// Bossing and Battlesim added; section 2 everything at once (its longest part). The average is worked out from
// each random step's mean; the 90% is the time 9 in 10 players would be done by, by simulating every random step
// (stars and booms, rolls, drops) together. Hours: null when a Setting they need isn't typed yet, endless (Infinity)
// when what's typed there can never give what's needed (a rate of 0: v6.1.1).

export type Activity = "Farming" | "Bossing" | "Battlesim";
const RANKS = ["rare", "epic", "unique", "legendary"] as const;
type Rank = (typeof RANKS)[number];

// What a roll of an item's potential gives at Legendary (the item's own lines and their chances, worked out by
// the service): the chance of at least 2 or 3 lines that count, and of a double prime (all three right, 2 prime).
export interface RollChances {
  lines2: number;
  lines3: number;
  double: number;
}
// Star Force from one star to another, worked out by the service with calc/starForce.ts (Quanah's Crystal costs,
// the item's modes): its average, and a sampler of what one run costs (null: a cost not typed yet).
export interface StarRun {
  avg: number;
  sample: (rnd: () => number) => number;
}
export interface PlanItem {
  key: string;
  name: string;
  have: boolean;
  stars: number;
  rank: Rank | null;
  lines: number; // lines that count now
  double: boolean; // a double prime already
  rolls: RollChances | null; // null: no potential
  // Star Force from a star to a target star (the service's; null: no stars, or a cost not typed)
  sf: (from: number, to: number) => StarRun | null;
  sfMax: number; // its limit in Quanah (0: none)
  ring?: number; // a ring's level
}
export interface PlanInput {
  level: number;
  items: Record<string, PlanItem>; // by the Gear tab's key
  show: { arcane: boolean; dawn: boolean };
  build: { have: number; total: number };
  jewels: number; // max-level jewels equipped (of 18)
  hexa: { janus: number; hecate: number; janusFrags: number; hecateFrags: number; restFrags: number; wantedShare: number }; // levels now; fragments still needed for Janus 20, Hecate 20 and the rest of what's wanted; the share of what's wanted done
  progress: QuanahProgressInput;
  settings: QuanahSettingsInput;
}

export interface PlanRow<H = number | null> {
  name: string;
  have: string; // "37 / 212", "Lv. 276 / 281", "1 Gold · 3 / 7 Pitched · ~240 runs"
  hours: H; // null: a rate or run time not typed yet
  along?: true; // no hours of its own: it comes along with the section
  from?: "gear" | "hexa"; // where its count lives (the page links there)
  typed?: "orbs"; // typed on the Progress page itself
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
  all: boolean; // everything at once: the longest part
  left: H; // hours left on average (null: something not typed yet)
  p90: H;
  blocks: PlanBlock<H>[];
}

// ── the random steps, two ways: their means (the average), or one draw each (a simulated player) ──
interface Draw {
  geom: (mean: number) => number; // tries until a success with chance 1 / mean
  sf: (run: StarRun) => number;
}
const MEAN: Draw = { geom: (m) => m, sf: (r) => r.avg };
const drawWith = (rnd: () => number): Draw => ({
  geom: (m) => {
    if (m <= 1) return m;
    // (a geometric draw: the tries until a success)
    return Math.max(1, Math.ceil(Math.log(1 - rnd()) / Math.log(1 - 1 / m)));
  },
  sf: (r) => r.sample(rnd),
});

// Rolls to reach a target from where an item is: Bright Cube rank-ups to Legendary (each rank's chance), then a
// roll that gives the target (the owner: Quanah's rolls act like a Bright Cube: the better is kept).
function rolls(item: PlanItem, chance: number, d: Draw): number {
  const from = item.rank ? RANKS.indexOf(item.rank) : 0;
  let n = 0;
  for (let r = from; r < 3; r++) n += d.geom(1 / RANK_UP.bright[r]!);
  return n + (chance > 0 ? d.geom(1 / chance) : Infinity);
}
// What an item still costs in Crystals (Star Force to `stars`, rolls to `lines` that count; null: a cost not
// typed). `after`: where an earlier section leaves it (its stars and lines; Legendary only if that section had to
// roll it: one that had those lines already, at Unique, still ranks up here: v6.1.1), so the later one counts only
// the rest.
function crystalsFor(item: PlanItem, stars: number, lines: 0 | 2 | 3, s: QuanahSettingsInput, d: Draw, after?: { stars: number; lines: number }): number | null {
  let c = 0;
  const target = Math.min(stars, item.sfMax);
  const from = Math.min(item.sfMax, Math.max(item.have ? item.stars : 0, after?.stars ?? 0));
  if (target > from) {
    const run = item.sf(from, target);
    if (!run) return null;
    c += d.sf(run);
  }
  const own = item.have ? item.lines : 0;
  const now = Math.max(own, after?.lines ?? 0);
  const rank: Rank | null = after && own < after.lines ? "legendary" : item.have ? item.rank : null;
  if (lines > 0 && item.rolls && now < lines) c += s.cube * rolls({ ...item, rank }, lines === 3 ? item.rolls.lines3 : item.rolls.lines2, d);
  return c;
}

// EXP from the start of a level to the start of another (the EXP table).
export function expBetween(from: number, to: number): number {
  let e = 0;
  for (let l = from; l < to; l++) e += EXP_TO_NEXT[l - 1] ?? 0;
  return e;
}

// ── the Pitched items (the owner): Normal Malefic Star's box gives one of 7 at random (~100 runs a box, 1 Gold a
// run); each of the 7 also from its own boss (~200 runs, 2 Silver a run). For each set of items still missing, the
// faster way to the next one, worked out exactly over every set (2⁷), each step's cost its runs' time plus the
// farming its tickets take. ──
const hoursOf = (seconds: number | null) => (seconds === null ? null : seconds / 3600);
export interface BoxPlan {
  starRuns: number; // Normal Star runs on average
  own: { key: string; boss: QuanahBoss; runs: number }[]; // each box item's own boss, now the better way
  ownLater: number; // own-boss runs on average further on (which item isn't known yet)
  ownLaterHours: number | null; // their time (null: a run time not typed)
  silver: number; // Silver tickets on average
  items: string[]; // the items still missing, in BOX_ITEMS order
  act: Int8Array; // for each set of them (a bit each): -1 Normal Star, else the one to farm from its own boss
}
export function boxPlan(missing: readonly string[], s: QuanahSettingsInput): BoxPlan {
  const star = s.bosses.normalStar;
  const gold = s.rates.advanced.gold;
  const silver = s.rates.advanced.silver;
  // a run's cost in hours: its time and the farming its tickets take (what isn't typed counts as nothing, so the
  // choice still follows what is; a ticket that never drops makes that way endless)
  const runCost = (b: QuanahBoss, ticketRate: number | null) => (hoursOf(s.bosses[b].seconds) ?? 0) + (ticketRate === null ? 0 : div(s.bosses[b].tickets, ticketRate)!);
  const starCost = runCost("normalStar", gold);
  const bossOf = new Map(BOX_ITEMS);
  const items = BOX_ITEMS.map(([k]) => k).filter((k) => missing.includes(k));
  const n = items.length;
  // E[mask]: the expected cost to get every item in mask; act[mask]: -1 Normal Star, else the item to farm
  const E = new Float64Array(1 << n);
  const act = new Int8Array(1 << n);
  const runsStar = new Float64Array(1 << n);
  const runsOwn = new Float64Array(1 << n);
  const silverOwn = new Float64Array(1 << n);
  const hoursOwn = new Float64Array(1 << n);
  let hoursKnown = true;
  for (let mask = 1; mask < 1 << n; mask++) {
    const k = [...Array(n).keys()].filter((i) => mask & (1 << i));
    // Normal Star: boxes until a missing one (7 / k on average, each ~runsPerDrop runs), then any of them alike
    const boxes = 7 / k.length;
    let best = boxes * star.runsPerDrop * starCost + k.reduce((a, i) => a + E[mask & ~(1 << i)]!, 0) / k.length;
    let pick = -1;
    for (const i of k) {
      const b = bossOf.get(items[i]!)!;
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
      runsOwn[mask] = k.reduce((a, i) => a + runsOwn[mask & ~(1 << i)]!, 0) / k.length;
      silverOwn[mask] = k.reduce((a, i) => a + silverOwn[mask & ~(1 << i)]!, 0) / k.length;
      hoursOwn[mask] = k.reduce((a, i) => a + hoursOwn[mask & ~(1 << i)]!, 0) / k.length;
    } else {
      const b = bossOf.get(items[pick]!)!;
      const rest = mask & ~(1 << pick);
      runsStar[mask] = runsStar[rest]!;
      runsOwn[mask] = s.bosses[b].runsPerDrop + runsOwn[rest]!;
      silverOwn[mask] = s.bosses[b].runsPerDrop * s.bosses[b].tickets + silverOwn[rest]!;
      const h = hoursOf(s.bosses[b].seconds);
      if (h === null) hoursKnown = false;
      hoursOwn[mask] = s.bosses[b].runsPerDrop * (h ?? 0) + hoursOwn[rest]!;
    }
  }
  // the own bosses that are the better way now: followed while the plan picks one (no Normal Star in between)
  const own: BoxPlan["own"] = [];
  let mask = (1 << n) - 1;
  while (mask && act[mask]! >= 0) {
    const i = act[mask]!;
    const b = bossOf.get(items[i]!)!;
    own.push({ key: items[i]!, boss: b, runs: s.bosses[b].runsPerDrop });
    mask &= ~(1 << i);
  }
  const ownNow = own.reduce((a, o) => a + o.runs, 0);
  const ownNowHours = own.reduce((a, o) => a + o.runs * (hoursOf(s.bosses[o.boss].seconds) ?? 0), 0);
  const all = (1 << n) - 1;
  return { starRuns: runsStar[all]!, own, ownLater: runsOwn[all]! - ownNow, ownLaterHours: hoursKnown ? hoursOwn[all]! - ownNowHours : null, silver: silverOwn[all]!, items, act };
}
// One simulated player following the plan (`plan`, worked out once: every later set of missing items is one of
// its sets): the Normal Star runs and the own bosses' hours it took, and the Silver it used.
function boxDraw(plan: BoxPlan, s: QuanahSettingsInput, rnd: () => number): { starRuns: number; ownHours: number | null; silver: number } {
  const d = drawWith(rnd);
  const bossOf = new Map(BOX_ITEMS);
  let mask = (1 << plan.items.length) - 1;
  let starRuns = 0;
  let ownHours: number | null = 0;
  let silver = 0;
  while (mask) {
    const i = plan.act[mask]!;
    if (i >= 0) {
      const b = s.bosses[bossOf.get(plan.items[i]!)!];
      const r = d.geom(b.runsPerDrop);
      silver += r * b.tickets;
      const h = hoursOf(b.seconds);
      ownHours = ownHours === null || h === null ? null : ownHours + r * h;
      mask &= ~(1 << i);
    } else {
      starRuns += d.geom(s.bosses.normalStar.runsPerDrop);
      // the box: one of the 7 at random (one already owned, or not missing here, changes nothing)
      const got = plan.items.indexOf(BOX_ITEMS[Math.floor(rnd() * 7)]![0]);
      if (got >= 0) mask &= ~(1 << got);
    }
  }
  return { starRuns, ownHours, silver };
}

// ── the sections ──
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
const of = (have: number, need: number) => `${fmt(Math.min(have, need))} / ${fmt(need)}`;
// (a rate of 0: endless)
const div = (need: number, rate: number | null): number | null => (need <= 0 ? 0 : rate === null ? null : need / rate);
// Together: endless when any is (whatever the others turn out to be), else unknown when any isn't known.
const known = (xs: (number | null)[], f: (xs: number[]) => number): number | null => (xs.includes(Infinity) ? Infinity : xs.includes(null) ? null : f(xs as number[]));
const maxOf = (xs: (number | null)[]) => known(xs, (n) => Math.max(0, ...n));
export const sumOf = (xs: (number | null)[]) => known(xs, (n) => n.reduce((a, b) => a + b, 0));

interface Worked {
  sections: { key: string; title: string; all: boolean; blocks: { activity: Activity; where: string; hours: number | null; rows: PlanRow[] }[]; left: number | null }[];
}
// The whole plan with one way of drawing the random steps.
function work(p: PlanInput, d: Draw, rnd: (() => number) | null, box: BoxPlan): Worked {
  const s = p.settings;
  const it = p.items;
  const has = (k: string) => it[k]?.have ?? false;
  const libae = ["libae-hat", "libae-top", "libae-bottom", "libae-shoes", "libae-gloves", "libae-cape", "libae-shoulder", "libae-weapon"].map((k) => it[k]!).filter(Boolean);
  const sumCrystals = (xs: (number | null)[]) => sumOf(xs);
  const sim = s.rates.levelSim;
  const adv = s.rates.advanced;

  // 1. 18/18: typed hours, by the share of lines found
  const s1Left = p.progress.skillHours * (1 - Math.min(1, p.build.have / p.build.total));
  const s1 = { key: "s1", title: "18/18", all: false, blocks: [{ activity: "Farming" as Activity, where: "Proving Fields 1-1 / 1-2", hours: s1Left, rows: [{ name: "Skill lines", have: of(p.build.have, p.build.total), hours: s1Left, from: "gear" as const }] }], left: s1Left };

  // 2. Lv. 281: levelling Battlesim, everything at once
  const expTo281 = p.level < 281 ? expBetween(p.level, 281) : 0;
  const levelH = div(expTo281, sim.exp);
  const janusH = div(p.hexa.janusFrags, sim.hexa);
  const libae21 = sumCrystals(libae.map((i) => crystalsFor(i, 21, i.key === "libae-weapon" ? 0 : 2, s, d)));
  const wse2 = sumCrystals(["libae-weapon", "secondary", "emblem"].filter((k) => it[k]).map((k) => crystalsFor({ ...it[k]!, sfMax: 0 }, 0, k === "emblem" ? 2 : 3, s, d)));
  const libaeH = libae21 === null ? null : div(libae21, sim.crystals);
  const wseH = wse2 === null ? null : div(wse2, sim.crystals);
  const rings4 = ["ring-restraint", "ring-continuous"].filter((k) => (it[k]?.ring ?? 0) >= 4).length;
  const s2Parts = [levelH, janusH, libaeH, wseH];
  const s2 = {
    key: "s2",
    title: "Lv. 281",
    all: true,
    blocks: [
      { activity: "Battlesim" as Activity, where: "Levelling Battlesim", hours: maxOf([levelH, janusH]), rows: [{ name: "Level", have: `${Math.min(p.level, 281)} / 281`, hours: levelH, from: "gear" as const }, { name: "Sol Janus", have: of(p.hexa.janus, 20), hours: janusH, from: "hexa" as const }, { name: "Jewels at max level", have: of(p.jewels, 18), hours: 0, along: true as const, from: "gear" as const }, { name: "Orbs", have: of(p.progress.orbs, 6), hours: 0, along: true as const, typed: "orbs" as const }] },
      { activity: "Farming" as Activity, where: "Levelling Battlesim's Crystals", hours: maxOf([libaeH, wseH]), rows: [{ name: "Libae at 21★ 2L", have: `${libae.filter((i) => i.have && i.stars >= 21 && (i.key === "libae-weapon" || i.lines >= 2)).length} / ${libae.length} · ${libae21 === null ? "—" : fmt(libae21)} Crystals`, hours: libaeH }, { name: "Weapon + secondary 3L, emblem 2L", have: `${wse2 === null ? "—" : fmt(wse2)} Crystals`, hours: wseH }] },
      { activity: "Bossing" as Activity, where: "", hours: 0, rows: [{ name: "Lv. 4 rings", have: of(rings4, 2), hours: 0, along: true as const, from: "gear" as const }, { name: "Inspector's Mapae", have: of(has("mapae") ? 1 : 0, 1), hours: 0, along: true as const, from: "gear" as const }] },
    ],
    left: maxOf(s2Parts),
  };

  // 3. 3-2 / 3-3 farming: Advanced Fields (Sol Hecate's fragments too: the owner, Battlesim isn't run then: v6.1.1);
  // the tickets spent bossing
  const pitchedKeys = PITCHED_ITEMS.map((i) => pitchedKey(i.id)).filter((k) => it[k]);
  const eternalKeys = (p.show.arcane ? ["eternal-hat", "eternal-top", "eternal-bottom", "eternal-shoulder"] : ["eternal-hat", "eternal-top", "eternal-bottom", "eternal-shoulder", "eternal-gloves", "eternal-cape", "eternal-shoes"]).filter((k) => it[k]);
  const extraKeys = [...(p.show.arcane ? ["arcane-gloves", "arcane-cape", "arcane-shoes"] : []), ...(p.show.dawn ? Object.keys(it).filter((k) => k.startsWith("dawn-")) : [])].filter((k) => it[k]);
  const gearKeys = [...pitchedKeys, ...eternalKeys, ...extraKeys];
  const crystals3 = sumCrystals([
    // (section 2 leaves Libae's at 21★ 2L Legendary: section 3 adds the last star and line)
    ...libae.map((i) => crystalsFor(i, 22, i.key === "libae-weapon" ? 0 : 3, s, d, { stars: 21, lines: i.key === "libae-weapon" ? 0 : 2 })),
    // (section 2 takes the weapon and secondary to 3L and the emblem to 2L: section 3 adds the emblem's 3rd line)
    ...(it.emblem ? [crystalsFor({ ...it.emblem, sfMax: 0 }, 0, 3, s, d, { stars: 0, lines: 2 })] : []),
    ...gearKeys.map((k) => crystalsFor(it[k]!, 22, it[k]!.rolls ? 3 : 0, s, d)),
  ]);
  const ringsBelow5 = ["ring-restraint", "ring-continuous"].filter((k) => (it[k]?.ring ?? 0) < 5).length;
  const grind = ringsBelow5 * s.grindstonesPerRing;
  // Bossing: the Pitched box and own bosses, the hard Eternals from Extreme Kalos (picked boxes), Total Control, the
  // Genesis Badge, Mitra's Rage
  const missingBox = box.items;
  const drawn = rnd ? boxDraw(box, s, rnd) : null;
  const starRuns = drawn ? drawn.starRuns : box.starRuns;
  const silverNeed = drawn ? drawn.silver : box.silver;
  const kalosBoxes = p.show.arcane ? 0 : ["eternal-gloves", "eternal-cape", "eternal-shoes"].filter((k) => it[k] && !has(k)).length;
  // a Pitched item only its Gold boss gives
  const single = (b: QuanahBoss) => {
    const key = pitchedKey(QUANAH_BOSS_FIGURES[b].pitched!);
    return it[key] && !has(key) ? d.geom(s.bosses[b].runsPerDrop) : 0;
  };
  let kalosRuns = 0;
  for (let i = 0; i < kalosBoxes; i++) kalosRuns += d.geom(s.bosses.extremeKalos.runsPerDrop);
  const lotusRuns = single("extremeLotus");
  const bmRuns = single("extremeBlackMage");
  const serenRuns = single("chosenSeren");
  const t = (b: QuanahBoss) => s.bosses[b].tickets;
  const tickets = (b: QuanahBoss) => `${t(b)} ${QUANAH_BOSS_FIGURES[b].ticket}`;
  const goldBoss = starRuns * t("normalStar") + kalosRuns * t("extremeKalos") + lotusRuns * t("extremeLotus") + bmRuns * t("extremeBlackMage") + serenRuns * t("chosenSeren");
  // the Mapae to 22★ 3L: its stars (Mapae Fragments a tap) and rolls (Mapae Fragments a roll); fragments from
  // farming and from every Normal Star run, more Normal Star runs if that isn't enough (or more farming, when the
  // runs give none)
  const mapae = it.mapae;
  const mapaeFrom = mapae?.have ? mapae.stars : 0;
  const mapaeStars = mapae && mapaeFrom < 22 ? mapae.sf(mapaeFrom, 22) : null;
  const mapaeStarFrags = !mapae || mapaeFrom >= 22 ? 0 : mapaeStars ? d.sf(mapaeStars) : null;
  // (not obtained: from nothing, whatever lines are still typed)
  const mapaeRolled = mapae && (!mapae.have || mapae.lines < 3);
  const mapaeRollFrags = mapae?.rolls && mapaeRolled ? s.mapaeRoll * rolls(mapae.have ? mapae : { ...mapae, rank: null }, mapae.rolls.lines3, d) : 0;
  const mapaeFrags = mapaeStarFrags === null ? null : mapaeStarFrags + mapaeRollFrags;
  const goldHave = p.progress.gold;
  const silverHave = p.progress.silver;
  const hecateH = div(p.hexa.hecateFrags, adv.hexa);
  const crystalsH = crystals3 === null ? null : div(crystals3, adv.crystals);
  const silverH = div(Math.max(0, silverNeed - silverHave), adv.silver);
  const grindH = div(grind, adv.grindstones);
  const other = [crystalsH, silverH, grindH, hecateH];
  const solved = mapaeRuns(mapaeFrags, goldBoss - goldHave, starRuns, s, other);
  const extraStar = solved.extra;
  const goldNeed = Math.max(0, goldBoss + extraStar * t("normalStar") - goldHave);
  const goldH = div(goldNeed, adv.gold);
  const farmH = maxOf([...other, goldH, solved.farm]);
  const runH = (runs: number, b: QuanahBoss) => (runs <= 0 ? 0 : hoursOf(s.bosses[b].seconds) === null ? null : runs * hoursOf(s.bosses[b].seconds)!);
  const ownH = drawn ? drawn.ownHours : sumOf([...box.own.map((o) => runH(o.runs, o.boss)), box.ownLater > 0 ? box.ownLaterHours : 0]);
  const bossRows: PlanRow[] = [];
  const starAll = starRuns + extraStar;
  const runs = (b: QuanahBoss, what: string, n: number) => bossRows.push({ name: QUANAH_BOSS_FIGURES[b].name, have: `${tickets(b)} · ${what} · ~${fmt(n)} runs`, hours: runH(n, b) });
  if (starAll > 0) runs("normalStar", `${BOX_ITEMS.length - missingBox.length} / ${BOX_ITEMS.length} Pitched`, starAll);
  for (const o of box.own) runs(o.boss, QUANAH_BOSS_FIGURES[o.boss].drop, o.runs);
  // (several bosses, whose tickets a run can differ: the Silver for all of those runs)
  const silverLater = box.silver - box.own.reduce((a, o) => a + o.runs * t(o.boss), 0);
  if (box.ownLater > 0.5) bossRows.push({ name: "Their own bosses, later", have: `~${fmt(silverLater)} Silver · the last Pitched · ~${fmt(box.ownLater)} runs`, hours: box.ownLaterHours });
  if (kalosBoxes) runs("extremeKalos", `${3 - kalosBoxes} / 3 boxes`, kalosRuns);
  if (lotusRuns) runs("extremeLotus", QUANAH_BOSS_FIGURES.extremeLotus.drop, lotusRuns);
  if (bmRuns) runs("extremeBlackMage", QUANAH_BOSS_FIGURES.extremeBlackMage.drop, bmRuns);
  if (serenRuns) runs("chosenSeren", QUANAH_BOSS_FIGURES.chosenSeren.drop, serenRuns);
  const bossH = sumOf([runH(starAll, "normalStar"), ownH, runH(kalosRuns, "extremeKalos"), runH(lotusRuns, "extremeLotus"), runH(bmRuns, "extremeBlackMage"), runH(serenRuns, "chosenSeren")]);
  const s3 = {
    key: "s3",
    title: "3-2 / 3-3 farming",
    all: false,
    blocks: [
      { activity: "Farming" as Activity, where: "Advanced Fields 3-2 / 3-3", hours: farmH, rows: [{ name: "Quanah Crystals", have: crystals3 === null ? "—" : fmt(crystals3), hours: crystalsH }, { name: "Gold tickets", have: of(goldHave, goldBoss + extraStar * t("normalStar")), hours: goldH }, { name: "Silver tickets", have: of(silverHave, silverNeed), hours: silverH }, { name: "Grindstones", have: of((2 - ringsBelow5) * s.grindstonesPerRing, 2 * s.grindstonesPerRing), hours: grindH }, { name: "Sol Hecate", have: of(p.hexa.hecate, 20), hours: hecateH, from: "hexa" as const }, { name: "Mapae Fragments", have: mapaeFrags === null ? "—" : `${fmt(mapaeFrags)} needed`, ...mapaeHours(solved.farm) }] },
      { activity: "Bossing" as Activity, where: "", hours: bossH, rows: bossRows },
    ],
    left: sumOf([farmH, bossH]),
  };

  // 4. post-endgame: Lv. 285 and the Gold tickets for the Mapae's double prime (Advanced Fields), its Normal Star
  // runs, the rest of the HEXA wanted (fragment-focused Battlesim)
  const expTo285 = p.level < 285 ? expBetween(Math.max(p.level, 281), 285) : 0;
  const lvH = div(expTo285, adv.exp);
  // the Mapae's double prime: Legendary already if section 3 had to roll it for its 3 lines (v6.1.1: its rank-ups
  // counted once), else from its own rank
  const primeFrags = mapae?.rolls && !mapae.double ? s.mapaeRoll * rolls({ ...mapae, rank: mapaeRolled ? "legendary" : mapae.rank }, mapae.rolls.double, d) : 0;
  const leftoverGold = Math.max(0, goldHave - goldBoss - extraStar * t("normalStar"));
  const post = mapaeRuns(primeFrags, -leftoverGold, 0, s, [lvH]);
  const postGold = Math.max(0, post.extra * t("normalStar") - leftoverGold);
  const postGoldH = div(postGold, adv.gold);
  const postFarm = maxOf([lvH, postGoldH, post.farm]);
  const postBoss = runH(post.extra, "normalStar");
  const hexaH = div(p.hexa.restFrags, s.rates.fragSim.hexa);
  const s4 = {
    key: "s4",
    title: "Post-endgame",
    all: false,
    blocks: [
      { activity: "Farming" as Activity, where: "Advanced Fields 3-2 / 3-3", hours: postFarm, rows: [{ name: "Level", have: `${Math.min(p.level, 285)} / 285`, hours: lvH }, { name: "Gold tickets", have: of(0, postGold), hours: postGoldH }, ...(mapae ? [{ name: "Double prime the Mapae", have: mapae.double ? "done" : `not yet · ${fmt(primeFrags)} Mapae Fragments`, ...mapaeHours(post.farm), from: "gear" as const }] : [])] },
      { activity: "Bossing" as Activity, where: "", hours: postBoss, rows: post.extra > 0 ? [{ name: QUANAH_BOSS_FIGURES.normalStar.name, have: `${tickets("normalStar")} · the Mapae's Fragments · ~${fmt(post.extra)} runs`, hours: postBoss }] : [] },
      { activity: "Battlesim" as Activity, where: "Fragment-focused Battlesim", hours: hexaH, rows: [{ name: "HEXA to the wanted levels", have: `${Math.round(p.hexa.wantedShare * 100)}% · ${fmt(p.hexa.restFrags)} fragments`, hours: hexaH, from: "hexa" as const }] },
    ],
    left: sumOf([postFarm, postBoss, hexaH]),
  };
  return { sections: [s1, s2, s3, s4] };
}

// Mapae Fragments still needed, from farming (an hour of Advanced Fields: `rate.mapae`) during the section's
// farming and from every Normal Star run (`mapaePerStarRun`): the extra Normal Star runs to make up the rest, each
// also a Gold ticket to farm (`extra`); when runs can't (they give none, or no Gold ever drops), farming alone, so
// many hours in all (`farm`; 0: not needed; null: its rate isn't typed; endless: it gives none either).
// `goldOwed`: the Gold the section needs before them, less what's on hand (under 0: spare Gold on hand); `other`:
// its other farming needs' hours.
function mapaeRuns(frags: number | null, goldOwed: number, starRuns: number, s: QuanahSettingsInput, other: (number | null)[]): { extra: number; farm: number | null } {
  if (frags === null) return { extra: 0, farm: null }; // (a star's cost not typed: how long isn't known either)
  if (frags <= 0) return { extra: 0, farm: 0 };
  const per = s.mapaePerStarRun;
  const m = s.rates.advanced.mapae;
  const g = s.rates.advanced.gold;
  const t = s.bosses.normalStar.tickets;
  // the farming done anyway (what isn't known, or never ends, left out: the section says so itself), its own Gold's too
  const farmH = Math.max(0, ...[...other, div(goldOwed, g)].filter((h) => h !== null && h !== Infinity) as number[]);
  if (frags <= per * starRuns) return { extra: 0, farm: 0 };
  // (more are needed than those runs give: how long isn't known without farming's own rate)
  const along = m === null ? null : 0;
  let need = frags - per * starRuns - (m ?? 0) * farmH;
  if (need <= 0) return { extra: 0, farm: along };
  let extra = 0;
  if (per > 0) {
    // more runs: first on Gold there already is (on hand, or from that farming), then each run's Gold adds farming
    // (and with it more fragments)
    const free = t > 0 ? Math.max(0, ((g ?? 0) * farmH - goldOwed) / t) : Infinity;
    if (need <= per * free) return { extra: need / per, farm: along };
    need -= per * free;
    if (g !== 0) return { extra: free + need / (per + (g ? ((m ?? 0) * t) / g : 0)), farm: along };
    extra = free;
  }
  const more = div(need, m);
  return { extra, farm: more === null ? null : farmH + more };
}
// The Mapae's line: it comes along with the section's farming and runs, unless farming alone has to give it.
const mapaeHours = (farm: number | null) => (farm === 0 ? { hours: 0, along: true as const } : { hours: farm });

// The plan: each section's averages, and the 90% from `runs` simulated players (seeded, so the page shows the
// same numbers each time).
const missingOf = (p: PlanInput) => BOX_ITEMS.map(([k]) => k).filter((k) => p.items[k] && !p.items[k]!.have);
export function quanahPlan(p: PlanInput, runs = 600, seed = 6100): { sections: PlanSection[]; p90: number | null } {
  const box = boxPlan(missingOf(p), p.settings);
  const avg = work(p, MEAN, null, box);
  const rnd = random(seed);
  const samples = Array.from({ length: runs }, () => work(p, drawWith(rnd), rnd, box));
  // (a player who never gets there comes last: endless only when that's more than 1 in 10)
  const q90 = (pick: (w: Worked) => number | null): number | null => {
    const xs = samples.map(pick);
    return xs.includes(null) ? null : percentile(Float64Array.from(xs as number[]).sort(), 0.9);
  };
  return {
    sections: avg.sections.map((sec, i) => ({
      ...sec,
      p90: q90((w) => w.sections[i]!.left),
      blocks: sec.blocks.map((b, j) => ({ ...b, p90: q90((w) => w.sections[i]!.blocks[j]!.hours) })),
    })),
    // the whole plan's: the sections' times added for each of the same simulated players
    p90: q90((w) => sumOf(w.sections.map((s) => s.left))),
  };
}
// Each section's hours on average only: the hours from the start (no simulated players needed).
export const planStart = (p: PlanInput): (number | null)[] => work(p, MEAN, null, boxPlan(missingOf(p), p.settings)).sections.map((s) => s.left);
