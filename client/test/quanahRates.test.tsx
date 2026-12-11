import { QUANAH_SETTINGS_DEFAULTS, type QuanahLogInput } from "@miku/shared";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { App } from "../src/App";
import type { QuanahRatesBoard } from "../src/api/types";
import { BASE_ROUTES, fakeServer, renderWithApp } from "./server";

// The Quanah Rates tab (v6.2.0): what's shown and what's sent.

const NONE = { logs: 0, minutes: 0, runs: 0, seconds: null, values: {} };
const FIELDS = [{ key: "crystals" as const, label: "Crystals" }, { key: "gold" as const, label: "Gold" }];
const BOARD: QuanahRatesBoard = {
  places: [
    { key: "a32", name: "3-2 (solo)", boss: false, fields: FIELDS, rates: NONE, logs: [] },
    {
      key: "a33",
      name: "3-3 (party)",
      boss: false,
      fields: FIELDS,
      rates: { logs: 2, minutes: 120, runs: 0, seconds: null, values: { crystals: { value: 7500, total: 15_000, over: 2 } } },
      logs: [
        { id: 2, place: "a33", minutes: 30, counted: false, got: { crystals: 100 } },
        { id: 1, place: "a33", minutes: 120, counted: true, got: { crystals: 15_000 } },
      ],
    },
    {
      key: "normalStar",
      name: "Normal Malefic Star",
      boss: true,
      fields: [{ key: "runs", label: "Runs" }, { key: "mapae", label: "Mapae Frags" }, { key: "pitched", label: "Pitched box", setting: "runsPerDrop" }],
      rates: { logs: 1, minutes: 70, runs: 30, seconds: 140, values: { mapae: { value: 2.5, total: 75, over: 30 }, pitched: { value: 15, total: 2, over: 30, runsPer: true } } },
      logs: [{ id: 3, place: "normalStar", minutes: 70, counted: true, got: { runs: 30, mapae: 75, pitched: 2 } }],
    },
  ],
};
const open = async () => {
  const s = fakeServer({ ...BASE_ROUTES, "GET /quanah/rates": BOARD, "GET /quanah/settings": QUANAH_SETTINGS_DEFAULTS, "POST /quanah/logs": undefined, "PUT /quanah/logs/:id": undefined, "DELETE /quanah/logs/:id": undefined });
  renderWithApp(<App />, "/event/quanah/rates");
  await screen.findByRole("navigation", { name: "Places" });
  return s;
};
const rows = () => screen.getAllByRole("row").map((r) => [...r.children].map((c) => c.textContent));

describe("the Quanah Rates tab", () => {
  it("3-3 first: the rate, what Settings has, the new log and the logs in the same columns; one not counted shown off", async () => {
    await open();
    expect(rows()).toEqual([
      ["", "Time", "Crystals", "Gold", ""],
      ["An hour", "", "7,500", "—", ""],
      ["Settings", "", "8,000", "10", ""],
      ["New", "", "", "", "Add"],
      ["", "30 m", "100", "", "Edit Delete"],
      ["", "2 h 00 m", "15,000", "", "Edit Delete"],
    ]);
    const ticks = screen.getAllByRole("checkbox", { name: "Count this log" }) as HTMLInputElement[];
    expect(ticks.map((t) => [t.checked, t.closest("tr")!.classList.contains("off")])).toEqual([[false, true], [true, false]]);
  });
  it("a new log is added once it has its time, its boxes then empty", async () => {
    const s = await open();
    const add = screen.getByRole("button", { name: "Add" });
    expect(add).toHaveProperty("disabled", true);
    await userEvent.type(screen.getByLabelText("Crystals"), "9,000");
    expect(screen.getByText("A log needs its time")).toBeTruthy();
    await userEvent.type(screen.getByLabelText("Hours"), "1");
    await userEvent.type(screen.getByLabelText("Minutes"), "30");
    await userEvent.click(add);
    await waitFor(() => expect(s.sent("POST", "/quanah/logs")).toEqual([{ place: "a33", minutes: 90, counted: true, got: { crystals: 9000 } }]));
    await waitFor(() => expect((screen.getByLabelText("Crystals") as HTMLInputElement).value).toBe(""));
  });
  it("a log ticked, edited (still not counted) or deleted (asked first)", async () => {
    const s = await open();
    await userEvent.click(screen.getAllByRole("checkbox", { name: "Count this log" })[0]!);
    await waitFor(() => expect(s.sent("PUT", "/quanah/logs/2")).toEqual([{ place: "a33", minutes: 30, counted: true, got: { crystals: 100 } }]));
    await userEvent.click(screen.getAllByRole("button", { name: "Edit" })[0]!);
    const crystals = screen.getAllByLabelText("Crystals")[1] as HTMLInputElement;
    expect(crystals.value).toBe("100");
    await userEvent.clear(crystals);
    await userEvent.type(crystals, "200{Enter}");
    await waitFor(() => expect((s.sent("PUT", "/quanah/logs/2") as QuanahLogInput[])[1]).toEqual({ place: "a33", minutes: 30, counted: false, got: { crystals: 200 } }));
    await waitFor(() => expect(screen.getAllByLabelText("Crystals")).toHaveLength(1));
    await userEvent.click(screen.getAllByRole("button", { name: "Delete" })[1]!);
    expect(s.sent("DELETE", "/quanah/logs/1")).toEqual([]);
    await userEvent.click(screen.getByRole("button", { name: "Delete it" }));
    await waitFor(() => expect(s.sent("DELETE", "/quanah/logs/1")).toHaveLength(1));
  });
  it("a boss: a run's time, what it gives a run, the runs a drop takes (a few so far flagged); its log needs its runs", async () => {
    await open();
    await userEvent.click(screen.getByRole("button", { name: /Normal Malefic Star/ }));
    expect(rows().slice(0, 3)).toEqual([
      ["", "Time", "Runs", "Mapae Frags", "Pitched box", ""],
      ["A run", "2:20", "", "2.5", "15 runs 2 so far", ""],
      ["Settings", "3:00", "", "3", "100 runs", ""],
    ]);
    await userEvent.type(screen.getByLabelText("Minutes"), "5");
    expect(screen.getByText("A boss's log needs its runs")).toBeTruthy();
  });
  it("All rates: a card for each place with logs, the others named; one clicked opens its log", async () => {
    await open();
    await userEvent.click(screen.getByRole("button", { name: "All rates" }));
    expect(screen.getByRole("group", { name: "3-3 (party)" }).textContent).toBe("3-3 (party)2 logs · 2 h 00 mCrystals an hour7,500");
    expect(screen.getByRole("group", { name: "Normal Malefic Star" }).textContent).toContain("Time a run2:20");
    await userEvent.click(within(screen.getByRole("group", { name: "No logs yet" })).getByRole("button", { name: "3-2 (solo)" }));
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("3-2 (solo)");
  });
});
