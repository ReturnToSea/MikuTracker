import { describe, expect, it } from "vitest";
import { type ErdaFigures, erdaFigures } from "../gameFigures/erdaLink";
import { hexaJob } from "../gameFigures/hexa";
import { between, broken, connected, erdaTree, levelCost, reach, setLevel, shineDraw, shineMarginal, startLevels, totals, unlocked, wantEverything } from "./erdaLink";
import { random } from "./starForce";

// Erda Link (v6.3.0): Erel Light's figures against the owner's Discord sheet (tempdata/v63/erel-sheet), and the rules on
// made-up trees worked out by hand.

const t = erdaTree(erdaFigures());
const byName = (name: string, nth = 0) => t.nodes.filter((n) => n.name === name)[nth]!;
const sum = (name: string, from: number, to: number) => between(t, byName(name), from, to);

describe("Erel Light's costs, against the owner's sheet", () => {
  it("each skill stone to its max: Sol Erda and fragments as the sheet's tabs total them", () => {
    // Origin from 1 (the 6th job gives it), the rest from nothing
    expect(sum("Fall of Melin", 1, 30)).toEqual({ erda: 149, frags: 4415, meso: 0 });
    expect(sum("Radiant Spear", 0, 30)).toEqual({ erda: 150, frags: 4500, meso: 0 });
    expect(sum("SHINE Spear of Lugh", 0, 30)).toEqual({ erda: 88, frags: 2245, meso: 0 });
    expect(sum("SHINE Fury of Roan/Sting of Roan", 0, 30)).toEqual({ erda: 88, frags: 2245, meso: 0 });
    expect(sum("Eternal Light", 0, 30)).toEqual({ erda: 123, frags: 3383, meso: 0 });
    expect(sum("Sol Janus", 0, 30)).toEqual({ erda: 208, frags: 6268, meso: 0 });
    // Sol Hecate: HEXA's own table (gameFigures/hexa.ts, the wiki's), level by level
    const hecate = hexaJob("Night Lord")!.nodes.find((n) => n.key === "hecate")!.costs;
    for (let l = 1; l <= 30; l++) expect([l, levelCost(t, byName("Sol Hecate"), l)]).toEqual([l, { erda: hecate.erda[l - 1], frags: hecate.frags[l - 1], meso: 0 }]);
    expect(sum("Sol Hecate", 0, 20).frags).toBe(2916);
    expect(sum("SHINE Tree of Stars", 0, 30)).toEqual({ erda: 137, frags: 4035, meso: 0 });
    // each half of a split skill: to 15, the sheet's 1–15 (37, 22, 23, 25, 45, 39, 41, 42, 45, 110, 50, 54, 57, 62, 175)
    expect(sum("Eternal Guardian", 0, 15)).toEqual({ erda: 42, frags: 827, meso: 0 });
    expect(between(t, byName("Eternal Guardian"), 0, 5).frags).toBe(37 + 22 + 23 + 25 + 45);
  });
  it("Origin's level 1 is free; one-level stones 1 / 50, the blue ones 5 / 100, boost stones 7 / 125", () => {
    expect(levelCost(t, byName("Fall of Melin"), 1)).toEqual({ erda: 0, frags: 0, meso: 0 });
    expect(levelCost(t, byName("Critical Damage"), 1)).toEqual({ erda: 1, frags: 50, meso: 0 });
    expect(t.nodes.filter((n) => n.kind === "rushEnd").map((n) => levelCost(t, n, 1).frags)).toEqual(Array(8).fill(100));
    expect(t.nodes.filter((n) => n.kind === "boost").map((n) => levelCost(t, n, 1))).toEqual(Array(7).fill({ erda: 7, frags: 125, meso: 0 }));
  });
  it("the tree: 2 origin, 4 skill, 6 half, 2 Ultimate, 45 + 8 one-level, 7 boost stones, 6 SHINE Stones (5 and 6 not in the game)", () => {
    const kinds = t.nodes.reduce<Record<string, number>>((a, n) => ((a[n.kind] = (a[n.kind] ?? 0) + 1), a), {});
    expect(kinds).toEqual({ origin: 2, skill: 4, half: 6, ultimate: 2, rush: 45, rushEnd: 8, boost: 7, shine: 6 });
    expect(t.nodes.filter((n) => n.kind === "shine").map((n) => [n.name, n.playable])).toEqual([["SHINE Stone 1", true], ["SHINE Stone 2", true], ["SHINE Stone 3", true], ["SHINE Stone 4", true], ["SHINE Stone 5", false], ["SHINE Stone 6", false]]);
  });
});

