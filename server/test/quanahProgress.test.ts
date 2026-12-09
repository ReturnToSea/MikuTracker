import { HEXA_DEFAULTS, QUANAH_PROGRESS_DEFAULTS, QUANAH_SETTINGS_DEFAULTS, type QuanahCharacterInput } from "@miku/shared";
import { describe, expect, it } from "vitest";
import { db } from "../src/db";
import { SOLE_OWNER } from "../src/owner";
import { presetOf, sfColumn, starRun } from "../src/services/quanahProgress";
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
      expect(sec.left!).toBeLessThanOrEqual(sec.total! + 1e-6);
    }
    expect(b.overall.left).toBeCloseTo(b.sections.reduce((a, x) => a + x.left!, 0), 6);
    expect(b.overall.total).toBeCloseTo(b.sections.reduce((a, x) => a + x.total!, 0), 6);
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
