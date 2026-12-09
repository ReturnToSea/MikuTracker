import { QUANAH_PROGRESS_DEFAULTS, QUANAH_SETTINGS_DEFAULTS, type QuanahSettingsInput } from "@miku/shared";
import { describe, expect, it } from "vitest";
import { boxPlan, expBetween, type PlanInput, type PlanItem, quanahPlan, type StarRun } from "../src/calc/quanahPlan";
import { EXP_TO_NEXT } from "../src/gameFigures/expTable";

// The Quanah Progress page's plan (v6.1.0), checked against figures worked out by hand.

const settings = (change: (s: QuanahSettingsInput) => void = () => {}): QuanahSettingsInput => {
  const s = structuredClone(QUANAH_SETTINGS_DEFAULTS);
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
const item = (o: Partial<PlanItem> & { key: string }): PlanItem => ({ name: o.key, have: false, stars: 0, rank: null, lines: 0, prime: 0, rolls: null, sf: () => null, sfMax: 0, ...o });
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
  const hat = item({ key: "libae-hat", rolls: { lines2: 0.5, lines3: 0.25, prime2: 0.1 }, sf: fixedSf({ "0-21": 5000, "21-22": 1000 }, asked), sfMax: 30 });
  const s = settings((s) => {
    s.rates.levelSim.exp = expBetween(276, 281) / 5; // 5 h to Lv. 281
    s.rates.levelSim.crystals = 1000;
    s.rates.advanced.exp = expBetween(281, 285) / 3; // 3 h from 281 to 285
    s.rates.advanced.grindstones = 5;
  });
  const plan = quanahPlan(input({ items: [hat, RING5("ring-restraint"), RING5("ring-continuous")], s }), 20);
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
  });
  it("3. 3-2 / 3-3: only the last star and line on top of section 2 (1,000 + 4 rolls × 20 Crystals), Grindstones none (Lv. 5), Hecate 1,800 ÷ 900", () => {
    const farm = sec("s3").blocks.find((b) => b.activity === "Farming")!;
    expect(farm.rows.find((r) => r.name === "Quanah Crystals")!.have).toBe("1,080");
    expect(farm.hours).toBeCloseTo(1080 / 3568, 9);
    expect(sec("s3").left).toBeCloseTo(1080 / 3568 + 0 + 2, 9);
    // Star Force asked from 0 to 21 (section 2), then from 21 to 22 (section 3): never 0 to 22
    expect(new Set(asked)).toEqual(new Set(["0-21", "21-22"]));
  });
  it("4. Post-endgame: the level's 3 h, and the rest of the HEXA wanted (900 ÷ 900)", () => {
    expect(sec("s4").left).toBeCloseTo(3 + 1, 9);
  });
  it("a rate not typed yet: that section's hours unknown (—), the others still worked out", () => {
    const p = quanahPlan(input({ items: [hat], s: settings() }), 5);
    expect(p.find((x) => x.key === "s1")!.left).toBeCloseTo(7, 9);
    expect(p.find((x) => x.key === "s2")!.left).toBeNull(); // no levelling EXP an hour
    expect(p.find((x) => x.key === "s4")!.left).toBeNull(); // no Advanced Fields EXP an hour
  });
});

describe("quanahPlan: the Mapae's double prime (post-endgame)", () => {
  // the Mapae at 22★ 3L; a roll 2 prime at 10% (10 rolls, 2 fragments each: 20); no fragments from farming
  const mapae = item({ key: "mapae", have: true, stars: 22, rank: "legendary", lines: 3, rolls: { lines2: 1, lines3: 1, prime2: 0.1 }, sfMax: 22 });
  const s = (expHours: number) =>
    settings((s) => {
      s.rates.advanced.exp = expBetween(281, 285) / expHours;
      s.rates.advanced.mapae = 0;
      s.bosses.normalStar.seconds = 60;
    });
  const post = (expHours: number) => quanahPlan(input({ items: [mapae, RING5("ring-restraint"), RING5("ring-continuous")], s: s(expHours) }), 5).find((x) => x.key === "s4")!;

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
    const p = quanahPlan(input({ items: [tc, RING5("ring-restraint"), RING5("ring-continuous")], s }), 600);
    const boss = p.find((x) => x.key === "s3")!.blocks.find((b) => b.activity === "Bossing")!;
    expect(boss.hours).toBeCloseTo(100, 9);
    expect(boss.p90).toBeGreaterThan(200);
    expect(boss.p90).toBeLessThan(260);
  });
});