describe("SHINE Stones on average (they fail, and drop a level from 11)", () => {
  const shine = byName("SHINE Stone 1");
  it("activation 7 Sol Erda, no fragments; level 11: (10 + 2.1% × level 10's 20) ÷ 30% = 34.73 fragments (worked by hand)", () => {
    const m = shineMarginal(t, shine.shine!);
    expect(m[1]).toEqual({ erda: 7, frags: 0, meso: 0 });
    expect(m[2]).toEqual({ erda: 0, frags: 5, meso: 16_000_000 }); // (100%)
    expect(m[3]!.frags).toBeCloseTo(5 / 0.9, 9);
    expect(m[10]!.frags).toBeCloseTo(10 / 0.5, 9);
    expect(m[11]!.frags).toBeCloseTo((10 + 0.021 * 20) / 0.3, 9);
  });
  it("from nothing: the sheet's expected fragments to 10 (90.18), 16 (1,798.47) and 20 (581,575.98), and meso to 16 (22,832.85M)", () => {
    expect(between(t, shine, 0, 10).frags).toBeCloseTo(90.18441199, 6);
    expect(between(t, shine, 0, 16).frags).toBeCloseTo(1798.473415, 4);
    expect(between(t, shine, 0, 20).frags).toBeCloseTo(581575.9795, 2);
    expect(between(t, shine, 0, 16).meso / 1e6).toBeCloseTo(22832.85267, 3);
    expect(between(t, shine, 0, 16).erda).toBe(7);
  });
  it("simulated tries take the same on average: 0 → 13, 20,000 of them (within 2%)", () => {
    const rnd = random(63);
    let frags = 0;
    for (let i = 0; i < 20_000; i++) frags += shineDraw(t, shine.shine!, 0, 13, rnd).frags;
    expect(frags / 20_000 / between(t, shine, 0, 13).frags).toBeCloseTo(1, 1);
  });
  it("past Lv. 16 a simulated try takes the average (thousands of attempts a level: the review), drawn up to it", () => {
    const rnd = random(5);
    expect(shineDraw(t, shine.shine!, 16, 20, rnd)).toEqual(between(t, shine, 16, 20));
    const d = shineDraw(t, shine.shine!, 14, 18, rnd);
    expect(d.frags - between(t, shine, 16, 18).frags).toBeGreaterThanOrEqual(2 * 10); // (at least the two attempts to 15 and 16)
    const start = performance.now();
    for (let i = 0; i < 600; i++) shineDraw(t, shine.shine!, 0, 20, rnd);
    expect(performance.now() - start).toBeLessThan(500);
  });
  it("a SHINE Stone not in the game costs nothing and is never unlocked", () => {
    const five = byName("SHINE Stone 5");
    expect(between(t, five, 0, 16)).toEqual({ erda: 0, frags: 0, meso: 0 });
    expect(unlocked(t, five, {}, 300)).toBe(false);
    expect(reach(t, five, startLevels(t), 300)).toBeNull();
  });
});

// A made-up tree: the core's A (one-level, 1 / 50) and B (blue, 5 / 100); C next to A or B; D needing all of A and B; S an
// Ultimate (no links); and two SHINE Stones, the second needing the first at Lv. 10.
const tiny = (): ErdaFigures => {
  const real = erdaFigures();
  const rush = (id: number, cost = "default") => ({ id, category: "rush" as const, cost, max: 1, name: `R${id}`, desc: `Stone ${id}`, passives: [], icon: `rush/${id}` });
  const node = (index: number, stone: number, and: number[] = [], or: number[] = []) => ({ index, sector: "top", stone, x: index * 10, y: 0, and, or });
  return {
    ...real,
    stones: [rush(1), rush(2, "rushEnd"), rush(3), rush(4), { id: 9, category: "ultimate" as const, cost: "default", max: 30, name: "Ult", desc: "", passives: [], icon: "ultimate/9" }],
    nodes: [node(1, 1), node(7, 1), node(2, 2, [], [7]), node(3, 3, [], [1, 2]), node(4, 4, [1, 2]), node(9, 9), { index: 800, sector: "SHINE", stone: 1000, x: null, y: null, and: [], or: [] }, { index: 803, sector: "SHINE", stone: 1003, x: null, y: null, and: [], or: [] }],
  };
};

