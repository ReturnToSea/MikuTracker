import { QUANAH_PROGRESS_DEFAULTS, QUANAH_SETTINGS_DEFAULTS, type QuanahSettingsInput } from "@miku/shared";
import { describe, expect, it } from "vitest";
import { boxPlan, expBetween, type PlanInput, type PlanItem, planStart, quanahPlan, type StarRun } from "../src/calc/quanahPlan";
import { EXP_TO_NEXT } from "../src/gameFigures/expTable";

// The Quanah Progress page's plan (v6.1.0), checked against figures worked out by hand.

const settings = (change: (s: QuanahSettingsInput) => void = () => {}): QuanahSettingsInput => {
  const s = structuredClone(QUANAH_SETTINGS_DEFAULTS);
  // (the rates the figures below are worked out with, whatever the starting ones are)
  Object.assign(s.rates.advanced, { crystals: 3568, gold: 10, silver: 29, mapae: 59, hexa: 100 });
  change(s);
  return s;
};
const BERSERKED = "pitched-berserked";
const EYEPATCH = "pitched-magic_eyepatch";

describe("expBetween", () => {
  it("adds the EXP table's levels: none for the same level, one level's own, and any split adds up", () => {
    expect(expBetween(270, 270)).toBe(0);
    expect(expBetween(260, 261)).toBe(EXP_TO_NEXT[259]);
    expect(expBetween(260, 262)).toBe(EXP_TO_NEXT[259]! + EXP_TO_NEXT[260]!);
    expect(expBetween(260, 285)).toBe(expBetween(260, 281) + expBetween(281, 285));
  });
});

describe("boxPlan: Normal Malefic Star's box or each Pitched item's own boss", () => {
  it("one item, its own boss faster: 200 runs × (2 min + 2 Silver ÷ 29 an hour) ≈ 20.5 h beats 7 boxes × 100 runs × (1 min + 1 Gold ÷ 10) ≈ 81.7 h", () => {
    const s = settings((s) => {
      s.bosses.normalStar.seconds = 60;
      s.bosses.hardLotus.seconds = 120;
    });
    const p = boxPlan([BERSERKED], s);
    expect(p.own).toEqual([{ key: BERSERKED, boss: "hardLotus", runs: 200 }]);
    expect(p).toMatchObject({ starRuns: 0, ownLater: 0, ownLaterHours: 0, silver: 400, items: [BERSERKED] });
    expect(p.act[1]).toBe(0);
  });
  it("one item, Normal Star faster (its own boss 2,000 runs ≈ 205 h): 7 boxes of 100 runs, no Silver", () => {
    const s = settings((s) => {
      s.bosses.normalStar.seconds = 60;
      s.bosses.hardLotus.seconds = 120;
      s.bosses.hardLotus.runsPerDrop = 2000;
    });
    const p = boxPlan([BERSERKED], s);
    expect(p).toMatchObject({ own: [], starRuns: 700, ownLater: 0, silver: 0 });
    expect(p.act[1]).toBe(-1);
  });
  it("two items from the box: 7/2 boxes for the first, 7 for the second (10.5 boxes, 1,050 runs)", () => {
    const s = settings((s) => {
      s.bosses.hardLotus.runsPerDrop = 2000;
      s.bosses.hardDamien.runsPerDrop = 2000;
    });
    const p = boxPlan([EYEPATCH, BERSERKED], s);
    expect(p.items).toEqual([BERSERKED, EYEPATCH]); // in the box's order
    expect(p.starRuns).toBeCloseTo(1050, 9);
    expect(p).toMatchObject({ own: [], ownLater: 0, silver: 0 });
  });
  it("the box for the first of two (3.5 boxes of 20 runs: 7 h), then the other's own boss (200 runs: 13.8 h), not named yet", () => {
    // a box run 0.1 h of Gold; an own-boss run 2 ÷ 29 h of Silver (no run times typed): one item alone is 14 h by
    // the box against 13.8 h by its own boss; both: 7 + 13.8 by the box first against 27.6 by their own bosses
    const s = settings((s) => {
      s.bosses.normalStar.runsPerDrop = 20;
    });
    const p = boxPlan([BERSERKED, EYEPATCH], s);
    expect(p.act[3]).toBe(-1);
    expect(p.act[1]).toBe(0);
    expect(p.act[2]).toBe(1);
    expect(p.starRuns).toBeCloseTo(70, 9);
    expect(p.own).toEqual([]);
    expect(p.ownLater).toBeCloseTo(200, 9);
    expect(p.ownLaterHours).toBeNull(); // the own bosses' run times not typed
    expect(p.silver).toBeCloseTo(400, 9);
  });
  it("both from their own bosses (each 200 runs ≈ 15.8 h against the box's 35 h for the first): both named, 800 Silver", () => {
    const s = settings((s) => {
      s.bosses.hardDamien.seconds = 36;
      s.bosses.hardLotus.seconds = 36;
    });
    const p = boxPlan([BERSERKED, EYEPATCH], s);
    expect(p.own.map((o) => o.key).sort()).toEqual([BERSERKED, EYEPATCH].sort());
    expect(p).toMatchObject({ starRuns: 0, ownLater: 0, silver: 800 });
  });
});

