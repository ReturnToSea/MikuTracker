import type { QuanahItemInput } from "@miku/shared";
import { describe, expect, it } from "vitest";
import { buildCount, countLines, isDoublePrime, quanahCatalog, quanahPicks, usualModes } from "./quanah";

// A Lv. 160 hat's and weapon's Legendary lines (potential-lines.json, GMS's +1% from Lv. 151), as the
// service gives them: the first line's (the Legendary values: prime) and any line's (the Unique values too).
const hatFirst = ["LUK +13%", "STR +13%", "DEX +13%", "INT +13%", "Max HP +12%", "All Stats +10%", "Skill Cooldown -1 sec", "Skill Cooldown -2 sec"];
const HAT_LEGENDARY = { legendary: new Set(hatFirst), top: new Set([...hatFirst, "LUK +10%", "STR +10%", "DEX +10%", "INT +10%", "Max HP +9%", "All Stats +7%"]) };
const weaponFirst = ["LUK +13%", "ATT +13%", "Magic ATT +13%", "All Stats +10%", "ATT +32", "Boss Damage +35%", "Boss Damage +40%"];
const glovesFirst = ["LUK +13%", "STR +13%", "All Stats +10%", "Critical Damage +8%"];
const GLOVES_LEGENDARY = { legendary: new Set(glovesFirst), top: new Set([...glovesFirst, "LUK +10%", "STR +10%", "All Stats +7%"]) };
const WEAPON_LEGENDARY = { legendary: new Set(weaponFirst), top: new Set([...weaponFirst, "LUK +10%", "ATT +10%", "Magic ATT +10%", "All Stats +7%", "Boss Damage +30%", "IED +40%"]) };

describe("which potential lines count (the owner, 2026-12-09)", () => {
  it("on armor: the class's main stat % at either value (the Legendary one prime), and Legendary all stats % (not prime)", () => {
    // a Night Lord: LUK
    expect(countLines("stat", ["LUK +13%", "LUK +10%", "All Stats +10%"], "Night Lord", HAT_LEGENDARY)).toEqual({ lines: 3, prime: 1 });
    expect(countLines("stat", ["LUK +13%", "LUK +13%", "LUK +13%"], "Night Lord", HAT_LEGENDARY)).toEqual({ lines: 3, prime: 3 });
  });
  it("Unique all stats %, another class's stat, HP and empty lines don't count", () => {
    expect(countLines("stat", ["All Stats +7%", "STR +13%", "Max HP +12%"], "Night Lord", HAT_LEGENDARY)).toEqual({ lines: 0, prime: 0 });
    expect(countLines("stat", [null, null, "LUK +10%"], "Night Lord", HAT_LEGENDARY)).toEqual({ lines: 1, prime: 0 });
  });
  it("only at the Legendary or Unique value: an Epic or Rare item's lower values don't count (the owner)", () => {
    expect(countLines("stat", ["LUK +6%", "LUK +6%", "LUK +3%"], "Night Lord", HAT_LEGENDARY)).toEqual({ lines: 0, prime: 0 });
    expect(countLines("wse", ["ATT +6%", "ATT +3%", "ATT +10%"], "Night Lord", WEAPON_LEGENDARY)).toEqual({ lines: 1, prime: 0 });
  });
  it("a hat's skill cooldown lines count, as prime (−1 s and −2 s alike, the owner); not on other armor", () => {
    expect(countLines("hat", ["LUK +13%", "Skill Cooldown -2 sec", "Skill Cooldown -1 sec"], "Night Lord", HAT_LEGENDARY)).toEqual({ lines: 3, prime: 3 });
    expect(countLines("hat", ["LUK +10%", "Skill Cooldown -1 sec", null], "Night Lord", HAT_LEGENDARY)).toEqual({ lines: 2, prime: 1 });
    expect(countLines("stat", ["Skill Cooldown -2 sec", null, null], "Night Lord", HAT_LEGENDARY)).toEqual({ lines: 0, prime: 0 });
  });
  it("Xenon's three main stats all count; Demon Avenger counts HP % and not all stats %", () => {
    expect(countLines("stat", ["STR +13%", "DEX +10%", "LUK +10%"], "Xenon", HAT_LEGENDARY)).toEqual({ lines: 3, prime: 1 });
    expect(countLines("stat", ["Max HP +12%", "All Stats +10%", "STR +13%"], "Demon Avenger", HAT_LEGENDARY)).toEqual({ lines: 1, prime: 1 });
  });
  it("weapon, secondary, emblem: ATT % and Boss Damage %, mixed, each prime at the Legendary value (the owner, v6.2.0)", () => {
    expect(countLines("wse", ["ATT +13%", "ATT +10%", "Boss Damage +40%"], "Night Lord", WEAPON_LEGENDARY)).toEqual({ lines: 3, prime: 2 });
    expect(countLines("wse", ["Boss Damage +35%", "Boss Damage +30%", "ATT +10%"], "Night Lord", WEAPON_LEGENDARY)).toEqual({ lines: 3, prime: 1 });
    expect(countLines("wse", ["LUK +13%", "IED +40%", "All Stats +10%"], "Night Lord", WEAPON_LEGENDARY)).toEqual({ lines: 0, prime: 0 });
  });
  it("a mage's weapon counts Magic ATT %, not ATT %", () => {
    expect(countLines("wse", ["Magic ATT +13%", "ATT +13%", null], "Bishop", WEAPON_LEGENDARY)).toEqual({ lines: 1, prime: 1 });
  });
});

