import { describe, expect, it, vi } from "vitest";
import { db } from "../src/db";
import { SOLE_OWNER } from "../src/owner";
import { api, ok } from "./api";
import { NOW, useDbTestSetup } from "./helpers";

useDbTestSetup();

// NOW is Tue 20 Oct 2026, 19:00 UTC: the boss week of Thu 15 Oct. Where a test needs history, the log
// starts earlier: Sat 3 Oct 2026, 12:00 UTC (the week of Thu 1 Oct).
const EARLY = new Date("2026-10-03T12:00:00Z");

let made = 0;
async function character(name = `Char${++made}`, { job = "Ren", worldId = 45, ownerId = SOLE_OWNER, sortOrder = made } = {}) {
  const c = await db().character.create({
    data: { ownerId, worldId, name, nameKey: name.toLowerCase(), job, level: 279, exp: 0n, worldRank: 1, sortOrder, addedAt: NOW, checkedAt: NOW },
  });
  return c.id;
}
const startLog = (at: Date) => db().pitchedLog.create({ data: { ownerId: SOLE_OWNER, startedAt: at } });
const bossTick = (characterId: number, boss: string, difficulty: string, iso: string) =>
  db().bossClear.create({ data: { characterId, boss, difficulty, period: iso, partySize: 1, clearedAt: new Date(iso) } });

const grid = async (world = 45) => (await ok(api().get(`/api/pitched?world=${world}`))).body;
const log = async (id: number) => (await ok(api().get(`/api/pitched/${id}/log`))).body;
const setItem = (id: number, item: string, body: object = {}) => api().put(`/api/pitched/${id}/items/${item}`).send(body);
const drop = (id: number, body: object) => api().post(`/api/pitched/${id}/drops`).send(body);
const addClear = (id: number, body: object) => api().post(`/api/pitched/${id}/clears`).send(body);

describe("GET /api/pitched (the grid)", () => {
  it("with no characters: the 10 columns, in boss game order, with their bosses and costs", async () => {
    const g = await grid();
    expect(g.patch).toBe("v.272");
    expect(g.characters).toEqual([]);
    expect(g.columns.map((c: { name: string; bossName: string; cost: number }) => `${c.name} · ${c.bossName} · ${c.cost}`)).toEqual([
      "Berserked · Lotus · 130",
      "Total Control · Lotus · 480",
      "Magic Eyepatch · Damien · 130",
      "Dreamy Belt · Lucid · 130",
      "Cursed Spellbook · Will · 130",
      "Endless Terror · Gloom · 130",
      "Source of Suffering · Verus Hilla · 130",
      "Commanding Force Earring · Darknell · 130",
      "Mitra's Rage · Chosen Seren · 260",
      "Genesis Badge · Black Mage · 390",
    ]);
    expect(g.columns[1]).toEqual({ id: "total_control", name: "Total Control", boss: "lotus", bossName: "Lotus", difficulties: ["Extreme"], cost: 480, icon: null });
    expect(Object.values(g.counts)).toEqual(Array(10).fill(0));
  });

  it("the world's characters in tab order, each with its own versions, nothing ticked and 0 crystals", async () => {
    const second = await character("Second", { job: "Night Walker", sortOrder: 1 });
    const first = await character("First", { job: "Ren", sortOrder: 0 });
    await character("Elsewhere", { worldId: 70 });
    await character("NotMine", { ownerId: "someone-else" });
    const g = await grid();
    expect(g.characters.map((c: { id: number }) => c.id)).toEqual([first, second]);
    const [ren, nw] = g.characters;
    expect(ren).toMatchObject({ name: "First", job: "Ren", level: 279, avatar: null, byHand: false, has: 0, crystals: 0 });
    expect(ren.items.cursed_spellbook).toEqual({ version: { name: "Cursed Red Spellbook", icon: null }, owned: null });
    expect(ren.items.mitras_rage.version.name).toBe("Mitra's Rage: Warrior");
    expect([nw.items.cursed_spellbook.version.name, nw.items.mitras_rage.version.name]).toEqual(["Cursed Yellow Spellbook", "Mitra's Rage: Thief"]);
    expect(nw.items.dreamy_belt.version.name).toBe("Dreamy Belt");
  });

  it("a job the gear list doesn't know shows the item's own name", async () => {
    await character("Newcomer", { job: "Someone New" });
    expect((await grid()).characters[0].items.mitras_rage.version.name).toBe("Mitra's Rage");
  });

  it("an unknown world is a 400", async () => {
    expect((await api().get("/api/pitched?world=1")).status).toBe(400);
  });
});

