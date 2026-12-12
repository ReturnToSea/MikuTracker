import { QUANAH_PROGRESS_DEFAULTS, QUANAH_SETTINGS_DEFAULTS, type QuanahProgressInput, type QuanahSettingsInput } from "@miku/shared";
import { describe, expect, it } from "vitest";
import { drawWith, goalsOf, MEAN, nextTarget, type PlanItem, type StarRun, type Upgrade, upgradeLines, upgradesOf } from "../src/calc/quanahGoals";
import { boxPlan, expBetween, expLeft, type PlanInput, planStart, quanahPlan } from "../src/calc/quanahPlan";
import { random } from "../src/calc/starForce";
import { EXP_TO_NEXT } from "../src/gameFigures/expTable";

// The Quanah Progress page's plan (v6.1.0; the stages' goals, spares, upgrading: v6.2.0; on hand only, the Pitched items
// Star first: v6.2.2), checked
// against figures worked out by hand.

const settings = (change: (s: QuanahSettingsInput) => void = () => {}): QuanahSettingsInput => {
  const s = structuredClone(QUANAH_SETTINGS_DEFAULTS);
  // (the rates the figures below are worked out with, whatever the starting ones are; no time for upgrading)
  for (const r of Object.values(s.rates)) Object.assign(r, { exp: null, crystals: null, gold: null, silver: null, grindstones: null, mapae: null, hexa: null });
  Object.assign(s.rates.fragSim, { hexa: 900 });
  Object.assign(s.rates.a33, { crystals: 1000, gold: 10, silver: 20, mapae: 4, hexa: 100 });
  Object.assign(s.rates.levelSim, { hexa: 500 });
  for (const b of Object.values(s.bosses)) Object.assign(b, { mapae: null, crystals: null, seconds: null, eternalRuns: null });
  s.bosses.normalStar.mapae = 3;
  s.secs = { tap: 0, roll: 0, flame: 0 };
  change(s);
  return s;
};
const BERSERKED = "pitched-berserked";
const EYEPATCH = "pitched-magic_eyepatch";
const R = { lines2: 0.5, lines3: 0.25, double: 0.1, crit: 0, crit2: 0 };
const RANKUPS = 1 / 0.17 + 1 / 0.11 + 1 / 0.05; // Bright Cube, Rare to Legendary

// A Star Force run that always takes the same.
const fixed = (cost: number, taps = 0, booms = 0): StarRun => ({ avg: { cost, taps, booms }, sample: () => ({ cost, taps, booms }) });
const free = () => fixed(0);
const groupOf = (key: string): PlanItem["group"] => (key.startsWith("pitched") ? "pitched" : key.startsWith("dawn") ? "dawn" : key.startsWith("eternal") ? "eternal" : key.startsWith("arcane") ? "arcane" : key === "mapae" ? "mapae" : key.startsWith("libae") ? "libae" : "wse");
const item = (o: Partial<PlanItem> & { key: string }): PlanItem => ({ name: o.key, group: groupOf(o.key), have: false, stars: 0, sfMax: 0, rank: null, lines: 0, crits: 0, double: false, rolls: null, doubleText: "double prime", mixText: "", sf: free, score: 0, flame: null, copies: 0, ...o });
const RINGS = [item({ key: "ring-restraint", have: true, ring: 5 }), item({ key: "ring-continuous", have: true, ring: 5 })];

// At Lv. 285 with 18 / 18 and the HEXA done: nothing but what a test adds.
function input(o: { items?: PlanItem[]; s?: QuanahSettingsInput; level?: number; progress?: Partial<QuanahProgressInput>; hexa?: Partial<PlanInput["hexa"]> }): PlanInput {
  return {
    level: o.level ?? 285,
    items: Object.fromEntries([...(o.items ?? []), ...RINGS].map((i) => [i.key, i])),
    hexa: { janus: 20, hecate: 20, janusFrags: 0, hecateFrags: 0, restFrags: 0, owned: 0, known: true, ...o.hexa },
    progress: { ...structuredClone(QUANAH_PROGRESS_DEFAULTS), skills: 18, ...o.progress },
    settings: o.s ?? settings(),
  };
}
type Sections = ReturnType<typeof quanahPlan>["sections"];
const row = (sec: Sections[number], name: string) => sec.blocks.flatMap((b) => b.rows).find((r) => r.name === name);
const block = (sec: Sections[number], activity: string) => sec.blocks.find((b) => b.activity === activity)!;
const plan = (p: PlanInput, runs = 1) => quanahPlan(p, runs).sections;

describe("EXP", () => {
  it("adds the EXP table's levels: none for the same level, one level's own, and any split adds up", () => {
    expect(expBetween(270, 270)).toBe(0);
    expect(expBetween(260, 261)).toBe(EXP_TO_NEXT[259]);
    expect(expBetween(260, 285)).toBe(expBetween(260, 281) + expBetween(281, 285));
  });
  it("from a level and the % into it: the rest of that level and the ones after (v6.2.0)", () => {
    expect(expLeft(280, 25, 281)).toBeCloseTo(EXP_TO_NEXT[279]! * 0.75, 0);
    expect(expLeft(279, 50, 281)).toBeCloseTo(EXP_TO_NEXT[278]! / 2 + EXP_TO_NEXT[279]!, 0);
    expect(expLeft(281, 50, 281)).toBe(0);
  });
});

describe("boxPlan: Normal Malefic Star's box or each Pitched item's own boss", () => {
  const at = (change: (s: QuanahSettingsInput) => void = () => {}) => settings((s) => ((s.rates.a33.silver = 29), change(s)));
  it("one item, its own boss faster: 200 runs × (2 min + 2 Silver ÷ 29 an hour) ≈ 20.5 h beats 7 boxes × 100 runs × (1 min + 1 Gold ÷ 10) ≈ 81.7 h", () => {
    const p = boxPlan([BERSERKED], at((s) => ((s.bosses.normalStar.seconds = 60), (s.bosses.hardLotus.seconds = 120))), "a33");
    expect(p).toMatchObject({ starRuns: 0, ownRuns: [200], now: [0], items: [BERSERKED] });
    expect(p.act[1]).toBe(0);
  });
  it("one item, Normal Star faster (its own boss 2,000 runs): 7 boxes of 100 runs", () => {
    expect(boxPlan([BERSERKED], at((s) => (s.bosses.hardLotus.runsPerDrop = 2000)), "a33")).toMatchObject({ now: [], starRuns: 700, ownRuns: [0] });
  });
  it("two items from the box: 7/2 boxes for the first, 7 for the second (10.5 boxes, 1,050 runs)", () => {
    const p = boxPlan([EYEPATCH, BERSERKED], at((s) => (s.bosses.hardLotus.runsPerDrop = s.bosses.hardDamien.runsPerDrop = 2000)), "a33");
    expect(p.items).toEqual([BERSERKED, EYEPATCH]); // in the box's order
    expect(p.starRuns).toBeCloseTo(1050, 9);
    expect(p.ownRuns).toEqual([0, 0]);
  });
  it("the box for the first of two (3.5 boxes of 20 runs), then the other's own boss: half of 200 runs each, as either is as likely left", () => {
    const p = boxPlan([BERSERKED, EYEPATCH], at((s) => (s.bosses.normalStar.runsPerDrop = 20)), "a33");
    expect([p.act[3], p.act[1], p.act[2]]).toEqual([-1, 0, 1]);
    expect(p.starRuns).toBeCloseTo(70, 9);
    expect(p.ownRuns[0]).toBeCloseTo(100, 9);
    expect(p.ownRuns[1]).toBeCloseTo(100, 9);
    expect(p.now).toEqual([]);
  });
  it("the field picked: its own ticket rates (3-2 with no Silver at all: the box)", () => {
    const s = at((s) => (s.rates.a32.silver = 0));
    expect(boxPlan([BERSERKED], s, "a33").starRuns).toBe(0);
    expect(boxPlan([BERSERKED], s, "a32").starRuns).toBe(700);
  });
});

