import { describe, expect, it } from "vitest";
import { hoursAt, readyFrags } from "../src/lib/hexa";
import { bossText, daysLeft, doneShare, finish, hoursText, paceText, pctText, percentileText, stretches, timeText } from "../src/lib/quanahProgress";
import { expText, minutesText, parseExp, parseMinutes, readBox, scoresText } from "../src/lib/quanahSettings";

// The Quanah pages' display logic (v6.1.0).

describe("hoursText", () => {
  it("— when not known; 0 h for nothing left; one decimal under 10 h; whole hours, with commas, after", () => {
    expect([null, undefined, 0, 0.05, 0.06, 2.345, 9.94, 9.96, 10, 1234.5].map(hoursText)).toEqual(["—", "—", "0 h", "0 h", "0.1 h", "2.3 h", "9.9 h", "10 h", "10 h", "1,235 h"]);
  });
  it("never for what can't be reached (v6.1.1)", () => {
    expect(hoursText("never")).toBe("never");
  });
  it("timeText: minutes under an hour (v6.2.0), at least one when there's something to do", () => {
    expect([0.2, 0.001, 0.996, 1.25, 0, null, "never" as const].map(timeText)).toEqual(["12 min", "1 min", "1.0 h", "1.3 h", "0 h", "—", "never"]);
  });
});

describe("bossText (v6.2.2): what a stage's boss runs drop of a line's need", () => {
  it("rounded, with commas; nothing when they drop none (under half of one)", () => {
    expect(bossText(12_499.6)).toBe("from bosses ~12,500");
    expect(bossText(0.4)).toBe("");
    expect(bossText(undefined)).toBe("");
  });
});