describe("PUT / DELETE /api/pitched/:id/items/:item (ticks)", () => {
  it("{} ticks it today, no details; the counts follow; ticking again changes nothing", async () => {
    const a = await character();
    const b = await character();
    await ok(setItem(a, "dreamy_belt"));
    await ok(setItem(b, "dreamy_belt"));
    await ok(setItem(a, "genesis_badge"));
    let g = await grid();
    expect(g.characters[0].items.dreamy_belt.owned).toEqual({ day: "2026-10-20", how: null, boss: null, difficulty: null, byHand: false });
    expect([g.characters[0].has, g.characters[1].has]).toEqual([2, 1]);
    expect([g.counts.dreamy_belt, g.counts.genesis_badge, g.counts.berserked]).toEqual([2, 1, 0]);
    await ok(setItem(a, "dreamy_belt", { day: "2026-09-01", how: "crafted" }));
    expect((await setItem(a, "dreamy_belt")).status).toBe(204);
    g = await grid();
    expect(g.characters[0].items.dreamy_belt.owned).toEqual({ day: "2026-09-01", how: "crafted", boss: null, difficulty: null, byHand: true });
  });

  it("details: a drop with its boss and difficulty; saving again replaces them all, but a missing day keeps the saved one (a new tick's: today)", async () => {
    const a = await character();
    await ok(setItem(a, "total_control", { day: "2026-10-01", how: "drop", boss: "lotus", difficulty: "Extreme" }));
    expect((await grid()).characters[0].items.total_control.owned).toEqual({ day: "2026-10-01", how: "drop", boss: "lotus", difficulty: "Extreme", byHand: true });
    await ok(setItem(a, "total_control", { how: "mysticFrontier" }));
    expect((await grid()).characters[0].items.total_control.owned).toEqual({ day: "2026-10-01", how: "mysticFrontier", boss: null, difficulty: null, byHand: true });
    await ok(setItem(a, "berserked", { how: "crafted" }));
    expect((await grid()).characters[0].items.berserked.owned.day).toBe("2026-10-20");
    await ok(setItem(a, "total_control", { day: "2026-10-02", how: null }));
    expect((await grid()).characters[0].items.total_control.owned).toEqual({ day: "2026-10-02", how: null, boss: null, difficulty: null, byHand: true });
  });

  it("refused, saying why: a boss that doesn't drop it, a future or unreal day, a Challenger box off Challenger, a boss without a drop", async () => {
    const a = await character();
    const tc = (body: object) => setItem(a, "total_control", body);
    const hard = await tc({ how: "drop", boss: "lotus", difficulty: "Hard" });
    expect([hard.status, hard.body.error]).toEqual([400, "Hard Lotus doesn't drop Total Control"]);
    expect((await setItem(a, "dreamy_belt", { how: "drop", boss: "will", difficulty: "Hard" })).body.error).toBe("Hard Will doesn't drop Dreamy Belt");
    const future = await tc({ day: "2026-10-21" });
    expect([future.status, future.body.error]).toEqual([400, "The day it was got can't be in the future"]);
    expect((await tc({ day: "2026-10-20" })).status).toBe(204); // today is fine
    expect((await tc({ day: "2026-02-30" })).body.error).toBe("The day it was got isn't a real day: 2026-02-30");
    const box = await tc({ how: "challengerBox" });
    expect([box.status, box.body.error]).toEqual([400, "Only Challenger World characters get Challenger boxes"]);
    expect((await tc({ how: "crafted", boss: "lotus", difficulty: "Extreme" })).status).toBe(400);
    expect((await tc({ how: "drop", boss: "lotus" })).status).toBe(400);
    expect((await tc({ day: "Oct 1" })).status).toBe(400);
    expect((await tc({ how: "gift" })).status).toBe(400);
  });

  it("a Challenger character can have a Challenger box", async () => {
    const c = await character("Chal", { worldId: 900 });
    await ok(setItem(c, "berserked", { how: "challengerBox" }));
    const row = (await grid(900)).characters[0];
    expect([row.byHand, row.items.berserked.owned.how]).toEqual([true, "challengerBox"]);
  });

  it("unticking removes it (and unticking what isn't ticked is fine)", async () => {
    const a = await character();
    await ok(setItem(a, "berserked", { day: "2026-10-01" }));
    expect((await api().delete(`/api/pitched/${a}/items/berserked`)).status).toBe(204);
    expect((await api().delete(`/api/pitched/${a}/items/berserked`)).status).toBe(204);
    expect((await grid()).characters[0].items.berserked.owned).toBeNull();
  });

  it("an unknown item, or someone else's character: 404", async () => {
    const a = await character();
    const theirs = await character("Theirs", { ownerId: "someone-else" });
    expect((await setItem(a, "black_heart")).status).toBe(404);
    expect((await api().delete(`/api/pitched/${a}/items/black_heart`)).status).toBe(404);
    expect((await setItem(theirs, "berserked")).status).toBe(404);
    expect((await api().delete(`/api/pitched/${theirs}/items/berserked`)).status).toBe(404);
    expect(await db().pitchedItem.count()).toBe(0);
  });
});