// ── a whole plan, built by hand ──
// A fixed Star Force run (its every draw the same), and which runs were asked for.
function fixedSf(costs: Record<string, number>, asked: string[]): PlanItem["sf"] {
  return (from, to) => {
    asked.push(`${from}-${to}`);
    const avg = costs[`${from}-${to}`];
    if (avg === undefined) throw new Error(`no run ${from}-${to}`);
    const r: StarRun = { avg, sample: () => avg };
    return r;
  };
}
const item = (o: Partial<PlanItem> & { key: string }): PlanItem => ({ name: o.key, have: false, stars: 0, rank: null, lines: 0, double: false, rolls: null, sf: () => null, sfMax: 0, ...o });
const RING5 = (key: string) => item({ key, have: true, ring: 5 });

function input(o: { items: PlanItem[]; s: QuanahSettingsInput; level?: number }): PlanInput {
  return {
    level: o.level ?? 276,
    items: Object.fromEntries(o.items.map((i) => [i.key, i])),
    show: { arcane: false, dawn: false },
    build: { have: 9, total: 18 },
    jewels: 0,
    hexa: { janus: 10, hecate: 5, janusFrags: 1000, hecateFrags: 1800, restFrags: 900, wantedShare: 0.5 },
    progress: structuredClone(QUANAH_PROGRESS_DEFAULTS),
    settings: o.s,
  };
}

