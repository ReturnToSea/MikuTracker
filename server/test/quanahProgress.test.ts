import { HEXA_DEFAULTS, QUANAH_PROGRESS_DEFAULTS, QUANAH_SETTINGS_DEFAULTS, type QuanahCharacterInput, quanahModes, quanahTapCosts } from "@miku/shared";
import { describe, expect, it } from "vitest";
import { flameDistribution, flameWeights } from "../src/calc/flames";
import { flameGrid } from "../src/calc/gearDetails";
import { levelCost } from "../src/calc/hexa";
import { allQuanahItems, isDoublePrime, countLines } from "../src/calc/quanah";
import { choices } from "../src/calc/starForce";
import { db } from "../src/db";
import { branchesOf } from "../src/gameFigures/gear";
import { hexaJob } from "../src/gameFigures/hexa";
import { jobStats } from "../src/gameFigures/jobStats";
import { PITCHED_ITEMS } from "../src/gameFigures/pitched";
import { potentialOptions } from "../src/gameFigures/potential";
import { BOX_ITEMS, QUANAH_BOSS_FIGURES } from "../src/gameFigures/quanah";
import { SOLE_OWNER } from "../src/owner";
import { rollChances, settingsToday, sfColumn, starRun } from "../src/services/quanahProgress";
import type { QuanahProgressBoard } from "../src/services/quanahProgress";
import { api, ok } from "./api";
import { useDbTestSetup } from "./helpers";

// Quanah's Settings, HEXA tab and Progress page (v6.1.0).

useDbTestSetup();

const NL: QuanahCharacterInput = { name: "QuanahLeek", job: "Night Lord", level: 276, arcane: false, dawn: false };
const make = (input: QuanahCharacterInput = NL) => ok(api().put("/api/quanah/character").send(input));
const progress = async (): Promise<QuanahProgressBoard> => (await ok(api().get("/api/quanah/progress"))).body;

describe("GET / PUT /api/quanah/settings", () => {
  it("the starting figures until saved; then what's saved, kept when the character is deleted", async () => {
    expect((await ok(api().get("/api/quanah/settings"))).body).toEqual(QUANAH_SETTINGS_DEFAULTS);
    const mine = structuredClone(QUANAH_SETTINGS_DEFAULTS);
    mine.rates.a33.exp = 2e12;
    mine.bosses.hardLucid.seconds = 160;
    mine.sf["160"][0] = [25];
    mine.sf["160"][17]![3] = 400;
    mine.secs.tap = 1.5;
    mine.flameGoals.libae = 60;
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
    const bad3 = structuredClone(QUANAH_SETTINGS_DEFAULTS);
    bad3.sf["140"][15] = [5]; // one way to tap where there are four
    for (const bad of [bad1, bad2, bad3, { ...QUANAH_SETTINGS_DEFAULTS, flame: "10" }]) expect((await api().put("/api/quanah/settings").send(bad)).status).toBe(400);
    expect(await db().quanahSettings.count()).toBe(0);
  });
  it("a saved set missing a newer field takes that field's default", async () => {
    const { mapaeRoll: _, ...old } = structuredClone(QUANAH_SETTINGS_DEFAULTS);
    await db().quanahSettings.create({ data: { ownerId: SOLE_OWNER, data: JSON.stringify({ ...old, cube: 25 }) } });
    expect((await ok(api().get("/api/quanah/settings"))).body).toMatchObject({ cube: 25, mapaeRoll: 2 });
  });
});

describe("Settings: rates (v6.1.1)", () => {
  it("3-3's starting rates: 8,000 Crystals, 10 Gold, 20 Silver, 4 Mapae Fragments an hour (the owner); 3-2's 20% less, rounded down; EXP 2T and 4T", async () => {
    expect((await ok(api().get("/api/quanah/settings"))).body.rates.a33).toEqual({ exp: 2e12, crystals: 8000, gold: 10, silver: 20, grindstones: 0.3, mapae: 4, hexa: 100 });
    expect(QUANAH_SETTINGS_DEFAULTS.rates.a32).toEqual({ exp: 4e12, crystals: 6400, gold: 8, silver: 16, grindstones: 0.1, mapae: 3, hexa: 80 });
  });
  it("a rate emptied (not known) stays empty, where its starting figure is a number; one missing takes it", async () => {
    const mine = structuredClone(QUANAH_SETTINGS_DEFAULTS);
    mine.rates.a33.crystals = null;
    mine.rates.levelSim.hexa = null;
    await ok(api().put("/api/quanah/settings").send(mine));
    expect((await ok(api().get("/api/quanah/settings"))).body).toEqual(mine);
    const { gold: _, ...noGold } = mine.rates.a33;
    await db().quanahSettings.update({ where: { ownerId: SOLE_OWNER }, data: { data: JSON.stringify({ ...mine, rates: { ...mine.rates, a33: noGold } }) } });
    expect((await ok(api().get("/api/quanah/settings"))).body.rates.a33).toMatchObject({ crystals: null, gold: 10 });
  });
});