describe("PUT /api/pitched/:id/crystals", () => {
  it("saves the typed count, up to the database's limit; else 400", async () => {
    const a = await character();
    await ok(api().put(`/api/pitched/${a}/crystals`).send({ count: 95 }));
    await ok(api().put(`/api/pitched/${a}/crystals`).send({ count: 2_147_483_647 }));
    expect((await grid()).characters[0].crystals).toBe(2_147_483_647);
    for (const count of [-1, 2_147_483_648, 1.5, "95"]) expect((await api().put(`/api/pitched/${a}/crystals`).send({ count })).status).toBe(400);
    const theirs = await character("Theirs", { ownerId: "someone-else" });
    expect((await api().put(`/api/pitched/${theirs}/crystals`).send({ count: 1 })).status).toBe(404);
  });
});

describe("GET /api/pitched/:id/log", () => {
  it("a new owner's log starts at the first read: this week only, empty; the character's own versions", async () => {
    const a = await character("A", { job: "Night Walker" });
    await bossTick(a, "lucid", "Hard", "2026-10-20T18:59:59Z"); // a second before: not counted
    const l = await log(a);
    expect(l.start).toBe("2026-10-15");
    expect(l.resetsAt).toBe("2026-10-22T00:00:00.000Z");
    expect(l.bosses).toEqual({ lotus: "Lotus", damien: "Damien", lucid: "Lucid", will: "Will", gloom: "Gloom", verus_hilla: "Verus Hilla", darknell: "Darknell", chosen_seren: "Chosen Seren", black_mage: "Black Mage" });
    expect(l.choices.map((c: { boss: string; difficulty: string }) => `${c.difficulty} ${c.boss}`)).toEqual([
      "Hard lotus", "Extreme lotus", "Hard damien", "Hard lucid", "Hard will", "Chaos gloom", "Hard verus_hilla", "Hard darknell", "Hard chosen_seren", "Extreme chosen_seren", "Hard black_mage", "Extreme black_mage",
    ]);
    expect(l.weeks).toEqual([{ week: "2026-10-15", clears: [], drops: [], offers: [] }]);
    expect(l.totals).toEqual([]);
    expect(l.items.cursed_spellbook).toEqual({ name: "Cursed Yellow Spellbook", icon: null });
    expect((await db().pitchedLog.findUnique({ where: { ownerId: SOLE_OWNER } }))?.startedAt).toEqual(NOW);
  });

  it("the Bosses page's pitched ticks from the start on, week by week, newest first, with their totals", async () => {
    await startLog(EARLY);
    const a = await character();
    await bossTick(a, "lucid", "Hard", "2026-10-03T11:00:00Z"); // before the start
    await bossTick(a, "lucid", "Hard", "2026-10-04T00:00:00Z");
    await bossTick(a, "lotus", "Normal", "2026-10-04T00:00:00Z"); // no pitched drops
    await bossTick(a, "will", "Hard", "2026-10-16T02:00:00Z");
    await bossTick(a, "lucid", "Hard", "2026-10-15T00:00:00Z");
    const l = await log(a);
    expect(l.start).toBe("2026-10-01");
    expect(l.weeks.map((w: { week: string; clears: unknown[] }) => [w.week, w.clears.length])).toEqual([["2026-10-15", 2], ["2026-10-08", 0], ["2026-10-01", 1]]);
    expect(l.weeks[0].clears).toEqual([
      { boss: "lucid", difficulty: "Hard", day: "2026-10-15", source: "bosses" },
      { boss: "will", difficulty: "Hard", day: "2026-10-16", source: "bosses" },
    ]);
    expect(l.weeks[0].offers).toEqual([{ boss: "lucid", difficulty: "Hard", item: "dreamy_belt" }, { boss: "will", difficulty: "Hard", item: "cursed_spellbook" }]);
    expect(l.totals).toEqual([{ boss: "lucid", difficulty: "Hard", clears: 2, drops: [] }, { boss: "will", difficulty: "Hard", clears: 1, drops: [] }]);
  });

  it("someone else's character: 404", async () => {
    expect((await api().get(`/api/pitched/${await character("T", { ownerId: "someone-else" })}/log`)).status).toBe(404);
  });
});