describe("boxPlan, Normal Malefic Star first (v6.2.2, the owner): an own boss only when faster than Star for its item and the Silver on hand covers them", () => {
  // Star: a run 1 min, ~7 boxes of 100 runs for one item = 700 min; Hard Lotus: 200 runs of 2 min = 400 min, 2 Silver a run
  const at = (change: (s: QuanahSettingsInput) => void = () => {}) => settings((s) => ((s.bosses.normalStar.seconds = 60), (s.bosses.hardLotus.seconds = 120), (s.bosses.hardDamien.seconds = 120), change(s)));
  const way = (silver: number) => ({ starFirst: true, silver });
  it("one item, its boss faster and 400 Silver on hand for its 200 runs: its own boss, named", () => {
    expect(boxPlan([BERSERKED], at(), "a33", way(400))).toMatchObject({ starRuns: 0, ownRuns: [200], now: [0] });
  });
  it("399 Silver: not enough, so Star (7 boxes, 700 runs), whatever the tickets would cost", () => {
    expect(boxPlan([BERSERKED], at(), "a33", way(399))).toMatchObject({ starRuns: 700, ownRuns: [0], now: [] });
  });
  it("its boss slower than Star for its item (200 runs of 4 min = 800 min against 700): Star, Silver or not", () => {
    expect(boxPlan([BERSERKED], at((s) => (s.bosses.hardLotus.seconds = 240)), "a33", way(1e6))).toMatchObject({ starRuns: 700, ownRuns: [0] });
  });
  it("per boss: Hard Lotus faster, Hard Damien slower (6 min a run): Lotus's item from Lotus (its 400 Silver are there), Damien's from Star (700 runs)", () => {
    const p = boxPlan([BERSERKED, EYEPATCH], at((s) => (s.bosses.hardDamien.seconds = 360)), "a33", way(400));
    expect(p.ownRuns).toEqual([200, 0]);
    expect(p.starRuns).toBeCloseTo(700, 9);
    expect(p.now).toEqual([0]);
  });
  it("a run time not typed never wins (the review): Lotus's not typed stays on Star; Star's not typed, a typed Lotus is the way", () => {
    expect(boxPlan([BERSERKED], at((s) => (s.bosses.hardLotus.seconds = null)), "a33", way(400))).toMatchObject({ starRuns: 700, ownRuns: [0] });
    expect(boxPlan([BERSERKED], at((s) => (s.bosses.normalStar.seconds = null)), "a33", way(400))).toMatchObject({ starRuns: 0, ownRuns: [200] });
  });
  it("both faster, Silver for one (400 of 800): Star for the first (3.5 boxes, 350 runs), then the one left from its own boss (half of 200 runs each)", () => {
    const p = boxPlan([BERSERKED, EYEPATCH], at(), "a33", way(400));
    expect([p.act[3], p.act[1], p.act[2]]).toEqual([-1, 0, 1]);
    expect(p.starRuns).toBeCloseTo(350, 9);
    expect(p.ownRuns[0]).toBeCloseTo(100, 9);
    expect(p.ownRuns[1]).toBeCloseTo(100, 9);
    expect(p.now).toEqual([]);
  });
});

describe("the stages' goals (agreed with the owner, 2026-12-11)", () => {
  it("each kind of gear: its stars, lines and flames by stage; nothing Eternal or Arcane before stage 4", () => {
    expect(goalsOf("libae-hat")).toEqual({ stars: { 2: 21, 3: 22 }, potential: { 2: "2L", 3: "3L" }, flames: { 2: "libae" } });
    expect(goalsOf("libae-weapon")).toEqual({ stars: { 2: 21, 3: 22 }, potential: { 2: "3L" }, flames: { 2: "libaeWeapon" } });
    expect(goalsOf("secondary").potential).toEqual({ 2: "3L", 4: "double" });
    expect(goalsOf("emblem").potential).toEqual({ 2: "2L" });
    expect(goalsOf("pitched-mitras_rage")).toEqual({ stars: { 3: 22 }, potential: { 3: "3L", 4: "double" }, flames: { 3: "stage3", 4: "stage4" } });
    expect(goalsOf("dawn-1012757")).toEqual({ stars: { 3: 22 }, potential: { 3: "3L" }, flames: { 3: "stage3" } });
    expect(goalsOf("mapae")).toEqual({ stars: { 3: 22 }, potential: { 3: "3L", 4: "double" }, flames: {} });
    expect(goalsOf("eternal-hat")).toEqual({ stars: { 4: 22 }, potential: { 4: "double" }, flames: { 4: "stage4" } });
    expect(goalsOf("arcane-shoes")).toEqual({ stars: { 4: 22 }, potential: { 4: "3L" }, flames: { 4: "arcaneArmor" } });
    // the gloves (v6.2.2, the owner): a Crit Damage line in stage 2, one and another that counts in 3; the Eternal gloves'
    // double prime (2 Crit Damage lines); the Arcane gloves like Libae's in 3
    expect(goalsOf("libae-gloves")).toEqual({ stars: { 2: 21, 3: 22 }, potential: { 2: "crit", 3: "crit2" }, flames: { 2: "libae" } });
    expect(goalsOf("eternal-gloves")).toEqual({ stars: { 4: 22 }, potential: { 4: "double" }, flames: { 4: "stage4" } });
    expect(goalsOf("arcane-gloves")).toEqual({ stars: { 4: 22 }, potential: { 4: "crit2" }, flames: { 4: "arcaneArmor" } });
    expect(goalsOf("arcane-weapon")).toEqual({ stars: { 4: 22 }, potential: { 4: "3L" }, flames: { 4: "arcaneWeapon" } });
    expect(goalsOf("ring-restraint")).toEqual({ stars: {}, potential: {}, flames: {} });
  });
});