describe("doneShare and pctText", () => {
  it("done by hours: 1 − left ÷ total, kept within 0–1; all done when there was nothing to do; unknown when either is", () => {
    expect([doneShare(30, 120), doneShare(0, 50), doneShare(60, 50), doneShare(0, 0), doneShare(null, 10), doneShare(5, null)]).toEqual([0.75, 1, 0, 1, null, null]);
    expect([0.754, 0, 1, null].map(pctText)).toEqual(["75%", "0%", "100%", "—"]);
  });
  it("never (v6.1.1): while something left can't be reached; only the whole from the start can't be: not known; done is done", () => {
    expect([doneShare("never", "never"), doneShare("never", null), doneShare(5, "never"), doneShare(null, "never"), doneShare(0, "never")]).toEqual(["never", "never", null, null, 1]);
    expect(pctText("never")).toBe("never");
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
    expect(stretches([{ left: 5, total: 10 }, { left: "never", total: "never" }])).toEqual([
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

describe("what's typed in a Settings box (v6.1.1)", () => {
  it("a number in its range (the ends too, commas fine); anything else not allowed (undefined)", () => {
    const r = { min: 1, max: 1000 };
    expect(["1", "1,000", " 2.5 ", "0.99", "1001", "lots", "NaN"].map((t) => readBox(t, r))).toEqual([1, 1000, 2.5, undefined, undefined, undefined, undefined]);
    expect(["0", "-1"].map((t) => readBox(t, { max: 5 }))).toEqual([0, undefined]);
  });
  it("whole numbers rounded first; emptied only where it can be", () => {
    expect(["2.4", "2.6", "10.4", "10.6"].map((t) => readBox(t, { max: 10, whole: true }))).toEqual([2, 3, 10, undefined]);
    expect([readBox(" ", { max: 5, empty: true }), readBox(" ", { max: 5 })]).toEqual([null, undefined]);
  });
  it("read its own way (m:ss)", () => {
    expect(["2:40", "0:00", "x"].map((t) => readBox(t, { min: 1, max: 36_000 }, parseMinutes))).toEqual([160, undefined, undefined]);
  });
});

describe("the Quanah HEXA tab's fragments (v6.2.0)", () => {
  it("readyFrags: the fragments a step still needs; now when there are enough", () => {
    expect([null, 0, -1, 234.2, 1200].map(readyFrags)).toEqual(["—", "now", "now", "235", "1,200"]);
  });
  it("hoursAt: what's left at an hour's fragments", () => {
    expect([hoursAt(4500, 500), hoursAt(50_000, 900), hoursAt(0, null), hoursAt(10, null), hoursAt(null, 5), hoursAt(10, 0)]).toEqual(["9.0 h", "56 h", "0 h", "—", "—", "never"]);
  });
});

describe("the Mapae's target (v6.2.0)", () => {
  it("the average, or the percentile with its ending", () => {
    expect((["average", 70, 75, 91, 92, 93, 94, 99, 99.5, 99.9] as const).map(percentileText)).toEqual(["average", "70th percentile", "75th percentile", "91st percentile", "92nd percentile", "93rd percentile", "94th percentile", "99th percentile", "99.5th percentile", "99.9th percentile"]);
  });
});

describe("the time left in the event (v6.2.0)", () => {
  const ENDS = "2027-03-09T23:59:00Z";
  const at = (iso: string) => new Date(iso);
  it("the days left, a part of one counting as one; 0 once it's over", () => {
    expect([daysLeft(ENDS, at("2027-03-07T23:59:00Z")), daysLeft(ENDS, at("2027-03-09T12:00:00Z")), daysLeft(ENDS, at("2027-03-10T00:00:00Z"))]).toEqual([2, 1, 0]);
  });
  it("the hours a day it takes: 30 h in 10 days is 3", () => {
    const now = at("2027-02-27T23:59:00Z");
    expect([paceText(30, ENDS, now), paceText(null, ENDS, now), paceText("never", ENDS, now), paceText(30, ENDS, at("2027-04-01T00:00:00Z"))]).toEqual(["3.0 h a day", "—", "never", "—"]);
  });
  it("the day it's done at your own hours, and whether that's after the event", () => {
    const now = at("2027-03-01T12:00:00Z");
    expect(finish(10, 5, ENDS, now)).toEqual({ text: "Mar 3", late: false });
    expect(finish(100, 5, ENDS, now)).toEqual({ text: "Mar 21", late: true });
    expect(finish(5000, 5, ENDS, now)!.text).toMatch(/2029$/); // another year: said
    expect(finish(0, 0, ENDS, now)).toEqual({ text: "Mar 1", late: false });
    expect([finish(10, 0, ENDS, now), finish(null, 5, ENDS, now), finish("never", 5, ENDS, now), finish(1e15, 0.001, ENDS, now)]).toEqual([null, null, null, null]);
  });
});

describe("a flame goal's scores (v6.2.0)", () => {
  it("by item level; just the score with one level", () => {
    expect([scoresText([{ level: 160, score: 171.4 }, { level: 200, score: 187 }]), scoresText([{ level: 200, score: 770.2 }]), scoresText([])]).toEqual(["Lv. 160: 171 · Lv. 200: 187", "770", ""]);
  });
});

describe("EXP an hour, typed short or in full (v6.2.0)", () => {
  it("2T, 500B, 3.6 t, the full number (commas gone by then); anything else isn't one", () => {
    expect(["2T", "500B", "3.6 t", "2000000000000", "2000000", ".5T", "2TT", "T", "lots"].map(parseExp)).toEqual([2e12, 5e11, 3.6e12, 2e12, 2e6, 5e11, NaN, NaN, NaN]);
    expect(readBox("2,000,000,000,000", { max: 1e15 }, parseExp)).toBe(2e12);
  });
  it("shown short when that's exact (so two million can't be taken for two trillion), else in full; read back the same", () => {
    expect([2e12, 3.65e12, 5e11, 2e6, 0, 1_234_567_890_123].map(expText)).toEqual(["2T", "3.65T", "500B", "2M", "0", "1,234,567,890,123"]);
    for (const n of [2e12, 3.65e12, 5e11, 999, 1_234_567_890_123]) expect(parseExp(expText(n).replace(/,/g, ""))).toBe(n);
  });
});