describe("unlocking (the datamine's rules)", () => {
  const m = erdaTree(tiny());
  const N = (i: number) => m.by.get(i)!;
  it("one of its linked stones, all of an \"all of\" set; the core's and the Ultimate need nothing", () => {
    expect([unlocked(m, N(1), {}, 281), unlocked(m, N(9), {}, 281)]).toEqual([true, true]);
    expect([unlocked(m, N(3), {}, 281), unlocked(m, N(3), { 7: 1, 2: 1 }, 281), unlocked(m, N(3), { 1: 1 }, 281)]).toEqual([false, true, true]);
    expect(unlocked(m, N(3), { 2: 1 }, 281)).toBe(false); // (B cut off from the core without G)
    expect([unlocked(m, N(4), { 1: 1 }, 281), unlocked(m, N(4), { 1: 1, 7: 1, 2: 1 }, 281)]).toEqual([false, true]);
  });
  it("leveling a stone brings in its path the cheapest way: C through A (50 fragments), not G and B (150); D both A and B", () => {
    expect(reach(m, N(3), {}, 281)).toEqual({ levels: { 1: 1, 3: 1 }, cost: { erda: 2, frags: 100, meso: 0 } });
    expect(reach(m, N(4), {}, 281)!.levels).toEqual({ 1: 1, 7: 1, 2: 1, 4: 1 });
    // B already there: no more
    expect(reach(m, N(3), { 7: 1, 2: 1 }, 281)!.levels).toEqual({ 7: 1, 2: 1, 3: 1 });
  });
  it("lowering a stone others need takes them down too (and says which); lowering one nothing needs, only it", () => {
    const r = setLevel(m, { 1: 1, 2: 0, 3: 1, 4: 0 }, N(1), 0, 281)!;
    expect(r.levels).toMatchObject({ 1: 0, 3: 0 });
    expect(r.lowered.map((n) => n.index)).toEqual([3]);
    expect(setLevel(m, { 1: 1, 7: 1, 2: 1, 3: 1 }, N(1), 0, 281)!.lowered).toEqual([]); // (C still has B)
    expect(broken(m, { 3: 1 }, 281).map((n) => n.index)).toEqual([3]);
  });
  it("a stone counts only if it links back to the core: two stones that only need each other stay out (the owner found such a ring)", () => {
    // E and F next to each other (each needs the other or C), C next to A or B
    const ring = erdaTree({ ...tiny(), nodes: [...tiny().nodes, { index: 5, sector: "top", stone: 3, x: 0, y: 0, and: [], or: [3, 6] }, { index: 6, sector: "top", stone: 4, x: 0, y: 0, and: [], or: [5] }] });
    expect(Object.keys(connected(ring, { 5: 1, 6: 1 }, 281))).toEqual([]);
    expect(Object.keys(connected(ring, { 1: 1, 3: 1, 5: 1, 6: 1 }, 281)).map(Number)).toEqual([1, 3, 5, 6]);
    expect(broken(ring, { 5: 1, 6: 1 }, 281).map((n) => n.index)).toEqual([5, 6]);
    expect(unlocked(ring, ring.by.get(6)!, { 5: 1 }, 281)).toBe(false);
    // lowering A takes C, then the ring hanging off it
    expect(setLevel(ring, { 1: 1, 3: 1, 5: 1, 6: 1 }, ring.by.get(1)!, 0, 281)!.lowered.map((n) => n.index)).toEqual([3, 5, 6]);
  });
  it("a level kept within the stone's range", () => {
    expect(setLevel(m, {}, N(9), 99, 281)!.levels[9]).toBe(30);
    expect(setLevel(m, {}, N(1), 5, 281)!.levels[1]).toBe(1);
  });
  it("a SHINE Stone needing another at Lv. 10 tries each other one, not only the first (one that can't be reached is passed over: the review)", () => {
    // a SHINE Stone before the first, needing Lv. 270 and two boost stones: under Lv. 270 it can't be reached
    const more = erdaTree({ ...tiny(), nodes: [{ index: 799, sector: "SHINE", stone: 1002, x: null, y: null, and: [], or: [] }, ...tiny().nodes] });
    const r = reach(more, more.by.get(803)!, {}, 260)!;
    expect(r.levels).toMatchObject({ 800: 10, 803: 1 });
    expect(r.levels[799]).toBeUndefined();
  });
  it("a SHINE Stone needing another at Lv. 10 brings that one to 10 (its average cost in), with what that one needs (an Ultimate: 50)", () => {
    const r = reach(m, N(803), {}, 281)!;
    expect(r.levels).toMatchObject({ 800: 10, 803: 1, 9: 1 });
    expect(r.cost.frags).toBeCloseTo(50 + between(m, N(800), 0, 10).frags, 9);
  });
});

