import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { QuanahCharacterInput, QuanahItemInput } from "@miku/shared";
import { afterEach, describe, expect, it } from "vitest";
import { db } from "../src/db";
import { SOLE_OWNER } from "../src/owner";
import type { QuanahBoard, QuanahItemView } from "../src/services/quanah";
import { api, ok } from "./api";
import { useDbTestSetup } from "./helpers";

useDbTestSetup();

const NL: QuanahCharacterInput = { name: "QuanahLeek", job: "Night Lord", level: 276, arcane: false, dawn: false };
const board = async (): Promise<QuanahBoard> => (await ok(api().get("/api/quanah"))).body;
const make = (input: QuanahCharacterInput = NL) => ok(api().put("/api/quanah/character").send(input));
const save = (key: string, input: QuanahItemInput) => api().put(`/api/quanah/items/${key}`).send(input);
const item = (b: QuanahBoard, key: string): QuanahItemView => b.sections.flatMap((s) => s.groups.flatMap((g) => g.items)).find((i) => i.key === key)!;
const BLANK: QuanahItemInput = { have: true, stars: 0, flames: {}, potential: null };
// (this run's own item-icons folder, from the test setup)
const iconDir = path.join(process.env.MIKU_DATA_DIR!, "item-icons");
afterEach(() => rmSync(iconDir, { recursive: true, force: true }));

describe("GET /api/quanah", () => {
  it("with no Quanah character: nothing listed, and the event's end", async () => {
    expect(await board()).toEqual({ ends: "2027-03-09T23:59:00Z", character: null, sections: [] });
  });
  it("the character as typed, and its class's items by section and group", async () => {
    await make();
    const b = await board();
    expect(b.character).toMatchObject(NL);
    expect(b.sections.map((s) => [s.key, s.groups.map((g) => g.key)])).toEqual([
      ["in", ["libae", "wse", "pitched", "mapae", "rings"]],
      ["post", ["eternal", "after"]],
    ]);
    expect(item(b, "libae-hat")).toMatchObject({ name: "Libae's Supercharged Hat", letter: "H", level: 160, starMax: 30, flames: true, modes: Array(7).fill(0), spares: false, bossBox: false, potential: true, rule: "hat", saved: { have: false, stars: 0, flames: {}, potential: null }, lines: { lines: 0, prime: 0 }, flameScore: 0 });
    // how each is starred to start, and whose spares are typed on it
    expect([item(b, "pitched-berserked"), item(b, "pitched-genesis_badge"), item(b, "eternal-gloves"), item(b, "arcane-weapon")].map((i) => [i.modes[0], i.spares])).toEqual([[3, true], [3, false], [3, false], [0, true]]);
    expect(item(b, "secondary").bossBox).toBe(true);
    expect(item(b, "mapae")).toMatchObject({ level: 140, levelBox: true, levelConfirmed: false, flames: false, flameScore: null });
  });
  it("the Dawn and Arcane buttons change the lists", async () => {
    await make({ ...NL, dawn: true, arcane: true });
    const b = await board();
    expect(b.sections[0]!.groups.map((g) => g.key)).toContain("dawn");
    expect(b.sections[1]!.groups.map((g) => g.key)).toEqual(["eternal", "arcane", "after"]);
  });
  it("an item's picture when its icon is downloaded; none otherwise", async () => {
    await make();
    mkdirSync(iconDir, { recursive: true });
    writeFileSync(path.join(iconDir, "1190301.png"), "x"); // Gold Maple Leaf Emblem
    const b = await board();
    expect(item(b, "emblem").icon).toBe("/item-icons/1190301.png");
    expect(item(b, "secondary").icon).toBeNull();
  });
  it("is the owner's: another owner's character isn't shown", async () => {
    await db().quanahCharacter.create({ data: { ownerId: "someone-else", ...NL, build: "" } });
    expect((await board()).character).toBeNull();
  });
});