describe("GET / PUT /api/quanah/hexa", () => {
  it("404 before there's a Quanah character", async () => {
    expect((await api().get("/api/quanah/hexa")).status).toBe(404);
    expect((await api().put("/api/quanah/hexa").send(HEXA_DEFAULTS)).status).toBe(404);
  });
  it("the HEXA page for its class, saved apart from the roster's; with no weekly fragments", async () => {
    await make();
    const b = (await ok(api().get("/api/quanah/hexa"))).body;
    expect(b.known).toBe(true);
    // (one fragment a day: each "how long" is a number of fragments, v6.2.0)
    expect(b.input).toEqual({ ...HEXA_DEFAULTS, perDay: 1 });
    const mine = { ...structuredClone(HEXA_DEFAULTS), owned: 500, perDay: 900, erdaRequest: true, dungeon: "anglerCompany" as const };
    mine.current.janus = 5;
    expect((await api().put("/api/quanah/hexa").send(mine)).status).toBe(204);
    const after = (await ok(api().get("/api/quanah/hexa"))).body;
    expect(after.input).toMatchObject({ owned: 500, perDay: 1, erdaRequest: false, dungeon: "none" });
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
  it("four sections; with the starting Settings everything's worked out (the owner's figures); an EXP rate emptied, what needs it isn't (—)", async () => {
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
    expect(b.sections[1]!.left).toBeGreaterThan(5 * 2); // 5 levels of 2 h, then the upgrading
    for (const s of b.sections) expect(typeof s.left).toBe("number");
    const s = structuredClone(QUANAH_SETTINGS_DEFAULTS);
    s.rates.a33.exp = null;
    await ok(api().put("/api/quanah/settings").send(s));
    const no = await progress();
    expect(no.sections.map((x) => x.left === null)).toEqual([false, false, true, false]);
    expect(no.overall).toEqual({ total: null, left: null, p90: null });
  });
  it("what's typed is saved and counted: 18/18's hours, the tickets on hand, the orbs, the Dimensional Skills", async () => {
    await make();
    const goldOnHand = (x: QuanahProgressBoard) => Number(x.sections[2]!.blocks.flatMap((y) => y.rows).find((y) => y.name === "Gold tickets")!.have.split(" / ")[0]!.replace(/,/g, ""));
    await ok(api().put("/api/quanah/progress").send({ ...QUANAH_PROGRESS_DEFAULTS, skillHours: 20, field: "a32" }));
    const before = goldOnHand(await progress());
    const mine = { ...structuredClone(QUANAH_PROGRESS_DEFAULTS), gold: 12, silver: 40, orbs: 3, skillHours: 20, hoursADay: 3.5, field: "a32" as const };
    mine.dims[3] = { name: "Boss DMG%", level: 4 };
    expect((await api().put("/api/quanah/progress").send(mine)).status).toBe(204);
    const b = await progress();
    expect(b.progress).toEqual(mine);
    expect(b.sections[0]).toMatchObject({ left: 20, total: 20 });
    const s2 = b.sections[1]!;
    expect(s2.blocks.flatMap((x) => x.rows).find((r) => r.name === "Orbs")).toMatchObject({ have: "/ 6", typed: "orbs" });
    expect(goldOnHand(b)).toBe(before + 12); // (with what 18/18 and levelling give)
  });
  it("refuses 7 orbs, a level over 10, or four Dimensional Skills", async () => {
    await make();
    const d = QUANAH_PROGRESS_DEFAULTS;
    for (const bad of [{ ...d, orbs: 7 }, { ...d, dims: d.dims.map((x) => ({ ...x, level: 11 })) }, { ...d, dims: d.dims.slice(1) }]) expect((await api().put("/api/quanah/progress").send(bad)).status).toBe(400);
  });
  it("with every rate typed: the sections' total and hours left, the overall the sections added, at most the start", async () => {
    await make();
    const s = structuredClone(QUANAH_SETTINGS_DEFAULTS);
    s.rates.levelSim.crystals = 3000;
    s.rates.a33.exp = 5e11;
    s.rates.a33.grindstones = 4;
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
    expect([100, 140, 150, 160, 199, 200, 249, 250, 300].map((l) => sfColumn("libae-hat", l))).toEqual(["140", "140", "140", "160", "160", "200", "200", "250", "250"]);
    expect(sfColumn("mapae", 250)).toBe("mapae");
  });
  const flat = (n: number) => Array.from({ length: 22 }, (_, star) => quanahModes(star).map(() => n as number | null));
  const PLAIN = Array<number>(7).fill(0);
  const SAFEST = Array<number>(7).fill(3);
  it("a run: nothing when already there; unknown when a way it taps has no cost (from 12★, where a boom drops to)", () => {
    expect(starRun(160, 22, 22, flat(50), PLAIN, 1).avg).toEqual({ cost: 0, taps: 0, booms: 0 });
    const no15 = flat(50);
    no15[15] = [null, 50, 50, 50];
    // (its taps and booms don't depend on the cost: known all the same, the review)
    const all = starRun(160, 20, 22, flat(50), PLAIN, 1);
    const unknown = starRun(160, 20, 22, no15, PLAIN, 1);
    expect(unknown.avg).toEqual({ ...all.avg, cost: null });
    expect(all.avg.booms).toBeGreaterThan(1);
    expect(unknown.sample(() => 0.5)).toMatchObject({ cost: null, taps: all.sample(() => 0.5).taps });
    expect(starRun(160, 20, 22, no15, SAFEST, 1).avg.cost).not.toBeNull(); // (Safeguard's cost is typed)
    const noLow = flat(50).map((c, i) => (i < 12 ? [null] : c));
    expect(starRun(160, 17, 18, noLow, PLAIN, 1).avg.cost).not.toBeNull();
    expect(starRun(160, 11, 18, noLow, PLAIN, 1).avg.cost).toBeNull();
  });
  it("one tap at 95% from 0★ (99.75% with star catching, as the Star Force page counts it), 10 Crystals: 1 ÷ 0.9975 taps on average", () => {
    const { cost, taps } = starRun(160, 0, 1, flat(10), PLAIN, 1).avg;
    expect(cost).toBeCloseTo(10 / 0.9975, 9);
    expect(taps).toBeCloseTo(1 / 0.9975, 9);
  });
  it("the item's own pick at each star: the safest never booms; one star without Safeguard does", () => {
    expect(starRun(200, 15, 22, flat(10), SAFEST, 1).avg.booms).toBe(0);
    // Safeguard's own cost: 3 times the others' is 3 times the run's
    const dear = flat(10).map((c) => c.map((x, way) => (way === 3 ? 30 : x)));
    expect(starRun(200, 15, 22, dear, SAFEST, 1).avg.cost! / starRun(200, 15, 22, flat(10), SAFEST, 1).avg.cost!).toBeCloseTo(3, 9);
    const r = starRun(200, 15, 22, flat(10), [0, 3, 3, 3, 3, 3, 3], 1)!;
    expect(r.avg.booms).toBeGreaterThan(0);
    // the simulated runs it's drawn from come to about the same
    const draws = Array.from({ length: 400 }, (_, i) => r.sample(() => (i + 0.5) / 400));
    for (const k of ["cost", "taps", "booms"] as const) expect(Math.abs(draws.reduce((a, d) => a + d[k]!, 0) / 400 / r.avg[k]! - 1)).toBeLessThan(0.25);
  });
});

describe("the Gear tab's star table (v6.2.0)", () => {
  const at = async (key: string, stars: number, modes: string) => (await api().get(`/api/quanah/items/${key}/star-force?stars=${stars}&modes=${modes}`)).body;
  it("each way from 15★ with its chances and this item's costs; what the picks take to 22★, not saved", async () => {
    await make();
    const t = await at("pitched-berserked", 0, "3,3,3,3,3,3,3"); // Lv. 160
    expect(t.stars.map((s: { star: number }) => s.star)).toEqual([15, 16, 17, 18, 19, 20, 21]);
    expect(t.stars[0].ways.map((w: { name: string; cost: number }) => [w.name, w.cost])).toEqual([["Mode 1", 37], ["Mode 2", 56], ["Mode 3", 93], ["Safeguard", 111]]);
    expect(t.stars[0].ways[3].boom).toBe(0);
    expect(t.run.booms).toBe(0);
    const plain = await at("pitched-berserked", 0, "0,0,0,0,0,0,0");
    expect(plain.run.booms).toBeCloseTo(7.4, 1); // (worked out with the owner)
    expect((await at("pitched-berserked", 22, "0,0,0,0,0,0,0")).run).toEqual({ cost: 0, taps: 0, booms: 0 });
    expect((await at("mapae", 21, "0,0,0,0,0,0,0")).stars[6].ways[0].cost).toBe(9); // its own column
  });
  it("a cost not typed: its cost isn't known, its booms are; an item without stars or unknown: 404; not seven ways: 400", async () => {
    await make();
    const s = structuredClone(QUANAH_SETTINGS_DEFAULTS);
    s.sf["160"][20]![0] = null;
    await ok(api().put("/api/quanah/settings").send(s));
    expect((await at("pitched-berserked", 0, "0,0,0,0,0,0,0")).run).toMatchObject({ cost: null, booms: expect.closeTo(7.4, 1) });
    const status = async (path: string) => (await api().get(`/api/quanah/items/${path}`)).status;
    expect([await status("emblem/star-force?stars=0&modes=0,0,0,0,0,0,0"), await status("nothing/star-force?stars=0&modes=0,0,0,0,0,0,0"), await status("mapae/star-force?stars=0&modes=0,0,0"), await status("mapae/star-force?stars=0&modes=0,0,0,0,0,0,4")]).toEqual([404, 404, 400, 400]);
  });
});

describe("a tap's starting costs (v6.2.0, masonym's formula)", () => {
  it("10 up to 4★, 20 to 9★, 30 to 14★; then level³ × (star + 1)^2.7 ÷ 200,000,000, each mode its multiple; the Mapae a tenth", () => {
    const c = quanahTapCosts(160);
    expect([0, 4, 5, 9, 10, 14].map((s) => c[s])).toEqual([[10], [10], [20], [20], [30], [30]]);
    // 160³ = 4,096,000; 16^2.7 = 2^10.8 = 1,782.89; ÷ 2e8 = 36.51 → 37, then × 1.5, 2.5, 3
    expect(c[15]).toEqual([37, 56, 93, 111]);
    // 22^2.7 = 4,212.6 → 86.27 → 86, then × 2, 3.5, 6.5
    expect(c[21]).toEqual([86, 172, 301, 559]);
    expect([quanahTapCosts(160, true)[0], quanahTapCosts(160, true)[21]]).toEqual([[1], [9, 18, 32, 59]]);
  });
  it("the ways to tap at each star are the Star Force page's, in its order", () => {
    const o = { events: [], mvp: "none" as const };
    for (let star = 15; star < 22; star++) expect(choices(star, 200, o).map((c) => c.pick)).toEqual(quanahModes(star));
  });
});

describe("Settings saved before v6.2.0", () => {
  it("3-2 / 3-3's row is 3-3's, 3-2 a fifth less; a star's one cost has its other ways at their multiples; Normal Star's Mapae Fragments on its row", () => {
    const now = settingsToday({
      rates: { levelSim: { exp: 1e12 }, advanced: { exp: 2e12, crystals: 9000, gold: 11, silver: null, grindstones: 3, mapae: 4, hexa: 100 } },
      bosses: { normalStar: { tickets: 1, runsPerDrop: 90, seconds: 200 } },
      mapaePerStarRun: 4,
      sf: { "160": Array.from({ length: 22 }, (_, s) => (s === 16 ? null : s < 15 ? 12 : 100)) },
    }) as { rates: Record<string, Record<string, number | null>>; bosses: { normalStar: object }; sf: { "160": number[][] } };
    expect(now.rates.a33).toEqual({ exp: 2e12, crystals: 9000, gold: 11, silver: null, grindstones: 3, mapae: 4, hexa: 100 });
    expect(now.rates.a32).toEqual({ exp: null, crystals: 7200, gold: 8, silver: null, grindstones: null, mapae: 3, hexa: 80 });
    expect(now.rates.levelSim).toEqual({ exp: 1e12 });
    expect(now.bosses.normalStar).toEqual({ tickets: 1, runsPerDrop: 90, seconds: 200, mapae: 4 });
    expect(now.sf["160"][3]).toEqual([12]);
    expect(now.sf["160"][15]!.map((x) => Math.round(x / 10))).toEqual([10, 15, 25, 30]);
    expect(now.sf["160"][16]).toEqual(quanahTapCosts(160)[16]); // not typed then: the starting costs
  });
  it("read by the app: what was typed kept, the rest the starting figures; today's own left as they are", async () => {
    const { a32: _, a33, ...rates } = structuredClone(QUANAH_SETTINGS_DEFAULTS.rates);
    const old = { bosses: { normalStar: { tickets: 1, runsPerDrop: 100, seconds: null } }, rates: { ...rates, advanced: { ...a33, crystals: 5000 } }, mapaePerStarRun: 5, safeguardEasyEternals: true, cube: 22, sf: { "140": Array(22).fill(null) } };
    await db().quanahSettings.create({ data: { ownerId: SOLE_OWNER, data: JSON.stringify(old) } });
    const s = (await ok(api().get("/api/quanah/settings"))).body;
    expect([s.rates.a33.crystals, s.rates.a32.crystals, s.bosses.normalStar.mapae, s.cube, s.flame]).toEqual([5000, 4000, 5, 22, 10]);
    expect(s.sf).toEqual(QUANAH_SETTINGS_DEFAULTS.sf);
    const today = structuredClone(QUANAH_SETTINGS_DEFAULTS);
    expect(settingsToday(today)).toEqual(QUANAH_SETTINGS_DEFAULTS);
    for (const odd of [null, "x", [1]]) expect(settingsToday(odd)).toEqual(odd);
  });
});

describe("Progress's 18 / 18 and jewels, typed on the gear until v6.2.0", () => {
  const { skills: _, jewels: __, ...before } = QUANAH_PROGRESS_DEFAULTS;
  const gear = async () => {
    await make();
    await db().quanahCharacter.update({ where: { ownerId: SOLE_OWNER }, data: { build: "EU" } });
    const piece = (skills: (string | null)[], jewels: number) => JSON.stringify({ have: true, stars: 0, flames: {}, potential: null, skills, jewels });
    await db().quanahItem.createMany({ data: [{ ownerId: SOLE_OWNER, item: "libae-hat", data: piece(["Registry", null, null], 3) }, { ownerId: SOLE_OWNER, item: "libae-top", data: piece([null, null, null], 2) }] });
  };
  it("start from what was typed there, nothing saved here yet or saved before; once saved here, that", async () => {
    await gear();
    expect((await progress()).progress).toMatchObject({ skills: 1, jewels: 5 });
    await db().quanahProgress.create({ data: { ownerId: SOLE_OWNER, data: JSON.stringify({ ...before, gold: 3 }) } });
    expect((await progress()).progress).toMatchObject({ skills: 1, jewels: 5, gold: 3 });
    await ok(api().put("/api/quanah/progress").send({ ...QUANAH_PROGRESS_DEFAULTS, skills: 0, jewels: 18 }));
    expect((await progress()).progress).toMatchObject({ skills: 0, jewels: 18 });
  });
});

describe("the flame goals (v6.2.0)", () => {
  it("no character: none; else each goal's score at each item level, the best one a flame in so many reaches", async () => {
    expect((await ok(api().get("/api/quanah/flame-goals"))).body).toEqual([]);
    await make();
    const goals = (await ok(api().get("/api/quanah/flame-goals"))).body as { goal: string; scores: { level: number; score: number }[] }[];
    expect(goals.map((g) => [g.goal, g.scores.map((s) => s.level)])).toEqual([["libae", [160]], ["libaeWeapon", [160]], ["stage3", [140, 160, 200]], ["stage4", [160, 200, 250]], ["arcaneWeapon", [200]], ["arcaneArmor", [200]]]);
    // Libae's hat, counted from every flame it can roll: 1 in 50 or better reaches the score, and no higher one does
    const hat = allQuanahItems("Night Lord").find((d) => d.key === "libae-hat")!;
    const dist = flameDistribution(flameGrid(hat.di), flameWeights(jobStats("Night Lord", branchesOf("Night Lord"))!, { ...(await import("@miku/shared")).STAT_VALUE_DEFAULTS }, false), true);
    const total = dist.reduce((a, [, p]) => a + p, 0);
    const atLeast = (s: number) => dist.filter(([x]) => x >= s).reduce((a, [, p]) => a + p, 0) / total;
    const score = Math.round(goals[0]!.scores[0]!.score * 100);
    const next = Math.min(...dist.map(([x]) => x).filter((x) => x > score));
    expect(atLeast(score)).toBeGreaterThanOrEqual(1 / 50);
    expect(atLeast(next)).toBeLessThan(1 / 50);
  });
  it("Libae's weapon without its attack typed: said, its score too low; typed, a higher one (an Erel Light's 540 to 790)", async () => {
    await make();
    const weapon = async () => ((await ok(api().get("/api/quanah/flame-goals"))).body as { goal: string; noAtt: boolean; scores: { score: number }[] }[]).map((g) => [g.noAtt, g.scores[0]!.score] as const);
    const goal = async () => (await progress()).sections[1]!.blocks.find((b) => b.activity === "Upgrading")!.rows.find((r) => r.name === "Flames")!.items!.find((i) => i.name.includes("Weapon"))!.goal;
    const before = await weapon();
    expect(before.map(([no]) => no)).toEqual([false, true, false, false, false, false]);
    expect(await goal()).toMatch(/, its ATT not typed$/);
    await ok(api().put("/api/quanah/items/libae-weapon").send({ have: true, stars: 0, flames: {}, potential: null, att: 276 }));
    const after = await weapon();
    expect(after[1]![0]).toBe(false);
    expect(after[1]![1]).toBeGreaterThan(before[1]![1] * 1.3);
    expect(await goal()).toMatch(/^0 \/ \d+$/);
  });
  it("more flames, a higher score, and on Progress the goal's text has it", async () => {
    await make();
    const score = async () => ((await ok(api().get("/api/quanah/flame-goals"))).body as { scores: { score: number }[] }[])[0]!.scores[0]!.score;
    const at50 = await score();
    await ok(api().put("/api/quanah/settings").send({ ...QUANAH_SETTINGS_DEFAULTS, flameGoals: { ...QUANAH_SETTINGS_DEFAULTS.flameGoals, libae: 500 } }));
    const at500 = await score();
    expect(at500).toBeGreaterThan(at50);
    const flames = (await progress()).sections[1]!.blocks.find((b) => b.activity === "Upgrading")!.rows.find((r) => r.name === "Flames")!;
    expect(flames.items!.map((i) => i.goal)).toContain(`0 / ${Math.round(at500)}`);
  });
});

describe("what each item still takes (v6.2.0, the Gear tab)", () => {
  it("by item: Crystals and the time upgrading; nothing for one that's done", async () => {
    await make();
    const { items } = await progress();
    expect(items["libae-hat"]!.cost!).toBeGreaterThan(0);
    expect(items["libae-hat"]!.hours).toBeGreaterThan(0);
    expect(items["ring-restraint"]).toBeUndefined();
    await ok(api().put("/api/quanah/items/emblem").send({ have: true, stars: 0, flames: {}, potential: { rank: "legendary", lines: ["ATT +12%", "ATT +9%", null] } }));
    expect((await progress()).items.emblem).toBeUndefined();
  });
  it("where it stands now counts: its flame score, its spares (a spare of a Pitched item not worn is that item got)", async () => {
    await make();
    const row = async (section: number, name: string) => (await progress()).sections[section]!.blocks.flatMap((b) => b.rows).find((r) => r.name === name)!;
    expect((await row(2, "Normal Malefic Star")).have).toContain("0 / 7 Pitched");
    const bare = { have: false, stars: 0, flames: {}, potential: null };
    await ok(api().put("/api/quanah/items/pitched-berserked").send({ ...bare, copies: 1 }));
    expect((await row(2, "Normal Malefic Star")).have).toContain("1 / 7 Pitched");
    await ok(api().put("/api/quanah/items/libae-hat").send({ ...bare, have: true, flames: { LUK: 3 } }));
    const score = (await ok(api().get("/api/quanah"))).body.sections[0].groups[0].items[0].flameScore as number;
    expect(score).toBeGreaterThan(0);
    expect((await row(1, "Flames")).items!.map((i) => i.goal.split(" / ")[0])).toContain(String(Math.round(score)));
  });
  it("the field picked, 3-2 or 3-3, is the one farmed, from the start too", async () => {
    await make();
    const s = structuredClone(QUANAH_SETTINGS_DEFAULTS);
    for (const b of Object.values(s.bosses)) b.seconds = 1;
    for (const f of ["a32", "a33"] as const) Object.assign(s.rates[f], { exp: 1e15, grindstones: 1e6 });
    await ok(api().put("/api/quanah/settings").send(s));
    const of3 = async (field: "a32" | "a33") => {
      await ok(api().put("/api/quanah/progress").send({ ...QUANAH_PROGRESS_DEFAULTS, field }));
      const { left, total } = (await progress()).sections[2]!;
      return { left: Number(left), total: Number(total) };
    };
    const [solo, party] = [await of3("a32"), await of3("a33")];
    expect(solo.left).toBeGreaterThan(party.left * 1.1);
    expect(solo.total).toBeGreaterThan(party.total * 1.1);
  });
});

describe("HEXA on the Progress page (v6.1.1)", () => {
  const job = hexaJob("Night Lord")!;
  const cost = (k: string, from: number, to: number) => levelCost(job.nodes.find((n) => n.key === k)!.costs, from, to).frags;
  // (everything else is farmed in no time, so no fragments come with it: what carries over is quanahPlan.test.ts's)
  const alone = () => {
    const s = structuredClone(QUANAH_SETTINGS_DEFAULTS);
    const quick = { exp: null, crystals: 1e15, gold: 1e15, silver: 1e15, grindstones: 1e15, mapae: 1e15 };
    for (const b of Object.values(s.bosses)) b.seconds = 1;
    s.levelHours = 0;
    s.rates.proving.hexa = 0;
    Object.assign(s.rates.levelSim, quick);
    Object.assign(s.rates.a33, quick);
    return s;
  };
  const at = async (change: (h: typeof HEXA_DEFAULTS) => void) => {
    await ok(api().put("/api/quanah/settings").send(alone()));
    const h = structuredClone(HEXA_DEFAULTS);
    for (const k of Object.keys(h.current) as (keyof typeof h.current)[]) h.current[k] = h.desired[k] = k === "janus" || k === "hecate" ? 0 : 30;
    h.stats = h.stats.map((s) => ({ ...s, unlocked: true, lines: s.lines.map((l, i) => ({ ...l, level: i === 0 ? 10 : 5 })) })) as typeof h.stats; // rank 20: nothing left
    change(h);
    await ok(api().put("/api/quanah/hexa").send(h));
    const b = await progress();
    const row = (name: string) => b.sections.flatMap((s) => s.blocks.flatMap((x) => x.rows)).find((r) => r.name === name)!;
    return { janus: row("Sol Janus"), hecate: row("Sol Hecate"), rest: row("HEXA to the wanted levels"), s4: b.sections[3]!, b };
  };
  it("Janus and Hecate by level to 20, whatever's wanted: their hours the levels left at levelling Battlesim's 500 and 3-2 / 3-3's 100 an hour", async () => {
    await make();
    const p = await at((h) => ((h.current.janus = 12), (h.desired.janus = 12), (h.current.hecate = 5), (h.desired.hecate = 5)));
    const janus = cost("janus", 12, 20);
    const hecate = cost("hecate", 5, 20);
    expect(p.janus).toMatchObject({ have: `Lv. 12 / 20 · 0 / ${janus.toLocaleString("en-US")} frags`, from: "hexa" });
    expect(p.janus.hours).toBeCloseTo(janus / 500, 9);
    expect(p.hecate.have).toBe(`Lv. 5 / 20 · 0 / ${(janus + hecate).toLocaleString("en-US")} frags`);
    expect(p.hecate.hours).toBeCloseTo(hecate / 100, 9);
  });
  it("fragments owned go to Sol Janus first, then Sol Hecate, then the rest (v6.2.2, the owner)", async () => {
    await make();
    const janus = cost("janus", 12, 20);
    const hecate = cost("hecate", 5, 20);
    const lv = (h: typeof HEXA_DEFAULTS) => ((h.current.janus = h.desired.janus = 12), (h.current.hecate = 5), (h.desired.hecate = 30));
    // all of Janus's and 100 of Hecate's
    const some = await at((h) => (lv(h), (h.owned = janus + 100)));
    expect(some.janus.hours).toBe(0);
    expect(some.hecate.hours).toBeCloseTo((hecate - 100) / 100, 9);
    expect(some.rest.hours).toBeCloseTo(cost("hecate", 20, 30) / 900, 9);
    // both, and 1,000 of the rest
    const more = await at((h) => (lv(h), (h.owned = janus + hecate + 1000)));
    expect(more.hecate.hours).toBe(0);
    expect(more.rest.hours).toBeCloseTo((cost("hecate", 20, 30) - 1000) / 900, 9);
  });
  it("the rest: Hecate past 20 and the others, Janus's only with Count Sol Janus; fragments owned past Janus's and Hecate's off it, not off its start", async () => {
    await make();
    const both = (h: typeof HEXA_DEFAULTS) => ((h.desired.janus = 30), (h.desired.hecate = 30));
    const hecate = cost("hecate", 20, 30);
    expect((await at(both)).rest.hours).toBeCloseTo(hecate / 900, 9);
    expect((await at((h) => (both(h), (h.janus = true)))).rest.hours).toBeCloseTo((hecate + cost("janus", 20, 30)) / 900, 9);
    // (Janus's and Hecate's levels to 20 take the first owned)
    const first = cost("janus", 0, 20) + cost("hecate", 0, 20);
    expect((await at((h) => (both(h), (h.owned = 1000)))).rest.hours).toBeCloseTo(hecate / 900, 9);
    expect((await at((h) => (both(h), (h.owned = first + 1000)))).rest.hours).toBeCloseTo((hecate - 1000) / 900, 9);
    expect((await at((h) => (both(h), (h.owned = 1e6)))).rest.hours).toBe(0);
    // Hecate only wanted at 10: nothing past section 3's part of it
    expect((await at((h) => (h.desired.hecate = 10))).rest.hours).toBe(0);
    // past 20 already: only the levels left
    expect((await at((h) => ((h.current.hecate = 25), (h.desired.hecate = 30)))).rest.hours).toBeCloseTo(cost("hecate", 25, 30) / 900, 9);
  });
  it("the start counts every level from nothing, so owning fragments never makes the whole smaller than what's left", async () => {
    await make();
    const none = await at((h) => (h.desired.hecate = 30));
    const owned = await at((h) => ((h.desired.hecate = 30), (h.owned = 10_000)));
    expect(none.s4.total).not.toBeNull();
    expect(owned.s4.total).toBe(none.s4.total);
    expect(Number(owned.s4.left)).toBeLessThan(Number(none.s4.left));
  });
});

describe("a section's whole is never less than what's left (v6.1.1, the review)", () => {
  it("the Mapae's 3 lines at Unique: its rank-up is left for post-endgame, where the start counts it in section 3", async () => {
    await make({ ...NL, level: 285 });
    const s = structuredClone(QUANAH_SETTINGS_DEFAULTS);
    for (const b of Object.values(s.bosses)) b.seconds = 1;
    Object.assign(s.rates.a33, { exp: 1e15, grindstones: 10 });
    Object.assign(s.rates.levelSim, { exp: 1e15, crystals: 1e6 });
    await ok(api().put("/api/quanah/settings").send(s));
    await ok(api().put("/api/quanah/items/mapae").send({ have: true, stars: 22, flames: {}, potential: { rank: "unique", lines: ["LUK +10%", "LUK +10%", "LUK +10%"] } }));
    const b = await progress();
    for (const sec of b.sections) expect([sec.key, Number(sec.left) <= Number(sec.total)]).toEqual([sec.key, true]);
    expect(b.overall.total).toBeCloseTo(b.sections.reduce((a, x) => a + Number(x.total), 0), 6);
  });
});

describe("never, as sent (v6.1.1)", () => {
  it('a rate of 0 that\'s needed: "never" on its line, its section and the whole; an empty one null', async () => {
    await make();
    const s = structuredClone(QUANAH_SETTINGS_DEFAULTS);
    s.rates.levelSim.crystals = s.rates.proving.crystals = 0;
    s.rates.a33.exp = null;
    await ok(api().put("/api/quanah/settings").send(s));
    const b = await progress();
    expect(b.sections[1]).toMatchObject({ left: "never", total: "never", p90: "never" });
    expect(b.sections[1]!.blocks[0]).toMatchObject({ hours: "never", p90: "never" });
    expect(b.sections[1]!.blocks[0]!.rows[1]).toMatchObject({ name: "Quanah Crystals", hours: "never" });
    expect(b.overall).toEqual({ left: "never", total: "never", p90: "never" });
    expect(b.sections[2]!.left).toBeNull(); // 3-3's EXP: not typed
  });
});

describe("a roll's chances (v6.1.1)", () => {
  it("the Mapae's double prime: every one of a roll's outcomes counted one by one, about 1 in 3,193 (3L: more often, all stats counting)", () => {
    const def = allQuanahItems("Night Lord").find((d) => d.key === "mapae")!;
    const leg = potentialOptions(def.potential!, def.level).legendary!;
    const top = { legendary: new Set(leg[0]!.map((o) => o.line)), top: new Set(leg.flat().map((o) => o.line)) };
    // (the lines that can't count in either are one outcome each: the three lines' own chances multiplied)
    const each = leg.map((l) => l.filter((o) => countLines(def.rule, [o.line], "Night Lord", top).lines > 0));
    let double = 0;
    let three = 0;
    for (const a of each[0]!) for (const b of each[1]!) for (const c of each[2]!) {
      const p = (a.chance * b.chance * c.chance) / 1e6;
      three += p;
      if (isDoublePrime(def.rule, [a.line, b.line, c.line], "Night Lord", top)) double += p;
    }
    const r = rollChances(def, "Night Lord")!;
    expect(r.double).toBeCloseTo(double, 12);
    expect(r.lines3).toBeCloseTo(three, 12);
    expect(Math.round(1 / r.double)).toBe(3193);
  });
  it("a secondary's double prime by how many of its lines can be Boss: 1 in 39,571, 4,909, 1,689 and 1,200 (v6.2.0)", () => {
    const def = allQuanahItems("Night Lord").find((d) => d.key === "secondary")!;
    expect([0, 1, 2, 3].map((n) => Math.round(1 / rollChances(def, "Night Lord", n)!.double))).toEqual([39571, 4909, 1689, 1200]);
  });
  it("the gloves (v6.2.2): a Crit Damage line, one among 2 that count, 2 of them (their double prime), against every outcome of a roll", () => {
    const def = allQuanahItems("Night Lord").find((d) => d.key === "libae-gloves")!;
    // (the tables' chances are rounded: what a line's are short of 100% is nothing, as the app counts it)
    const leg = potentialOptions(def.potential!, def.level).legendary!.map((l) => {
      const sum = l.reduce((x, o) => x + o.chance, 0);
      return sum < 100 ? [...l, { line: "", chance: 100 - sum }] : l;
    });
    const crit = (l: string) => l === "Critical Damage +8%";
    const counts = (l: string) => crit(l) || /^(LUK \+(13|10)%|All Stats \+10%)$/.test(l); // (Lv. 160: 13% or 10% LUK; all stats at its Legendary 10% only)
    let one = 0;
    let withLine = 0;
    let two = 0;
    for (const a of leg[0]!) for (const b of leg[1]!) for (const c of leg[2]!) {
      const p = (a.chance * b.chance * c.chance) / 1e6;
      const roll = [a.line, b.line, c.line];
      const n = roll.filter(crit).length;
      if (n >= 1) one += p;
      if (n >= 1 && roll.filter(counts).length >= 2) withLine += p;
      if (n >= 2) two += p;
    }
    const r = rollChances(def, "Night Lord")!;
    expect(r.crit).toBeCloseTo(one, 12);
    expect(r.crit2).toBeCloseTo(withLine, 12);
    expect(r.double).toBeCloseTo(two, 12);
    expect(two).toBeGreaterThan(0);
    // anything else has no Crit Damage chances
    expect(rollChances(allQuanahItems("Night Lord").find((d) => d.key === "libae-hat")!, "Night Lord")).toMatchObject({ crit: 0, crit2: 0 });
  });
});

describe("the planner's bosses (v6.1.1)", () => {
  it("GET /api/quanah/bosses: each one's name, ticket and drop", async () => {
    const list = (await ok(api().get("/api/quanah/bosses"))).body as { key: string }[];
    expect(list).toHaveLength(13);
    expect(list[0]).toEqual({ key: "normalStar", name: "Normal Malefic Star", ticket: "Gold", drop: "a Pitched box", own: "pitched", pitched: null, dawn: null, eternal: "Eternal box" });
    expect(list.find((b) => b.key === "hardVerus")).toMatchObject({ key: "hardVerus", name: "Hard Verus Hilla", ticket: "Silver", drop: "Source of Suffering" });
    expect(list.find((b) => b.key === "extremeKalos")).toMatchObject({ own: "eternal" });
    expect(list.find((b) => b.key === "chaosSlime")).toMatchObject({ own: "dawn", ticket: "Silver", drop: "Dawn Guardian Angel Ring", dawn: "Dawn Guardian Angel Ring" });
  });
  it("the box's 7 items in the Pitched page's order without Total Control; with the Gold bosses' three, all 10", () => {
    const gold = ["total_control", "mitras_rage", "genesis_badge"];
    expect(BOX_ITEMS.map(([k]) => k)).toEqual(PITCHED_ITEMS.filter((i) => !gold.includes(i.id)).map((i) => `pitched-${i.id}`));
    expect(Object.values(QUANAH_BOSS_FIGURES).flatMap((b) => b.pitched ?? []).sort()).toEqual(PITCHED_ITEMS.map((i) => i.id).sort());
  });
});