describe("a stone needs all its links on the core's side (the owner, in game)", () => {
  const real = erdaTree(erdaFigures());
  const named = (i: number) => real.by.get(i)!.name;
  it("exactly four stones change, each to all of its two links (worked out by hand from the board)", () => {
    const changed = real.nodes.filter((n) => n.or.length === 0 && n.and.length > 0 && !erdaFigures().nodes.find((x) => x.index === n.index)!.and.length);
    expect(changed.map((n) => [n.index, n.and])).toEqual([
      [9, [7, 13]], // Abnormal Status Damage Boost (2): Buff Duration (4) and (5)
      [212, [211, 209]], // Boss Damage (2): Ignore Defense (6) and Critical Damage (4)
      [409, [408, 410]], // Damage Percentile (3): All Stats (2) and (3)
      [613, [607, 612]], // Normal Enemy Damage (4): Item Drop Rate (2) and Mesos Obtained (2)
    ]);
    expect(changed.map((n) => n.name)).toEqual(["Abnormal Status Damage Boost", "Boss Damage", "Damage Percentile", "Normal Enemy Damage"]);
  });
  it("two paths the same length meeting between two stones: the one the branch carries on from needs both, the dead end one", () => {
    // (Boss Damage (3) hangs off Boss Damage (2); nothing further off Critical Damage (4))
    expect([real.by.get(212)!.and, real.by.get(209)!.or]).toEqual([[211, 209], [206, 212]]);
    expect(unlocked(real, real.by.get(209)!, reach(real, real.by.get(206)!, {}, 281)!.levels, 281)).toBe(true);
  });
  it("Sentinel Rise (2) brings both All Stats on the way; Destruction of Roan (2) Buff Duration (4) and (5); Boss Damage (3) Critical Damage (4) (the owner, trying it)", () => {
    expect(Object.keys(reach(real, real.by.get(414)!, {}, 281)!.levels).map(Number)).toEqual(expect.arrayContaining([408, 409, 410]));
    expect(Object.keys(reach(real, real.by.get(11)!, {}, 281)!.levels).map(Number)).toEqual(expect.arrayContaining([7, 9, 13]));
    expect(Object.keys(reach(real, real.by.get(213)!, {}, 281)!.levels).map(Number)).toEqual(expect.arrayContaining([209, 211, 212]));
  });
  it("lowering one of the two takes the meeting stone (and what hangs off it) down too", () => {
    const L = reach(real, real.by.get(414)!, {}, 281)!.levels;
    const after = setLevel(real, { ...startLevels(real), ...L }, real.by.get(410)!, 0, 281)!;
    expect([after.levels[409] ?? 0, after.levels[412] ?? 0, after.levels[414] ?? 0, after.levels[408]]).toEqual([0, 0, 0, 1]);
  });
});

describe("Erel Light's SHINE Stones' conditions (the datamine)", () => {
  const S = (i: number) => byName(`SHINE Stone ${i}`);
  it("1: an Ultimate; 2: two skill stones; 3: Lv. 270 and two boost stones; 4: a SHINE Stone at Lv. 10", () => {
    const start = startLevels(t);
    expect(unlocked(t, S(1), start, 281)).toBe(false);
    expect(unlocked(t, S(1), { ...start, [byName("SHINE Spear of Lugh").index]: 1 }, 281)).toBe(true);
    // under Lv. 270 SHINE Stone 3 can't be reached, whatever's leveled
    expect(reach(t, S(3), start, 269)).toBeNull();
    const r = reach(t, S(3), start, 281)!;
    expect(t.nodes.filter((n) => n.kind === "boost" && r.levels[n.index]! > 0)).toHaveLength(2);
    expect(reach(t, S(4), start, 281)!.levels[S(1).index]).toBe(10);
  });
});

describe("levels to start and the totals", () => {
  it("everything at its minimum now; wanted: every stone to its max, the SHINE Stones to 16, the two not in the game at 0", () => {
    const now = startLevels(t);
    const want = wantEverything(t, now, 16);
    expect(now[byName("Fall of Melin").index]).toBe(1);
    expect([want[byName("Sol Janus").index], want[byName("SHINE Stone 1").index], want[byName("SHINE Stone 5").index], want[byName("Eternal Guardian").index]]).toEqual([30, 16, 0, 15]);
    // never below now
    expect(wantEverything(t, { ...now, [byName("SHINE Stone 1").index]: 18 }, 16)[byName("SHINE Stone 1").index]).toBe(18);
  });
  it("spent from each minimum to now, left from now to wanted (a SHINE Stone's on average)", () => {
    const janus = byName("Sol Janus");
    const shine = byName("SHINE Stone 2");
    const now = { ...startLevels(t), [janus.index]: 20, [shine.index]: 10 };
    const want = { ...now, [janus.index]: 30, [shine.index]: 16 };
    const { spent, left } = totals(t, now, want);
    expect(spent.frags).toBeCloseTo(2916 + 90.18441199, 6);
    expect(left.frags).toBeCloseTo(6268 - 2916 + (1798.473415 - 90.18441199), 4);
  });
});
