import { HEXA_DEFAULTS, QUANAH_PROGRESS_DEFAULTS, QUANAH_SETTINGS_DEFAULTS, type QuanahCharacterInput } from "@miku/shared";
import { describe, expect, it } from "vitest";
import { levelCost } from "../src/calc/hexa";
import { allQuanahItems, isDoublePrime, countLines } from "../src/calc/quanah";
import { db } from "../src/db";
import { hexaJob } from "../src/gameFigures/hexa";
import { PITCHED_ITEMS } from "../src/gameFigures/pitched";
import { potentialOptions } from "../src/gameFigures/potential";
import { BOX_ITEMS, QUANAH_BOSS_FIGURES } from "../src/gameFigures/quanah";
import { SOLE_OWNER } from "../src/owner";
import { presetOf, rollChances, sfColumn, starRun } from "../src/services/quanahProgress";
import type { QuanahProgressBoard } from "../src/services/quanahProgress";
import { api, ok } from "./api";
import { useDbTestSetup } from "./helpers";

// Quanah's Settings, HEXA tab and Progress page (v6.1.0).

useDbTestSetup();

const NL: QuanahCharacterInput = { name: "QuanahLeek", job: "Night Lord", level: 276, build: "EU", arcane: false, dawn: false, wseBoss: false };
const make = (input: QuanahCharacterInput = NL) => ok(api().put("/api/quanah/character").send(input));
const progress = async (): Promise<QuanahProgressBoard> => (await ok(api().get("/api/quanah/progress"))).body;

describe("GET / PUT /api/quanah/settings", () => {
  it("the starting figures until saved; then what's saved, kept when the character is deleted", async () => {
    expect((await ok(api().get("/api/quanah/settings"))).body).toEqual(QUANAH_SETTINGS_DEFAULTS);
    const mine = structuredClone(QUANAH_SETTINGS_DEFAULTS);
    mine.rates.advanced.exp = 2e12;
    mine.bosses.hardLucid.seconds = 160;
    mine.sf["160"][0] = 25;
    mine.safeguardEasyEternals = true;
    expect((await api().put("/api/quanah/settings").send(mine)).status).toBe(204);
    expect((await ok(api().get("/api/quanah/settings"))).body).toEqual(mine);
    await make();
    await ok(api().delete("/api/quanah/character"));
    expect((await ok(api().get("/api/quanah/settings"))).body).toEqual(mine);
  });
  it("needs no character (Settings come first), and refuses what isn't a number, a negative, or a missing star", async () => {
    const bad1 = { ...structuredClone(QUANAH_SETTINGS_DEFAULTS), cube: -1 };
    const bad2 = structuredClone(QUANAH_SETTINGS_DEFAULTS) as { sf: Record<string, unknown[]> };
    bad2.sf["140"] = bad2.sf["140"]!.slice(1);
    for (const bad of [bad1, bad2, { ...QUANAH_SETTINGS_DEFAULTS, flame: "10" }]) expect((await api().put("/api/quanah/settings").send(bad)).status).toBe(400);
    expect(await db().quanahSettings.count()).toBe(0);
  });
  it("a saved set missing a newer field takes that field's default", async () => {
    const { mapaeRoll: _, ...old } = structuredClone(QUANAH_SETTINGS_DEFAULTS);
    await db().quanahSettings.create({ data: { ownerId: SOLE_OWNER, data: JSON.stringify({ ...old, cube: 25 }) } });
    expect((await ok(api().get("/api/quanah/settings"))).body).toMatchObject({ cube: 25, mapaeRoll: 2 });
  });
});

describe("Settings: rates (v6.1.1)", () => {
  it("3-2 / 3-3's starting rates: 8,000 Crystals, 10 Gold, 20 Silver, 4 Mapae Fragments an hour (the owner)", async () => {
    expect((await ok(api().get("/api/quanah/settings"))).body.rates.advanced).toEqual({ exp: null, crystals: 8000, gold: 10, silver: 20, grindstones: null, mapae: 4, hexa: 100 });
  });
  it("a rate emptied (not known) stays empty, where its starting figure is a number; one missing takes it", async () => {
    const mine = structuredClone(QUANAH_SETTINGS_DEFAULTS);
    mine.rates.advanced.crystals = null;
    mine.rates.levelSim.hexa = null;
    await ok(api().put("/api/quanah/settings").send(mine));
    expect((await ok(api().get("/api/quanah/settings"))).body).toEqual(mine);
    const { gold: _, ...noGold } = mine.rates.advanced;
    await db().quanahSettings.update({ where: { ownerId: SOLE_OWNER }, data: { data: JSON.stringify({ ...mine, rates: { ...mine.rates, advanced: noGold } }) } });
    expect((await ok(api().get("/api/quanah/settings"))).body.rates.advanced).toMatchObject({ crystals: null, gold: 10 });
  });
});

