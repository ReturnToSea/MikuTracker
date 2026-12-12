import { QUANAH_PROGRESS_DEFAULTS, QUANAH_SETTINGS_DEFAULTS } from "@miku/shared";
import { QueryClient } from "@tanstack/react-query";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import type { ErdaBoard, ErdaNodeView, QuanahBoard } from "../src/api/types";
import { App } from "../src/App";
import { at, doneShare, hoursLeft, hoursText, letterOf, mesoText, multiLevel, nthOf, pictureOf, spendText, splitSums, stoneSize } from "../src/lib/erdaLink";
import { BASE_ROUTES, fakeServer, renderWithApp } from "./server";

// An Erel Light's Quanah HEXA tab: its Erda Link (v6.3.0).

const stone = (o: Partial<ErdaNodeView> & { index: number; name: string }): ErdaNodeView => ({ kind: "rush", x: 900, y: 900, links: [], needs: { all: [], one: [], text: "the core" }, min: 0, max: 1, now: 0, want: 1, playable: true, unlocked: true, icon: null, iconOff: null, gives: { now: "", want: "" }, left: { erda: 0, frags: 0, meso: 0 }, ...o });
const NODES: ErdaNodeView[] = [
  stone({ index: 1, name: "Fall of Melin", kind: "origin", min: 1, max: 30, now: 1, want: 30, x: 900, y: 450, gives: { now: "Slashes with the Spear of Light", want: "" }, left: { erda: 149, frags: 4415, meso: 0 } }),
  stone({ index: 2, name: "Ignore Defense", x: 1170, y: 720, now: 1, want: 1, icon: "/item-icons/erda/rush-30.png", iconOff: "/item-icons/erda/rush-30-off.png" }),
  stone({ index: 3, name: "Ignore Defense", x: 1260, y: 720, links: [2], now: 0, want: 1, unlocked: true, needs: { all: [], one: ["Ignore Defense"], text: "next to Ignore Defense" }, left: { erda: 1, frags: 50, meso: 0 } }),
  stone({ index: 4, name: "Eternal Guardian", kind: "half", max: 15, x: 1440, y: 720, now: 4, want: 15, needs: { all: ["Ignore Defense", "Ignore Defense", "Ignore Defense"], one: [], text: "all of Ignore Defense, Ignore Defense, Ignore Defense" } }),
  stone({ index: 5, name: "Eternal Guardian", kind: "half", max: 15, x: 1440, y: 900, now: 0, want: 15 }),
  stone({ index: 6, name: "SHINE Spear of Lugh", kind: "ultimate", max: 30, now: 9, want: 30, needs: { all: [], one: [], text: "the light system (not tracked)" } }),
  stone({ index: 800, name: "SHINE Stone 1", kind: "shine", max: 20, x: null, y: null, now: 10, want: 16, icon: "/item-icons/erda/runestone-2.png", gives: { now: "Boss Damage +10%, STR +500", want: "Boss Damage +25%, STR +1300" }, left: { erda: 0, frags: 1708, meso: 21_779_000_000 } }),
  stone({ index: 804, name: "SHINE Stone 5", kind: "shine", max: 20, x: null, y: null, want: 0, playable: false, unlocked: false, needs: { all: [], one: [], text: "not in the game yet" } }),
];
const BOARD: ErdaBoard = { level: 281, nodes: NODES, spent: { erda: 35, frags: 720, meso: 0 }, left: { erda: 1530, frags: 48_720, meso: 91_300_000_000 }, owned: 0, background: null };
const EREL: QuanahBoard = { ends: "2027-03-09T23:59:00Z", character: { name: "RemyLight", job: "Erel Light", level: 281, arcane: false, dawn: false, createdAt: "2026-12-09T12:00:00.000Z" }, sections: [] };
const routes = (more: Record<string, unknown> = {}) => ({ ...BASE_ROUTES, "GET /quanah": EREL, "GET /quanah/erda-link": BOARD, "GET /quanah/settings": QUANAH_SETTINGS_DEFAULTS, "GET /quanah/progress": { progress: QUANAH_PROGRESS_DEFAULTS, sections: [], overall: { total: 1, left: 1, p90: 1 }, items: {} }, "PUT /quanah/erda-link/level": undefined, "PUT /quanah/erda-link/want": undefined, "PUT /quanah/erda-link/owned": undefined, ...more });

