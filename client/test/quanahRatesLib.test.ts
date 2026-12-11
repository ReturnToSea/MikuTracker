import { QUANAH_SETTINGS_DEFAULTS } from "@miku/shared";
import { describe, expect, it } from "vitest";
import type { QuanahRatesBoard } from "../src/api/types";
import { amountText, draftOfLog, fewText, rateText, readLog, settingFor, spentText } from "../src/lib/quanahRates";

// The Quanah Rates page's display logic (v6.2.0).

type Place = QuanahRatesBoard["places"][number];
const place = (o: Partial<Place>): Place => ({ key: "a33", name: "3-3 (party)", boss: false, fields: [{ key: "exp", label: "EXP" }, { key: "crystals", label: "Crystals" }], rates: { logs: 0, minutes: 0, runs: 0, seconds: null, values: {} }, logs: [], ...o });
const FIELD = place({});
const STAR = place({ key: "normalStar", name: "Normal Malefic Star", boss: true, fields: [{ key: "runs", label: "Runs" }, { key: "pitched", label: "Pitched box", setting: "runsPerDrop" }] });

describe("how it's shown", () => {
  it("time spent; EXP short, the rest with commas, a decimal only for small ones", () => {
    expect([5, 60, 125, 60_000].map(spentText)).toEqual(["5 m", "1 h 00 m", "2 h 05 m", "1,000 h 00 m"]);
    expect([amountText("exp", 2.41e12), amountText("crystals", 8123.4), amountText("gold", 10.44), amountText("gold", 10)]).toEqual(["2.41T", "8,123", "10.4", "10"]);
    // a small rate isn't 0 (the review): 2 Grindstones in 60 runs, 0.06 Fragments a run
    expect([2 / 60, 0.06, 2.456, 0].map((n) => amountText("mapae", n))).toEqual(["0.033", "0.06", "2.46", "0"]);
  });
  it("a rate; a drop, the runs it takes or none yet; few of it flagged", () => {
    expect([rateText("crystals", { value: 5000, total: 20_000, over: 4 }), rateText("crystals", undefined)]).toEqual(["5,000", "—"]);
    expect([rateText("pitched", { value: 91.2, total: 3, over: 273, runsPer: true }), rateText("pitched", { value: null, total: 0, over: 40, runsPer: true })]).toEqual(["91.2 runs", "0 in 40 runs"]);
    expect([fewText({ value: 91, total: 3, over: 273, runsPer: true }), fewText({ value: 91, total: 5, over: 455, runsPer: true }), fewText({ value: null, total: 0, over: 9, runsPer: true }), fewText({ value: 2, total: 2, over: 1 }), fewText(undefined)]).toEqual(["3 so far", "", "", "", ""]);
  });
  it("Settings' figure for the same thing", () => {
    const s = structuredClone(QUANAH_SETTINGS_DEFAULTS);
    s.bosses.normalStar.seconds = 95;
    s.bosses.normalStar.eternalRuns = 40;
    const told = (p: Place) => [settingFor(p, "time", s), ...p.fields.map((f) => settingFor(p, f, s))];
    expect(told(FIELD)).toEqual(["", "2.00T", "8,000"]);
    expect(told(place({ key: "levelSim" }))).toEqual(["", "2 h a level", "3,500"]);
    expect(told(place({ ...STAR, fields: [...STAR.fields, { key: "mapae", label: "" }, { key: "crystals", label: "" }, { key: "grindstones", label: "" }, { key: "eternal", label: "", setting: "eternalRuns" }] }))).toEqual(["1:35", "", "100 runs", "3", "500", "—", "40 runs"]);
    s.bosses.hardLucid.seconds = null;
    expect(told(place({ ...STAR, key: "hardLucid", fields: [{ key: "dawn", label: "", setting: "dawnRuns" }] }))).toEqual(["—", "25 runs"]);
  });
});

describe("a log typed", () => {
  it("what's typed, hours and minutes together; a box left empty isn't in it, a 0 is", () => {
    expect(readLog(FIELD, { h: "1", m: "30", crystals: "12,000" })).toEqual({ place: "a33", minutes: 90, counted: true, got: { crystals: 12_000 } });
    expect(readLog(FIELD, { h: "1.5", crystals: "0", exp: " " }, false)).toEqual({ place: "a33", minutes: 90, counted: false, got: { crystals: 0 } });
    expect(readLog(FIELD, { h: "1", exp: "1.5T" })).toMatchObject({ got: { exp: 1.5e12 } });
    expect(readLog(STAR, { m: "50", runs: "20" })).toEqual({ place: "normalStar", minutes: 50, counted: true, got: { runs: 20 } });
  });
  it("what's wrong with it: nothing typed yet says nothing", () => {
    expect([readLog(FIELD, {}), readLog(FIELD, { m: " " }), readLog(FIELD, { crystals: "5" }), readLog(FIELD, { m: "x" }), readLog(FIELD, { m: "5", crystals: "lots" }), readLog(STAR, { m: "5" }), readLog(STAR, { m: "5", runs: "0" })]).toEqual(["", "", "A log needs its time", "The time isn't a number", "Crystals isn't a number", "A boss's log needs its runs", "A boss's log needs its runs"]);
  });
  it("a past one back in the boxes, and read again as it was", () => {
    const log = { place: "a33" as const, minutes: 125, counted: false, got: { crystals: 12_000, exp: 2e12 } };
    expect(draftOfLog(log)).toEqual({ h: "2", m: "5", crystals: "12000", exp: "2000000000000" });
    expect(readLog(FIELD, draftOfLog(log), false)).toEqual(log);
    expect([draftOfLog({ minutes: 60, got: {} }), draftOfLog({ minutes: 5, got: {} }), draftOfLog(null)]).toEqual([{ h: "1" }, { m: "5" }, {}]);
  });
});