describe("PUT /api/quanah/character", () => {
  it("makes it, then changes it (one per owner)", async () => {
    await make();
    await make({ ...NL, level: 281, dawn: true });
    expect(await db().quanahCharacter.count()).toBe(1);
    expect((await board()).character).toMatchObject({ level: 281, dawn: true });
  });
  it("its class can't change once it's made (delete it and make it again): 409, nothing changed", async () => {
    await make();
    const res = await api().put("/api/quanah/character").send({ ...NL, job: "Hero" });
    expect(res.status).toBe(409);
    expect(res.body.error).toBe("The class can't change: delete the Quanah character and make it again.");
    expect((await board()).character!.job).toBe("Night Lord");
  });
  it("refuses a level under 260, a class not in the list, a bad name, or a build (gone since v6.2.0)", async () => {
    for (const bad of [{ ...NL, level: 259 }, { ...NL, job: "Beast Tamer" }, { ...NL, name: "no spaces" }, { ...NL, build: "EU" }]) {
      expect((await api().put("/api/quanah/character").send(bad)).status).toBe(400);
    }
    expect((await api().put("/api/quanah/character").send({ ...NL, level: 259 })).body.error).toBeDefined();
  });
});

describe("DELETE /api/quanah/character", () => {
  it("deletes it and its gear", async () => {
    await make();
    expect((await save("libae-hat", BLANK)).status).toBe(204);
    expect((await api().delete("/api/quanah/character")).status).toBe(204);
    expect(await db().quanahItem.count()).toBe(0);
    expect((await board()).character).toBeNull();
  });
  it("404 when there's none", async () => {
    expect((await api().delete("/api/quanah/character")).status).toBe(404);
  });
});

