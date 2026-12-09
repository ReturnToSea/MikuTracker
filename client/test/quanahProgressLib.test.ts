import { describe, expect, it } from "vitest";
import { formatHours, readyHours } from "../src/lib/hexa";
import { doneShare, hoursText, pctText, stretches } from "../src/lib/quanahProgress";
import { minutesText, parseMinutes } from "../src/lib/quanahSettings";

// The Quanah pages' display logic (v6.1.0).

describe("hoursText", () => {
  it("— when not known; 0 h for nothing left; one decimal under 10 h; whole hours, with commas, after", () => {
    expect([null, undefined, 0, 0.05, 0.06, 2.345, 9.94, 9.96, 10, 1234.5].map(hoursText)).toEqual(["—", "—", "0 h", "0 h", "0.1 h", "2.3 h", "9.9 h", "10 h", "10 h", "1,235 h"]);
  });
});

describe("doneShare and pctText", () => {
  it("done by hours: 1 − left ÷ total, kept within 0–1; all done when there was nothing to do; unknown when either is", () => {
    expect([doneShare(30, 120), doneShare(0, 50), doneShare(60, 50), doneShare(0, 0), doneShare(null, 10), doneShare(5, null)]).toEqual([0.75, 1, 0, 1, null, null]);
    expect([0.754, 0, 1, null].map(pctText)).toEqual(["75%", "0%", "100%", "—"]);
  });
});

describe("stretches: the overall bar", () => {
  it("each section's share of all the hours, one after another, with its own done part", () => {
    expect(stretches([{ left: 10, total: 20 }, { left: 0, total: 60 }, { left: 20, total: 20 }])).toEqual([
      { from: 0, width: 20, done: 0.5 },
      { from: 20, width: 60, done: 1 },
      { from: 80, width: 20, done: 0 },
    ]);
  });
  it("equal stretches while any section's hours aren't known, or there are none (an unknown one shows nothing done)", () => {
    expect(stretches([{ left: 5, total: 10 }, { left: null, total: null }])).toEqual([
      { from: 0, width: 50, done: 0.5 },
      { from: 50, width: 50, done: 0 },
    ]);
    expect(stretches([{ left: 0, total: 0 }, { left: 0, total: 0 }]).map((s) => s.width)).toEqual([50, 50]);
  });
});

describe("a run's time as m:ss", () => {
  it("m:ss or bare seconds read; anything else isn't a time (NaN)", () => {
    expect(["2:40", " 0:05 ", "12:00", "90", "2:60", "1.5", "a:10", ""].map(parseMinutes)).toEqual([160, 5, 720, 90, NaN, NaN, NaN, NaN]);
  });
  it("shown as m:ss, the seconds two digits", () => {
    expect([160, 5, 720, 59.6].map(minutesText)).toEqual(["2:40", "0:05", "12:00", "1:00"]);
  });
});

describe("the Quanah HEXA tab's hours", () => {
  it("readyHours: —, now, in ~ hours", () => {
    expect([null, 0, -1, 2.34, 9.97, 12.6].map(readyHours)).toEqual(["—", "now", "now", "in ~2.3 h", "in ~10 h", "in ~13 h"]);
  });
  it("formatHours: never with nothing coming in, now, ≈ hours of farming", () => {
    expect([null, 0, 3.21, 9.97, 1500.4].map(formatHours)).toEqual(["never: nothing coming in", "now", "≈ 3.2 h of farming", "≈ 10 h of farming", "≈ 1,500 h of farming"]);
  });
});
