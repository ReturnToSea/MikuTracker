import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PitchedColumn, PitchedGrid, PitchedLogView, PitchedRow } from "../src/api/types";
import { App } from "../src/App";
import { BASE_ROUTES, fakeServer, renderWithApp } from "./server";

// Tue 20 Oct 2026, 19:00 UTC: the boss week of Thu 15 Oct.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(Date.UTC(2026, 9, 20, 19, 0)));
});
afterEach(() => vi.useRealTimers());

const column = (id: string, name: string, boss: string, bossName: string, difficulties: PitchedColumn["difficulties"], cost = 130): PitchedColumn => ({ id, name, boss, bossName, difficulties, cost, icon: null });
// Four of the ten columns, enough to see the grouping by boss.
const COLUMNS = [
  column("berserked", "Berserked", "lotus", "Lotus", ["Hard", "Extreme"]),
  column("total_control", "Total Control", "lotus", "Lotus", ["Extreme"], 480),
  column("dreamy_belt", "Dreamy Belt", "lucid", "Lucid", ["Hard"]),
  column("mitras_rage", "Mitra's Rage", "chosen_seren", "Chosen Seren", ["Hard", "Extreme"], 260),
];
const version = (name: string) => ({ name, icon: null });
function row(id: number, name: string, owned: Partial<Record<string, PitchedRow["items"][string]["owned"]>>, extra: Partial<PitchedRow> = {}): PitchedRow {
  const items = Object.fromEntries(COLUMNS.map((c) => [c.id, { version: version(c.id === "mitras_rage" ? "Mitra's Rage: Warrior" : c.name), owned: owned[c.id] ?? null }]));
  return { id, name, job: "Ren", level: 279, avatar: null, byHand: false, items, has: Object.keys(owned).length, crystals: 0, ...extra };
}
const BELT = { day: "2026-10-01", how: "crafted" as const, boss: null, difficulty: null, byHand: true };
const BERSERKED = { day: "2026-10-20", how: null, boss: null, difficulty: null, byHand: false };
const REMY = row(1, "Remy", { dreamy_belt: BELT, berserked: BERSERKED }, { crystals: 95 });
const MEOW = row(2, "Meow", {});
const GRID: PitchedGrid = { patch: "v.272", columns: COLUMNS, characters: [REMY, MEOW], counts: { berserked: 1, total_control: 0, dreamy_belt: 1, mitras_rage: 0 } };

const LOG: PitchedLogView = {
  start: "2026-10-01",
  resetsAt: new Date("2026-10-22T00:00:00.000Z"),
  bosses: { lotus: "Lotus", lucid: "Lucid", chosen_seren: "Chosen Seren" },
  choices: [
    { boss: "lotus", difficulty: "Hard" },
    { boss: "lucid", difficulty: "Hard" },
  ],
  items: { berserked: version("Berserked"), total_control: version("Total Control"), dreamy_belt: version("Dreamy Belt"), mitras_rage: version("Mitra's Rage: Warrior") },
  weeks: [
    {
      week: "2026-10-15",
      clears: [
        { boss: "lotus", difficulty: "Extreme", day: "2026-10-16", source: "bosses" },
        { boss: "chosen_seren", difficulty: "Hard", day: null, source: "log" },
      ],
      drops: [{ week: "2026-10-15", boss: "lotus", difficulty: "Extreme", item: "total_control" }],
      offers: [
        { boss: "lotus", difficulty: "Extreme", item: "berserked" },
        { boss: "chosen_seren", difficulty: "Hard", item: "mitras_rage" },
      ],
    },
    { week: "2026-10-08", clears: [{ boss: "lucid", difficulty: "Hard", day: "2026-10-09", source: "bosses" }], drops: [], offers: [{ boss: "lucid", difficulty: "Hard", item: "dreamy_belt" }] },
    { week: "2026-10-01", clears: [], drops: [], offers: [] },
  ],
  totals: [
    { boss: "lotus", difficulty: "Extreme", clears: 1, drops: ["total_control"] },
    { boss: "lucid", difficulty: "Hard", clears: 3, drops: [] },
  ],
};