describe("GET / PUT /api/quanah/hexa", () => {
  it("404 before there's a Quanah character", async () => {
    expect((await api().get("/api/quanah/hexa")).status).toBe(404);
    expect((await api().put("/api/quanah/hexa").send(HEXA_DEFAULTS)).status).toBe(404);
  });
  it("the HEXA page for its class, saved apart from the roster's; its fragments an hour, with no weekly ones", async () => {
    await make();
    const b = (await ok(api().get("/api/quanah/hexa"))).body;
    expect(b.known).toBe(true);
    expect(b.input).toEqual(HEXA_DEFAULTS);
    const mine = { ...structuredClone(HEXA_DEFAULTS), owned: 500, perDay: 900, erdaRequest: true, dungeon: "anglerCompany" as const };
    mine.current.janus = 5;
    expect((await api().put("/api/quanah/hexa").send(mine)).status).toBe(204);
    const after = (await ok(api().get("/api/quanah/hexa"))).body;
    expect(after.input).toMatchObject({ owned: 500, perDay: 900, erdaRequest: false, dungeon: "none" });
    expect(after.input.current.janus).toBe(5);
    expect(after.fragments.perWeek).toBe(0);
    // (the roster's own HEXA isn't touched)
    expect(await db().quanahHexa.count()).toBe(1);
  });
});

describe("GET / PUT /api/quanah/progress", () => {
  it("404 before there's a Quanah character", async () => {
    expect((await api().get("/api/quanah/progress")).status).toBe(404);
    expect((await api().put("/api/quanah/progress").send(QUANAH_PROGRESS_DEFAULTS)).status).toBe(404);
  });
  it("four sections; with the starting Settings 18/18's 14 h are known, and what needs an EXP rate isn't (—)", async () => {
    await make();
    const b = await progress();
    expect(b.progress).toEqual(QUANAH_PROGRESS_DEFAULTS);
    expect(b.sections.map((s) => [s.key, s.title])).toEqual([
      ["s1", "18/18"],
      ["s2", "Lv. 281"],
      ["s3", "3-2 / 3-3 farming"],
      ["s4", "Post-endgame"],
    ]);
    expect(b.sections[0]).toMatchObject({ left: 14, total: 14 });
    expect(b.sections[1]!.left).toBeNull();
    expect(b.overall).toEqual({ total: null, left: null, p90: null });
  });
  it("what's typed is saved and counted: 18/18's hours, the tickets on hand, the orbs, the Dimensional Skills", async () => {
    await make();
    const mine = { ...structuredClone(QUANAH_PROGRESS_DEFAULTS), gold: 12, silver: 40, orbs: 3, skillHours: 20 };
    mine.dims[3] = { name: "Boss DMG%", level: 4 };
    expect((await api().put("/api/quanah/progress").send(mine)).status).toBe(204);
    const b = await progress();
    expect(b.progress).toEqual(mine);
    expect(b.sections[0]).toMatchObject({ left: 20, total: 20 });
    const s2 = b.sections[1]!;
    expect(s2.blocks.flatMap((x) => x.rows).find((r) => r.name === "Orbs")).toMatchObject({ have: "3 / 6", typed: "orbs" });
    const gold = b.sections[2]!.blocks.flatMap((x) => x.rows).find((r) => r.name === "Gold tickets")!;
    expect(gold.have.startsWith("12 / ")).toBe(true);
  });
  it("refuses 7 orbs, a level over 10, or four Dimensional Skills", async () => {
    await make();
    const d = QUANAH_PROGRESS_DEFAULTS;
    for (const bad of [{ ...d, orbs: 7 }, { ...d, dims: d.dims.map((x) => ({ ...x, level: 11 })) }, { ...d, dims: d.dims.slice(1) }]) expect((await api().put("/api/quanah/progress").send(bad)).status).toBe(400);
  });
  it("with every rate typed: the sections' total and hours left, the overall the sections added, at most the start", async () => {
    await make();
    const s = structuredClone(QUANAH_SETTINGS_DEFAULTS);
    s.rates.levelSim.exp = 1e12;
    s.rates.levelSim.crystals = 3000;
    s.rates.advanced.exp = 5e11;
    s.rates.advanced.grindstones = 4;
    for (const k of ["140", "160", "200", "250", "mapae"] as const) s.sf[k] = s.sf[k].map(() => 50);
    for (const b of Object.values(s.bosses)) b.seconds = 120;
    await ok(api().put("/api/quanah/settings").send(s));
    const b = await progress();
    for (const sec of b.sections) {
      expect(sec.left).not.toBeNull();
      expect(Number(sec.left)).toBeLessThanOrEqual(Number(sec.total) + 1e-6);
    }
    expect(b.overall.left).toBeCloseTo(b.sections.reduce((a, x) => a + Number(x.left), 0), 6);
    expect(b.overall.total).toBeCloseTo(b.sections.reduce((a, x) => a + Number(x.total), 0), 6);
    expect(b.overall.p90!).toBeGreaterThan(0);
  });
  it("deleting the character deletes its HEXA and Progress, not the Settings", async () => {
    await make();
    await ok(api().put("/api/quanah/hexa").send(HEXA_DEFAULTS));
    await ok(api().put("/api/quanah/progress").send(QUANAH_PROGRESS_DEFAULTS));
    await ok(api().put("/api/quanah/settings").send(QUANAH_SETTINGS_DEFAULTS));
    await ok(api().delete("/api/quanah/character"));
    expect([await db().quanahHexa.count(), await db().quanahProgress.count(), await db().quanahSettings.count()]).toEqual([0, 0, 1]);
  });
});