describe("double prime: all three lines right, two of them prime (the owner, v6.1.1)", () => {
  const stat = (...lines: (string | null)[]) => isDoublePrime("stat", lines, "Night Lord", HAT_LEGENDARY);
  it("two Legendary main stat lines and the third main stat too, at either value, in any order", () => {
    expect(stat("LUK +13%", "LUK +13%", "LUK +10%")).toBe(true);
    expect(stat("LUK +13%", "LUK +10%", "LUK +13%")).toBe(true);
    expect(stat("LUK +13%", "LUK +13%", "LUK +13%")).toBe(true);
  });
  it("not with one prime, a third line that's missing or another stat, or all stats % (which counts toward 3L)", () => {
    expect(stat("LUK +13%", "LUK +10%", "LUK +10%")).toBe(false);
    expect(stat("LUK +13%", "LUK +13%", null)).toBe(false);
    expect(stat("LUK +13%", "LUK +13%", "STR +10%")).toBe(false);
    expect(stat("LUK +13%", "LUK +13%", "All Stats +10%")).toBe(false);
    expect(countLines("stat", ["LUK +13%", "LUK +13%", "All Stats +10%"], "Night Lord", HAT_LEGENDARY).lines).toBe(3);
  });
});

describe("the gloves (v6.2.2, the owner): Crit Damage counts and is their only prime line; their double prime 2 Crit Damage lines", () => {
  it("main stat % and Legendary all stats % count as lines, never prime; Crit Damage counts, prime", () => {
    expect(countLines("gloves", ["LUK +13%", "LUK +13%", "All Stats +10%"], "Night Lord", GLOVES_LEGENDARY)).toEqual({ lines: 3, prime: 0 });
    expect(countLines("gloves", ["Critical Damage +8%", "LUK +10%", null], "Night Lord", GLOVES_LEGENDARY)).toEqual({ lines: 2, prime: 1 });
    expect(countLines("gloves", ["Critical Damage +8%", "Critical Damage +8%", "All Stats +7%"], "Night Lord", GLOVES_LEGENDARY)).toEqual({ lines: 2, prime: 2 });
    // anywhere else Crit Damage counts for nothing, and the main stat is prime as before
    expect(countLines("stat", ["Critical Damage +8%", "LUK +13%", null], "Night Lord", GLOVES_LEGENDARY)).toEqual({ lines: 1, prime: 1 });
  });
  it("their double prime: 2 Crit Damage lines, the third anything; not 1 with two prime-value main stat lines", () => {
    const gloves = (...lines: (string | null)[]) => isDoublePrime("gloves", lines, "Night Lord", GLOVES_LEGENDARY);
    expect(gloves("Critical Damage +8%", "Critical Damage +8%", null)).toBe(true);
    expect(gloves("Critical Damage +8%", "STR +13%", "Critical Damage +8%")).toBe(true);
    expect(gloves("Critical Damage +8%", "LUK +13%", "LUK +13%")).toBe(false);
    expect(gloves("LUK +13%", "LUK +13%", "LUK +13%")).toBe(false);
  });
});