describe("what an item takes, stage by stage", () => {
  const C = { cube: 20, flame: 10, mapaeRoll: 2 };
  const told = (i: PlanItem) => upgradesOf(i, C, MEAN).map((u) => [u.stage, u.kind, u.goal, Number(u.n.toFixed(6)), u.cost === null ? null : Number(u.cost.toFixed(4))]);
  const num = (n: number) => Number(n.toFixed(6));
  it("a Libae piece not owned: 0 → 21★ then 21 → 22★; rank-ups and 2 rolls for 2 lines, then 3 lines (half the 2L rolls are 3L already: 2 rolls)", () => {
    const asked: string[] = [];
    const i = item({ key: "libae-hat", sfMax: 30, rolls: R, sf: (a, b) => (asked.push(`${a}-${b}`), fixed(100, 10, 1)), flame: () => ({ score: 132, avg: 50 }) });
    expect(told(i)).toEqual([
      [2, "starForce", "0 → 21★", 10, 100],
      [2, "potential", "2L", num(RANKUPS + 2), Number((20 * (RANKUPS + 2)).toFixed(4))],
      [2, "flames", "0 / 132", 50, 500],
      [3, "starForce", "21 → 22★", 10, 100],
      [3, "potential", "3L", 2, 40], // (1 − 0.25 ÷ 0.5) × 1 ÷ 0.25
    ]);
    expect(asked).toEqual(["0-21", "21-22"]);
  });
  it("its 2 lines there already, at Unique: nothing in stage 2; its rank-up (20 rolls) and all 4 rolls in stage 3 (the review of v6.1.0)", () => {
    const i = item({ key: "libae-hat", have: true, stars: 22, sfMax: 30, rank: "unique", lines: 2, rolls: R, sf: free });
    expect(told(i)).toEqual([[3, "potential", "3L", 24, 480]]);
  });
  it("Libae's gloves (v6.2.2): a Crit Damage line at 1 in 5 (5 rolls), then one and another at 1 in 10, half of those already (5 rolls)", () => {
    const gloves = item({ key: "libae-gloves", rolls: { ...R, crit: 0.2, crit2: 0.1 } });
    const pot = upgradesOf(gloves, C, MEAN).filter((u) => u.kind === "potential");
    expect(pot.map((u) => [u.stage, u.goal])).toEqual([[2, "1 Crit Damage"], [3, "Crit Damage + 1"]]);
    expect(pot[0]!.n).toBeCloseTo(RANKUPS + 5, 9);
    expect(pot[1]!.n).toBeCloseTo((1 - 0.1 / 0.2) * 10, 9);
    // a Crit Damage line there already: stage 2 done; with a second line that counts, stage 3 too
    const have = (crits: number, lines: number) => upgradesOf({ ...gloves, have: true, rank: "legendary", crits, lines }, C, MEAN).filter((u) => u.kind === "potential").map((u) => u.stage);
    expect([have(1, 1), have(1, 2), have(0, 2)]).toEqual([[3], [], [2, 3]]);
  });
  it("the Eternal gloves' double prime is 2 Crit Damage lines (its own chance), its name said so", () => {
    const gloves = item({ key: "eternal-gloves", rolls: { ...R, double: 0.05 }, doubleText: "2 Crit Damage" });
    const pot = upgradesOf(gloves, C, MEAN).find((u) => u.kind === "potential")!;
    expect([pot.stage, pot.goal]).toEqual([4, "2 Crit Damage"]);
    expect(pot.n).toBeCloseTo(RANKUPS + 20, 9);
  });
  it("what's typed on an item not obtained counts for nothing", () => {
    const i = item({ key: "eternal-hat", have: false, stars: 22, sfMax: 22, rank: "legendary", lines: 3, double: true, rolls: R, score: 300, sf: () => fixed(7), flame: () => ({ score: 200, avg: 1000 }) });
    expect(told(i).map((x) => [x[1], x[3]])).toEqual([["starForce", 0], ["potential", num(RANKUPS + 10)], ["flames", 1000]]);
  });
  it("flames: the score reached is done; stage 3's flames are tries for stage 4's score too (1,000 − 125)", () => {
    const flame = (g: string) => (g === "stage3" ? { score: 146, avg: 125 } : { score: 171, avg: 1000 });
    const at = (score: number) => told(item({ key: "pitched-berserked", have: true, stars: 22, sfMax: 22, rank: "legendary", lines: 3, double: true, rolls: R, score, flame, sf: free })).map((x) => [x[0], x[2], x[3]]);
    expect(at(100)).toEqual([[3, "100 / 146", 125], [4, "100 / 171", 875]]);
    expect(at(150)).toEqual([[4, "150 / 171", 1000]]);
    expect(at(171)).toEqual([]);
  });
  it("a star's cost not typed: its cost isn't known, the rest is", () => {
    const i = item({ key: "dawn-x", have: true, sfMax: 22, rank: "legendary", lines: 3, rolls: R, sf: () => ({ avg: { cost: null, taps: 300, booms: 7 }, sample: () => ({ cost: null, taps: 300, booms: 7 }) }) });
    expect(told(i)).toEqual([[3, "starForce", "0 → 22★", 300, null]]);
    expect(upgradesOf(i, C, MEAN)[0]!.booms).toBe(7);
  });
  it("the Mapae's rolls in Mapae Fragments (2 a roll)", () => {
    const i = item({ key: "mapae", have: true, stars: 22, sfMax: 22, rank: "legendary", lines: 3, rolls: R, sf: free });
    expect(told(i)).toEqual([[4, "potential", "double prime", 10, 20]]);
  });
  it("simulated players take the same on average: 200,000 of them, each kind of step (within 1%)", () => {
    const i = item({ key: "pitched-berserked", sfMax: 22, rolls: { lines2: 0.1, lines3: 0.02, double: 0.004, crit: 0, crit2: 0 }, sf: () => fixed(0, 80), flame: (g) => (g === "stage3" ? { score: 146, avg: 125 } : { score: 171, avg: 1000 }) });
    const d = drawWith(random(5));
    const sum = new Map<string, number>();
    const N = 200_000;
    for (let k = 0; k < N; k++) for (const u of upgradesOf(i, C, d)) sum.set(`${u.stage}${u.kind}`, (sum.get(`${u.stage}${u.kind}`) ?? 0) + u.n / N);
    for (const u of upgradesOf(i, C, MEAN)) expect(sum.get(`${u.stage}${u.kind}`)! / u.n, `${u.stage} ${u.kind}`).toBeCloseTo(1, 1.7);
  });
});

describe("items alike as one line", () => {
  const u = (key: string, o: Partial<Upgrade> = {}): Upgrade => ({ key, name: key, group: groupOf(key), kind: "starForce", stage: 3, goal: "21 → 22★", n: 79, booms: 0, cost: 3800, atLegendary: 0, ...o });
  it("the same goal and as much to do, by kind of gear; what's different on its own; the longest first within a kind", () => {
    const lines = upgradeLines([u("pitched-a", { goal: "0 → 22★", n: 80 }), u("libae-hat"), u("libae-top"), u("libae-cape", { n: 500, goal: "0 → 22★" }), u("mapae", { cost: 755, n: 156 })], 3);
    expect(lines.map((l) => [l.name, l.goal, l.n, l.cost, l.fragments])).toEqual([
      ["libae-cape", "0 → 22★", 500, 3800, false],
      ["Libae × 2", "21 → 22★", 158, 7600, false],
      ["pitched-a", "0 → 22★", 80, 3800, false],
      ["mapae", "21 → 22★", 156, 755, true],
    ]);
    expect(lines[1]!.of).toEqual(["libae-hat", "libae-top"]);
    expect(lines[1]!.hours).toBeCloseTo((158 * 3) / 3600, 12);
    // the same taps on a dearer level: its own line
    expect(upgradeLines([u("pitched-a"), u("pitched-b", { cost: 5000 })], 3)).toHaveLength(2);
    expect(upgradeLines([u("libae-hat", { cost: null }), u("libae-top", { cost: null })], 3)[0]!.cost).toBeNull();
  });
});

