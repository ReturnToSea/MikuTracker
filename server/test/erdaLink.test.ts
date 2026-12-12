import type { QuanahCharacterInput } from "@miku/shared";
import { describe, expect, it } from "vitest";
import { between, erdaTree } from "../src/calc/erdaLink";
import { db } from "../src/db";
import { erdaFigures } from "../src/gameFigures/erdaLink";
import { SOLE_OWNER } from "../src/owner";
import type { ErdaBoard } from "../src/services/erdaLink";
import type { QuanahProgressBoard } from "../src/services/quanahProgress";
import { api, ok } from "./api";
import { useDbTestSetup } from "./helpers";

// The Quanah HEXA tab for an Erel Light: its Erda Link (v6.3.0).

useDbTestSetup();

const EREL: QuanahCharacterInput = { name: "RemyLight", job: "Erel Light", level: 281, arcane: false, dawn: false };
const make = (input: QuanahCharacterInput = EREL) => ok(api().put("/api/quanah/character").send(input));
const board = async (): Promise<ErdaBoard> => (await ok(api().get("/api/quanah/erda-link"))).body;
const level = (node: number, field: "now" | "want", to: number, confirm?: boolean) => api().put("/api/quanah/erda-link/level").send({ node, field, level: to, ...(confirm === undefined ? {} : { confirm }) });
const t = erdaTree(erdaFigures());
const idx = (name: string, nth = 0) => t.nodes.filter((n) => n.name === name)[nth]!.index;
const node = (b: ErdaBoard, name: string, nth = 0) => b.nodes.find((n) => n.index === idx(name, nth))!;

