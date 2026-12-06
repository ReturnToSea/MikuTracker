import { describe, expect, it } from "vitest";
import { BOSSES } from "./bosses";
import { gearFile, itemKey } from "./gear";
import { findPitched, PITCHED_ITEMS } from "./pitched";

describe("the Pitched Boss items (v.272)", () => {
  it("the 10 columns, in boss game order, with their bosses, difficulties and crystal costs (GMS v.260/v.264/v.272 notes)", () => {
    expect(PITCHED_ITEMS.map((i) => [i.id, i.boss, i.difficulties.join("/"), i.cost])).toEqual([
      ["berserked", "lotus", "Hard/Extreme", 130],
      ["total_control", "lotus", "Extreme", 480],
      ["magic_eyepatch", "damien", "Hard", 130],
      ["dreamy_belt", "lucid", "Hard", 130],
      ["cursed_spellbook", "will", "Hard", 130],
      ["endless_terror", "gloom", "Chaos", 130],
      ["source_of_suffering", "verus_hilla", "Hard", 130],
      ["commanding_force_earring", "darknell", "Hard", 130],
      ["mitras_rage", "chosen_seren", "Hard/Extreme", 260],
      ["genesis_badge", "black_mage", "Hard/Extreme", 390],
    ]);
  });

  it("every version is a Pitched Boss item of the gear list, with that item's name; no Black Heart", () => {
    const gear = new Map(gearFile().items.map((g) => [itemKey(g), g]));
    for (const item of PITCHED_ITEMS)
      for (const v of item.versions) {
        const g = gear.get(v.gear);
        expect(g, v.name).toBeDefined();
        expect([g!.name, g!.group]).toEqual([v.name, "Pitched Boss"]);
      }
    const listed = new Set(PITCHED_ITEMS.flatMap((i) => i.versions.map((v) => v.gear)));
    // the gear list's Pitched Boss group: these 17 and Black Heart
    expect(gearFile().items.filter((g) => g.group === "Pitched Boss" && !listed.has(itemKey(g))).map((g) => g.name)).toEqual(["Black Heart"]);
  });

  it("every boss and difficulty exists in the boss list, and the columns follow its game order", () => {
    for (const item of PITCHED_ITEMS) {
      const boss = BOSSES.find((b) => b.id === item.boss);
      expect(boss, item.id).toBeDefined();
      for (const d of item.difficulties) expect(boss!.difficulties.map((x) => x.difficulty), item.id).toContain(d);
    }
    const order = PITCHED_ITEMS.map((i) => BOSSES.findIndex((b) => b.id === i.boss));
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it("findPitched finds by id, and nothing for an unknown one", () => {
    expect(findPitched("dreamy_belt")?.name).toBe("Dreamy Belt");
    expect(findPitched("black_heart")).toBeUndefined();
  });
});