describe("the Mapae's double prime by percentile (the owner)", () => {
  it("the average first; past it 70%, 75%, 80%…: the Fragments where that share of players have it", () => {
    expect(nextTarget(0, 6385)).toEqual({ to: 6385, at: "average" });
    expect(nextTarget(6384, 6385)).toEqual({ to: 6385, at: "average" });
    const t = [6385, 7690, 8852, 14703].map((u) => nextTarget(u, 6385));
    expect(t.map((x) => x.at)).toEqual([70, 75, 80, 91]);
    expect(t.map((x) => Math.round(x.to))).toEqual([7687, 8851, 10276, 15375]);
  });
  it("the share is right: 200,000 players rolling at 1 in 50; 70% of them done by the 70% mark", () => {
    const d = drawWith(random(9));
    const mark = nextTarget(50, 50).to;
    let done = 0;
    for (let i = 0; i < 200_000; i++) if (d.tries(50) <= mark) done++;
    expect(done / 200_000).toBeCloseTo(0.7, 1.7);
  });
  it("past the last one: another average", () => {
    expect(nextTarget(100_000, 100)).toEqual({ to: 100_100, at: 99.9 });
  });
});

describe("stages 1 and 2", () => {
  it("18/18: all of its typed hours until it's 18, then none (no working out a part of it)", () => {
    const at = (skills: number) => plan(input({ progress: { skills, skillHours: 14 } }))[0]!.left;
    expect([at(0), at(17), at(18)]).toEqual([14, 14, 0]);
  });
  const s = settings((s) => {
    s.levelHours = 1;
    s.rates.levelSim.crystals = 1000;
  });
  const hat = item({ key: "libae-hat", have: true, stars: 0, sfMax: 30, rank: "legendary", lines: 3, rolls: R, sf: (a) => fixed(a === 0 ? 8000 : 0, 1200) });
  it("Lv. 281: levelling Battlesim for its longest need (the gear's 8,000 Crystals at 1,000 an hour, over the level's 5 h and Janus's 2), and the upgrading added", () => {
    const tapped = structuredClone(s);
    tapped.secs.tap = 3; // 1,200 taps: an hour
    const s2 = plan(input({ level: 276, items: [hat], s: tapped, hexa: { janus: 10, janusFrags: 1000 } }))[1]!;
    expect(block(s2, "Battlesim").hours).toBeCloseTo(8, 9);
    expect(row(s2, "Level")).toMatchObject({ have: "276 / 281", hours: 5 });
    expect(row(s2, "Quanah Crystals")).toMatchObject({ have: "0 / 8,000", hours: 8 });
    expect(row(s2, "Sol Janus")).toMatchObject({ have: "Lv. 10 / 20 · 0 / 1,000 frags", hours: 2, from: "hexa" });
    expect(block(s2, "Upgrading").hours).toBeCloseTo(1, 9);
    expect(s2.left).toBeCloseTo(9, 9);
    expect(s2.blocks.map((b) => b.activity)).toEqual(["Battlesim", "Upgrading", "Bossing"]); // no farming stage in it (the owner)
  });
  it("every level from 260 to 281 takes the same time, whatever EXP it needs (the owner: 2 h): 42 h in all, 2 h the last one; the % into it comes off", () => {
    const hours = (level: number, pct = 0) => row(plan(input({ level, progress: { pct } }))[1]!, "Level")!.hours;
    expect([hours(260), hours(270), hours(280), hours(280, 25), hours(281), hours(284, 50)]).toEqual([42, 22, 2, 1.5, 0, 0]);
  });
  it("the rings are stage 2's at Lv. 4, stage 3's Grindstones at Lv. 5", () => {
    const p = input({});
    p.items = Object.fromEntries(Object.entries(p.items).map(([k, i]) => [k, { ...i, ring: 4 }]));
    expect(row(plan(p)[1]!, "Lv. 4 rings")!.have).toBe("2 / 2");
    expect(row(plan(p)[2]!, "Grindstones")!.have).toBe("0 / 20");
  });
  it("the % into the level and the Crystals on hand come off", () => {
    const s2 = plan(input({ level: 280, items: [hat], s: settings((x) => ((x.levelHours = 1), (x.rates.levelSim.crystals = 1000))), progress: { pct: 40, crystals: 7900 } }))[1]!;
    expect(row(s2, "Level")!.hours).toBeCloseTo(0.6, 9);
    expect(row(s2, "Quanah Crystals")).toMatchObject({ have: "7,900 / 8,000", hours: 0.1 });
  });
  it("an upgrading line: how many items, taps and Crystals, and item by item", () => {
    const s2 = plan(input({ level: 276, items: [hat], s }))[1]!;
    expect(row(s2, "Star Force")).toMatchObject({ have: "1 item · ~1,200 taps · 8,000 Crystals", items: [{ name: "libae-hat", goal: "0 → 21★", n: 1200, cost: 8000 }] });
    expect(row(s2, "Potential")).toBeUndefined(); // (none to do)
  });
});