describe("drops", () => {
  it("logging one: on the week's clear; ticking the grid only when asked, with the clear's day, a drop from that boss", async () => {
    await startLog(EARLY);
    const a = await character();
    await bossTick(a, "lucid", "Hard", "2026-10-16T05:00:00Z");
    await bossTick(a, "will", "Hard", "2026-10-17T05:00:00Z");
    expect((await drop(a, { week: "2026-10-15", boss: "lucid", item: "dreamy_belt", tick: false })).status).toBe(204);
    expect((await grid()).characters[0].items.dreamy_belt.owned).toBeNull();
    await ok(drop(a, { week: "2026-10-15", boss: "will", item: "cursed_spellbook", tick: true }));
    expect((await grid()).characters[0].items.cursed_spellbook.owned).toEqual({ day: "2026-10-17", how: "drop", boss: "will", difficulty: "Hard", byHand: false });
    const w = (await log(a)).weeks[0];
    expect(w.drops).toEqual([
      { week: "2026-10-15", boss: "lucid", difficulty: "Hard", item: "dreamy_belt" },
      { week: "2026-10-15", boss: "will", difficulty: "Hard", item: "cursed_spellbook" },
    ]);
    expect(w.offers).toEqual([]);
    expect((await log(a)).totals.map((t: { drops: string[] }) => t.drops)).toEqual([["dreamy_belt"], ["cursed_spellbook"]]);
  });

  it("ticking from a drop leaves an item already ticked as it was", async () => {
    await startLog(EARLY);
    const a = await character();
    await bossTick(a, "lucid", "Hard", "2026-10-16T05:00:00Z");
    await ok(setItem(a, "dreamy_belt", { day: "2026-09-01", how: "crafted" }));
    await ok(drop(a, { week: "2026-10-15", boss: "lucid", item: "dreamy_belt", tick: true }));
    expect((await grid()).characters[0].items.dreamy_belt.owned).toMatchObject({ day: "2026-09-01", how: "crafted", byHand: true });
  });

  it("refused, saying why: no clear that week, an item that boss doesn't drop, twice, a week out of the log", async () => {
    await startLog(EARLY);
    const a = await character();
    await bossTick(a, "lotus", "Hard", "2026-10-16T05:00:00Z");
    const none = await drop(a, { week: "2026-10-15", boss: "lucid", item: "dreamy_belt", tick: false });
    expect([none.status, none.body.error]).toEqual([409, "No clear of Lucid that week. Tick it on the Bosses page, or add the clear here first."]);
    const tc = await drop(a, { week: "2026-10-15", boss: "lotus", item: "total_control", tick: false });
    expect([tc.status, tc.body.error]).toEqual([400, "Hard Lotus doesn't drop Total Control"]);
    await ok(drop(a, { week: "2026-10-15", boss: "lotus", item: "berserked", tick: false }));
    const twice = await drop(a, { week: "2026-10-15", boss: "lotus", item: "berserked", tick: false });
    expect([twice.status, twice.body.error]).toEqual([409, "Berserked is already logged for that clear"]);
    const friday = await drop(a, { week: "2026-10-16", boss: "lotus", item: "berserked", tick: false });
    expect([friday.status, friday.body.error]).toEqual([400, "2026-10-16 isn't the start of a boss week (a Thursday)"]);
    expect((await drop(a, { week: "2026-09-24", boss: "lotus", item: "berserked", tick: false })).body.error).toBe("That week is before the drop log started");
    expect((await drop(a, { week: "2026-10-22", boss: "lotus", item: "berserked", tick: false })).body.error).toBe("That week hasn't started yet");
    expect((await drop(a, { week: "2026-10-15", boss: "lotus", item: "black_heart", tick: false })).status).toBe(404);
    expect((await drop(a, { week: "2026-10-15", boss: "lotus", item: "berserked" })).status).toBe(400); // tick is required
    expect(await db().pitchedDrop.count()).toBe(1);
  });

  it("a drop stays when its Bosses tick is removed: the week still shows it, without the clear", async () => {
    await startLog(EARLY);
    const a = await character();
    const t = await bossTick(a, "darknell", "Hard", "2026-10-16T05:00:00Z");
    await ok(drop(a, { week: "2026-10-15", boss: "darknell", item: "commanding_force_earring", tick: false }));
    await db().bossClear.delete({ where: { id: t.id } });
    const l = await log(a);
    expect([l.weeks[0].clears, l.weeks[0].drops.map((d: { item: string }) => d.item)]).toEqual([[], ["commanding_force_earring"]]);
    expect(l.totals).toEqual([{ boss: "darknell", difficulty: "Hard", clears: 0, drops: ["commanding_force_earring"] }]);
  });

  it("removing one; removing what isn't logged is a 404", async () => {
    await startLog(EARLY);
    const a = await character();
    await bossTick(a, "lucid", "Hard", "2026-10-16T05:00:00Z");
    await ok(drop(a, { week: "2026-10-15", boss: "lucid", item: "dreamy_belt", tick: true }));
    expect((await api().delete(`/api/pitched/${a}/drops/2026-10-15/lucid/dreamy_belt`)).status).toBe(204);
    expect((await api().delete(`/api/pitched/${a}/drops/2026-10-15/lucid/dreamy_belt`)).status).toBe(404);
    expect((await log(a)).weeks[0].drops).toEqual([]);
    // the grid's tick stays: removing a drop doesn't untick
    expect((await grid()).characters[0].items.dreamy_belt.owned).not.toBeNull();
  });
});