describe("quanahPlan: the sections' hours", () => {
  // Libae's hat not owned yet; its Star Force: 0→21★ 5,000 Crystals, 21→22★ 1,000; a roll 2 lines that count at
  // 50%, 3 at 25%. The rings at Lv. 5.
  const asked: string[] = [];
  const hat = item({ key: "libae-hat", rolls: { lines2: 0.5, lines3: 0.25, double: 0.1 }, sf: fixedSf({ "0-21": 5000, "21-22": 1000 }, asked), sfMax: 30 });
  const s = settings((s) => {
    s.rates.levelSim.exp = expBetween(276, 281) / 5; // 5 h to Lv. 281
    s.rates.levelSim.crystals = 1000;
    s.rates.advanced.exp = expBetween(281, 285) / 3; // 3 h from 281 to 285
    s.rates.advanced.grindstones = 5;
  });
  const plan = quanahPlan(input({ items: [hat, RING5("ring-restraint"), RING5("ring-continuous")], s }), 20).sections;
  const sec = (k: string) => plan.find((x) => x.key === k)!;

  it("1. 18/18: the typed 14 h, by the share of lines still to find (9 of 18: 7 h)", () => {
    expect(sec("s1").left).toBeCloseTo(7, 9);
  });
  it("2. Lv. 281: everything at once, its longest part (Libae's 5,739 Crystals at 1,000 an hour, over the level's 5 h)", () => {
    // rank-ups from Rare (Bright Cube): 1/0.17 + 1/0.11 + 1/0.05 rolls, then 1/0.5 for 2 lines; 20 Crystals a roll
    const rollsTo2 = 1 / 0.17 + 1 / 0.11 + 1 / 0.05 + 2;
    expect(sec("s2").left).toBeCloseTo((5000 + 20 * rollsTo2) / 1000, 9);
    const battlesim = sec("s2").blocks.find((b) => b.activity === "Battlesim")!;
    expect(battlesim.hours).toBeCloseTo(5, 9); // the level's 5 h over Janus's 1,000 ÷ 500 = 2 h
    expect(battlesim.rows.find((r) => r.name === "Sol Janus")).toMatchObject({ have: "10 / 20", hours: 2 }); // by level, its hours at levelling Battlesim's rate
  });
  it("3. 3-2 / 3-3: only the last star and line on top of section 2 (1,000 + 4 rolls × 20 Crystals), Grindstones none (Lv. 5); Sol Hecate's 1,800 fragments at 3-2 / 3-3's 100 an hour the longest need, not added", () => {
    const farm = sec("s3").blocks.find((b) => b.activity === "Farming")!;
    expect(farm.rows.find((r) => r.name === "Quanah Crystals")!.have).toBe("1,080");
    expect(farm.rows.find((r) => r.name === "Quanah Crystals")!.hours).toBeCloseTo(1080 / 3568, 9);
    expect(farm.rows.find((r) => r.name === "Sol Hecate")).toMatchObject({ have: "5 / 20", hours: 18, from: "hexa" });
    expect(farm.hours).toBeCloseTo(18, 9);
    expect(sec("s3").left).toBeCloseTo(18, 9);
    expect(sec("s3").blocks.map((b) => b.activity)).toEqual(["Farming", "Bossing"]); // no Battlesim then (the owner)
    // Star Force asked from 0 to 21 (section 2), then from 21 to 22 (section 3): never 0 to 22
    expect(new Set(asked)).toEqual(new Set(["0-21", "21-22"]));
  });
  it("4. Post-endgame: the level's 3 h, and the rest of the HEXA wanted (900 ÷ 900)", () => {
    expect(sec("s4").left).toBeCloseTo(3 + 1, 9);
  });
  it("a rate not typed yet: that section's hours unknown (—), the others still worked out", () => {
    const p = quanahPlan(input({ items: [hat], s: settings() }), 5).sections;
    expect(p.find((x) => x.key === "s1")!.left).toBeCloseTo(7, 9);
    expect(p.find((x) => x.key === "s2")!.left).toBeNull(); // no levelling EXP an hour
    expect(p.find((x) => x.key === "s4")!.left).toBeNull(); // no Advanced Fields EXP an hour
  });
});

describe("quanahPlan: the Mapae's double prime (post-endgame)", () => {
  // the Mapae at 22★ 3L; a roll 2 prime at 10% (10 rolls, 2 fragments each: 20); no fragments from farming
  const mapae = item({ key: "mapae", have: true, stars: 22, rank: "legendary", lines: 3, rolls: { lines2: 1, lines3: 1, double: 0.1 }, sfMax: 22 });
  const s = (expHours: number) =>
    settings((s) => {
      s.rates.advanced.exp = expBetween(281, 285) / expHours;
      s.rates.advanced.mapae = 0;
      s.bosses.normalStar.seconds = 60;
    });
  const post = (expHours: number) => quanahPlan(input({ items: [mapae, RING5("ring-restraint"), RING5("ring-continuous")], s: s(expHours) }), 5).sections.find((x) => x.key === "s4")!;

  it("its 20 fragments from 6.67 Normal Star runs (3 each), their Gold farmed within the level's 3 h", () => {
    const p = post(3);
    const boss = p.blocks.find((b) => b.activity === "Bossing")!;
    expect(boss.hours).toBeCloseTo(20 / 3 / 60, 9);
    expect(boss.rows[0]!.have).toContain("~7 runs");
    expect(p.left).toBeCloseTo(3 + 20 / 3 / 60 + 1, 9);
  });
  it("when the level's farming is shorter than the Gold the runs need, the Gold's farming counts (6.67 ÷ 10 an hour)", () => {
    const p = post(0.5);
    expect(p.blocks.find((b) => b.activity === "Farming")!.hours).toBeCloseTo(20 / 3 / 10, 9);
  });
});