describe("only what's on hand counts (v6.2.2, the owner): what the stages before don't use goes on, nothing farmed is counted ahead", () => {
  it("levelling Battlesim's 10,000 Crystals and 5,000 HEXA fragments aren't counted in stage 3 or 4: each line on hand / all needed up to the end of the stage", () => {
    const s = settings((s) => ((s.levelHours = 2), (s.rates.levelSim.crystals = 1000), (s.rates.a33.exp = 1e15)));
    const hat = item({ key: "libae-hat", have: true, stars: 0, sfMax: 30, rank: "legendary", lines: 3, rolls: R, sf: (a) => fixed(a === 0 ? 4000 : 9000) });
    const p = plan(input({ level: 276, items: [hat], s, progress: { crystals: 500 }, hexa: { janus: 10, hecate: 10, janusFrags: 1000, hecateFrags: 2916, restFrags: 5000 } }));
    // stage 2 uses the 500: stage 3 farms all of its 9,000 at 1,000 an hour
    expect(row(p[1]!, "Quanah Crystals")).toMatchObject({ have: "500 / 4,000", hours: 3.5 });
    expect(row(p[2]!, "Quanah Crystals")).toMatchObject({ have: "500 / 13,000", hours: 9 });
    expect(row(p[2]!, "Sol Hecate")).toMatchObject({ have: "Lv. 10 / 20 · 0 / 3,916 frags", hours: 29.16 });
    // stage 4: all of the rest at 900 an hour (it has no farming of its own)
    expect(row(p[3]!, "HEXA to the wanted levels")).toMatchObject({ have: "0 / 8,916 fragments", hours: 5000 / 900 });
  });
  it("HEXA fragments owned go to Sol Janus, then Sol Hecate, then the rest (4,500: Janus's 1,000, Hecate's 2,916, 584 of the rest)", () => {
    const p = plan(input({ level: 276, hexa: { janus: 10, hecate: 10, janusFrags: 1000, hecateFrags: 2916, restFrags: 5000, owned: 4500 } }));
    expect(row(p[1]!, "Sol Janus")).toMatchObject({ have: "Lv. 10 / 20 · 4,500 / 1,000 frags", hours: 0 });
    expect(row(p[2]!, "Sol Hecate")).toMatchObject({ have: "Lv. 10 / 20 · 4,500 / 3,916 frags", hours: 0 });
    expect(row(p[3]!, "HEXA to the wanted levels")!.hours).toBeCloseTo((5000 - 584) / 900, 9);
  });
  it("✓ only once everything up to the end of the stage is done (none left to need); enough on hand isn't done: 0 h, no ✓", () => {
    const hat = (stars: number) => item({ key: "libae-hat", have: true, stars, sfMax: 30, rank: "legendary", lines: 3, sf: () => fixed(2000) });
    const s = settings((x) => (x.rates.levelSim.crystals = 1000));
    expect(row(plan(input({ items: [hat(21)], s, progress: { crystals: 5000 } }))[2]!, "Quanah Crystals")).toMatchObject({ have: "5,000 / 2,000", hours: 0 });
    expect(row(plan(input({ items: [hat(21)], s, progress: { crystals: 5000 } }))[2]!, "Quanah Crystals")!.done).toBeUndefined();
    expect(row(plan(input({ items: [hat(22)], s, progress: { crystals: 5000 } }))[2]!, "Quanah Crystals")).toMatchObject({ have: "5,000 / 0", done: true });
    // a class without HEXA figures (Erel Light, until v6.3.0): 0 fragments to need, but nothing's done
    expect(row(plan(input({ hexa: { known: false } }))[3]!, "HEXA to the wanted levels")!.done).toBeUndefined();
    expect(row(plan(input({}))[3]!, "HEXA to the wanted levels")!.done).toBe(true);
  });
  it("18/18's Proving Fields hours aren't counted ahead either (14 h at 100 Crystals); stage 4's own farming gives HEXA fragments", () => {
    const hat = item({ key: "libae-hat", have: true, stars: 21, sfMax: 30, rank: "legendary", lines: 3, sf: () => fixed(2000) });
    const s = settings((s) => ((s.rates.proving.crystals = 100), (s.rates.levelSim.crystals = 1000)));
    expect(row(plan(input({ items: [hat], s, progress: { skills: 0 } }))[2]!, "Quanah Crystals")).toMatchObject({ have: "0 / 2,000", hours: 2 });
    // 10,000 Crystals in stage 4: 10 h, 1,000 fragments of the 1,900
    const eternal = item({ key: "eternal-hat", have: true, sfMax: 22, rank: "legendary", double: true, sf: () => fixed(10_000) });
    expect(block(plan(input({ items: [eternal], hexa: { restFrags: 1900 } }))[3]!, "Battlesim").hours).toBeCloseTo(1, 9);
  });
  it("under Lv. 281 the % is stage 2's only, not off 281 to 285 too", () => {
    const s = settings((s) => (s.rates.a33.exp = expBetween(281, 285) / 10));
    expect(row(plan(input({ level: 280, s, progress: { pct: 50 } }))[2]!, "Level")!.hours).toBeCloseTo(10, 9);
    expect(row(plan(input({ level: 281, s, progress: { pct: 50 } }))[2]!, "Level")!.hours).toBeCloseTo(10 * (1 - EXP_TO_NEXT[280]! / 2 / expBetween(281, 285)), 9);
  });
  it("the Mapae: 200 h of farming Crystals gives 2,000 Gold and 800 Fragments, its 2,000 Normal Star runs 6,000 more: 6,800 in all, the runs' 50 h on top (the owner's check)", () => {
    const at = (frags: number) => {
      const eternal = item({ key: "eternal-top", have: true, stars: 0, sfMax: 22, rank: "legendary", double: true, lines: 3, rolls: R, sf: () => fixed(200_000) });
      const mapae = item({ key: "mapae", have: true, stars: 22, sfMax: 22, rank: "legendary", lines: 3, rolls: { lines2: 1, lines3: 1, double: 2 / frags, crit: 0, crit2: 0 }, sf: free });
      return plan(input({ items: [eternal, mapae], s: settings((s) => (s.bosses.normalStar.seconds = 90)) }))[3]!;
    };
    const p = at(6800);
    expect(block(p, "Farming").hours).toBeCloseTo(200, 6);
    expect(row(p, "Gold tickets")!.hours).toBeCloseTo(200, 6);
    expect(block(p, "Bossing").hours).toBeCloseTo(50, 6);
    expect(row(p, "Double prime the Mapae")).toMatchObject({ have: "/ 6,800 Mapae Frags used · 1 Gold · ~2,000 runs", typed: "mapaeUsed", target: "average" });
    // 340 more: 100 runs on 10 h more of farming (its 10 Gold an hour and 4 Fragments)
    expect(block(at(7140), "Farming").hours).toBeCloseTo(210, 6);
    expect(block(at(7140), "Bossing").hours).toBeCloseTo(52.5, 6);
  });
  it("the stage's own boss runs' Crystals: 100 a run on 1,000 runs is 100,000 less to farm, shown beside the need (not off it)", () => {
    const total = item({ key: BERSERKED, have: true, stars: 0, sfMax: 22, rank: "legendary", double: true, lines: 3, rolls: R, copies: 0, sf: () => fixed(300_000) });
    const lotus = item({ key: "pitched-total_control" });
    const at = (crystals: number | null) => plan(input({ items: [total, lotus], s: settings((s) => ((s.bosses.extremeLotus.runsPerDrop = 1000), (s.bosses.extremeLotus.crystals = crystals))) }))[2]!;
    expect(row(at(null), "Quanah Crystals")).toEqual({ name: "Quanah Crystals", have: "0 / 300,000", hours: 300 });
    expect(row(at(100), "Quanah Crystals")).toEqual({ name: "Quanah Crystals", have: "0 / 300,000", bosses: 100_000, hours: 200 });
  });
  it("the boss runs' Mapae Fragments beside its need too (Total Control's 100 runs at 1 each)", () => {
    const mapae = item({ key: "mapae", have: true, stars: 22, sfMax: 22, rank: "legendary", rolls: { lines2: 1, lines3: 0.02, double: 0.02, crit: 0, crit2: 0 }, sf: free });
    const s = settings((s) => ((s.bosses.extremeLotus.mapae = 1), (s.bosses.normalStar.mapae = 0)));
    expect(row(plan(input({ items: [mapae, item({ key: "pitched-total_control" })], s, progress: { mapae: 7 } }))[2]!, "Mapae Fragments")).toMatchObject({ have: "7 / 100", bosses: 100 });
  });
});

