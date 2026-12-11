import type { QuanahLogInput } from "@miku/shared";
import { QUANAH_SETTINGS_DEFAULTS } from "@miku/shared";
import { describe, expect, it } from "vitest";
import { db } from "../src/db";
import type { QuanahRatesBoard } from "../src/services/quanahLogs";
import { api, ok } from "./api";
import { useDbTestSetup } from "./helpers";

// The Quanah Rates page's logs through the API (v6.2.0).

useDbTestSetup();

const LOG: QuanahLogInput = { place: "a33", minutes: 120, counted: true, got: { crystals: 15_000, gold: 18 } };
const add = (log: object = LOG) => api().post("/api/quanah/logs").send(log);
const at = async (key = "a33") => ((await ok(api().get("/api/quanah/rates"))).body as QuanahRatesBoard).places.find((p) => p.key === key)!;

describe("the Rates page's logs", () => {
  it("needs no Quanah character; every place listed, with its logs newest first and its rates", async () => {
    expect((await ok(api().get("/api/quanah/rates"))).body.places).toHaveLength(17);
    expect((await add()).status).toBe(204);
    await ok(add({ ...LOG, minutes: 60, got: { crystals: 6000 } }));
    const p = await at();
    expect(p.logs.map((l) => l.minutes)).toEqual([60, 120]);
    expect(p.logs[1]).toEqual({ id: expect.any(Number), ...LOG });
    expect(p.rates.values.crystals!.value).toBe(7000);
    expect((await at("a32")).logs).toEqual([]);
  });
  it("edited (not counted, its place changed) and deleted", async () => {
    await ok(add());
    const { id } = (await at()).logs[0]!;
    expect((await api().put(`/api/quanah/logs/${id}`).send({ ...LOG, counted: false })).status).toBe(204);
    expect((await at()).rates).toMatchObject({ logs: 1, minutes: 0, values: {} });
    await ok(api().put(`/api/quanah/logs/${id}`).send({ ...LOG, place: "a32" }));
    expect([(await at()).logs.length, (await at("a32")).logs.length]).toEqual([0, 1]);
    expect((await api().delete(`/api/quanah/logs/${id}`)).status).toBe(204);
    expect(await db().quanahLog.count()).toBe(0);
    for (const gone of [api().delete(`/api/quanah/logs/${id}`), api().put(`/api/quanah/logs/${id}`).send(LOG)]) expect((await gone).status).toBe(404);
  });
  it("refuses no time, a negative, an unknown place, and what the place doesn't give, new or edited", async () => {
    await ok(add());
    const { id } = (await at()).logs[0]!;
    for (const bad of [{ ...LOG, minutes: 0 }, { ...LOG, got: { crystals: -1 } }, { ...LOG, place: "henesys" }, { ...LOG, got: { runs: 2 } }, { ...LOG, place: "hardLotus", got: { crystals: 5 } }]) {
      expect((await add(bad)).status).toBe(400);
      expect((await api().put(`/api/quanah/logs/${id}`).send(bad)).status).toBe(400);
    }
    expect((await at()).logs).toEqual([{ id, ...LOG }]);
  });
  it("someone else's are neither shown nor changed", async () => {
    const other = await db().quanahLog.create({ data: { ownerId: "someone-else", place: "a33", minutes: 5, counted: true, got: "{}" } });
    expect((await at()).logs).toEqual([]);
    expect((await api().put(`/api/quanah/logs/${other.id}`).send(LOG)).status).toBe(404);
    expect((await api().delete(`/api/quanah/logs/${other.id}`)).status).toBe(404);
    expect(await db().quanahLog.findFirst()).toMatchObject({ minutes: 5 });
  });
  it("never change the Settings, and stay when the Quanah character is deleted", async () => {
    await ok(api().put("/api/quanah/character").send({ name: "QuanahLeek", job: "Night Lord", level: 276, arcane: false, dawn: false }));
    await ok(add());
    expect((await ok(api().get("/api/quanah/settings"))).body).toEqual(QUANAH_SETTINGS_DEFAULTS);
    await ok(api().delete("/api/quanah/character"));
    expect((await at()).logs).toHaveLength(1);
  });
  it("one that can't be read any more is left out", async () => {
    await ok(add());
    await db().quanahLog.updateMany({ data: { got: "not JSON" } });
    expect((await at()).logs).toEqual([]);
  });
});