describe("GET /api/quanah/erda-link", () => {
  it("an Erel Light's tree: every stone at its minimum now, everything wanted (SHINE Stones 16, 5 and 6 not in the game)", async () => {
    await make();
    const b = await board();
    expect(b.level).toBe(281);
    expect(b.nodes).toHaveLength(80);
    expect(node(b, "Fall of Melin")).toMatchObject({ kind: "origin", min: 1, now: 1, want: 30, unlocked: true });
    expect(node(b, "SHINE Stone 1")).toMatchObject({ now: 0, want: 16, playable: true, unlocked: false });
    expect(node(b, "SHINE Stone 5")).toMatchObject({ want: 0, playable: false, needs: { text: "not in the game yet" } });
    expect(node(b, "Eternal Guardian").needs.all).toEqual(["Ignore Defense", "Ignore Defense", "Ignore Defense"]);
    expect(node(b, "SHINE Spear of Lugh").needs.text).toBe("the light system (not tracked)");
    expect(b.spent).toEqual({ erda: 0, frags: 0, meso: 0 });
    expect(b.left.frags).toBeGreaterThan(40_000);
    // no pictures downloaded in a test's data folder: letters
    expect(node(b, "Fall of Melin").icon).toBeNull();
  });
  it("what a stone gives: a one-level stone's own text, a SHINE Stone's stats at its level (percentages in hundredths, STR as it is)", async () => {
    await make();
    await ok(level(idx("SHINE Spear of Lugh"), "now", 1));
    await ok(level(idx("SHINE Stone 1"), "now", 10));
    const b = await board();
    expect(node(b, "SHINE Stone 1").gives.now).toBe("Boss Damage +10%, STR +500");
    expect(node(b, "Critical Damage").gives.now).toMatch(/Critical Damage by 1%/);
    // a skill stone's game text without its codes (line breaks "&xD;&xA;", colour "#c")
    const ult = node(b, "SHINE Fury of Roan/Sting of Roan").gives.now;
    expect(ult).toMatch(/^\[SHINE Fury of Roan\]: /);
    expect(ult).not.toMatch(/&x|#|\\n/);
  });
  it("400 for a class with the HEXA Matrix (not 409: the page reads that as \"lowers others too\", the review); 404 with no character", async () => {
    expect((await api().get("/api/quanah/erda-link")).status).toBe(404);
    await make({ ...EREL, job: "Night Lord" });
    const res = await api().get("/api/quanah/erda-link");
    expect([res.status, res.body.error]).toEqual([400, "Night Lord has the HEXA Matrix, not Erda Link"]);
    expect((await level(1, "now", 1)).status).toBe(400);
  });
});

describe("PUT /api/quanah/erda-link/level", () => {
  it("raising a stone brings in its path (Eternal Guardian: its three IED stones and the one they hang off), wanted with it", async () => {
    await make();
    await ok(level(idx("Eternal Guardian"), "now", 3));
    const b = await board();
    const on = b.nodes.filter((n) => n.now > n.min).map((n) => `${n.name}:${n.now}`);
    expect(on).toEqual(["Ignore Defense:1", "Ignore Defense:1", "Ignore Defense:1", "Ignore Defense:1", "Eternal Guardian:3"]);
    expect(b.spent.frags).toBe(4 * 50 + 37 + 22 + 23);
  });
  it("lowering the DEX stone takes down everything that no longer links back to the core, the ring past Sentinel Rise too (the owner, trying it)", async () => {
    await make();
    await ok(level(idx("Sentinel Rise", 1), "now", 1));
    const dex = idx("DEX");
    const res = await level(dex, "now", 0);
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/^Also lowers: STR, All Stats, STR, Sentinel Rise, .*Damage Percentile.*, Sentinel Rise$/);
    await ok(level(dex, "now", 0, true));
    expect((await board()).nodes.filter((n) => n.now > n.min)).toEqual([]);
  });
  it("a ring saved cut off from the core (as the first build could leave one) is read back at its minimum", async () => {
    await make();
    const ring = ["Damage Percentile", "All Stats", "Damage Percentile"].map((name, i) => t.nodes.filter((n) => n.name === name && [405, 408, 409].includes(n.index))[i === 1 ? 0 : i / 2]!.index);
    await db().quanahHexa.create({ data: { ownerId: SOLE_OWNER, data: JSON.stringify({ now: Object.fromEntries(ring.map((i) => [i, 1])), want: {}, owned: 0 }) } });
    expect((await board()).nodes.filter((n) => n.now > n.min)).toEqual([]);
  });
  it("lowering one others need: 409 naming them, then with confirm both go down", async () => {
    await make();
    await ok(level(idx("Eternal Guardian"), "now", 3));
    const ied = idx("Ignore Defense", 1);
    const res = await level(ied, "now", 0);
    expect([res.status, res.body.error]).toEqual([409, "Also lowers: Eternal Guardian"]);
    expect(node(await board(), "Eternal Guardian").now).toBe(3);
    await ok(level(ied, "now", 0, true));
    expect(node(await board(), "Eternal Guardian").now).toBe(0);
  });
  it("wanted is never below now; raising now raises wanted with it", async () => {
    await make();
    await ok(level(idx("Sol Janus"), "want", 10));
    await ok(level(idx("Sol Janus"), "now", 15));
    expect(node(await board(), "Sol Janus")).toMatchObject({ now: 15, want: 15 });
    await ok(level(idx("Sol Janus"), "want", 5));
    expect(node(await board(), "Sol Janus").want).toBe(15);
  });
  it("a SHINE Stone needing Lv. 270 can't be leveled under it (400), but can be wanted", async () => {
    await make({ ...EREL, level: 265 });
    const res = await level(idx("SHINE Stone 3"), "now", 1);
    expect([res.status, res.body.error]).toEqual([400, "Needs Lv. 270, 2 boost stones"]);
    await ok(level(idx("SHINE Stone 3"), "want", 12));
    expect(node(await board(), "SHINE Stone 3").want).toBe(12);
  });
  it("a SHINE Stone past a level the character went back under reads back at 0, and an unrelated change asks nothing (the review)", async () => {
    await make();
    await ok(level(idx("SHINE Stone 3"), "now", 1));
    expect(node(await board(), "SHINE Stone 3").now).toBe(1);
    await make({ ...EREL, level: 265 });
    expect(node(await board(), "SHINE Stone 3").now).toBe(0);
    expect((await level(idx("Radiant Spear"), "now", 2)).status).toBe(204);
  });
  it("refuses a stone not in the game (400), an unknown one (404), a bad level (400)", async () => {
    await make();
    expect((await level(idx("SHINE Stone 5"), "now", 1)).status).toBe(400);
    expect((await level(9999, "now", 1)).status).toBe(404);
    expect((await api().put("/api/quanah/erda-link/level").send({ node: 1, field: "now", level: 31 })).status).toBe(400);
  });
});