describe("stage 3 and the Mapae's Fragments", () => {
  // the Mapae Legendary, 3 lines at 2 in 100 (50 rolls: 100 Fragments); its double prime far off
  const mapae = item({ key: "mapae", have: true, stars: 22, sfMax: 22, rank: "legendary", rolls: { lines2: 1, lines3: 0.02, double: 0.02, crit: 0, crit2: 0 }, sf: free });
  const at = (change: (s: QuanahSettingsInput) => void = () => {}, progress: Partial<QuanahProgressInput> = {}, more: PlanItem[] = []) => {
    const s3 = plan(input({ items: [mapae, ...more], s: settings((s) => ((s.bosses.normalStar.seconds = 3600), change(s))), progress }))[2]!;
    return { farm: block(s3, "Farming").hours, boss: block(s3, "Bossing").hours, left: s3.left, line: row(s3, "Mapae Fragments")! };
  };
  it("3 a run and 4 an hour while farming each run's Gold (a tenth of an hour: 0.4): 100 ÷ 3.4 runs", () => {
    const p = at();
    expect(p.boss).toBeCloseTo(100 / 3.4, 9);
    expect(p.farm).toBeCloseTo(100 / 3.4 / 10, 9);
    expect(p.line.along).toBe(true);
  });
  it("with 20 Gold on hand, 20 runs need no farming (60), the other 40 at 3.4 a run; with 70 Fragments on hand only 30 are needed", () => {
    expect(at(() => {}, { gold: 20 }).boss).toBeCloseTo(20 + 40 / 3.4, 9);
    expect(at(() => {}, { mapae: 70 }).boss).toBeCloseTo(30 / 3.4, 9);
  });
  it("0 a run: farming alone, 100 ÷ 4 = 25 h, on the Mapae's own line; a rate not typed: not known; 0 of both: endless", () => {
    expect(at((s) => (s.bosses.normalStar.mapae = 0))).toMatchObject({ farm: 25, boss: 0, left: 25, line: { hours: 25 } });
    expect(at((s) => ((s.bosses.normalStar.mapae = 0), (s.rates.a33.mapae = null))).left).toBeNull();
    expect(at((s) => (s.rates.a33.mapae = null)).left).toBeNull();
    expect(at((s) => (s.bosses.normalStar.mapae = null)).left).toBeNull();
    expect(at((s) => ((s.bosses.normalStar.mapae = 0), (s.rates.a33.mapae = 0)))).toMatchObject({ farm: Infinity, left: Infinity, line: { hours: Infinity } });
  });
  it("no Gold an hour (0): the runs on hand's Gold (5: 15 Fragments), the rest farmed (85 ÷ 4)", () => {
    const p = at((s) => (s.rates.a33.gold = 0), { gold: 5 });
    expect(p.boss).toBeCloseTo(5, 9);
    expect(p.farm).toBeCloseTo(85 / 4, 9);
  });
  it("what the stage's own bosses give: Total Control's 100 runs at 1 Fragment each are the 100", () => {
    const p = at((s) => ((s.bosses.extremeLotus.seconds = 3600), (s.bosses.extremeLotus.mapae = 1)), {}, [item({ key: "pitched-total_control" })]);
    expect(p.boss).toBeCloseTo(100, 9);
  });
  it("the farming its bosses' Gold takes gives Fragments too (Total Control's 100 runs: 10 h, 40 of the 100)", () => {
    const p = at((s) => (s.bosses.extremeLotus.seconds = 3600), {}, [item({ key: "pitched-total_control" })]);
    expect(p.boss).toBeCloseTo(100 + 60 / 3.4, 9);
    expect(p.farm).toBeCloseTo(10 + 60 / 3.4 / 10, 9);
  });
});

describe("the Mapae's double prime on Progress", () => {
  const at = (used: number, change: Partial<PlanItem> = {}) => {
    const mapae = item({ key: "mapae", have: true, stars: 22, sfMax: 22, rank: "legendary", lines: 3, rolls: { lines2: 1, lines3: 0.1, double: 0.01, crit: 0, crit2: 0 }, sf: free, ...change });
    return plan(input({ items: [mapae], s: settings((s) => (s.bosses.normalStar.seconds = 3600)), progress: { mapaeUsed: used } }))[3]!;
  };
  // (an average of 200 Fragments: 100 rolls of 2)
  it("its hours are to the next target from what's used: 150 used is 50 to go; past the average, to the 70th percentile", () => {
    expect(row(at(0), "Double prime the Mapae")!.hours).toBeCloseTo(200 / 3.4, 6);
    expect(row(at(150), "Double prime the Mapae")).toMatchObject({ hours: expect.closeTo(50 / 3.4, 6), target: "average" });
    const past = row(at(210), "Double prime the Mapae")!;
    expect(past.target).toBe(70);
    expect(past.hours).toBeCloseTo((-200 * Math.log(0.3) - 210) / 3.4, 6);
  });
  it("its 3 lines happen on the way: their 10 rolls at Legendary count toward it (20 of the 200)", () => {
    const p = at(0, { lines: 0 });
    expect(row(p, "Double prime the Mapae")!.hours).toBeCloseTo(180 / 3.4, 6);
    expect(row(p, "Potential")!.have).toBe("1 item · ~90 rolls · 180 Mapae Frags");
  });
  it("done", () => {
    expect(row(at(0, { double: true }), "Double prime the Mapae")).toMatchObject({ have: "done", along: true });
  });
});