describe("the plan's Star Force", () => {
  it("each item's cost column: its own level, else the nearest typed level below (the lowest for under 140)", () => {
    expect([sfColumn(100), sfColumn(140), sfColumn(150), sfColumn(160), sfColumn(199), sfColumn(200), sfColumn(249), sfColumn(250), sfColumn(300)]).toEqual(["140", "140", "140", "160", "160", "200", "200", "250", "250"]);
  });
  it("how each kind is starred: Pitched and the hard Eternals Safeguarded 4-4-4-4; the easy Eternals when ticked; the rest the cheapest", () => {
    const s = structuredClone(QUANAH_SETTINGS_DEFAULTS);
    expect(["pitched-berserked", "eternal-gloves", "eternal-cape", "eternal-shoes", "eternal-hat", "libae-hat", "mapae", "arcane-weapon", "dawn-ring"].map((k) => presetOf(k, s))).toEqual(["4444", "4444", "4444", "4444", null, null, null, null, null]);
    s.safeguardEasyEternals = true;
    expect(["eternal-hat", "eternal-top", "eternal-bottom", "eternal-shoulder"].map((k) => presetOf(k, s))).toEqual(["4444", "4444", "4444", "4444"]);
  });
  it("a run: nothing when already there; unknown when a star it can tap has no cost (from 12★, where a boom drops to)", () => {
    const costs = Array(22).fill(50);
    expect(starRun(160, 22, 22, costs, null, 1)!.avg).toBe(0);
    const no15 = costs.map((c, i) => (i === 15 ? null : c));
    expect(starRun(160, 20, 22, no15, null, 1)).toBeNull();
    const noLow = costs.map((c, i) => (i < 12 ? null : c));
    expect(starRun(160, 17, 18, noLow, null, 1)).not.toBeNull();
    expect(starRun(160, 11, 18, noLow, null, 1)).toBeNull();
  });
  it("one tap at 95% from 0★ (99.75% with star catching, as the Star Force page counts it), 10 Crystals: 10 ÷ 0.9975 on average", () => {
    const costs = Array(22).fill(10);
    expect(starRun(160, 0, 1, costs, null, 1)!.avg).toBeCloseTo(10 / 0.9975, 9);
  });
});