describe("clears added in the log", () => {
  it("added to a past week, with or without a day; shown as the log's own; drops on it; its week's totals", async () => {
    await startLog(EARLY);
    const a = await character();
    expect((await addClear(a, { week: "2026-10-08", boss: "gloom", difficulty: "Chaos", day: "2026-10-10" })).status).toBe(204);
    await ok(addClear(a, { week: "2026-10-01", boss: "chosen_seren", difficulty: "Extreme", day: null }));
    await ok(drop(a, { week: "2026-10-01", boss: "chosen_seren", item: "mitras_rage", tick: true }));
    const l = await log(a);
    expect(l.weeks[1].clears).toEqual([{ boss: "gloom", difficulty: "Chaos", day: "2026-10-10", source: "log" }]);
    expect(l.weeks[2].clears).toEqual([{ boss: "chosen_seren", difficulty: "Extreme", day: null, source: "log" }]);
    // a clear with no day: the grid's tick gets its week's Thursday
    expect((await grid()).characters[0].items.mitras_rage.owned).toEqual({ day: "2026-10-01", how: "drop", boss: "chosen_seren", difficulty: "Extreme", byHand: false });
  });

  it("refused, saying why: once a boss a week (a Bosses tick or one added), a day outside its week or in the future, a difficulty without pitched drops", async () => {
    await startLog(EARLY);
    const a = await character();
    await bossTick(a, "lucid", "Hard", "2026-10-16T05:00:00Z");
    const ticked = await addClear(a, { week: "2026-10-15", boss: "lucid", difficulty: "Hard", day: null });
    expect([ticked.status, ticked.body.error]).toEqual([409, "Lucid is already cleared that week (once a week)"]);
    await ok(addClear(a, { week: "2026-10-15", boss: "will", difficulty: "Hard", day: null }));
    expect((await addClear(a, { week: "2026-10-15", boss: "will", difficulty: "Hard", day: null })).status).toBe(409);
    expect((await addClear(a, { week: "2026-10-08", boss: "will", difficulty: "Hard", day: "2026-10-15" })).body.error).toBe("The day of the clear must be in its week");
    expect((await addClear(a, { week: "2026-10-08", boss: "will", difficulty: "Hard", day: "2026-10-07" })).body.error).toBe("The day of the clear must be in its week");
    expect((await addClear(a, { week: "2026-10-08", boss: "will", difficulty: "Hard", day: "2026-10-14" })).status).toBe(204); // its last day
    expect((await addClear(a, { week: "2026-10-15", boss: "damien", difficulty: "Hard", day: "2026-10-21" })).body.error).toBe("The day of the clear can't be in the future");
    const normal = await addClear(a, { week: "2026-10-15", boss: "lotus", difficulty: "Normal", day: null });
    expect([normal.status, normal.body.error]).toEqual([400, "Normal Lotus doesn't drop pitched items"]);
    expect((await addClear(a, { week: "2026-09-24", boss: "lotus", difficulty: "Hard", day: null })).body.error).toBe("That week is before the drop log started");
    expect((await addClear(a, { week: "2026-10-15", boss: "lotus", difficulty: "Hard" })).status).toBe(400); // day is required (null: unknown)
  });

  it("removing one takes its drops with it; a Bosses clear can't be removed here", async () => {
    await startLog(EARLY);
    const a = await character();
    await bossTick(a, "lucid", "Hard", "2026-10-16T05:00:00Z");
    await ok(addClear(a, { week: "2026-10-08", boss: "will", difficulty: "Hard", day: null }));
    await ok(drop(a, { week: "2026-10-08", boss: "will", item: "cursed_spellbook", tick: true }));
    expect((await api().delete(`/api/pitched/${a}/clears/2026-10-08/will`)).status).toBe(204);
    const l = await log(a);
    expect([l.weeks[1].clears, l.weeks[1].drops]).toEqual([[], []]);
    expect((await api().delete(`/api/pitched/${a}/clears/2026-10-15/lucid`)).status).toBe(404);
    // the grid's tick stays
    expect((await grid()).characters[0].items.cursed_spellbook.owned).not.toBeNull();
  });

  it("removing an added clear that a Bosses tick now covers: its drops are the tick's, and stay", async () => {
    await startLog(EARLY);
    const a = await character();
    await ok(addClear(a, { week: "2026-10-15", boss: "lucid", difficulty: "Hard", day: null }));
    await ok(drop(a, { week: "2026-10-15", boss: "lucid", item: "dreamy_belt", tick: false }));
    await bossTick(a, "lucid", "Hard", "2026-10-17T05:00:00Z"); // ticked on the Bosses page afterwards
    expect((await log(a)).weeks[0].clears).toEqual([{ boss: "lucid", difficulty: "Hard", day: "2026-10-17", source: "bosses" }]);
    await ok(api().delete(`/api/pitched/${a}/clears/2026-10-15/lucid`));
    const w = (await log(a)).weeks[0];
    expect([w.clears.length, w.drops.map((d: { item: string }) => d.item)]).toEqual([1, ["dreamy_belt"]]);
  });
});