describe("copies: what starring uses up (the owner, v6.2.0)", () => {
  const boomy = (booms: number) => () => fixed(0, 0, booms);
  it("a Dawn ring not owned that booms 7 times: 8 rings at 200 runs each from Chaos Slime; its spares come off", () => {
    const ring = (o: Partial<PlanItem>) => item({ key: "dawn-ring", name: "Dawn Guardian Angel Ring", sfMax: 22, rank: "legendary", lines: 3, sf: boomy(7), ...o });
    const runs = (o: Partial<PlanItem>) => row(plan(input({ items: [ring(o)] }))[2]!, "Chaos Guardian Angel Slime")?.have;
    expect(runs({})).toBe("2 Silver · Dawn Guardian Angel Ring · ~1,600 runs");
    expect(runs({ copies: 3 })).toBe("2 Silver · Dawn Guardian Angel Ring · ~1,000 runs");
    expect(runs({ have: true, copies: 3 })).toBe("2 Silver · Dawn Guardian Angel Ring · ~800 runs");
    expect(runs({ have: true, copies: 7 })).toBeUndefined();
    expect(runs({ sf: boomy(0) })).toBe("2 Silver · Dawn Guardian Angel Ring · ~200 runs"); // safest: just the one
  });
  it("a Dawn piece drops in the runs there are anyway: Mitra's Rage's 100 Chosen Seren runs give 4 of the 5 pendants; only the fifth takes runs of its own", () => {
    const pendant = item({ key: "dawn-pendant", name: "Daybreak Pendant", sfMax: 22, rank: "legendary", lines: 3, sf: boomy(4) });
    const s3 = plan(input({ items: [pendant, item({ key: "pitched-mitras_rage" })] }))[2]!;
    const own = block(s3, "Bossing").rows.filter((r) => r.have.includes("Daybreak Pendant"));
    expect(own).toHaveLength(1);
    expect(own[0]!.have).toContain("~25 runs");
  });
  it("which boss: the fastest for the whole plan. Silver farmed anyway: Hard Verus Hilla; Gold farmed anyway: Chosen Seren", () => {
    const pendant = item({ key: "dawn-pendant", name: "Daybreak Pendant", have: true, sfMax: 22, rank: "legendary", lines: 3, sf: boomy(8) }); // 200 runs either way
    const eq = (s: QuanahSettingsInput) => ((s.bosses.chosenSeren.seconds = 90), (s.bosses.hardVerus.seconds = 90));
    // (the Mapae's double prime done: each Pitched item by the faster way, not Star first)
    const done = item({ key: "mapae", have: true, double: true });
    const picked = (other: string, change: (s: QuanahSettingsInput) => void) => {
      const s3 = plan(input({ items: [pendant, item({ key: other }), done], s: settings((s) => (eq(s), change(s))) }))[2]!;
      return block(s3, "Bossing").rows.find((r) => r.have.includes("Daybreak Pendant"))!.name;
    };
    // Extreme Lotus's 1,000 runs need 1,000 Gold (100 h): the 20 h of Silver for Verus hides in them, 200 Gold more wouldn't
    expect(picked("pitched-total_control", (s) => (s.bosses.extremeLotus.runsPerDrop = 1000))).toBe("Hard Verus Hilla");
    // Hard Damien's 1,000 runs need 2,000 Silver (100 h): Seren's 20 h of Gold hides instead
    expect(picked(EYEPATCH, (s) => ((s.bosses.hardDamien.runsPerDrop = 1000), (s.bosses.normalStar.runsPerDrop = 1e5)))).toBe("Chosen Seren");
  });
  it("which boss follows what's typed (the review): a tap's cost, a Mapae rate or another piece's drop rate not typed, or a rate of 0, elsewhere in the plan doesn't change it", () => {
    const mark = item({ key: "dawn-mark", name: "Twilight Mark", have: true, sfMax: 22, rank: "legendary", lines: 3, sf: boomy(8) });
    const pendant = item({ key: "dawn-pendant", name: "Daybreak Pendant" });
    const picked = (change: (s: QuanahSettingsInput) => void, cost: number | null = 0) => {
      const eternal = item({ key: "eternal-hat", have: true, sfMax: 22, rank: "legendary", double: true, sf: () => ({ avg: { cost, taps: 1, booms: 0 }, sample: () => ({ cost, taps: 1, booms: 0 }) }) });
      const mapae = item({ key: "mapae", have: true, stars: 22, sfMax: 22, rank: "legendary", lines: 3, rolls: { lines2: 1, lines3: 1, double: 0.01, crit: 0, crit2: 0 }, sf: free });
      const s3 = plan(input({ items: [mark, pendant, eternal, mapae], hexa: { restFrags: 100 }, s: settings((s) => ((s.bosses.hardLucid.seconds = 900), (s.bosses.hardWill.seconds = 120), change(s))) }))[2]!;
      return block(s3, "Bossing").rows.find((r) => r.have.includes("Twilight Mark"))!.name;
    };
    expect(picked(() => {})).toBe("Hard Will");
    expect(picked(() => {}, null)).toBe("Hard Will");
    expect(picked((s) => (s.rates.fragSim.hexa = 0))).toBe("Hard Will");
    expect(picked((s) => ((s.rates.a33.mapae = null), (s.bosses.normalStar.mapae = null)))).toBe("Hard Will");
    expect(picked((s) => (s.bosses.hardVerus.dawnRuns = s.bosses.chosenSeren.dawnRuns = null))).toBe("Hard Will");
    // a way whose own drop rate isn't typed isn't taken as free
    expect(picked((s) => (s.bosses.hardWill.dawnRuns = null))).toBe("Hard Lucid");
  });
  it("a Pitched item starred without Safeguard: its spares from its own boss; a spare on hand is the item when it isn't owned", () => {
    const at = (o: Partial<PlanItem>) => block(plan(input({ items: [item({ key: "pitched-total_control", name: "Total Control", sfMax: 22, rank: "legendary", lines: 3, double: true, sf: boomy(2), ...o })] }))[2]!, "Bossing").rows.map((r) => r.have);
    expect(at({})).toEqual(["1 Gold · Total Control · ~100 runs", "1 Gold · Total Control spares · ~200 runs"]);
    expect(at({ copies: 1 })).toEqual(["1 Gold · Total Control spares · ~200 runs"]);
    expect(at({ have: true, copies: 2 })).toEqual([]);
  });
  it("the Eternal boxes: the missing pieces in stage 3, what booms use up in stage 4, the boxes on hand off both", () => {
    const hard = ["gloves", "cape", "shoes"].map((k) => item({ key: `eternal-${k}`, sfMax: 22, rank: "legendary", double: true, sf: boomy(1) }));
    const at = (rareBoxes: number) => {
      const p = plan(input({ items: hard, progress: { rareBoxes } }));
      return [row(p[2]!, "Extreme Kalos")?.have, row(p[3]!, "Extreme Kalos")?.have];
    };
    expect(at(0)).toEqual(["1 Gold · 0 / 3 Eternals · ~45 runs", "1 Gold · Eternal spares · ~45 runs"]);
    expect(at(4)).toEqual([undefined, "1 Gold · Eternal spares · ~30 runs"]);
    const easy = item({ key: "eternal-hat", sfMax: 22, rank: "legendary", double: true, sf: boomy(3) });
    const star = (eternalRuns: number | null, boxes = 0) => {
      const p = plan(input({ items: [easy], s: settings((s) => (s.bosses.normalStar.eternalRuns = eternalRuns)), progress: { boxes } }));
      return [row(p[2]!, "Normal Malefic Star")?.have, row(p[3]!, "Normal Malefic Star")?.have];
    };
    expect(star(10)).toEqual(["1 Gold · 7 / 7 Pitched · ~10 runs", "1 Gold · Eternal spares · ~30 runs"]);
    // 3 on hand: the hat, and 2 of the 3 its booms use up
    expect(star(10, 3)).toEqual([undefined, "1 Gold · Eternal spares · ~10 runs"]);
    expect(star(null)).toEqual([undefined, undefined]); // (its rate not typed: they come along)
  });
});

describe("the boss lines follow Settings' tickets", () => {
  it("each boss's own count and kind; the later own bosses on Normal Malefic Star's line", () => {
    // (the Mapae's double prime done: each Pitched item by the faster way, not Star first)
    const done = item({ key: "mapae", have: true, double: true });
    const bossing = (keys: string[], change: (s: QuanahSettingsInput) => void) => block(plan(input({ items: [...keys.map((key) => item({ key })), done], s: settings(change) }))[2]!, "Bossing").rows.map((r) => [r.name, r.have]);
    expect(bossing(["pitched-total_control", "pitched-genesis_badge", "pitched-mitras_rage", "eternal-gloves", BERSERKED], (s) => ((s.bosses.extremeLotus.tickets = 3), (s.bosses.extremeKalos.tickets = 4), (s.bosses.hardLotus.tickets = 1)))).toEqual([
      ["Hard Lotus", `1 Silver · ${BERSERKED} · ~200 runs`],
      ["Extreme Kalos", "4 Gold · 0 / 1 Eternals · ~15 runs"],
      ["Extreme Lotus", "3 Gold · pitched-total_control · ~100 runs"],
      ["Extreme Black Mage", "2 Gold · pitched-genesis_badge · ~50 runs"],
      ["Chosen Seren", "1 Gold · pitched-mitras_rage · ~100 runs"],
    ]);
    const uneven = bossing([BERSERKED, EYEPATCH], (s) => ((s.rates.a33.silver = 29), (s.bosses.normalStar.runsPerDrop = 20), (s.bosses.hardLotus.tickets = 1), (s.bosses.hardLotus.runsPerDrop = 395)));
    expect(uneven).toContainEqual(["Normal Malefic Star", "1 Gold · 5 / 7 Pitched · ~70 runs, then own bosses ~298 runs"]);
  });
});