function open(routes: Record<string, unknown> = {}) {
  const server = fakeServer({ ...BASE_ROUTES, "GET /pitched": GRID, "GET /pitched/:id/log": LOG, ...routes });
  renderWithApp(<App />, "/pitched");
  return server;
}
const user = () => userEvent.setup();

describe("the Pitched tab: the grid", () => {
  it("is in the rail after Bosses; the items under their bosses, each with its difficulties and cost; each character's ticks, count and crystals", async () => {
    open();
    const tabs = within(screen.getByRole("navigation", { name: "Features" })).getAllByRole("link").map((a) => a.textContent);
    expect(tabs.slice(1, 3)).toEqual(["Bosses", "Pitched"]);
    const grid = await screen.findByRole("table");
    const bosses = within(grid).getAllByRole("row")[0]!;
    expect(within(bosses).getAllByRole("columnheader").map((h) => [h.textContent, h.getAttribute("colspan")]).filter(([t]) => t)).toEqual([["Lotus", "2"], ["Lucid", "1"], ["Chosen Seren", "1"]]);
    expect(within(grid).getByRole("columnheader", { name: /Total Control/ }).textContent).toContain("480 Crystals");
    expect(within(grid).getByRole("columnheader", { name: /Berserked/ }).textContent).toContain("Hard / Extreme");
    expect(screen.getByRole("button", { name: "Remy: Dreamy Belt" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: "Meow: Dreamy Belt" }).getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByRole("button", { name: "Remy: Mitra's Rage: Warrior" })).toBeTruthy(); // the character's own version
    const remy = screen.getByRole("row", { name: /Remy/ });
    expect(remy.textContent).toContain("2/4");
    expect((screen.getByRole("spinbutton", { name: "Remy's Pitched Whisper Crystals" }) as HTMLInputElement).value).toBe(String(95));
    expect(screen.getByRole("row", { name: /Characters with it/ }).textContent).toContain("1 of 2");
  });

  it("an empty box ticks it ({}); a ticked one opens its details", async () => {
    const server = open({ "PUT /pitched/:id/items/total_control": undefined });
    await user().click(await screen.findByRole("button", { name: "Meow: Total Control" }));
    await waitFor(() => expect(server.sent("PUT", "/pitched/2/items/total_control")).toEqual([{}]));
    await user().click(screen.getByRole("button", { name: "Remy: Dreamy Belt" }));
    const details = screen.getByRole("dialog", { name: "Dreamy Belt: details" });
    expect((within(details).getByLabelText("Got it on") as HTMLInputElement).value).toBe(String("2026-10-01"));
    expect((within(details).getByLabelText("How") as HTMLInputElement).value).toBe(String("crafted"));
    expect(within(details).queryByLabelText("Which boss")).toBeNull(); // only for a drop
  });

  it("the details box: drawn at the page's top level; a click outside or ticking another box closes it; the page scrolling under its question doesn't", async () => {
    const server = open({ "PUT /pitched/:id/items/total_control": undefined });
    const u = user();
    await u.click(await screen.findByRole("button", { name: "Remy: Dreamy Belt" }));
    expect(screen.getByRole("dialog", { name: "Dreamy Belt: details" }).parentElement).toBe(document.body);
    await u.click(screen.getByRole("row", { name: /Characters with it/ })); // outside
    expect(screen.queryByRole("dialog")).toBeNull();
    await u.click(screen.getByRole("button", { name: "Remy: Dreamy Belt" }));
    await u.click(screen.getByRole("button", { name: "Meow: Total Control" })); // an empty box: ticked, the details close
    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => expect(server.sent("PUT", "/pitched/2/items/total_control")).toEqual([{}]));
    await u.click(screen.getByRole("button", { name: "Remy: Dreamy Belt" }));
    await u.click(screen.getByRole("button", { name: "Untick" }));
    fireEvent.scroll(window); // the page scrolls under the question
    expect([Boolean(screen.queryByRole("alertdialog")), Boolean(screen.queryByRole("dialog", { name: "Dreamy Belt: details" }))]).toEqual([true, true]);
    await u.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Cancel" }));
    fireEvent.scroll(window); // and with no question open, it closes the details
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("saving details: a boss drop sends its boss and difficulty; Escape closes without saving", async () => {
    const server = open({ "PUT /pitched/:id/items/berserked": undefined });
    const u = user();
    await u.click(await screen.findByRole("button", { name: "Remy: Berserked" }));
    let details = screen.getByRole("dialog", { name: "Berserked: details" });
    await u.selectOptions(within(details).getByLabelText("How"), "drop");
    expect(within(details).getAllByRole("option").map((o) => o.textContent)).toContain("Extreme Lotus");
    expect(details.textContent).toContain("Also logged as that week's drop in the Log");
    await u.selectOptions(within(details).getByLabelText("Which boss"), "lotus:Extreme");
    await u.click(within(details).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(server.sent("PUT", "/pitched/1/items/berserked")).toEqual([{ day: "2026-10-20", how: "drop", boss: "lotus", difficulty: "Extreme" }]));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await u.click(screen.getByRole("button", { name: "Remy: Berserked" }));
    details = screen.getByRole("dialog", { name: "Berserked: details" });
    await u.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(server.sent("PUT", "/pitched/1/items/berserked")).toHaveLength(1);
  });

  it("the boxes: empty, orange ~ when ticked with nothing set, green ✓ once set", async () => {
    open();
    expect((await screen.findByRole("button", { name: "Meow: Dreamy Belt" })).textContent).toBe("");
    const plain = screen.getByRole("button", { name: "Remy: Berserked" }); // ticked, nothing set
    expect([plain.textContent, plain.className.includes("partial")]).toEqual(["~", true]);
    expect(plain.getAttribute("title")).toMatch(/Click to set how and when you got it/);
    const set = screen.getByRole("button", { name: "Remy: Dreamy Belt" }); // crafted, set by hand
    expect([set.textContent, set.className.includes("has"), set.className.includes("partial")]).toEqual(["✓", true, false]);
  });

  it("untick: at once without details set by hand; with them, the page's own question (Cancel keeps it), never the browser's", async () => {
    const server = open({ "DELETE /pitched/:id/items/berserked": undefined, "DELETE /pitched/:id/items/dreamy_belt": undefined });
    const browserConfirm = vi.spyOn(window, "confirm");
    const u = user();
    await u.click(await screen.findByRole("button", { name: "Remy: Berserked" }));
    await u.click(screen.getByRole("button", { name: "Untick" }));
    await waitFor(() => expect(server.sent("DELETE", "/pitched/1/items/berserked")).toHaveLength(1));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    await u.click(screen.getByRole("button", { name: "Remy: Dreamy Belt" }));
    await u.click(screen.getByRole("button", { name: "Untick" }));
    let ask = screen.getByRole("alertdialog", { name: "Remove Dreamy Belt?" });
    expect(ask.textContent).toContain("Remy's tick and the details you set");
    // drawn at the page's top level, not inside the details box (whose box stayed over its backdrop)
    expect(screen.getByRole("dialog", { name: "Dreamy Belt: details" }).contains(ask)).toBe(false);
    expect(ask.parentElement!.parentElement).toBe(document.body);
    await u.click(within(ask).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(screen.getByRole("dialog", { name: "Dreamy Belt: details" })).toBeTruthy(); // the details stay open
    await u.click(screen.getByRole("button", { name: "Untick" }));
    await u.keyboard("{Escape}"); // Escape says no, and only to the question
    expect([screen.queryByRole("alertdialog"), Boolean(screen.queryByRole("dialog", { name: "Dreamy Belt: details" }))]).toEqual([null, true]);
    expect(server.sent("DELETE", "/pitched/1/items/dreamy_belt")).toEqual([]);
    await u.click(screen.getByRole("button", { name: "Untick" }));
    ask = screen.getByRole("alertdialog", { name: "Remove Dreamy Belt?" });
    await u.click(within(ask).getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(server.sent("DELETE", "/pitched/1/items/dreamy_belt")).toHaveLength(1));
    expect(browserConfirm).not.toHaveBeenCalled();
  });

  it("the crystals box saves on leaving it; an emptied or unchanged box isn't saved", async () => {
    const server = open({ "PUT /pitched/:id/crystals": undefined });
    const u = user();
    const box = await screen.findByRole("spinbutton", { name: "Meow's Pitched Whisper Crystals" });
    await u.clear(box);
    await u.tab();
    expect((box as HTMLInputElement).value).toBe(String(0));
    await u.clear(box);
    await u.type(box, "130{Enter}");
    await waitFor(() => expect(server.sent("PUT", "/pitched/2/crystals")).toEqual([{ count: 130 }]));
  });

  it("the crystals box: a number past what can be saved, or one the server refuses, goes back to the saved count", async () => {
    let refuse = false;
    const server = open({ "PUT /pitched/:id/crystals": () => (refuse ? new Response(JSON.stringify({ error: "Nope" }), { status: 400 }) : undefined) });
    const u = user();
    const box = (await screen.findByRole("spinbutton", { name: "Remy's Pitched Whisper Crystals" })) as HTMLInputElement;
    await u.clear(box);
    await u.type(box, "2147483648{Enter}"); // one past the most the database holds
    expect(box.value).toBe("95");
    expect(server.sent("PUT", "/pitched/1/crystals")).toEqual([]);
    refuse = true;
    await u.clear(box);
    await u.type(box, "40{Enter}");
    await waitFor(() => expect(server.sent("PUT", "/pitched/1/crystals")).toEqual([{ count: 40 }]));
    await waitFor(() => expect(box.value).toBe("95"));
  });

  it("a world with no characters says so", async () => {
    open({ "GET /pitched": { ...GRID, characters: [], counts: {} } });
    expect(await screen.findByText(/No characters on Kronos yet/)).toBeTruthy();
  });

  it("a failed save says why", async () => {
    open({ "PUT /pitched/:id/items/total_control": new Response(JSON.stringify({ error: "Nope" }), { status: 400 }) });
    await user().click(await screen.findByRole("button", { name: "Meow: Total Control" }));
    expect((await screen.findByRole("alert")).textContent).toContain("Nope");
  });
});

describe("the Pitched tab: the log", () => {
  async function openLog(routes: Record<string, unknown> = {}) {
    const server = open(routes);
    await user().click(await screen.findByRole("button", { name: "Log" }));
    await screen.findByRole("heading", { name: "Remy's pitched drops" });
    return server;
  }
  const weekLine = (label: string) => screen.getByRole("listitem", { name: label });

  it("character tabs; one line per week, newest first: the week, the drops by name, the clear count; totals", async () => {
    const server = await openLog();
    expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual(["Remy2/4 pitched", "Meow0/4 pitched"]);
    expect(within(screen.getByRole("list", { name: "Weeks" })).getAllByRole("listitem").map((l) => l.getAttribute("aria-label"))).toEqual(["Oct 15 – 21", "Oct 8 – 14", "Oct 1 – 7"]);
    const now = weekLine("Oct 15 – 21");
    expect(now.textContent).toContain("this week");
    expect(now.textContent).toContain("Total Control");
    expect(now.textContent).toContain("2 clears");
    expect(weekLine("Oct 8 – 14").textContent).toContain("no drops");
    expect(weekLine("Oct 1 – 7").textContent).toContain("—");
    expect(within(weekLine("Oct 1 – 7")).queryByRole("button", { name: "+ Drop" })).toBeNull();
    const totals = screen.getByRole("complementary", { name: "Totals" });
    expect(within(totals).getAllByRole("row").map((r) => r.textContent)).toEqual(["Extreme Lotus1 clearTotal Control", "Hard Lucid3 clearsno drop yet"]);
    await user().click(screen.getByRole("tab", { name: /Meow/ }));
    await screen.findByRole("heading", { name: "Meow's pitched drops" });
    expect(server.calls.some((c) => c.path === "/pitched/2/log")).toBe(true);
  });

  it("+ Drop: an item the character doesn't have asks whether to tick it too; one it has is logged at once", async () => {
    const server = await openLog({ "POST /pitched/:id/drops": undefined });
    const u = user();
    await u.click(within(weekLine("Oct 15 – 21")).getByRole("button", { name: "+ Drop" }));
    const menu = screen.getByRole("menu");
    expect(within(menu).getAllByRole("menuitem").map((m) => m.textContent)).toEqual(["BerserkedExtreme Lotus · has it", "Mitra's Rage: WarriorHard Chosen Seren"]);
    await u.click(within(menu).getByRole("menuitem", { name: /Berserked/ }));
    await waitFor(() => expect(server.sent("POST", "/pitched/1/drops")).toEqual([{ week: "2026-10-15", boss: "lotus", item: "berserked", tick: false }]));
    expect(screen.queryByRole("dialog")).toBeNull();
    await u.click(within(weekLine("Oct 15 – 21")).getByRole("button", { name: "+ Drop" }));
    await u.click(screen.getByRole("menuitem", { name: /Mitra's Rage/ }));
    const ask = screen.getByRole("dialog", { name: "Tick Mitra's Rage: Warrior in the grid?" });
    await u.click(within(ask).getByRole("button", { name: "Tick it too" }));
    await waitFor(() => expect(server.sent("POST", "/pitched/1/drops")).toHaveLength(2));
    expect(server.sent("POST", "/pitched/1/drops")[1]).toEqual({ week: "2026-10-15", boss: "chosen_seren", item: "mitras_rage", tick: true });
  });

  it("the ask: Escape logs nothing; Only log the drop sends tick false", async () => {
    const server = await openLog({ "POST /pitched/:id/drops": undefined });
    const u = user();
    await u.click(within(weekLine("Oct 15 – 21")).getByRole("button", { name: "+ Drop" }));
    await u.click(screen.getByRole("menuitem", { name: /Mitra's Rage/ }));
    await u.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(server.sent("POST", "/pitched/1/drops")).toEqual([]);
    await u.click(within(weekLine("Oct 15 – 21")).getByRole("button", { name: "+ Drop" }));
    await u.click(screen.getByRole("menuitem", { name: /Mitra's Rage/ }));
    await u.click(screen.getByRole("button", { name: "Only log the drop" }));
    await waitFor(() => expect(server.sent("POST", "/pitched/1/drops")).toEqual([{ week: "2026-10-15", boss: "chosen_seren", item: "mitras_rage", tick: false }]));
  });

  it("one menu open at a time, across the weeks; a click outside closes it; each drawn at the page's top level", async () => {
    await openLog();
    const u = user();
    await u.click(within(weekLine("Oct 15 – 21")).getByRole("button", { name: "+ Drop" }));
    expect(screen.getByRole("menu").parentElement).toBe(document.body);
    await u.click(within(weekLine("Oct 8 – 14")).getByRole("button", { name: "+ Drop" }));
    expect(screen.getAllByRole("menu").map((m) => m.getAttribute("aria-label"))).toEqual(["Drops for Oct 8 – 14"]);
    await u.click(within(weekLine("Oct 15 – 21")).getByRole("button", { name: "2 clears" }));
    expect([screen.queryByRole("menu"), screen.getByRole("list", { name: "Clears of Oct 15 – 21" }).parentElement]).toEqual([null, document.body]);
    await u.click(screen.getByRole("heading", { name: "Remy's pitched drops" })); // outside
    expect(screen.queryByRole("list", { name: "Clears of Oct 15 – 21" })).toBeNull();
    await u.click(within(weekLine("Oct 15 – 21")).getByRole("button", { name: "+ Drop" }));
    await u.click(within(weekLine("Oct 15 – 21")).getByRole("button", { name: "+ Drop" })); // its own button closes it
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("× on a drop removes it", async () => {
    const server = await openLog({ "DELETE /pitched/:id/drops/2026-10-15/lotus/total_control": undefined });
    await user().click(screen.getByRole("button", { name: "Remove Total Control from Oct 15 – 21" }));
    await waitFor(() => expect(server.calls.some((c) => c.method === "DELETE" && c.path === "/pitched/1/drops/2026-10-15/lotus/total_control")).toBe(true));
  });

  it("the clear count lists the week's clears; an added one has a × (asking first when drops are on it)", async () => {
    const server = await openLog({ "DELETE /pitched/:id/clears/2026-10-15/chosen_seren": undefined });
    const u = user();
    await u.click(within(weekLine("Oct 15 – 21")).getByRole("button", { name: "2 clears" }));
    const list = screen.getByRole("list", { name: "Clears of Oct 15 – 21" });
    expect(within(list).getAllByRole("listitem").map((l) => l.textContent)).toEqual(["Extreme LotusFri, Oct 16 · Bosses page", "Hard Chosen Serenday not given · added here×"]);
    await u.click(within(list).getByRole("button", { name: "Remove the Hard Chosen Seren clear" }));
    expect(screen.queryByRole("alertdialog")).toBeNull(); // no drop on it: no question
    await waitFor(() => expect(server.calls.some((c) => c.method === "DELETE" && c.path === "/pitched/1/clears/2026-10-15/chosen_seren")).toBe(true));
  });

  it("removing an added clear with drops on it asks first, in the page (Cancel keeps it)", async () => {
    const withDrop = { ...LOG, weeks: [{ ...LOG.weeks[0]!, drops: [{ week: "2026-10-15", boss: "chosen_seren", difficulty: "Hard", item: "mitras_rage" }] }, ...LOG.weeks.slice(1)] };
    const server = await openLog({ "GET /pitched/:id/log": withDrop, "DELETE /pitched/:id/clears/2026-10-15/chosen_seren": undefined });
    const browserConfirm = vi.spyOn(window, "confirm");
    const u = user();
    await u.click(within(weekLine("Oct 15 – 21")).getByRole("button", { name: "2 clears" }));
    await u.click(screen.getByRole("button", { name: "Remove the Hard Chosen Seren clear" }));
    let ask = screen.getByRole("alertdialog", { name: "Remove the Hard Chosen Seren clear?" });
    expect(ask.textContent).toContain("its drop (Mitra's Rage: Warrior) goes with it");
    await u.click(within(ask).getByRole("button", { name: "Cancel" }));
    expect(server.calls.some((c) => c.method === "DELETE")).toBe(false);
    await u.click(within(weekLine("Oct 15 – 21")).getByRole("button", { name: "2 clears" }));
    await u.click(screen.getByRole("button", { name: "Remove the Hard Chosen Seren clear" }));
    ask = screen.getByRole("alertdialog", { name: "Remove the Hard Chosen Seren clear?" });
    await u.click(within(ask).getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(server.calls.some((c) => c.method === "DELETE" && c.path === "/pitched/1/clears/2026-10-15/chosen_seren")).toBe(true));
    expect(browserConfirm).not.toHaveBeenCalled();
  });

  it("Add a clear: its week, boss and day (none after today); the server's refusal shows in the box", async () => {
    let refuse = true;
    const server = await openLog({
      "POST /pitched/:id/clears": () => (refuse ? new Response(JSON.stringify({ error: "Lucid is already cleared that week (once a week)" }), { status: 409 }) : undefined),
    });
    const u = user();
    await u.click(screen.getByRole("button", { name: "Add a clear…" }));
    const box = screen.getByRole("dialog", { name: "Add a clear" });
    expect(within(within(box).getByLabelText("Day")).getAllByRole("option").map((o) => o.textContent)).toEqual(["Not known", "Thu, Oct 15", "Fri, Oct 16", "Sat, Oct 17", "Sun, Oct 18", "Mon, Oct 19", "Tue, Oct 20"]);
    await u.selectOptions(within(box).getByLabelText("Boss"), "lucid:Hard");
    await u.click(within(box).getByRole("button", { name: "Add" }));
    expect((await within(box).findByRole("alert")).textContent).toContain("Lucid is already cleared that week (once a week)");
    refuse = false;
    await u.selectOptions(within(box).getByLabelText("Week"), "2026-10-08");
    expect(within(within(box).getByLabelText("Day")).getAllByRole("option")).toHaveLength(8); // a whole past week
    await u.selectOptions(within(box).getByLabelText("Day"), "2026-10-10");
    await u.click(within(box).getByRole("button", { name: "Add" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(server.sent("POST", "/pitched/1/clears")).toEqual([
      { week: "2026-10-15", boss: "lucid", difficulty: "Hard", day: null },
      { week: "2026-10-08", boss: "lucid", difficulty: "Hard", day: "2026-10-10" },
    ]);
  });
});