describe("the potential picker's lines (v6.2.2, the owner)", () => {
  // made-up options: a line's choices as the tables give them, Unique and Legendary, and an Epic rank never offered
  const o = (lines: string[][]) => lines.map((l) => l.map((line) => ({ line })));
  const options = {
    legendary: o([["Max MP +12%", "All Stats +10%", "LUK +13%", "Critical Damage +8%", "Skill Cooldown -1 sec", "Skill Cooldown -2 sec", "LUK +32", "STR +13%"], ["LUK +10%", "LUK +13%", "All Stats +7%", "All Stats +10%"], ["LUK +10%", "LUK +10%"]]),
    unique: o([["LUK +10%"], [], []]),
    epic: o([["LUK +7%"], [], []]),
  };
  it("armor: the class's main stat % and all stats %, each stat together, the higher value first (Unique and Legendary only)", () => {
    const p = quanahPicks("stat", "Night Lord", options);
    expect(Object.keys(p)).toEqual(["unique", "legendary"]);
    expect(p.legendary).toEqual([["LUK +13%", "All Stats +10%"], ["LUK +13%", "LUK +10%", "All Stats +10%", "All Stats +7%"], ["LUK +10%"]]);
    expect(p.unique).toEqual([["LUK +10%"], [], []]);
  });
  it("a hat its cooldowns too (−2 s first), the gloves Crit Damage too", () => {
    expect(quanahPicks("hat", "Night Lord", options).legendary![0]).toEqual(["LUK +13%", "All Stats +10%", "Skill Cooldown -2 sec", "Skill Cooldown -1 sec"]);
    expect(quanahPicks("gloves", "Night Lord", options).legendary![0]).toEqual(["LUK +13%", "All Stats +10%", "Critical Damage +8%"]);
  });
  it("by class: Xenon's three stats, Demon Avenger's HP % and no all stats, a Hero's STR", () => {
    expect(quanahPicks("stat", "Xenon", options).legendary![0]).toEqual(["STR +13%", "LUK +13%", "All Stats +10%"]);
    // each of Xenon's stats together (STR, DEX, LUK), not mixed by value
    expect(quanahPicks("stat", "Xenon", { legendary: o([["LUK +10%", "STR +10%", "DEX +13%", "LUK +13%", "STR +13%"]]) }).legendary).toEqual([["STR +13%", "STR +10%", "DEX +13%", "LUK +13%", "LUK +10%"]]);
    expect(quanahPicks("stat", "Demon Avenger", { legendary: o([["Max HP +12%", "Max HP +9%", "All Stats +10%", "LUK +13%"]]) }).legendary).toEqual([["Max HP +12%", "Max HP +9%"]]);
    expect(quanahPicks("stat", "Hero", options).legendary![0]).toEqual(["STR +13%", "All Stats +10%"]);
  });
  it("the weapon, secondary and emblem: ATT % (Magic ATT % for a mage), Boss Damage %, IED %; nothing else", () => {
    const w = { legendary: o([["IED +40%", "Ignore Enemy DEF +35%", "Ignore Enemy DEF +40%", "Boss Damage +35%", "ATT +13%", "Magic ATT +13%", "ATT +32", "LUK +13%", "Boss Damage +40%"]]) };
    expect(quanahPicks("wse", "Night Lord", w).legendary).toEqual([["ATT +13%", "Boss Damage +40%", "Boss Damage +35%", "Ignore Enemy DEF +40%", "Ignore Enemy DEF +35%"]]);
    expect(quanahPicks("wse", "Bishop", w).legendary![0]![0]).toBe("Magic ATT +13%");
  });
});

