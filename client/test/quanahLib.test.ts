import { describe, expect, it } from "vitest";
import type { QuanahItemView } from "../src/api/types";
import { qItem } from "./quanahFixtures";
import { draftOf, finished, fitPotential, flameText, groupCount, isDirty, potentialText, ringText, skillShort, starsText, toSave } from "../src/lib/quanah";

const have = (stars: number, lines: number, o: Partial<QuanahItemView> = {}) => qItem({ saved: { have: true, stars, flames: {}, potential: { rank: "legendary", lines: [null, null, null] } }, lines: { lines, prime: 0 }, ...o });

describe("finished: 22★ and 3 lines that count", () => {
  it("needs both, and the item obtained", () => {
    expect(finished(have(22, 3))).toBe(true);
    expect(finished(have(21, 3))).toBe(false);
    expect(finished(have(22, 2))).toBe(false);
    expect(finished(qItem({ saved: { have: false, stars: 22, flames: {}, potential: null }, lines: { lines: 3, prime: 0 } }))).toBe(false);
  });
  it("an item that takes no stars or potential needs only what it can take", () => {
    expect(finished(have(0, 3, { starMax: 0 }))).toBe(true); // the emblem
    expect(finished(have(22, 0, { starMax: 22, potential: false }))).toBe(true); // Total Control
  });
});

describe("each group's count", () => {
  it("Libae: how many of the 8 are at 22★ 3L", () => {
    expect(groupCount("libae", [have(22, 3), have(22, 2), qItem()])).toBe("1 / 3 at 22★ 3L");
  });
  it("Pitched, Dawn, Eternal, Arcane: how many are obtained", () => {
    for (const g of ["pitched", "dawn", "eternal", "arcane"]) expect(groupCount(g, [have(0, 0), qItem(), have(5, 1)])).toBe("2 / 3 obtained");
  });
  it("the Mapae: double prime, done or not (v6.1.1: no count of its lines); the rings: how many are at Lv. 5", () => {
    expect(groupCount("mapae", [qItem({ lines: { lines: 3, prime: 2 } })])).toBe("double prime: not yet");
    expect(groupCount("mapae", [qItem({ doublePrime: true })])).toBe("double prime: done");
    expect(groupCount("mapae", [])).toBe("");
    const ring = (r: 0 | 4 | 5) => qItem({ ring: true, saved: { have: r > 0, stars: 0, flames: {}, potential: null, ring: r } });
    expect(groupCount("rings", [ring(5), ring(4)])).toBe("1 / 2 at Lv. 5");
    expect(groupCount("wse", [qItem()])).toBe("");
  });
});

describe("the table's columns", () => {
  it("stars: saved / max, or — for what takes none", () => {
    expect(starsText(have(17, 0))).toBe("17 / 30");
    expect(starsText(qItem({ starMax: 0 }))).toBe("—");
    expect(starsText(qItem({ ring: true }))).toBe("—");
  });
  it("the flame score, rounded, of its best; — without flames", () => {
    expect(flameText(qItem({ flameScore: 175.38, flameBest: 239.93 }))).toBe("175 / 240");
    expect(flameText(qItem({ flameScore: null, flameBest: null }))).toBe("—");
  });
  it("the potential: its rank and a dot per line that counts", () => {
    expect(potentialText(have(0, 2))).toEqual({ rank: "legendary", dots: [true, true, false] });
    expect(potentialText(qItem())).toBeNull(); // nothing saved
    expect(potentialText(have(0, 2, { potential: false }))).toBeNull();
  });
  it("a ring's level", () => {
    expect(ringText(5)).toBe("Lv. 5");
    expect(ringText(0)).toBe("Not yet");
    expect(ringText(undefined)).toBe("Not yet");
  });
  it("skill lines, shorter", () => {
    expect(skillShort("Attack Power & Magic ATT Enhancement")).toBe("ATT & Magic ATT");
    expect(skillShort("Critical Damage Enhancement")).toBe("Crit DMG");
    expect(skillShort("Thief Attack Skill")).toBe("Thief skill");
    expect(skillShort("Registry")).toBe("Registry");
  });
});

describe("the editor's draft", () => {
  it("fills in what its boxes show: a skill piece's lines and jewels, a ring's level, the Mapae's level", () => {
    expect(draftOf(qItem())).toEqual({ have: false, stars: 0, flames: {}, potential: null, skills: [null, null, null], jewels: 0 });
    expect(draftOf(qItem({ skills: false, ring: true }))).toMatchObject({ ring: 0 });
    expect(draftOf(qItem({ skills: false, levelBox: true, level: 140 }))).toMatchObject({ level: 140 });
  });
  it("is dirty only when something changed (flame order doesn't matter)", () => {
    const i = qItem({ saved: { have: true, stars: 3, flames: { LUK: 5, ATT: 4 }, potential: null, skills: ["Registry", null, null], jewels: 1 } });
    expect(isDirty(draftOf(i), i)).toBe(false);
    expect(isDirty({ ...draftOf(i), flames: { ATT: 4, LUK: 5 } }, i)).toBe(false);
    expect(isDirty({ ...draftOf(i), stars: 4 }, i)).toBe(true);
  });
  it("sends only what the item has", () => {
    const d = { have: true, stars: 5, flames: { LUK: 5 }, potential: null, skills: ["Registry", null, null] as (string | null)[], jewels: 2, ring: 4 as const, level: 150, att: 200 };
    expect(toSave(d, qItem())).toEqual({ have: true, stars: 5, flames: { LUK: 5 }, potential: null, skills: ["Registry", null, null], jewels: 2 });
    expect(toSave(d, qItem({ skills: false, ring: true }))).toEqual({ have: true, stars: 0, flames: {}, potential: null, ring: 4 });
    expect(toSave(d, qItem({ skills: false, levelBox: true, starMax: 22 }))).toEqual({ have: true, stars: 5, flames: { LUK: 5 }, potential: null, level: 150 });
    expect(toSave(d, qItem({ skills: false, attBox: true }))).toEqual({ have: true, stars: 5, flames: { LUK: 5 }, potential: null, att: 200 });
    expect(toSave(d, qItem({ skills: false, starMax: 0 })).stars).toBe(0);
  });
});

describe("fitting a draft's lines to new options (the Mapae's level changed)", () => {
  const options = { legendary: [[{ line: "LUK +13%" }, { line: "All Stats +10%" }], [{ line: "LUK +10%" }, { line: "LUK +13%" }], [{ line: "LUK +10%" }]] };
  it("a line no longer offered becomes the nearest of its kind; one with no kind left goes; the rest stay", () => {
    expect(fitPotential({ rank: "legendary", lines: ["LUK +12%", "LUK +9%", "Max HP +12%"] }, options)).toEqual({ rank: "legendary", lines: ["LUK +13%", "LUK +10%", null] });
    expect(fitPotential({ rank: "legendary", lines: ["All Stats +10%", null, "LUK +10%"] }, options)).toEqual({ rank: "legendary", lines: ["All Stats +10%", null, "LUK +10%"] });
  });
  it("nothing to fit: no lines, or a rank the options don't have", () => {
    expect(fitPotential(null, options)).toBeNull();
    expect(fitPotential({ rank: "epic", lines: ["LUK +6%", null, null] }, options)).toEqual({ rank: "epic", lines: ["LUK +6%", null, null] });
  });
});