describe("PUT /api/quanah/items/:key", () => {
  it("404 before there's a character, or for an item the class can't have", async () => {
    expect((await save("libae-hat", BLANK)).status).toBe(404);
    await make();
    expect((await save("nonsense", BLANK)).status).toBe(404);
  });
  it("saves stars, flames, lines and how it's starred; the board counts them", async () => {
    await make();
    const hat: QuanahItemInput = {
      have: true,
      stars: 22,
      flames: { LUK: 6, "DEX+LUK": 5, ATT: 5, "All Stats %": 5 },
      potential: { rank: "legendary", lines: ["LUK +13%", "LUK +10%", "Skill Cooldown -2 sec"] },
      modes: [3, 3, 3, 0, 0, 1, 2],
    };
    expect((await save("libae-hat", hat)).status).toBe(204);
    const b = await board();
    const h = item(b, "libae-hat");
    expect(h.saved).toEqual(hat);
    expect(h.modes).toEqual([3, 3, 3, 0, 0, 1, 2]);
    expect(h.lines).toEqual({ lines: 3, prime: 2 }); // a hat's cooldown line counts, as prime
    // The Flames page's score with the default values (Night Lord: LUK 1, DEX 0.125, ATT 4, All Stats 14.65),
    // Lv. 160 boss flames, each line rounded to the hundredth: LUK T6 9 × 6 = 54; DEX+LUK T5 5 × 5 = 25 ×
    // 1.125 = 28.13; ATT T5 5 × 4 = 20; All Stats T5 5 × 14.65 = 73.25: 175.38.
    expect(h.flameScore).toBeCloseTo(175.38, 2);
    // Best: All Stats T7 102.55, LUK T7 63, DEX+LUK T7 35 × 1.125 = 39.38, and a 35 (STR+LUK or INT+LUK).
    expect(h.flameBest).toBeCloseTo(239.93, 2);
  });
  it("refuses what the item can't have, saying why", async () => {
    await make();
    const cases: [string, Partial<QuanahItemInput>, string][] = [
      ["libae-hat", { stars: 31 }, ""], // over the schema's 30
      ["eternal-hat", { stars: 23 }, "Stars go up to 22 on this item"],
      ["emblem", { stars: 1 }, "This item takes no stars in Quanah"],
      ["libae-shoulder", { flames: { LUK: 5 } }, "This item can't have flames"],
      ["libae-hat", { flames: { LUK: 2 } }, "This item can't roll LUK at tier 2"],
      ["libae-hat", { potential: { rank: "legendary", lines: ["LUK +14%", null, null] } }, 'Line 1 can\'t be "LUK +14%" on this item'],
      ["ring-restraint", { potential: { rank: "rare", lines: [null, null, null] } }, "This item can't have potential"],
      ["emblem", { modes: Array(7).fill(0) }, "This item takes no stars in Quanah"],
      ["pitched-berserked", { modes: [4, 0, 0, 0, 0, 0, 0] }, ""], // four ways at a star
      ["pitched-berserked", { modes: [0] }, ""], // one for each star from 15★ to 21★
      ["libae-hat", { copies: 1 }, "This item's spares aren't counted"],
      ["eternal-hat", { copies: 1 }, "This item's spares aren't counted"], // (its boxes are, on Progress)
      ["emblem", { bossMax: 1 }, "Only a secondary's double prime can have Boss Damage % lines"],
      ["libae-hat", { ring: 4 }, "Only the rings have a level here"],
      ["libae-hat", { level: 150 }, "Only the Inspector's Mapae's level can be typed"],
      ["libae-hat", { att: 200 }, "Only Libae's weapon's attack can be typed"],
    ];
    for (const [key, change, error] of cases) {
      const res = await save(key, { ...BLANK, ...change });
      expect(res.status, key).toBe(400);
      if (error) expect(res.body.error).toBe(error);
    }
    expect(await db().quanahItem.count()).toBe(0);
  });
  it("a ring: its level only", async () => {
    await make();
    expect((await save("ring-restraint", { ...BLANK, ring: 5 })).status).toBe(204);
    expect(item(await board(), "ring-restraint").saved.ring).toBe(5);
  });
  it("a secondary counts ATT % and Boss Damage % mixed; its double prime ATT % only until Boss lines are allowed (the owner, v6.2.0)", async () => {
    await make();
    const at = async (bossMax?: number) => {
      await ok(save("secondary", { ...BLANK, potential: { rank: "legendary", lines: ["ATT +12%", "Boss Damage +40%", "ATT +9%"] }, ...(bossMax === undefined ? {} : { bossMax }) }));
      return item(await board(), "secondary");
    };
    expect(await at()).toMatchObject({ lines: { lines: 3, prime: 2 }, doublePrime: false });
    expect(await at(1)).toMatchObject({ doublePrime: true, saved: { bossMax: 1 } });
  });
  it("an item's spares on hand", async () => {
    await make();
    await ok(save("pitched-berserked", { ...BLANK, copies: 3 }));
    expect(item(await board(), "pitched-berserked").saved.copies).toBe(3);
  });
  it("what was typed on a Libae piece before v6.2.0 (skill lines, jewels) is kept when it's saved again", async () => {
    await make();
    const old = { skills: ["Registry", "White Hole", null], jewels: 2 };
    await db().quanahItem.create({ data: { ownerId: SOLE_OWNER, item: "libae-hat", data: JSON.stringify({ ...BLANK, ...old }) } });
    await ok(save("libae-hat", { ...BLANK, stars: 21 }));
    expect(item(await board(), "libae-hat").saved).toMatchObject({ stars: 21, ...old });
  });
  it("the Mapae's level: its lines are a Lv. 140 accessory's until it's changed, then the new level's", async () => {
    await make();
    await ok(save("mapae", { ...BLANK, stars: 12, potential: { rank: "legendary", lines: ["LUK +12%", "LUK +9%", null] } }));
    expect(item(await board(), "mapae").lines).toEqual({ lines: 2, prime: 1 });
    // at Lv. 160 a Legendary main stat line is 13% (GMS's +1% from Lv. 151): the saved 12% reads as 13%
    // (a 12% line isn't Lv. 160's, so saving one is refused there)
    expect((await save("mapae", { ...BLANK, stars: 12, level: 160, potential: { rank: "legendary", lines: ["LUK +12%", null, null] } })).status).toBe(400);
    await ok(save("mapae", { ...BLANK, stars: 12, level: 160, potential: { rank: "legendary", lines: ["LUK +13%", null, null] } }));
    expect(item(await board(), "mapae")).toMatchObject({ level: 160, lines: { lines: 1, prime: 1 } });
  });
  it("double prime (v6.1.1): the Mapae's three lines right, two of them prime, once it's obtained", async () => {
    await make();
    const at = async (have: boolean, third: string) => {
      await ok(save("mapae", { ...BLANK, have, potential: { rank: "legendary", lines: ["LUK +12%", "LUK +12%", third] } }));
      return item(await board(), "mapae").doublePrime;
    };
    expect(await at(true, "LUK +9%")).toBe(true);
    expect(await at(true, "All Stats +9%")).toBe(false);
    expect(await at(false, "LUK +9%")).toBe(false);
  });
  it("a saved line the item's level no longer rolls reads as the nearest it can (here: Lv. 140's 12% at Lv. 160 is 13%)", async () => {
    await make();
    await db().quanahItem.create({ data: { ownerId: SOLE_OWNER, item: "mapae", data: JSON.stringify({ ...BLANK, level: 160, potential: { rank: "legendary", lines: ["LUK +12%", null, null] } }) } });
    expect(item(await board(), "mapae").saved.potential!.lines[0]).toBe("LUK +13%");
  });
  it("an item hidden by the Arcane button keeps what's typed, and can be saved (the Eternal gloves)", async () => {
    await make({ ...NL, arcane: true });
    expect((await save("eternal-gloves", { ...BLANK, stars: 17 })).status).toBe(204);
    await make({ ...NL, arcane: false });
    expect(item(await board(), "eternal-gloves").saved.stars).toBe(17);
  });
  it("a saved row that no longer passes the rules reads as nothing saved", async () => {
    await make();
    await db().quanahItem.create({ data: { ownerId: SOLE_OWNER, item: "libae-hat", data: "{not json" } });
    expect(item(await board(), "libae-hat").saved).toEqual({ have: false, stars: 0, flames: {}, potential: null });
  });
});

