import { describe, expect, it } from "vitest";
import { BOSSES } from "./bosses";
import { BOSS_DROPS_PATCH, CRYSTAL_BOSS, DROP_KEYS, dropsOf, MODE_BASES, WIKI_PICS } from "./bossDrops";
import { PITCHED_ITEMS } from "./pitched";
import bossClear from "./boss-clear.json";

const keys = bossClear.bosses.map((b) => `${b.difficulty.toLowerCase()}_${b.name}`);

describe("each boss's GMS drops (v.272)", () => {
  it("every boss of the Boss clear view has a list, and every list is a boss of it", () => {
    expect(BOSS_DROPS_PATCH).toBe("v.272");
    for (const k of keys) expect(dropsOf(k).length, k).toBeGreaterThan(0);
    for (const k of DROP_KEYS) expect(keys, k).toContain(k);
  });

  it("Champion and Destiny give their base difficulty's drops; only those modes are mapped", () => {
    for (const [mode, base] of Object.entries(MODE_BASES)) {
      expect(mode).toMatch(/^(champion|destiny)_/);
      expect(DROP_KEYS).toContain(base);
      expect(dropsOf(mode)).toBe(dropsOf(base));
    }
    expect(keys.filter((k) => /^(champion|destiny)_/.test(k)).sort()).toEqual(Object.keys(MODE_BASES).sort());
    expect(dropsOf("destiny_kalos").map((x) => x.name)).toContain("Divine Eternal Armor Box"); // Chaos Kalos's
    expect(dropsOf("nobody")).toEqual([]);
  });

  it("every boss but Mayrin drops its crystal first, personal; Black Mage's is the monthly one; its price is on the Bosses page", () => {
    for (const k of DROP_KEYS) {
      const name = k.slice(k.indexOf("_") + 1);
      const first = dropsOf(k)[0]!;
      if (name === "maerin") {
        expect(dropsOf(k).some((x) => x.crystal), k).toBe(false);
        continue;
      }
      expect([first.crystal, first.personal, first.name], k).toEqual([true, true, name === "blackMage" ? "Intense Power Crystal (Monthly)" : "Intense Power Crystal"]);
      const boss = BOSSES.find((b) => b.id === CRYSTAL_BOSS[name]);
      const difficulty = k.slice(0, k.indexOf("_"));
      expect(boss?.difficulties.map((x) => x.difficulty.toLowerCase()), k).toContain(difficulty);
    }
  });

  it("each pitched item is on the lists of exactly the difficulties v5.0.0's figures say drop it", () => {
    const listed = (name: string) => DROP_KEYS.filter((k) => dropsOf(k).some((x) => x.name === name)).sort();
    const by: Record<string, string> = { cursed_spellbook: "Will's Cursed Spellbook Selection Box", mitras_rage: "Mitra's Rage Selection Box" };
    const ids: Record<string, string> = { lotus: "lotus", damien: "damien", lucid: "lucid", will: "will", gloom: "gloom", verus_hilla: "verusHilla", darknell: "darknell", chosen_seren: "seren", black_mage: "blackMage" };
    for (const item of PITCHED_ITEMS) expect(listed(by[item.id] ?? item.name), item.id).toEqual(item.difficulties.map((d) => `${d.toLowerCase()}_${ids[item.boss]}`).sort());
  });

  it("no drop twice on a list; counts whole and positive; every GMS-wiki picture has its file names", () => {
    for (const k of DROP_KEYS) {
      const names = dropsOf(k).map((x) => x.name);
      expect(new Set(names).size, k).toBe(names.length);
      for (const x of dropsOf(k)) {
        expect(Number.isInteger(x.count) && x.count > 0, `${k} ${x.name}`).toBe(true);
        if (x.pic.startsWith("wiki_")) expect(WIKI_PICS[x.pic], x.pic).toBeDefined();
      }
    }
    const used = new Set(DROP_KEYS.flatMap((k) => dropsOf(k).map((x) => x.pic)));
    for (const p of Object.keys(WIKI_PICS)) expect(used, p).toContain(p);
  });

  it("a few hand-checked lists (the research): Hard Lucid, Extreme Black Mage, Hard Kaling", () => {
    const show = (k: string) => dropsOf(k).map((x) => `${x.name}${x.count > 1 ? ` ×${x.count}` : ""}${x.personal ? " (P)" : ""}`);
    expect(show("hard_lucid")).toEqual(["Intense Power Crystal (P)", "Dreamy Belt", "Twilight Mark", "Red Jade Boss Ring Box (P)", "Arcane Umbra Weapon Box (P)", "Arcane Umbra Armor Box (P)", "Pitched Whisper Crystal", "Dawn Whisper Crystal", "Sol Erda Energy ×50 (P)"]);
    expect(show("extreme_blackMage")).toEqual(["Intense Power Crystal (Monthly) (P)", "Genesis Badge", "Exceptional Hammer (Belt)", "White Jade Boss Ring Box (P)", "Arcane Umbra Weapon Box (P)", "Arcane Umbra Armor Box (P)", "Pitched Whisper Crystal ×3", "Sol Erda Energy ×600 (P)"]);
    expect(show("hard_kaling")).toEqual(["Intense Power Crystal (P)", "Ferocious Beast Eternal Armor Box (P)", "Life Boss Ring Box (P)", "Grindstone of Faith (P)", "Ferocious Beast Entanglement Ring ×2 (P)", "Vestige of Erion Coupon ×60", "Sol Erda Energy ×500 (P)"]);
  });
});
