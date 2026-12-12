import { describe, expect, it } from "vitest";
import type { QuanahItemView } from "../src/api/types";
import { qItem } from "./quanahFixtures";
import { copiesNeeded, copiesText, costText, countText, draftOf, finished, flameText, groupCount, isDirty, needSum, pickChoices, potentialText, ringText, starsText, toFarmText, toSave, wayShort, withPickRank } from "../src/lib/quanah";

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
    // gloves (v6.2.2): a Crit Damage line (their only prime) and another that counts
    const gloves = (lines: number, prime: number) => finished(qItem({ rule: "gloves", saved: { have: true, stars: 22, flames: {}, potential: null }, lines: { lines, prime } }));
    expect([gloves(2, 1), gloves(3, 0), gloves(1, 1), gloves(2, 2)]).toEqual([true, false, false, true]);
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
});

describe("copies and what's still needed (v6.2.0)", () => {
  it("a way to tap, short", () => {
    expect(["Mode 1", "Mode 4", "Safeguard"].map(wayShort)).toEqual(["1", "4", "SG"]);
  });
  it("one for itself when it isn't owned, and what its booms use up; what's still to farm, nothing when there are enough", () => {
    expect([copiesNeeded(false, 7.4), copiesNeeded(true, 7.4), copiesNeeded(false, 0)]).toEqual([8.4, 7.4, 1]);
    expect([8.4, 1, 1.02, 1200].map(countText)).toEqual(["8.4", "1", "1", "1,200"]);
    expect([toFarmText(8.4, 2), toFarmText(1, 1), toFarmText(1, 3)]).toEqual(["6.4 more to farm", "", ""]);
  });
  it("the Copies column: on hand / needed; an Eternal's are boxes; — for what's never short", () => {
    expect(copiesText(qItem({ spares: true, saved: { have: false, stars: 0, flames: {}, potential: null, copies: 2 } }), 7.4)).toBe("2 / 8.4");
    expect(copiesText(qItem({ spares: true }), 0)).toBe("0 / 1");
    expect(copiesText(qItem({ key: "eternal-hat" }), 7.4)).toBe("box / 8.4");
    expect(copiesText(qItem(), 7.4)).toBe("—");
  });
  it("items together: the Mapae's in Fragments, the rest in Crystals; a cost not typed isn't known; one with nothing left is nothing", () => {
    const needs = { a: { cost: 1000, hours: 1 }, b: { cost: 500, hours: 0.5 }, mapae: { cost: 700, hours: 0.25 } };
    expect(needSum(["a", "b", "mapae", "done"], needs)).toEqual({ hours: 1.75, crystals: 1500, mapae: 700 });
    expect(needSum(["a", "b"], { ...needs, a: { cost: null, hours: 1 } })).toEqual({ hours: 1.5, crystals: null, mapae: 0 });
    expect([costText(12345.6), costText(null)]).toEqual(["12,346", "—"]);
  });
});

describe("the editor's draft", () => {
  it("fills in what its boxes show: how it's starred, its copies, a secondary's Boss lines, a ring's level", () => {
    expect(draftOf(qItem())).toEqual({ have: false, stars: 0, flames: {}, potential: null, modes: [0, 0, 0, 0, 0, 0, 0] });
    expect(draftOf(qItem({ spares: true, modes: [3, 3, 3, 3, 3, 3, 3] }))).toMatchObject({ copies: 0, modes: [3, 3, 3, 3, 3, 3, 3] });
    expect(draftOf(qItem({ starMax: 0, bossBox: true }))).toEqual({ have: false, stars: 0, flames: {}, potential: null, bossMax: 0 });
    expect(draftOf(qItem({ ring: true }))).toMatchObject({ ring: 0 });
  });
  it("is dirty only when something changed (flame order doesn't matter)", () => {
    const i = qItem({ saved: { have: true, stars: 3, flames: { LUK: 5, ATT: 4 }, potential: null } });
    expect(isDirty(draftOf(i), i)).toBe(false);
    expect(isDirty({ ...draftOf(i), flames: { ATT: 4, LUK: 5 } }, i)).toBe(false);
    expect(isDirty({ ...draftOf(i), stars: 4 }, i)).toBe(true);
  });
  it("sends only what the item has", () => {
    const modes = [0, 0, 0, 0, 0, 0, 0];
    const d = { have: true, stars: 5, flames: { LUK: 5 }, potential: null, modes, copies: 2, bossMax: 1, ring: 4 as const, level: 150, att: 200 };
    const base = { have: true, stars: 5, flames: { LUK: 5 }, potential: null };
    expect(toSave(d, qItem())).toEqual(base);
    expect(toSave(d, qItem({ spares: true }))).toEqual({ ...base, copies: 2 });
    expect(toSave(d, qItem({ starMax: 0, bossBox: true }))).toEqual({ ...base, stars: 0, bossMax: 1 });
    expect(toSave(d, qItem({ starMax: 0, ring: true }))).toEqual({ have: true, stars: 0, flames: {}, potential: null, ring: 4 });
    // never a level (the Mapae's was typed until v6.2.2: a saved one isn't sent back)
    expect(toSave(d, qItem({ key: "mapae", starMax: 22 }))).toEqual(base);
    expect(toSave(d, qItem({ attBox: true }))).toEqual({ ...base, att: 200 });
  });
  it("how it's starred is sent once it's picked: its kind's usual way isn't pinned by another change", () => {
    const usual = [3, 3, 3, 3, 3, 3, 3];
    const picked = [0, 3, 3, 3, 3, 3, 3];
    const i = qItem({ modes: usual });
    expect(toSave({ ...draftOf(i), stars: 4 }, i).modes).toBeUndefined();
    expect(toSave({ ...draftOf(i), modes: picked }, i).modes).toEqual(picked);
    const own = qItem({ modes: picked, saved: { ...i.saved, modes: picked } });
    expect(toSave({ ...draftOf(own), stars: 4 }, own).modes).toEqual(picked);
  });
});

describe("the potential picker's lines (v6.2.2): Unique and Legendary, the server's short lists", () => {
  const o = { picks: { legendary: [["LUK +13%", "All Stats +10%"], ["LUK +13%", "LUK +10%"], ["LUK +10%"]], unique: [["LUK +10%"], ["LUK +10%", "LUK +7%"], []] } };
  it("a line's choices at a rank, in the server's order; none for a rank or item without", () => {
    expect(pickChoices(o, "legendary", 1)).toEqual(["LUK +13%", "LUK +10%"]);
    expect(pickChoices(o, "unique", 2)).toEqual([]);
    expect(pickChoices(o, "epic", 0)).toEqual([]);
    expect(pickChoices({ picks: null }, "legendary", 0)).toEqual([]);
  });
  it("changing the rank keeps only the lines the new rank offers too", () => {
    expect(withPickRank({ rank: "legendary", lines: ["LUK +13%", "LUK +10%", "LUK +10%"] }, "unique", o)).toEqual({ rank: "unique", lines: [null, "LUK +10%", null] });
    expect(withPickRank(null, "legendary", o)).toEqual({ rank: "legendary", lines: [null, null, null] });
  });
});