describe("a boss drop saved in the grid is logged too (and follows the grid)", () => {
  const week = async (id: number, w: string) => (await log(id)).weeks.find((x: { week: string }) => x.week === w);
  const tc = (day: string, difficulty = "Extreme") => ({ day, how: "drop", boss: "lotus", difficulty });

  it("logged on its week, with the clear added (none there): marked added here, on the item's day", async () => {
    await startLog(EARLY);
    const a = await character();
    await ok(setItem(a, "total_control", tc("2026-10-16")));
    const w = await week(a, "2026-10-15");
    expect(w.clears).toEqual([{ boss: "lotus", difficulty: "Extreme", day: "2026-10-16", source: "log" }]);
    expect(w.drops).toEqual([{ week: "2026-10-15", boss: "lotus", difficulty: "Extreme", item: "total_control" }]);
    expect((await log(a)).totals).toEqual([{ boss: "lotus", difficulty: "Extreme", clears: 1, drops: ["total_control"] }]);
  });

  it("a new day moves it (and the clear made for it); another how, or unticking, takes it back", async () => {
    await startLog(EARLY);
    const a = await character();
    await ok(setItem(a, "total_control", tc("2026-10-16")));
    await ok(setItem(a, "total_control", tc("2026-10-09")));
    expect(await week(a, "2026-10-15")).toEqual({ week: "2026-10-15", clears: [], drops: [], offers: [] });
    expect((await week(a, "2026-10-08")).drops.map((d: { item: string }) => d.item)).toEqual(["total_control"]);
    await ok(setItem(a, "total_control", { day: "2026-10-09", how: "crafted" }));
    expect(await week(a, "2026-10-08")).toEqual({ week: "2026-10-08", clears: [], drops: [], offers: [] });
    await ok(setItem(a, "total_control", tc("2026-10-16")));
    await ok(api().delete(`/api/pitched/${a}/items/total_control`));
    expect(await week(a, "2026-10-15")).toEqual({ week: "2026-10-15", clears: [], drops: [], offers: [] });
    expect([await db().pitchedDrop.count(), await db().pitchedClear.count()]).toEqual([0, 0]);
  });

  it("on a week the Bosses page has that clear: only the drop; unticking takes the drop, the tick's clear stays", async () => {
    await startLog(EARLY);
    const a = await character();
    await bossTick(a, "lotus", "Extreme", "2026-10-15T05:00:00Z");
    await ok(setItem(a, "total_control", tc("2026-10-16")));
    let w = await week(a, "2026-10-15");
    expect([w.clears, w.drops.length]).toEqual([[{ boss: "lotus", difficulty: "Extreme", day: "2026-10-15", source: "bosses" }], 1]);
    expect(await db().pitchedClear.count()).toBe(0);
    await ok(api().delete(`/api/pitched/${a}/items/total_control`));
    w = await week(a, "2026-10-15");
    expect([w.clears.length, w.drops]).toEqual([1, []]);
  });

  it("that boss cleared on another difficulty that week: refused, saying why, and nothing saved", async () => {
    await startLog(EARLY);
    const a = await character();
    await bossTick(a, "lotus", "Hard", "2026-10-15T05:00:00Z");
    const r = await setItem(a, "total_control", tc("2026-10-16"));
    expect([r.status, r.body.error]).toEqual([409, "Lotus was cleared on Hard that week (the Bosses page), not as Extreme Lotus"]);
    expect([await db().pitchedItem.count(), await db().pitchedDrop.count()]).toEqual([0, 0]);
    await ok(addClear(a, { week: "2026-10-08", boss: "lotus", difficulty: "Hard", day: null }));
    expect((await setItem(a, "total_control", tc("2026-10-09"))).body.error).toBe("Lotus was cleared on Hard that week (the log), not as Extreme Lotus");
    // Berserked drops from Hard Lotus too: fine on that clear
    await ok(setItem(a, "berserked", { day: "2026-10-09", how: "drop", boss: "lotus", difficulty: "Hard" }));
    expect((await week(a, "2026-10-08")).drops.map((d: { item: string }) => d.item)).toEqual(["berserked"]);
  });

  it("drops and clears logged in the log itself are never taken back by the grid", async () => {
    await startLog(EARLY);
    const a = await character();
    await ok(addClear(a, { week: "2026-10-15", boss: "lotus", difficulty: "Extreme", day: null }));
    await ok(drop(a, { week: "2026-10-15", boss: "lotus", item: "total_control", tick: true }));
    await ok(setItem(a, "total_control", tc("2026-10-16"))); // the same drop: already logged, left as it was
    await ok(api().delete(`/api/pitched/${a}/items/total_control`));
    const w = await week(a, "2026-10-15");
    expect([w.clears.length, w.drops.map((d: { item: string }) => d.item)]).toEqual([1, ["total_control"]]);
  });

  it("a clear the grid added stays while another drop is logged on it", async () => {
    await startLog(EARLY);
    const a = await character();
    await ok(setItem(a, "total_control", tc("2026-10-16")));
    await ok(drop(a, { week: "2026-10-15", boss: "lotus", item: "berserked", tick: false }));
    await ok(api().delete(`/api/pitched/${a}/items/total_control`));
    const w = await week(a, "2026-10-15");
    expect([w.clears.length, w.drops.map((d: { item: string }) => d.item)]).toEqual([1, ["berserked"]]);
  });

  it("a day before the log started logs nothing; nor does a plain tick", async () => {
    await startLog(EARLY);
    const a = await character();
    await ok(setItem(a, "total_control", tc("2026-09-30"))); // the week of Sep 24, before Oct 1's
    await ok(setItem(a, "dreamy_belt"));
    expect([await db().pitchedDrop.count(), await db().pitchedClear.count()]).toEqual([0, 0]);
    await ok(setItem(a, "berserked", { day: "2026-10-01", how: "drop", boss: "lotus", difficulty: "Hard" })); // the start's week, before its moment: logged
    expect(await db().pitchedDrop.count()).toBe(1);
  });
});