describe("the Erda Link tab's helpers", () => {
  it("costs as said: fragments, Sol Erda, meso short; done or nothing yet; % complete by fragments", () => {
    expect(spendText({ erda: 78, frags: 2007, meso: 0 })).toBe("2,007 fragments · 78 Sol Erda");
    expect(spendText({ erda: 0, frags: 1708.4, meso: 21_779_000_000 })).toBe("1,708 fragments · 0 Sol Erda · 21.8B meso");
    expect([spendText({ erda: 0, frags: 0, meso: 0 }), spendText({ erda: 0, frags: 0, meso: 0 }, "nothing yet")]).toEqual(["done", "nothing yet"]);
    expect([mesoText(16_000_000), mesoText(1_053_000_000)]).toEqual(["16M", "1.1B"]);
    expect(doneShare({ erda: 0, frags: 250, meso: 0 }, { erda: 0, frags: 750, meso: 0 })).toBe(0.25);
    expect(doneShare({ erda: 0, frags: 0, meso: 0 }, { erda: 0, frags: 0, meso: 0 })).toBe(1);
  });
  it("the hours of what's still needed (less what's owned) at each rate", () => {
    expect(hoursLeft({ erda: 0, frags: 1000, meso: 0 }, 100, [{ name: "A", hexa: 900 }, { name: "B", hexa: 100 }])).toEqual([{ name: "A", hours: 1 }, { name: "B", hours: 9 }]);
    expect(hoursLeft({ erda: 0, frags: 100, meso: 0 }, 500, [{ name: "A", hexa: 50 }])[0]!.hours).toBe(0);
    expect([hoursText(0.01), hoursText(9.4), hoursText(123.4)]).toEqual(["0 h", "9.4 h", "123 h"]);
  });
  it("the tree: a stone's place inside the board at a scale; sizes; pictures and letters", () => {
    expect(at({ x: 900, y: 450 }, 0.5)).toEqual({ left: 390, top: 165 });
    expect([stoneSize("origin"), stoneSize("ultimate"), stoneSize("boost"), stoneSize("rush")]).toEqual([31, 44, 38, 32]);
    expect(pictureOf(NODES[1]!)).toBe("/item-icons/erda/rush-30.png");
    expect(pictureOf({ ...NODES[1]!, now: 0 })).toBe("/item-icons/erda/rush-30-off.png");
    expect(pictureOf(NODES[6]!)).toBe("/item-icons/erda/runestone-2.png");
    expect([letterOf("SHINE Spear of Lugh"), letterOf("Fall of Melin"), letterOf("Ignore Defense +2%")]).toEqual(["SO", "FO", "ID"]);
  });
  it("the list: groups of multi-level stones, a split skill's halves added, which of two of a name", () => {
    expect(multiLevel(NODES).map((g) => [g.title, g.nodes.map((n) => n.index)])).toEqual([["Skill stones", [1]], ["Ultimates", [6]], ["Split skills (two stones of 15)", [4, 5]], ["SHINE Stones", [800, 804]]]);
    expect(splitSums(NODES)).toEqual([{ name: "Eternal Guardian", now: 4, want: 30 }]);
    expect([nthOf(NODES[3]!, NODES), nthOf(NODES[4]!, NODES), nthOf(NODES[0]!, NODES)]).toEqual([" (1)", " (2)", ""]);
  });
});