describe("a secondary's double prime: at most so many Boss Damage % lines (the owner, v6.2.0)", () => {
  const at = (bossMax: number, ...lines: string[]) => isDoublePrime("wse", lines, "Night Lord", WEAPON_LEGENDARY, bossMax);
  it("ATT % only to start; with 1, one of the three can be Boss", () => {
    expect([0, 1, 3].map((n) => at(n, "ATT +13%", "ATT +13%", "ATT +10%"))).toEqual([true, true, true]);
    expect([0, 1, 3].map((n) => at(n, "ATT +13%", "Boss Damage +40%", "ATT +10%"))).toEqual([false, true, true]);
    expect([1, 2, 3].map((n) => at(n, "Boss Damage +40%", "Boss Damage +35%", "ATT +10%"))).toEqual([false, true, true]);
    expect(at(3, "ATT +13%", "Boss Damage +30%", "ATT +10%")).toBe(false); // one prime
  });
});

describe("how an item is starred to start (the owner, v6.2.0)", () => {
  it("the Pitched items and the Eternal gloves, cape and shoes the safest way at every star; the rest with no Safeguard", () => {
    const safest = Array(7).fill(3);
    const plain = Array(7).fill(0);
    expect(["pitched-berserked", "eternal-gloves", "eternal-cape", "eternal-shoes"].map(usualModes)).toEqual([safest, safest, safest, safest]);
    expect(["eternal-hat", "eternal-shoulder", "libae-hat", "mapae", "dawn-1113306", "arcane-weapon", "arcane-gloves"].map(usualModes)).toEqual(Array(7).fill(plain));
  });
});

describe("the build's 18 lines", () => {
  it("counts each line the build needs, up to what it needs", () => {
    // EU: 3 each of Registry, White Hole, Dim Leap, ATT, Crit DMG, DMG
    const pieces = [
      ["Registry", "White Hole", "Dimensional Leap"],
      ["Registry", "White Hole", "Dimensional Leap"],
      ["Registry", "Registry", "Dimensional Leap"], // a 4th Registry counts for nothing
      ["Attack Power & Magic ATT Enhancement", "Critical Damage Enhancement", "Damage Enhancement"],
      ["Attack Power & Magic ATT Enhancement", "Critical Damage Enhancement", "Boss Damage Enhancement"], // Boss isn't EU's
      [null, null, null],
    ];
    const c = buildCount("EU", pieces);
    // Registry 3, White Hole 2, Dim Leap 3, ATT 2, Crit 2, Damage 1
    expect(c.have).toBe(13);
    expect(c.lines.find((l) => l.skill === "Registry")).toEqual({ skill: "Registry", have: 3, need: 3 });
    expect(c.lines.reduce((a, l) => a + l.need, 0)).toBe(18);
  });
  it("NA and CN also need 18, with their class holograms", () => {
    for (const b of ["NA", "CN"] as const) expect(buildCount(b, []).lines.reduce((a, l) => a + l.need, 0)).toBe(18);
    const na = buildCount("NA", [["Thief Attack Skill", "Thief Attack Skill", "Pirate Attack Skill"]]);
    expect(na.have).toBe(2); // one Thief needed, one Pirate
  });
});