describe("GET /api/quanah/items/:key/options", () => {
  it("an item's star limit, flame grid and potential lines; the Mapae's at a level being typed", async () => {
    await make();
    const hat = (await ok(api().get("/api/quanah/items/libae-hat/options"))).body;
    expect(hat.starMax).toBe(30);
    expect(hat.flames.find((r: { stat: string }) => r.stat === "LUK").values).toEqual([null, null, 27, 36, 45, 54, 63]);
    expect(hat.potential.legendary[0].map((o: { line: string }) => o.line)).toContain("LUK +13%");
    const mapae = (await ok(api().get("/api/quanah/items/mapae/options?level=160"))).body;
    expect(mapae.potential.legendary[0].map((o: { line: string }) => o.line)).toContain("LUK +13%");
    // the Libae weapon's attack flames are a share of the attack being typed
    const w = (await ok(api().get("/api/quanah/items/libae-weapon/options?att=276"))).body;
    expect(w.flames.find((r: { stat: string }) => r.stat === "ATT").values[2]).toBeGreaterThan(0);
  });
  it("without a level or attack given: the saved ones (the Mapae at its saved Lv. 160, the weapon's saved attack)", async () => {
    await make();
    await ok(save("mapae", { ...BLANK, level: 160 }));
    await ok(save("libae-weapon", { ...BLANK, att: 276 }));
    const mapae = (await ok(api().get("/api/quanah/items/mapae/options"))).body;
    expect(mapae.potential.legendary[0].map((o: { line: string }) => o.line)).toContain("LUK +13%"); // Lv. 140: 12%
    const w = (await ok(api().get("/api/quanah/items/libae-weapon/options"))).body;
    expect(w.flames.find((r: { stat: string }) => r.stat === "ATT").values[2]).toBeGreaterThan(0); // attack 0: 0
  });
  it("400 for a bad level; 404 for an unknown item", async () => {
    await make();
    expect((await api().get("/api/quanah/items/mapae/options?level=0")).status).toBe(400);
    expect((await api().get("/api/quanah/items/nope/options")).status).toBe(404);
  });
});