describe("the Erda Link tab", () => {
  const open = async (more: Record<string, unknown> = {}) => {
    const s = fakeServer(routes(more));
    renderWithApp(<App />, "/event/quanah/hexa");
    await screen.findByRole("region", { name: "Erda Link tree" });
    return s;
  };
  it("an Erel Light gets the tree (not the HEXA page): each stone with its level, leveled ones lit, SHINE Stone 5 not selectable", async () => {
    await open();
    const tree = within(screen.getByRole("region", { name: "Erda Link tree" }));
    expect(tree.getByRole("button", { name: "Ignore Defense (1): 1 / 1" }).classList.contains("lit")).toBe(true);
    expect(tree.getByRole("button", { name: "Ignore Defense (2): 0 / 1" }).classList.contains("lit")).toBe(false);
    expect(tree.getByRole("button", { name: "SHINE Stone 5: not in the game yet" })).toHaveProperty("disabled", true);
    // a stone without its picture downloaded: its letters
    expect(tree.getByRole("button", { name: "Fall of Melin: 1 / 30" }).textContent).toContain("FO");
  });
  it("clicking a stone shows it in the panel: its levels, what it gives, what's left, what it needs", async () => {
    await open();
    await userEvent.click(screen.getByRole("button", { name: "SHINE Stone 1: 10 / 20" }));
    const panel = within(screen.getByRole("region", { name: "Stone" }));
    expect((panel.getByLabelText("Level now") as HTMLInputElement).value).toBe("10");
    expect((panel.getByLabelText("Level wanted") as HTMLInputElement).value).toBe("16");
    expect(panel.getByText(/Boss Damage \+10%, STR \+500/)).toBeTruthy();
    expect(panel.getByText(/1,708 fragments · 0 Sol Erda · 21\.8B meso/)).toBeTruthy();
    expect(panel.getByText(/on average/)).toBeTruthy();
  });
  it("a level changed is sent; one more and one less send the next level", async () => {
    const s = await open();
    await userEvent.click(screen.getByRole("button", { name: "Eternal Guardian (1): 4 / 15" }));
    const panel = within(screen.getByRole("region", { name: "Stone" }));
    await userEvent.click(panel.getByRole("button", { name: "Level now: one more" }));
    const box = panel.getByLabelText("Level wanted");
    await userEvent.clear(box);
    await userEvent.type(box, "12{Enter}");
    await waitFor(() => expect(s.sent("PUT", "/quanah/erda-link/level")).toEqual([{ node: 4, field: "now", level: 5 }, { node: 4, field: "want", level: 12 }]));
  });
  it("a one-level stone: Have it / Not yet, Want it / Not wanted", async () => {
    const s = await open();
    await userEvent.click(screen.getByRole("button", { name: "Ignore Defense (2): 0 / 1" }));
    const panel = within(screen.getByRole("region", { name: "Stone" }));
    expect(panel.getByRole("button", { name: "Level wanted" }).textContent).toBe("Want it");
    await userEvent.click(panel.getByRole("button", { name: "Level now" }));
    await waitFor(() => expect(s.sent("PUT", "/quanah/erda-link/level")).toEqual([{ node: 3, field: "now", level: 1 }]));
  });
  it("lowering one others need: the server's question in the panel; Lower them too sends it again with confirm, Cancel nothing", async () => {
    let first = true;
    const s = await open({ "PUT /quanah/erda-link/level": () => (first ? ((first = false), new Response(JSON.stringify({ error: "Also lowers: Eternal Guardian" }), { status: 409 })) : undefined) });
    await userEvent.click(screen.getByRole("button", { name: "Ignore Defense (1): 1 / 1" }));
    const panel = within(screen.getByRole("region", { name: "Stone" }));
    await userEvent.click(panel.getByRole("button", { name: "Level now" }));
    const ask = await panel.findByRole("alertdialog");
    expect(ask.textContent).toContain("Also lowers: Eternal Guardian.");
    expect(screen.queryByRole("alert")).toBeNull(); // (a question, not an error)
    await userEvent.click(within(ask).getByRole("button", { name: "Lower them too" }));
    await waitFor(() => expect(s.sent("PUT", "/quanah/erda-link/level")).toEqual([{ node: 2, field: "now", level: 0 }, { node: 2, field: "now", level: 0, confirm: true }]));
    expect(panel.queryByRole("alertdialog")).toBeNull();
  });
  it("picking another stone drops a pending question (the review: it would lower the first one)", async () => {
    await open({ "PUT /quanah/erda-link/level": () => new Response(JSON.stringify({ error: "Also lowers: Eternal Guardian" }), { status: 409 }) });
    await userEvent.click(screen.getByRole("button", { name: "Ignore Defense (1): 1 / 1" }));
    const panel = within(screen.getByRole("region", { name: "Stone" }));
    await userEvent.click(panel.getByRole("button", { name: "Level now" }));
    await panel.findByRole("alertdialog");
    await userEvent.click(screen.getByRole("button", { name: "Fall of Melin: 1 / 30" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });
  it("an Erel Light never gets a HEXA board loaded before (another class's, in the same visit: the review)", async () => {
    fakeServer(routes());
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    qc.setQueryData(["quanah", "hexa"], { known: false });
    renderWithApp(<App />, "/event/quanah/hexa", qc);
    await screen.findByRole("region", { name: "Erda Link tree" });
    expect(screen.queryByText(/isn't in the figures yet/)).toBeNull();
  });
  it("no lines of our own on the tree (the background art has the game's: the owner)", async () => {
    await open();
    expect(screen.getByRole("region", { name: "Erda Link tree" }).querySelector("svg, polyline, line")).toBeNull();
  });
  it("a one-level stone already had: its Wanted toggle is off (it can't be wanted less than had: the review)", async () => {
    await open();
    await userEvent.click(screen.getByRole("button", { name: "Ignore Defense (1): 1 / 1" }));
    expect(within(screen.getByRole("region", { name: "Stone" })).getByRole("button", { name: "Level wanted" })).toHaveProperty("disabled", true);
  });
  it("a question that comes back after another stone was picked still shows, with its own stone picked again (the review)", async () => {
    let release = () => {};
    const late = new Promise<void>((r) => (release = r));
    await open({ "PUT /quanah/erda-link/level": async (body: { node: number }) => (body.node === 2 ? (await late, new Response(JSON.stringify({ error: "Also lowers: Eternal Guardian" }), { status: 409 })) : undefined) });
    await userEvent.click(screen.getByRole("button", { name: "Ignore Defense (1): 1 / 1" }));
    await userEvent.click(within(screen.getByRole("region", { name: "Stone" })).getByRole("button", { name: "Level now" }));
    await userEvent.click(screen.getByRole("button", { name: "Fall of Melin: 1 / 30" }));
    await userEvent.click(within(screen.getByRole("region", { name: "Stone" })).getByRole("button", { name: "Level now: one more" }));
    release();
    const panel = within(screen.getByRole("region", { name: "Stone" }));
    expect((await panel.findByRole("alertdialog")).textContent).toContain("Also lowers: Eternal Guardian.");
    expect(panel.getByText(/^Ignore Defense/)).toBeTruthy();
  });
  it("a wanted level under the level now can't be typed: the box goes back, nothing sent (the review)", async () => {
    const s = await open();
    await userEvent.click(screen.getByRole("button", { name: "Eternal Guardian (1): 4 / 15" }));
    const box = within(screen.getByRole("region", { name: "Stone" })).getByLabelText("Level wanted");
    await userEvent.clear(box);
    await userEvent.type(box, "2{Enter}");
    expect((box as HTMLInputElement).value).toBe("15");
    expect(s.sent("PUT", "/quanah/erda-link/level")).toEqual([]);
  });
  it("a refused change puts the box back to what's saved, under the question and after Cancel (the review)", async () => {
    await open({ "PUT /quanah/erda-link/level": () => new Response(JSON.stringify({ error: "Also lowers: Sentinel Rise" }), { status: 409 }) });
    await userEvent.click(screen.getByRole("button", { name: "Eternal Guardian (1): 4 / 15" }));
    const panel = within(screen.getByRole("region", { name: "Stone" }));
    await userEvent.clear(panel.getByLabelText("Level now"));
    await userEvent.type(panel.getByLabelText("Level now"), "0{Enter}");
    await userEvent.click(within(await panel.findByRole("alertdialog")).getByRole("button", { name: "Cancel" }));
    expect((panel.getByLabelText("Level now") as HTMLInputElement).value).toBe("4");
  });
  it("one more / one less are off while a change is saving (quick clicks would send the same level: the review)", async () => {
    await open({ "PUT /quanah/erda-link/level": () => new Promise(() => {}) });
    await userEvent.click(screen.getByRole("button", { name: "Eternal Guardian (1): 4 / 15" }));
    const panel = within(screen.getByRole("region", { name: "Stone" }));
    await userEvent.click(panel.getByRole("button", { name: "Level now: one more" }));
    await waitFor(() => expect(panel.getByRole("button", { name: "Level now: one more" })).toHaveProperty("disabled", true));
  });
  it("a level's error goes when another stone is picked (the review)", async () => {
    await open({ "PUT /quanah/erda-link/level": () => new Response(JSON.stringify({ error: "Needs Lv. 270, 2 boost stones" }), { status: 400 }) });
    await userEvent.click(screen.getByRole("button", { name: "Eternal Guardian (1): 4 / 15" }));
    await userEvent.click(within(screen.getByRole("region", { name: "Stone" })).getByRole("button", { name: "Level now: one more" }));
    expect((await screen.findByRole("alert")).textContent).toContain("Needs Lv. 270, 2 boost stones");
    await userEvent.click(screen.getByRole("button", { name: "Fall of Melin: 1 / 30" }));
    expect(screen.queryByRole("alert")).toBeNull();
  });
  it("the summary: % complete, spent and left (the SHINE Stones' meso), Want everything / as now, the owned and the hours", async () => {
    const s = await open();
    const sum = within(screen.getByRole("region", { name: "Summary" }));
    expect(sum.getByRole("img").getAttribute("aria-label")).toBe("1% complete");
    expect(sum.getByText(/48,720 fragments · 1,530 Sol Erda · 91\.3B meso/)).toBeTruthy();
    expect(sum.getByText("54 h")).toBeTruthy(); // 48,720 ÷ Settings' 900 (fragment-focused Battlesim)
    expect(sum.getByText("Proving Fields 1-1 / 1-2")).toBeTruthy(); // (named as on the HEXA tab)
    await userEvent.click(sum.getByRole("button", { name: "Want as now" }));
    const owned = sum.getByLabelText("Fragments owned");
    await userEvent.clear(owned);
    await userEvent.type(owned, "1200{Enter}");
    await waitFor(() => expect([s.sent("PUT", "/quanah/erda-link/want"), s.sent("PUT", "/quanah/erda-link/owned")]).toEqual([[{ want: "now" }], [{ owned: 1200 }]]));
  });
  it("the list: the multi-level stones' levels now → wanted, a split skill's added; a row picks its stone", async () => {
    await open();
    const list = within(screen.getByRole("region", { name: "Multi-level stones" }));
    expect(list.getByText("Eternal Guardian: 4 → 30 / 30")).toBeTruthy();
    await userEvent.click(list.getByRole("button", { name: /SHINE Spear of Lugh/ }));
    expect(within(screen.getByRole("region", { name: "Stone" })).getByText("the light system (not tracked)", { exact: false })).toBeTruthy();
  });
});