describe("the review's fixes (v5.0.0)", () => {
  const week = async (id: number, w: string) => (await log(id)).weeks.find((x: { week: string }) => x.week === w);

  it("a Bosses tick of any difficulty takes the week (one difficulty a week): Normal Lotus refuses a Hard Lotus clear and grid drop, and isn't shown", async () => {
    await startLog(EARLY);
    const a = await character();
    await bossTick(a, "lotus", "Normal", "2026-10-15T05:00:00Z");
    const grid = await setItem(a, "berserked", { day: "2026-10-16", how: "drop", boss: "lotus", difficulty: "Hard" });
    expect([grid.status, grid.body.error]).toEqual([409, "Lotus was cleared on Normal that week (the Bosses page), not as Hard Lotus"]);
    const added = await addClear(a, { week: "2026-10-15", boss: "lotus", difficulty: "Hard", day: null });
    expect([added.status, added.body.error]).toEqual([409, "Lotus is already cleared that week (once a week)"]);
    expect((await week(a, "2026-10-15")).clears).toEqual([]); // Normal Lotus drops nothing pitched: not in the log
  });

  it("Black Mage clears once a month: adding another that month (or a grid drop needing one) is refused; the next month is fine", async () => {
    await startLog(EARLY);
    const a = await character();
    await db().bossClear.create({ data: { characterId: a, boss: "black_mage", difficulty: "Hard", period: "2026-10", partySize: 1, clearedAt: new Date("2026-10-05T05:00:00Z") } });
    const r = await addClear(a, { week: "2026-10-15", boss: "black_mage", difficulty: "Hard", day: "2026-10-16" });
    expect([r.status, r.body.error]).toEqual([409, "Black Mage is already cleared that month (once a month)"]);
    expect((await setItem(a, "genesis_badge", { day: "2026-10-16", how: "drop", boss: "black_mage", difficulty: "Hard" })).body.error).toBe("Black Mage is already cleared that month (once a month)");
    vi.setSystemTime(new Date("2026-11-03T12:00:00Z"));
    await ok(addClear(a, { week: "2026-10-29", boss: "black_mage", difficulty: "Extreme", day: "2026-11-01" })); // November: fine
    // a clear with no day takes its week's Thursday's month (Oct 29: October, taken)
    expect((await addClear(a, { week: "2026-10-22", boss: "black_mage", difficulty: "Hard", day: null })).status).toBe(409);
  });

  it("a drop removed in the log stays removed when the same details are saved again; a new day logs it anew", async () => {
    await startLog(EARLY);
    const a = await character();
    const belt = (day: string) => ({ day, how: "drop", boss: "lucid", difficulty: "Hard" });
    await ok(setItem(a, "dreamy_belt", belt("2026-10-16")));
    await ok(api().delete(`/api/pitched/${a}/drops/2026-10-15/lucid/dreamy_belt`));
    await ok(setItem(a, "dreamy_belt", belt("2026-10-17"))); // the same week and boss: the × stands
    expect((await week(a, "2026-10-15")).drops).toEqual([]);
    await ok(setItem(a, "dreamy_belt", belt("2026-10-09"))); // another week: logged there
    expect((await week(a, "2026-10-08")).drops.map((d: { item: string }) => d.item)).toEqual(["dreamy_belt"]);
  });

  it("another drop of the same item logged in the log (not the one that ticked it) doesn't stop a grid drop being logged", async () => {
    await startLog(EARLY);
    const a = await character();
    await ok(setItem(a, "dreamy_belt", { day: "2026-09-01", how: "crafted" }));
    await bossTick(a, "lucid", "Hard", "2026-10-04T05:00:00Z");
    await ok(drop(a, { week: "2026-10-01", boss: "lucid", item: "dreamy_belt", tick: false })); // a second belt
    await ok(setItem(a, "dreamy_belt", { day: "2026-10-16", how: "drop", boss: "lucid", difficulty: "Hard" }));
    expect((await week(a, "2026-10-15")).drops.map((d: { item: string }) => d.item)).toEqual(["dreamy_belt"]);
  });

  it("removing in the log a drop the grid logged takes the clear it added too, once nothing's left on it", async () => {
    await startLog(EARLY);
    const a = await character();
    await ok(setItem(a, "dreamy_belt", { day: "2026-10-16", how: "drop", boss: "lucid", difficulty: "Hard" }));
    await ok(api().delete(`/api/pitched/${a}/drops/2026-10-15/lucid/dreamy_belt`));
    expect(await week(a, "2026-10-15")).toEqual({ week: "2026-10-15", clears: [], drops: [], offers: [] });
    // a clear added in the log itself stays when its drop is removed
    await ok(addClear(a, { week: "2026-10-08", boss: "will", difficulty: "Hard", day: null }));
    await ok(drop(a, { week: "2026-10-08", boss: "will", item: "cursed_spellbook", tick: false }));
    await ok(api().delete(`/api/pitched/${a}/drops/2026-10-08/will/cursed_spellbook`));
    expect((await week(a, "2026-10-08")).clears.length).toBe(1);
  });

  it("an item whose drop was logged in the log isn't logged a second time when its day changes in the grid", async () => {
    await startLog(EARLY);
    const a = await character();
    await bossTick(a, "lotus", "Hard", "2026-10-04T05:00:00Z");
    await ok(drop(a, { week: "2026-10-01", boss: "lotus", item: "berserked", tick: true }));
    await ok(setItem(a, "berserked", { day: "2026-10-09", how: "drop", boss: "lotus", difficulty: "Hard" }));
    const l = await log(a);
    expect(l.weeks.flatMap((w: { drops: { item: string }[] }) => w.drops.map((d) => d.item))).toEqual(["berserked"]);
    expect(l.totals).toEqual([{ boss: "lotus", difficulty: "Hard", clears: 1, drops: ["berserked"] }]);
  });

  it("Black Mage ticked twice in one boss week (two months): one clear that week, the earlier", async () => {
    await startLog(EARLY);
    const a = await character();
    await db().bossClear.create({ data: { characterId: a, boss: "black_mage", difficulty: "Extreme", period: "2026-10", partySize: 1, clearedAt: new Date("2026-10-31T05:00:00Z") } }); // Sat
    await db().bossClear.create({ data: { characterId: a, boss: "black_mage", difficulty: "Hard", period: "2026-11", partySize: 1, clearedAt: new Date("2026-11-01T05:00:00Z") } }); // Sun, same week
    vi.setSystemTime(new Date("2026-11-02T12:00:00Z"));
    const w = await week(a, "2026-10-29");
    expect(w.clears).toEqual([{ boss: "black_mage", difficulty: "Extreme", day: "2026-10-31", source: "bosses" }]);
    expect(w.offers).toEqual([{ boss: "black_mage", difficulty: "Extreme", item: "genesis_badge" }]);
  });

  it("an owner the migration didn't start: the log starts when their first character was added", async () => {
    const first = await db().character.create({ data: { ownerId: SOLE_OWNER, worldId: 45, name: "Early", nameKey: "early", job: "Ren", level: 279, exp: 0n, worldRank: 1, sortOrder: 0, addedAt: EARLY, checkedAt: NOW } });
    await character("Later");
    await bossTick(first.id, "lucid", "Hard", "2026-10-05T05:00:00Z"); // after the first add, before the page was opened
    const l = await log(first.id);
    expect(l.start).toBe("2026-10-01");
    expect(l.totals).toEqual([{ boss: "lucid", difficulty: "Hard", clears: 1, drops: [] }]);
  });
});

describe("deleting a character", () => {
  it("deletes its ticks, crystals, drops and added clears", async () => {
    await startLog(EARLY);
    const a = await character();
    const b = await character();
    for (const id of [a, b]) {
      await ok(setItem(id, "berserked"));
      await ok(api().put(`/api/pitched/${id}/crystals`).send({ count: 5 }));
      await ok(addClear(id, { week: "2026-10-15", boss: "lucid", difficulty: "Hard", day: null }));
      await ok(drop(id, { week: "2026-10-15", boss: "lucid", item: "dreamy_belt", tick: false }));
    }
    await ok(api().delete(`/api/characters/${a}`));
    const counts = await Promise.all([db().pitchedItem.count(), db().pitchedCrystals.count(), db().pitchedClear.count(), db().pitchedDrop.count()]);
    expect(counts).toEqual([1, 1, 1, 1]);
    expect(await db().pitchedLog.count()).toBe(1); // the owner's log start stays
  });
});