describe("HEXA on the Progress page (v6.1.1)", () => {
  const job = hexaJob("Night Lord")!;
  const cost = (k: string, from: number, to: number) => levelCost(job.nodes.find((n) => n.key === k)!.costs, from, to).frags;
  const at = async (change: (h: typeof HEXA_DEFAULTS) => void) => {
    const h = structuredClone(HEXA_DEFAULTS);
    for (const k of Object.keys(h.current) as (keyof typeof h.current)[]) h.current[k] = h.desired[k] = k === "janus" || k === "hecate" ? 0 : 30;
    h.stats = h.stats.map((s) => ({ ...s, unlocked: true, lines: s.lines.map((l, i) => ({ ...l, level: i === 0 ? 10 : 5 })) })) as typeof h.stats; // rank 20: nothing left
    change(h);
    await ok(api().put("/api/quanah/hexa").send(h));
    const b = await progress();
    const row = (name: string) => b.sections.flatMap((s) => s.blocks.flatMap((x) => x.rows)).find((r) => r.name === name)!;
    return { janus: row("Sol Janus"), hecate: row("Sol Hecate"), rest: row("HEXA to the wanted levels"), s4: b.sections[3]!, b };
  };
  it("Janus and Hecate by level to 20, whatever's wanted or owned: their hours the levels left at levelling Battlesim's 500 and 3-2 / 3-3's 100 an hour", async () => {
    await make();
    const p = await at((h) => ((h.current.janus = 12), (h.desired.janus = 12), (h.current.hecate = 5), (h.desired.hecate = 5), (h.owned = 3000)));
    expect(p.janus).toMatchObject({ have: "12 / 20", from: "hexa" });
    expect(p.janus.hours).toBeCloseTo(cost("janus", 12, 20) / 500, 9);
    expect(p.hecate.have).toBe("5 / 20");
    expect(p.hecate.hours).toBeCloseTo(cost("hecate", 5, 20) / 100, 9);
  });
  it("the rest: Hecate past 20 and the others, Janus's only with Count Sol Janus; fragments owned off it, not off its start", async () => {
    await make();
    const both = (h: typeof HEXA_DEFAULTS) => ((h.desired.janus = 30), (h.desired.hecate = 30));
    const hecate = cost("hecate", 20, 30);
    expect((await at(both)).rest.hours).toBeCloseTo(hecate / 900, 9);
    expect((await at((h) => (both(h), (h.janus = true)))).rest.hours).toBeCloseTo((hecate + cost("janus", 20, 30)) / 900, 9);
    expect((await at((h) => (both(h), (h.owned = 1000)))).rest.hours).toBeCloseTo((hecate - 1000) / 900, 9);
    expect((await at((h) => (both(h), (h.owned = 1e6)))).rest.hours).toBe(0);
    // Hecate only wanted at 10: nothing past section 3's part of it
    expect((await at((h) => (h.desired.hecate = 10))).rest.hours).toBe(0);
    // past 20 already: only the levels left
    expect((await at((h) => ((h.current.hecate = 25), (h.desired.hecate = 30)))).rest.hours).toBeCloseTo(cost("hecate", 25, 30) / 900, 9);
  });
  it("the start counts every level from nothing, so owning fragments never makes the whole smaller than what's left", async () => {
    await make();
    const s = structuredClone(QUANAH_SETTINGS_DEFAULTS);
    s.rates.advanced.exp = 1e15; // (the levels take no time)
    s.bosses.normalStar.seconds = 1;
    await ok(api().put("/api/quanah/settings").send(s));
    const none = await at((h) => (h.desired.hecate = 30));
    const owned = await at((h) => ((h.desired.hecate = 30), (h.owned = 5000)));
    expect(none.s4.total).not.toBeNull();
    expect(owned.s4.total).toBe(none.s4.total);
    expect(Number(owned.s4.left)).toBeLessThan(Number(none.s4.left));
  });
});