describe("quanahPlan: the 90%", () => {
  it("Total Control from Extreme Lotus (~100 runs a drop): the average 100 runs, 9 in 10 players done by about 230 (100 × ln 10)", () => {
    const tc = item({ key: "pitched-total_control" });
    const s = settings((s) => {
      s.bosses.extremeLotus.seconds = 3600; // an hour a run: the hours are the runs
      s.rates.advanced.grindstones = 5;
    });
    const p = quanahPlan(input({ items: [tc, RING5("ring-restraint"), RING5("ring-continuous")], s }), 600).sections;
    const boss = p.find((x) => x.key === "s3")!.blocks.find((b) => b.activity === "Bossing")!;
    expect(boss.hours).toBeCloseTo(100, 9);
    expect(boss.p90).toBeGreaterThan(200);
    expect(boss.p90).toBeLessThan(260);
  });
});

// ── v6.1.1 ──
const RINGS = [RING5("ring-restraint"), RING5("ring-continuous")];
const row = (sec: ReturnType<typeof quanahPlan>["sections"][number], name: string) => sec.blocks.flatMap((b) => b.rows).find((r) => r.name === name);
const RANKUPS = 1 / 0.17 + 1 / 0.11 + 1 / 0.05; // Bright Cube, Rare to Legendary

describe("rank-ups counted once (v6.1.1)", () => {
  const R = { lines2: 0.5, lines3: 0.25, double: 0.1 };
  const free = () => ({ avg: 0, sample: () => 0 });
  const crystals = (o: Partial<PlanItem>) => {
    const p = quanahPlan(input({ items: [item({ key: "libae-hat", have: true, stars: 22, rolls: R, sf: free, sfMax: 30, ...o }), ...RINGS], s: settings((s) => (s.rates.levelSim.crystals = 1000)) }), 1).sections;
    return [p[1]!.blocks[1]!.rows[0]!.have.split(" · ")[1], row(p[2]!, "Quanah Crystals")!.have];
  };
  it("a Libae piece with its 2 lines at Unique: nothing in section 2, its rank-up (1/0.05 = 20 rolls) and 4 rolls for 3 lines in section 3", () => {
    expect(crystals({ rank: "unique", lines: 2 })).toEqual(["0 Crystals", "480"]);
  });
  it("already Legendary: the 4 rolls only; at Unique with none: section 2 ranks it up (20 + 2 rolls), section 3 doesn't again", () => {
    expect(crystals({ rank: "legendary", lines: 2 })).toEqual(["0 Crystals", "80"]);
    expect(crystals({ rank: "unique", lines: 0 })).toEqual(["440 Crystals", "80"]);
  });

  // the Mapae: 3 lines at 25% (4 rolls), a double prime at 10% (10 rolls), 2 fragments a roll
  const mapae = (o: Partial<PlanItem>) => {
    const p = quanahPlan(input({ items: [item({ key: "mapae", have: true, stars: 22, rolls: R, sfMax: 22, ...o }), ...RINGS], s: settings() }), 1).sections;
    return [row(p[2]!, "Mapae Fragments")!.have, row(p[3]!, "Double prime the Mapae")!.have];
  };
  it("the Mapae: section 3's rank-ups to Legendary aren't in its double prime again (10 rolls: 20 fragments)", () => {
    const three = Math.round(2 * (RANKUPS + 4));
    expect(mapae({ rank: "rare" })).toEqual([`${three} needed`, "not yet · 20 Mapae Fragments"]);
    expect(mapae({ have: false, stars: 0, sf: free })).toEqual([`${three} needed`, "not yet · 20 Mapae Fragments"]);
  });
  it("not obtained, its lines still typed: counted from nothing, as every item (the review)", () => {
    const three = Math.round(2 * (RANKUPS + 4));
    expect(mapae({ have: false, rank: null, stars: 0, lines: 3, sf: free })).toEqual([`${three} needed`, "not yet · 20 Mapae Fragments"]);
  });
  it("its 3 lines already there at Unique: the rank-up still to do is the double prime's (20 + 10 rolls); a double prime is done", () => {
    expect(mapae({ rank: "unique", lines: 3 })).toEqual(["0 needed", "not yet · 60 Mapae Fragments"]);
    expect(mapae({ rank: "legendary", lines: 3, double: true })).toEqual(["0 needed", "done"]);
  });
});