describe("the Pitched items in stage 3: Normal Malefic Star first, own bosses on the Silver on hand (v6.2.2, the owner)", () => {
  // Star a run 1 min (7 boxes of 100 runs: 700 min for one item); Hard Lotus 2 min a run (400 min: faster), Hard Damien
  // 6 min (1,200: slower); the stage farms 100 h anyway for a Libae piece's 100,000 Crystals: 2,000 Silver at 20 an hour
  const s = settings((s) => ((s.bosses.normalStar.seconds = 60), (s.bosses.hardLotus.seconds = 120), (s.bosses.hardDamien.seconds = 360)));
  const hat = item({ key: "libae-hat", have: true, stars: 21, sfMax: 30, rank: "legendary", lines: 3, sf: () => fixed(100_000) });
  const bossing = (o: { silver?: number; s?: QuanahSettingsInput; more?: PlanItem[] } = {}) => {
    const s3 = plan(input({ items: [hat, item({ key: BERSERKED }), item({ key: EYEPATCH }), ...(o.more ?? [])], s: o.s ?? s, progress: { silver: o.silver ?? 0 } }))[2]!;
    return block(s3, "Bossing").rows.map((r) => [r.name, r.have, r.hours]);
  };
  it("the 2,000 Silver the stage will farm aren't counted: with 0 on hand, both from Star (7/2 + 7 boxes: 1,050 runs)", () => {
    expect(bossing()).toEqual([["Normal Malefic Star", "1 Gold · 5 / 7 Pitched · ~1,050 runs", 1050 / 60]]);
  });
  it("400 on hand cover Lotus's 200 runs: Lotus named on its own line, Damien's item (slower) from Star (700 runs)", () => {
    expect(bossing({ silver: 400 })).toEqual([
      ["Normal Malefic Star", "1 Gold · 5 / 7 Pitched · ~700 runs", 700 / 60],
      ["Hard Lotus", `2 Silver · ${BERSERKED} · ~200 runs`, 400 / 60],
    ]);
  });
  it("both faster, 400 on hand for one: Star until one's left (3.5 boxes: 350 runs), then its own boss, on Star's line", () => {
    const fast = settings((x) => ((x.bosses.normalStar.seconds = 60), (x.bosses.hardLotus.seconds = 120), (x.bosses.hardDamien.seconds = 120)));
    expect(bossing({ silver: 400, s: fast })).toEqual([["Normal Malefic Star", "1 Gold · 5 / 7 Pitched · ~350 runs, then own bosses ~200 runs", 350 / 60 + 200 * 2 / 60]]);
  });
  it("what the stage's other Silver runs take comes first: a Dawn ring's 200 Chaos Slime runs (400 Silver) leave none of the 400 for Lotus", () => {
    const ring = item({ key: "dawn-ring", name: "Dawn Guardian Angel Ring", sfMax: 22, rank: "legendary", lines: 3, sf: free });
    expect(bossing({ silver: 400, more: [ring] }).map((r) => r[0])).toEqual(["Normal Malefic Star", "Chaos Guardian Angel Slime"]);
    expect(bossing({ silver: 800, more: [ring] }).map((r) => r[0])).toEqual(["Normal Malefic Star", "Hard Lotus", "Chaos Guardian Angel Slime"]);
  });
  it("the Mapae's double prime done: Star runs feed nothing, so each item by the faster way, tickets' farming counted (Lotus, then Damien: 2 × 200 runs)", () => {
    const rows = bossing({ more: [item({ key: "mapae", have: true, double: true })] });
    expect(rows.map((r) => r[0])).toEqual(["Hard Lotus", "Hard Damien"]);
  });
});

describe("not typed (—) and never", () => {
  const at = (change: (s: QuanahSettingsInput) => void, level = 281) => quanahPlan(input({ level, s: settings(change) }), 3);
  it("a rate of 0 is endless, an empty one not known; endless wins when a stage has both", () => {
    expect(at((s) => (s.rates.a33.exp = null)).sections[2]!.left).toBeNull();
    expect(at((s) => (s.rates.a33.exp = 0)).sections[2]).toMatchObject({ left: Infinity, p90: Infinity });
    expect(at((s) => ((s.rates.a33.exp = 0), (s.rates.levelSim.crystals = null)), 276).p90).toBe(Infinity);
  });
  it("Lv. 285 is stage 3's, at the field picked: 3-2's own rate", () => {
    const s = settings((s) => ((s.rates.a32.exp = expBetween(281, 285) / 10), (s.rates.a33.exp = expBetween(281, 285) / 40)));
    const left = (field: "a32" | "a33") => row(plan(input({ level: 281, s, progress: { field } }))[2]!, "Level")!.hours;
    expect([left("a32"), left("a33")]).toEqual([expect.closeTo(10, 9), expect.closeTo(40, 9)]);
  });
  it("a Dawn piece's or a run's time not typed: not known", () => {
    const pendant = item({ key: "dawn-pendant", name: "Daybreak Pendant" });
    const s = settings((s) => ((s.bosses.hardVerus.dawnRuns = null), (s.bosses.chosenSeren.dawnRuns = null)));
    expect(plan(input({ items: [pendant], s }))[2]!.left).toBeNull();
    expect(plan(input({ items: [item({ key: "pitched-total_control" })] }))[2]!.left).toBeNull();
  });
  it("the 90%: endless only when over 1 in 10 players are (600 Gold on hand, none an hour: ~100 runs)", () => {
    const p90 = (gold: number) => quanahPlan(input({ items: [item({ key: "pitched-total_control" })], s: settings((s) => ((s.rates.a33.gold = 0), (s.bosses.extremeLotus.seconds = 3600))), progress: { gold } }), 2000).sections[2]!.p90!;
    expect(p90(600)).toBeGreaterThan(200);
    expect(p90(600)).toBeLessThan(260); // 100 × ln 10 = 230 runs of an hour
    expect(p90(150)).toBe(Infinity); // 1 in 5 need more than 150
  });
});

describe("simulated players, and an item's own total", () => {
  it("each random step drawn once a player, for the stages' 90% and the whole plan's alike; none for the start", () => {
    let draws = 0;
    const sf = (): StarRun => ({ avg: { cost: 500, taps: 0, booms: 0 }, sample: () => ({ cost: (draws += 1) * 1000, taps: 0, booms: 0 }) });
    const i = () => input({ items: [item({ key: "libae-hat", have: true, stars: 21, sfMax: 30, rank: "legendary", lines: 3, sf })], progress: { skills: 0 }, hexa: { restFrags: 900 } });
    expect(planStart(i())[2]).toBe(0.5);
    expect(draws).toBe(0);
    const p = quanahPlan(i(), 10);
    expect(draws).toBe(10);
    expect(p.sections[2]!.p90).toBe(10); // 1 to 10 h: 9 in 10 done by the 10th
    expect(p.p90).toBe(25); // 18/18's 14 h, the 10 h, and the HEXA's 900 fragments' hour (stage 3's farming gives them, but isn't counted ahead)
  });
  it("what each item still takes over every stage: Crystals and the time upgrading (the Gear tab)", () => {
    const p = quanahPlan(input({ items: [item({ key: "libae-hat", have: true, stars: 20, sfMax: 30, rank: "legendary", lines: 3, sf: () => fixed(500, 600, 2) })], s: settings((s) => (s.secs.tap = 3)) }), 1);
    expect(p.items["libae-hat"]).toEqual({ cost: 1000, hours: 1, booms: 4 });
  });
});