describe("a section's whole is never less than what's left (v6.1.1, the review)", () => {
  it("the Mapae's 3 lines at Unique: its rank-up is left for post-endgame, where the start counts it in section 3", async () => {
    await make({ ...NL, level: 285 });
    const s = structuredClone(QUANAH_SETTINGS_DEFAULTS);
    for (const k of ["140", "160", "200", "250", "mapae"] as const) s.sf[k] = s.sf[k].map(() => 1);
    for (const b of Object.values(s.bosses)) b.seconds = 1;
    Object.assign(s.rates.advanced, { exp: 1e15, grindstones: 10 });
    Object.assign(s.rates.levelSim, { exp: 1e15, crystals: 1e6 });
    await ok(api().put("/api/quanah/settings").send(s));
    await ok(api().put("/api/quanah/items/mapae").send({ have: true, stars: 22, flames: {}, potential: { rank: "unique", lines: ["LUK +9%", "LUK +9%", "LUK +9%"] } }));
    const b = await progress();
    for (const sec of b.sections) expect([sec.key, Number(sec.left) <= Number(sec.total)]).toEqual([sec.key, true]);
    expect(b.overall.total).toBeCloseTo(b.sections.reduce((a, x) => a + Number(x.total), 0), 6);
  });
});

describe("never, as sent (v6.1.1)", () => {
  it('a rate of 0 that\'s needed: "never" on its line, its section and the whole; an empty one null', async () => {
    await make();
    const s = structuredClone(QUANAH_SETTINGS_DEFAULTS);
    s.rates.levelSim.exp = 0;
    await ok(api().put("/api/quanah/settings").send(s));
    const b = await progress();
    expect(b.sections[1]).toMatchObject({ left: "never", total: "never", p90: "never" });
    expect(b.sections[1]!.blocks[0]).toMatchObject({ hours: "never", p90: "never" });
    expect(b.sections[1]!.blocks[0]!.rows[0]).toMatchObject({ name: "Level", hours: "never" });
    expect(b.overall).toEqual({ left: "never", total: "never", p90: "never" });
    expect(b.sections[3]!.left).toBeNull(); // Advanced Fields' EXP: not typed
  });
});

describe("a roll's chances (v6.1.1)", () => {
  it("the Mapae's double prime: every one of a roll's outcomes counted one by one, about 1 in 3,193 (3L: more often, all stats counting)", () => {
    const def = allQuanahItems("Night Lord").find((d) => d.key === "mapae")!;
    const leg = potentialOptions(def.potential!, def.level).legendary!;
    const top = { legendary: new Set(leg[0]!.map((o) => o.line)), top: new Set(leg.flat().map((o) => o.line)) };
    // (the lines that can't count in either are one outcome each: the three lines' own chances multiplied)
    const each = leg.map((l) => l.filter((o) => countLines(def.rule, [o.line], "Night Lord", top, false).lines > 0));
    let double = 0;
    let three = 0;
    for (const a of each[0]!) for (const b of each[1]!) for (const c of each[2]!) {
      const p = (a.chance * b.chance * c.chance) / 1e6;
      three += p;
      if (isDoublePrime(def.rule, [a.line, b.line, c.line], "Night Lord", top, false)) double += p;
    }
    const r = rollChances(def, "Night Lord", false)!;
    expect(r.double).toBeCloseTo(double, 12);
    expect(r.lines3).toBeCloseTo(three, 12);
    expect(Math.round(1 / r.double)).toBe(3193);
  });
});

describe("the planner's bosses (v6.1.1)", () => {
  it("GET /api/quanah/bosses: each one's name, ticket and drop", async () => {
    const list = (await ok(api().get("/api/quanah/bosses"))).body as { key: string }[];
    expect(list).toHaveLength(12);
    expect(list[0]).toEqual({ key: "normalStar", name: "Normal Malefic Star", ticket: "Gold", drop: "a Pitched box" });
    expect(list.find((b) => b.key === "hardVerus")).toEqual({ key: "hardVerus", name: "Hard Verus Hilla", ticket: "Silver", drop: "Source of Suffering" });
  });
  it("the box's 7 items in the Pitched page's order without Total Control; with the Gold bosses' three, all 10", () => {
    const gold = ["total_control", "mitras_rage", "genesis_badge"];
    expect(BOX_ITEMS.map(([k]) => k)).toEqual(PITCHED_ITEMS.filter((i) => !gold.includes(i.id)).map((i) => `pitched-${i.id}`));
    expect(Object.values(QUANAH_BOSS_FIGURES).flatMap((b) => b.pitched ?? []).sort()).toEqual(PITCHED_ITEMS.map((i) => i.id).sort());
  });
});