describe("Mapae Fragments: from runs, or farming alone (v6.1.1)", () => {
  // 100 fragments (50 rolls at 2%, the Mapae Legendary with its 3 lines), Lv. 285: nothing else to farm post-endgame
  const post = (change: (s: QuanahSettingsInput) => void, gold = 0) => {
    const m = item({ key: "mapae", have: true, stars: 22, rank: "legendary", lines: 3, rolls: { lines2: 1, lines3: 1, double: 0.02 }, sfMax: 22 });
    const i = input({ level: 285, items: [m, ...RINGS], s: settings((s) => ((s.bosses.normalStar.seconds = 3600), (s.rates.advanced.mapae = 4), change(s))) });
    i.progress.gold = gold;
    i.hexa = { janus: 20, hecate: 20, janusFrags: 0, hecateFrags: 0, restFrags: 0, wantedShare: 1 };
    const s4 = quanahPlan(i, 1).sections[3]!;
    return { farm: s4.blocks[0]!.hours, boss: s4.blocks[1]!.hours, left: s4.left, line: row(s4, "Double prime the Mapae")! };
  };
  it("3 a run and 4 an hour while farming each run's Gold (a tenth of an hour: 0.4): 100 ÷ 3.4 runs", () => {
    const p = post(() => {});
    expect(p.boss).toBeCloseTo(100 / 3.4, 9);
    expect(p.farm).toBeCloseTo(100 / 3.4 / 10, 9);
    expect(p.line.along).toBe(true);
  });
  it("with 20 Gold on hand, 20 runs need no farming (60 fragments), the other 40 at 3.4 a run", () => {
    const p = post(() => {}, 20);
    expect(p.boss).toBeCloseTo(20 + 40 / 3.4, 9);
    expect(p.farm).toBeCloseTo(40 / 3.4 / 10, 9);
  });
  it("0 a run: farming alone, 100 ÷ 4 = 25 h (not never), on the Mapae's own line; its rate not typed: not known", () => {
    expect(post((s) => (s.mapaePerStarRun = 0))).toMatchObject({ farm: 25, boss: 0, left: 25, line: { hours: 25 } });
    expect(post((s) => ((s.mapaePerStarRun = 0), (s.rates.advanced.mapae = null))).left).toBeNull();
  });
  it("its rate emptied: not known, though runs give some too (the review); known when the runs need none of it", () => {
    expect(post((s) => (s.rates.advanced.mapae = null))).toMatchObject({ farm: null, left: null, line: { hours: null } });
    const m = item({ key: "mapae", have: true, stars: 22, rank: "legendary", rolls: { lines2: 1, lines3: 0.1, double: 1 }, sfMax: 22 }); // 20 fragments
    const i = input({ items: [m, item({ key: BERSERKED }), ...RINGS], s: settings((s) => ((s.rates.advanced.mapae = null), (s.bosses.normalStar.seconds = 60), (s.rates.advanced.silver = 0))) });
    expect(quanahPlan(i, 1).sections[2]!.left).not.toBeNull(); // (its 700 runs give 2,100)
  });
  it("no Gold an hour (0): the runs on hand's Gold (5: 15 fragments), the rest farmed (85 ÷ 4)", () => {
    const p = post((s) => (s.rates.advanced.gold = 0), 5);
    expect(p.boss).toBeCloseTo(5, 9);
    expect(p.farm).toBeCloseTo(85 / 4, 9);
  });
  it("never (endless) only when nothing gives them: 0 a run and 0 an hour", () => {
    const p = post((s) => ((s.mapaePerStarRun = 0), (s.rates.advanced.mapae = 0)));
    expect(p).toMatchObject({ farm: Infinity, left: Infinity, boss: 0, line: { hours: Infinity } });
  });
  it("the farming another need already takes gives them too: its bosses' Gold (100 runs: 10 h, 40 fragments of the 100)", () => {
    // section 3: the Mapae's 100 fragments for its 3 lines; Total Control's 100 runs, a Gold each
    const m = item({ key: "mapae", have: true, stars: 22, rank: "legendary", rolls: { lines2: 1, lines3: 0.02, double: 0.02 }, sfMax: 22 });
    const i = input({ items: [m, item({ key: "pitched-total_control" }), ...RINGS], s: settings((s) => ((s.bosses.normalStar.seconds = 3600), (s.bosses.extremeLotus.seconds = 3600), (s.rates.advanced.mapae = 4))) });
    i.hexa.hecateFrags = 0;
    const s3 = quanahPlan(i, 1).sections[2]!;
    expect(row(s3, "Normal Malefic Star")!.hours).toBeCloseTo(60 / 3.4, 9);
    expect(s3.blocks[0]!.hours).toBeCloseTo(10 + 60 / 3.4 / 10, 9);
  });
});