describe("the item list for a class", () => {
  const names = (job: string, show = { arcane: false, dawn: false }) =>
    Object.fromEntries(quanahCatalog(job, show).flatMap((s) => s.groups.map((g) => [`${s.key}.${g.key}`, g.items.map((i) => i.name)])));
  it("a Night Lord: Libae's 8, its Princess No secondary and Gold Maple Leaf Emblem, the 10 Pitched in its versions, the Mapae, 2 rings; 7 Eternal and an Arcane claw", () => {
    const n = names("Night Lord");
    expect(n["in.libae"]).toHaveLength(8);
    expect(n["in.wse"]).toEqual(["Princess No's Charm", "Gold Maple Leaf Emblem"]);
    expect(n["in.pitched"]).toHaveLength(10);
    expect(n["in.pitched"]).toContain("Cursed Yellow Spellbook");
    expect(n["in.pitched"]).toContain("Mitra's Rage: Thief");
    expect(n["in.mapae"]).toEqual(["Inspector's Mapae"]);
    expect(n["in.rings"]).toEqual(["Ring of Restraint", "Continuous Ring"]);
    expect(n["in.dawn"]).toBeUndefined();
    expect(n["post.eternal"]).toEqual(["Eternal Thief Bandana", "Eternal Thief Shirt", "Eternal Thief Pants", "Eternal Thief Shoulder", "Eternal Thief Gloves", "Eternal Thief Cape", "Eternal Thief Shoes"]);
    expect(n["post.arcane"]).toBeUndefined();
    expect(n["post.after"]).toEqual(["Arcane Umbra Guards"]);
  });
  it("Arcane: Eternal hat, top, bottom, shoulder and Arcane gloves, cape, shoes; Dawn adds its 4 pieces", () => {
    const n = names("Night Lord", { arcane: true, dawn: true });
    expect(n["post.eternal"]).toEqual(["Eternal Thief Bandana", "Eternal Thief Shirt", "Eternal Thief Pants", "Eternal Thief Shoulder"]);
    expect(n["post.arcane"]).toEqual(["Arcane Umbra Thief Gloves", "Arcane Umbra Thief Cape", "Arcane Umbra Thief Shoes"]);
    expect(n["in.dawn"]).toEqual(["Dawn Guardian Angel Ring", "Twilight Mark", "Estella Earrings", "Daybreak Pendant"]);
  });
  it("each class gets its own emblem (Zero has no Princess No secondary or Arcane weapon in the gear list)", () => {
    expect(names("Aran")["in.wse"]).toContain("Gold Heroes Emblem");
    expect(names("Lethe")["in.wse"]).toContain("Gold Summoner Emblem");
    expect(names("Xenon")["in.wse"]).toContain("Hybrid Heart");
    expect(names("Zero")["in.wse"]).toEqual(["Eternal Time Emblem"]);
    expect(names("Zero")["post.after"]).toEqual([]);
  });
  it("Libae: Lv. 160, 30★, boss flames but none on the shoulder; the weapon's attack typed, as Magic ATT for a mage", () => {
    const libae = (job: string, att?: number) => quanahCatalog(job, { arcane: false, dawn: false }, { "libae-weapon": { att } })[0]!.groups[0]!.items;
    const l = libae("Night Lord", 276);
    expect(l.map((i) => i.letter)).toEqual(["H", "T", "B", "SH", "G", "C", "S", "W"]);
    expect(l.every((i) => i.level === 160 && i.starMax === 30)).toBe(true);
    expect(l.find((i) => i.letter === "S")!.di.flames).toBeNull();
    expect(l.find((i) => i.letter === "H")!.di.flames).toBe("boss");
    expect(l.find((i) => i.letter === "W")!.di.stats).toEqual({ att: 276 });
    expect(libae("Bishop", 300).find((i) => i.letter === "W")!.di.stats).toEqual({ matt: 300 });
    expect(l.find((i) => i.letter === "W")!.rule).toBe("wse");
    expect(l.find((i) => i.letter === "H")!.rule).toBe("hat");
  });
  it("gear that leaves Quanah stops at 22★; the secondary and emblem take none; the Mapae is Lv. 160, whatever level was typed before (v6.2.2)", () => {
    // (a level saved on the Mapae before v6.2.2, as the saved items still have it)
    const saved: Record<string, QuanahItemInput> = { mapae: { have: true, stars: 0, flames: {}, potential: null, level: 120 } };
    const all = quanahCatalog("Night Lord", { arcane: false, dawn: true }, saved).flatMap((s) => s.groups.flatMap((g) => g.items));
    expect(all.find((i) => i.key === "eternal-hat")!.starMax).toBe(22); // Eternal: 30 elsewhere
    expect(all.find((i) => i.key === "secondary")!.starMax).toBe(0);
    expect(all.find((i) => i.key === "emblem")!.starMax).toBe(0);
    expect(all.find((i) => i.key === "mapae")).toMatchObject({ level: 160, starMax: 22, rule: "stat" });
    expect(all.find((i) => i.key === "mapae")!.di.level).toBe(160);
    // the gloves' own rule, Libae's and the Eternal ones; the hat's and other armor's as before
    expect(["libae-gloves", "eternal-gloves", "libae-hat", "libae-top", "eternal-hat", "dawn-1012757"].map((k) => all.find((i) => i.key === k)?.rule)).toEqual(["gloves", "gloves", "hat", "stat", "hat", "stat"]);
  });
});
