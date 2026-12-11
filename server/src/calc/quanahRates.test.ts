import { describe, expect, it } from "vitest";
import { logProblem, PLACES, placeRates } from "./quanahRates";

// The Quanah Rates page's numbers (v6.2.0), worked out by hand.

const place = (key: string) => PLACES.find((p) => p.key === key)!;
const log = (minutes: number, got: object, counted = true) => ({ minutes, got, counted });

describe("a farming place's rates", () => {
  it("all its counted logs together, not the average of each log's own: 1 h with 8,000 Crystals and 3 h with 12,000 are 5,000 an hour", () => {
    const r = placeRates(place("a33"), [log(60, { crystals: 8000, gold: 10 }), log(180, { crystals: 12_000, gold: 30 })]);
    expect(r.values.crystals).toEqual({ value: 5000, total: 20_000, over: 4 });
    expect(r.values.gold!.value).toBe(10);
    expect(r).toMatchObject({ logs: 2, minutes: 240, runs: 0, seconds: null });
  });
  it("one not counted changes nothing; what a log leaves empty wasn't written down, so its time isn't in that one; a 0 is", () => {
    const r = placeRates(place("a33"), [log(60, { crystals: 8000 }), log(30, { crystals: 0, silver: 12 }), log(600, { crystals: 1 }, false)]);
    expect(r.values.crystals).toEqual({ value: 8000 / 1.5, total: 8000, over: 1.5 });
    expect(r.values.silver).toEqual({ value: 24, total: 12, over: 0.5 });
    expect(r.values.exp).toBeUndefined();
    expect(r).toMatchObject({ logs: 3, minutes: 90 });
  });
  it("no logs: nothing", () => {
    expect(placeRates(place("levelSim"), [])).toEqual({ logs: 0, minutes: 0, runs: 0, seconds: null, values: {} });
  });
});

describe("a boss's rates", () => {
  it("a run's time and what it gives a run; a drop, the runs it takes", () => {
    // 20 runs in 50 min (150 s each), then 10 in 20 min: 30 in 70 min, 140 s each
    const r = placeRates(place("normalStar"), [log(50, { runs: 20, mapae: 60, pitched: 0, eternal: 1 }), log(20, { runs: 10, mapae: 15, eternal: 1 })]);
    expect([r.runs, r.seconds]).toEqual([30, 140]);
    expect(r.values.mapae).toEqual({ value: 2.5, total: 75, over: 30 });
    expect(r.values.eternal).toEqual({ value: 15, total: 2, over: 30, runsPer: true });
    expect(r.values.pitched).toEqual({ value: null, total: 0, over: 20, runsPer: true }); // none yet in the 20 runs that say
    expect(r.values.runs).toBeUndefined();
  });
});

describe("what a log can have", () => {
  it("the two fields, the two Battlesims and all 13 bosses; each boss its own drops", () => {
    expect(PLACES.map((p) => p.name).slice(0, 4)).toEqual(["3-2 (solo)", "3-3 (party)", "Battlesim: fragments", "Battlesim: EXP"]);
    expect(PLACES.filter((p) => p.boss)).toHaveLength(13);
    const labels = (k: string) => place(k).fields.map((f) => f.label);
    expect(labels("normalStar")).toEqual(["Runs", "Crystals", "Mapae Frags", "Grindstones", "HEXA frags", "Pitched box", "Eternal box"]);
    expect(labels("hardVerus").slice(5)).toEqual(["Source of Suffering", expect.stringMatching(/^Da/)]);
    expect(labels("chaosSlime").slice(5)).toEqual(["Dawn Guardian Angel Ring"]);
    const settings = (k: string) => place(k).fields.flatMap((f) => (f.setting ? [f.setting] : []));
    expect(["normalStar", "hardVerus", "chaosSlime", "extremeKalos", "a33"].map(settings)).toEqual([["runsPerDrop", "eternalRuns"], ["runsPerDrop", "dawnRuns"], ["runsPerDrop"], ["runsPerDrop"], []]);
  });
  it("refuses what its place doesn't give, and a boss's log without whole runs", () => {
    const at = (p: string, got: object) => logProblem({ place: p as "a33", minutes: 10, counted: true, got });
    expect(at("a33", { exp: 1, crystals: 2 })).toBeNull();
    expect(at("a33", { runs: 3 })).toBe('3-3 (party) has no "runs"');
    expect(at("hardLotus", { runs: 3, dawn: 1 })).toContain('has no "dawn"');
    for (const got of [{}, { runs: 0 }, { runs: 1.5 }]) expect(at("hardLotus", got)).toBe("A boss's log needs its runs");
    expect(at("hardLotus", { runs: 1 })).toBeNull();
  });
});