describe("not typed (—) and never (v6.1.1)", () => {
  const s4 = (change: (s: QuanahSettingsInput) => void) => quanahPlan(input({ items: RINGS, s: settings(change) }), 3);
  it("a rate of 0 is endless, an empty one not known; endless wins when a section has both", () => {
    expect(s4((s) => (s.rates.advanced.exp = null)).sections[3]!.left).toBeNull();
    expect(s4((s) => (s.rates.advanced.exp = 0)).sections[3]).toMatchObject({ left: Infinity, p90: Infinity });
    const both = s4((s) => ((s.rates.advanced.exp = 0), (s.rates.fragSim.hexa = null)));
    expect(both.sections[3]!.left).toBe(Infinity);
    expect(both.p90).toBe(Infinity);
  });
  it("the 90%: endless only when over 1 in 10 players are (600 Gold on hand, none an hour: ~100 runs; the review)", () => {
    const at = (gold: number) => {
      const i = input({ items: [item({ key: "pitched-total_control" }), ...RINGS], s: settings((s) => ((s.rates.advanced.gold = 0), (s.bosses.extremeLotus.seconds = 3600))) });
      i.hexa.hecateFrags = 0;
      i.progress.gold = gold;
      return quanahPlan(i, 2000).sections[2]!.p90!;
    };
    expect(at(600)).toBeGreaterThan(200);
    expect(at(600)).toBeLessThan(260); // 100 × ln 10 = 230 runs of an hour
    expect(at(150)).toBe(Infinity); // 1 in 5 need more than 150
  });
  it("the Mapae's star costs not typed: section 3 isn't known (its line —), not worked out without them", () => {
    const p = quanahPlan(input({ items: [item({ key: "mapae", have: true, stars: 10, rank: "legendary", lines: 3, double: true, rolls: { lines2: 1, lines3: 1, double: 1 }, sfMax: 22 }), ...RINGS], s: settings() }), 3);
    expect(row(p.sections[2]!, "Mapae Fragments")).toEqual({ name: "Mapae Fragments", have: "—", hours: null });
    expect(p.sections[2]!.left).toBeNull();
  });
  it("Silver never drops: the Pitched box from Normal Star only; Gold never: each item's own boss", () => {
    const gold0 = boxPlan([BERSERKED, EYEPATCH], settings((s) => ((s.rates.advanced.gold = 0), (s.bosses.hardLotus.runsPerDrop = s.bosses.hardDamien.runsPerDrop = 1e5))));
    expect(gold0.own).toHaveLength(2);
    expect(boxPlan([BERSERKED], settings((s) => (s.rates.advanced.silver = 0)))).toMatchObject({ own: [], starRuns: 700 });
  });
});