describe("Want everything / as now, the owned, what's saved", () => {
  it("as now, then everything again (SHINE Stones 16)", async () => {
    await make();
    await ok(level(idx("Radiant Spear"), "now", 5));
    await ok(api().put("/api/quanah/erda-link/want").send({ want: "now" }));
    let b = await board();
    expect(b.left.frags).toBe(0);
    expect(node(b, "Radiant Spear").want).toBe(5);
    await ok(api().put("/api/quanah/erda-link/want").send({ want: "everything" }));
    b = await board();
    expect([node(b, "Radiant Spear").want, node(b, "SHINE Stone 2").want]).toEqual([30, 16]);
  });
  it("the fragments owned, kept; a saved level out of range is read within it; the HEXA Matrix's save refused (409)", async () => {
    await make();
    await ok(api().put("/api/quanah/erda-link/owned").send({ owned: 1234 }));
    expect((await board()).owned).toBe(1234);
    await db().quanahHexa.update({ where: { ownerId: SOLE_OWNER }, data: { data: JSON.stringify({ now: { [idx("Ignore Defense")]: 7 }, want: {}, owned: 5 }) } });
    expect(node(await board(), "Ignore Defense").now).toBe(1); // (next to the core: it links back)
    expect((await api().put("/api/quanah/hexa").send({})).status).toBe(400); // (not a HEXA input at all)
    // the HEXA board isn't an Erel Light's (its row holds Erda Link: the review)
    const hexa = await api().get("/api/quanah/hexa");
    expect([hexa.status, hexa.body.error]).toEqual([400, "Erel Light has Erda Link, not the HEXA Matrix"]);
  });
});

describe("Progress for a SHINE class without Erda Link figures (Sia Astelle, until v6.5.0: the review)", () => {
  it("its Sol Janus and Sol Hecate need nothing it can be told (no HEXA's tables borrowed)", async () => {
    await make({ ...EREL, job: "Sia Astelle" });
    const b: QuanahProgressBoard = (await ok(api().get("/api/quanah/progress"))).body;
    const janus = b.sections.flatMap((s) => s.blocks.flatMap((x) => x.rows)).find((r) => r.name === "Sol Janus")!;
    expect([janus.have, janus.hours]).toEqual(["Lv. 0 / 20 · 0 / 0 frags", 0]);
  });
});

describe("Progress for an Erel Light (v6.3.0: its HEXA counted, no longer 0 h)", () => {
  const progress = async (): Promise<QuanahProgressBoard> => (await ok(api().get("/api/quanah/progress"))).body;
  const row = (b: QuanahProgressBoard, name: string) => b.sections.flatMap((s) => s.blocks.flatMap((x) => x.rows)).find((r) => r.name === name)!;
  it("Sol Janus and Sol Hecate by level with their fragments, the rest of what's wanted in stage 4 (owned to Janus first)", async () => {
    await make();
    await ok(level(idx("Sol Janus"), "now", 10));
    await ok(api().put("/api/quanah/erda-link/owned").send({ owned: 500 }));
    const b = await progress();
    const janus = t.nodes.find((n) => n.name === "Sol Janus")!;
    const to20 = Math.round(between(t, janus, 10, 20).frags);
    expect(row(b, "Sol Janus").have).toBe(`Lv. 10 / 20 · 500 / ${to20.toLocaleString("en-US")} frags`);
    const rest = row(b, "HEXA to the wanted levels");
    expect(rest.done).toBeUndefined();
    expect(Number(String(rest.have).split(" / ")[1]!.replace(/[^0-9]/g, ""))).toBeGreaterThan(40_000);
    expect(b.sections[3]!.blocks.find((x) => x.activity === "Battlesim")!.hours).toBeGreaterThan(0);
  });
});