describe("the boss lines follow Settings' tickets (v6.1.1)", () => {
  const bossing = (keys: string[], change: (s: QuanahSettingsInput) => void) => quanahPlan(input({ items: [...keys.map((key) => item({ key })), ...RINGS], s: settings(change) }), 1).sections[2]!.blocks[1]!.rows.map((r) => [r.name, r.have]);
  it("each boss's own count and kind; 3 boxes from Extreme Kalos", () => {
    expect(
      bossing(["pitched-total_control", "pitched-genesis_badge", "pitched-mitras_rage", "eternal-gloves", BERSERKED], (s) => {
        s.bosses.extremeLotus.tickets = 3;
        s.bosses.extremeKalos.tickets = 4;
        s.bosses.hardLotus.tickets = 1;
      }),
    ).toEqual([
      ["Hard Lotus", "1 Silver · Berserked · ~200 runs"],
      ["Extreme Kalos", "4 Gold · 2 / 3 boxes · ~15 runs"],
      ["Extreme Lotus", "3 Gold · Total Control · ~100 runs"],
      ["Extreme Black Mage", "2 Gold · Genesis Badge · ~50 runs"],
      ["Chosen Seren", "1 Gold · Mitra's Rage · ~100 runs"],
    ]);
  });
  it("their own bosses, later: the Silver for those runs, the average of the bosses' counts when they differ", () => {
    // (as above: the box's item first, then the other's own boss: either one is as likely to be left)
    const rows = bossing([BERSERKED, EYEPATCH], (s) => {
      s.bosses.normalStar.runsPerDrop = 20;
      s.bosses.normalStar.tickets = 1;
    });
    expect(rows).toContainEqual(["Their own bosses, later", "~400 Silver · the last Pitched · ~200 runs"]);
    const uneven = bossing([BERSERKED, EYEPATCH], (s) => {
      s.bosses.normalStar.runsPerDrop = 20;
      s.bosses.hardLotus.tickets = 1;
      s.bosses.hardLotus.runsPerDrop = 395; // (395 runs × 1 Silver: a little less Silver than Damien's 200 × 2)
    });
    expect(uneven).toContainEqual(["Their own bosses, later", "~398 Silver · the last Pitched · ~298 runs"]);
  });
});

describe("one set of simulated players (v6.1.1)", () => {
  it("each random step drawn once a player, for the sections' 90% and the whole plan's alike; none for the start", () => {
    let draws = 0;
    const sf = (): StarRun => ({ avg: 500, sample: () => ((draws += 1), draws * 1000) });
    // (only its stars to do, from 21 to 22★: section 3; 4,000 ÷ 1,000 an hour over Hecate's none)
    const i = () => {
      const x = input({ level: 285, items: [item({ key: "libae-hat", have: true, stars: 21, rank: "legendary", lines: 3, rolls: { lines2: 1, lines3: 1, double: 1 }, sf, sfMax: 30 }), ...RINGS], s: settings((s) => (s.rates.advanced.crystals = 1000)) });
      x.hexa = { janus: 20, hecate: 20, janusFrags: 0, hecateFrags: 0, restFrags: 900, wantedShare: 1 };
      return x;
    };
    expect(planStart(i())).toEqual([7, 0, 0.5, 1]);
    expect(draws).toBe(0);
    const p = quanahPlan(i(), 10);
    expect(draws).toBe(10);
    expect(p.sections[2]!.p90).toBe(10); // 1 to 10 h: 9 in 10 done by the 10th
    expect(p.p90).toBe(7 + 0 + 10 + 1);
  });
});
