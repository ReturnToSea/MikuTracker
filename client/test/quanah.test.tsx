import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { App } from "../src/App";
import type { QuanahBoard, QuanahItemView } from "../src/api/types";
import { qItem } from "./quanahFixtures";
import { BASE_ROUTES, fakeServer, renderWithApp } from "./server";

const NL = { name: "QuanahLeek", job: "Night Lord" as const, level: 276, build: "EU" as const, arcane: false, dawn: false, wseBoss: false };
const EMPTY: QuanahBoard = { ends: "2027-03-09T23:59:00Z", character: null, sections: [], build: null };
const hat = qItem({ saved: { have: true, stars: 22, flames: { LUK: 6 }, potential: { rank: "legendary", lines: ["LUK +13%", "LUK +10%", null] }, skills: ["Registry", "White Hole", null], jewels: 2 }, lines: { lines: 2, prime: 1 }, flameScore: 54, flameBest: 239.93 });
const ring: QuanahItemView = qItem({ key: "ring-restraint", name: "Ring of Restraint", icon: "/item-icons/1113098.png", letter: null, level: 110, starMax: 0, flames: false, potential: false, rule: "stat", skills: false, ring: true, flameScore: null, flameBest: null });
const BOARD: QuanahBoard = {
  ends: "2027-03-09T23:59:00Z",
  character: { ...NL, createdAt: "2026-10-20T19:00:00.000Z" },
  sections: [
    { key: "in", title: "In Quanah", groups: [{ key: "libae", title: "Libae's Supercharged", items: [hat] }, { key: "rings", title: "Rings", items: [ring] }] },
    { key: "post", title: "Post Quanah", groups: [{ key: "eternal", title: "Eternal", items: [] }] },
  ],
  build: { have: 2, lines: [{ skill: "Registry", have: 1, need: 3 }, { skill: "White Hole", have: 1, need: 3 }] },
};
const HAT_OPTIONS = {
  starMax: 30,
  flames: [{ stat: "LUK", values: [null, null, 27, 36, 45, 54, 63] }],
  potential: { legendary: [[{ line: "LUK +13%", chance: 1 }], [{ line: "LUK +10%", chance: 1 }, { line: "LUK +13%", chance: 1 }], [{ line: "LUK +10%", chance: 1 }]], unique: [[{ line: "LUK +10%", chance: 1 }], [], []] },
  skills: ["Registry", "White Hole", "Dimensional Leap"],
};
const routes = (board: QuanahBoard) => ({ ...BASE_ROUTES, "GET /quanah": board, "GET /quanah/items/libae-hat/options": HAT_OPTIONS, "GET /quanah/items/ring-restraint/options": { starMax: 0, flames: [], potential: null, skills: null }, "PUT /quanah/character": undefined, "DELETE /quanah/character": undefined, "PUT /quanah/items/libae-hat": undefined, "PUT /quanah/items/ring-restraint": undefined });

describe("event mode's rail", () => {
  it("the Event tab swaps the rail: Quanah's group (Progress, Gear, HEXA, Settings), Themes and Back", async () => {
    fakeServer(routes(EMPTY));
    renderWithApp(<App />);
    await userEvent.click(screen.getByRole("link", { name: "Event" }));
    const rail = within(screen.getByRole("navigation", { name: "Event" }));
    expect(screen.queryByRole("navigation", { name: "Features" })).toBeNull();
    expect(rail.getAllByRole("link").map((l) => [l.textContent!.replace("▾", "").trim(), l.getAttribute("href")])).toEqual([
      ["Quanah", "/event/quanah"],
      ["Progress", "/event/quanah/progress"],
      ["Gear", "/event/quanah/gear"],
      ["HEXA", "/event/quanah/hexa"],
      ["Settings", "/event/quanah/settings"],
      ["Themes", "/event/themes"],
      ["Back", "/"],
    ]);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Quanah Progress");
    // event mode's boxes are solid (the normal app's aren't)
    expect(document.querySelector(".app")!.classList.contains("event-mode")).toBe(true);
    // Themes stays in event mode; Back goes home, to the normal rail
    await userEvent.click(rail.getByRole("link", { name: "Themes" }));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Themes");
    expect(screen.getByRole("navigation", { name: "Event" })).toBeTruthy();
    await userEvent.click(within(screen.getByRole("navigation", { name: "Event" })).getByRole("link", { name: "Back" }));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Home");
    expect(screen.getByRole("navigation", { name: "Features" })).toBeTruthy();
    expect(document.querySelector(".app")!.classList.contains("event-mode")).toBe(false);
  });
  it("any other event address goes to Quanah's Progress tab", async () => {
    fakeServer(routes(EMPTY));
    renderWithApp(<App />, "/event/nothing");
    await waitFor(() => expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Quanah Progress"));
  });
});

describe("the Quanah Gear tab", () => {
  it("with no character: a form to make one, sent as typed", async () => {
    const server = fakeServer(routes(EMPTY));
    renderWithApp(<App />, "/event/quanah/gear");
    const make = await screen.findByRole("button", { name: "Make my Quanah character" });
    expect(make).toHaveProperty("disabled", true); // no name yet
    await userEvent.type(screen.getByLabelText("Name"), "QuanahLeek");
    await userEvent.selectOptions(screen.getByLabelText("Class"), "Bishop");
    await userEvent.clear(screen.getByLabelText("Level"));
    await userEvent.type(screen.getByLabelText("Level"), "265");
    await userEvent.click(screen.getByRole("button", { name: "NA" }));
    await userEvent.click(make);
    await waitFor(() => expect(server.sent("PUT", "/quanah/character")).toEqual([{ name: "QuanahLeek", job: "Bishop", level: 265, build: "NA", arcane: false, dawn: false, wseBoss: false }]));
  });
  it("a row per item: stars, the lines that count, the flame score, skill lines, jewels; hours as — until worked out", async () => {
    fakeServer(routes(BOARD));
    renderWithApp(<App />, "/event/quanah/gear");
    const row = (await screen.findByRole("button", { name: "Libae's Supercharged Hat" })).closest("tr")!;
    const cells = within(row).getAllByRole("cell").map((c) => c.textContent);
    expect(cells.slice(2)).toEqual(["160", "22 / 30", "L ●●●", "54 / 240", "RegistryWhite Hole—", "2 / 3", "—"]);
    // two of the three dots on
    expect(row.querySelectorAll(".dots span.off")).toHaveLength(1);
    expect(screen.getByText(/0 \/ 1 at 22★ 3L/)).toBeTruthy();
    expect(screen.getByText(/EU build: 2 \/ 18 lines/)).toBeTruthy();
    expect(screen.getByText("Total to finish").textContent).toContain("— h");
  });
  it("a row opens its editor; Save sends what's changed, as the item has it", async () => {
    const server = fakeServer(routes(BOARD));
    renderWithApp(<App />, "/event/quanah/gear");
    await userEvent.click(await screen.findByRole("button", { name: "Libae's Supercharged Hat" }));
    await screen.findByLabelText("Line 3");
    await userEvent.click(screen.getByRole("button", { name: "23 stars" }));
    await userEvent.selectOptions(screen.getByLabelText("Skill line 3"), "Dimensional Leap");
    await userEvent.click(screen.getByRole("button", { name: "LUK tier 7" }));
    const saves = screen.getAllByRole("button", { name: "Save" });
    await userEvent.click(saves.at(-1)!);
    await waitFor(() =>
      expect(server.sent("PUT", "/quanah/items/libae-hat")).toEqual([{ have: true, stars: 23, flames: { LUK: 7 }, potential: { rank: "legendary", lines: ["LUK +13%", "LUK +10%", null] }, skills: ["Registry", "White Hole", "Dimensional Leap"], jewels: 2 }]),
    );
  });
  it("a ring: just its level", async () => {
    const server = fakeServer(routes(BOARD));
    renderWithApp(<App />, "/event/quanah/gear");
    await userEvent.click(await screen.findByRole("button", { name: "Ring of Restraint" }));
    await userEvent.click(within(screen.getByRole("group", { name: "Ring level" })).getByRole("button", { name: "Lv. 5" }));
    await userEvent.click(screen.getAllByRole("button", { name: "Save" }).at(-1)!);
    await waitFor(() => expect(server.sent("PUT", "/quanah/items/ring-restraint")).toEqual([{ have: true, stars: 0, flames: {}, potential: null, ring: 5 }]));
  });
  it("the Dawn, Boss % and Arcane buttons save on the character", async () => {
    const server = fakeServer(routes(BOARD));
    renderWithApp(<App />, "/event/quanah/gear");
    await userEvent.click(await screen.findByRole("button", { name: "Dawn" }));
    await userEvent.click(screen.getByRole("button", { name: "Boss % counts" }));
    await userEvent.click(screen.getByRole("button", { name: "Arcane" }));
    await waitFor(() => expect(server.sent("PUT", "/quanah/character")).toEqual([{ ...NL, dawn: true }, { ...NL, wseBoss: true }, { ...NL, arcane: true }]));
  });
  it("two buttons clicked before the board reloads: the second builds on the first (both stay on)", async () => {
    let loads = 0;
    const server = fakeServer({ ...routes(BOARD), "GET /quanah": () => (++loads === 1 ? BOARD : new Promise(() => {})) });
    renderWithApp(<App />, "/event/quanah/gear");
    await userEvent.click(await screen.findByRole("button", { name: "Dawn" }));
    await userEvent.click(screen.getByRole("button", { name: "Boss % counts" }));
    await waitFor(() => expect(server.sent("PUT", "/quanah/character")).toEqual([{ ...NL, dawn: true }, { ...NL, dawn: true, wseBoss: true }]));
  });
  it("the character form keeps what's typed when the board reloads (a button clicked)", async () => {
    fakeServer(routes(BOARD));
    renderWithApp(<App />, "/event/quanah/gear");
    const name = await screen.findByLabelText("Name");
    await userEvent.clear(name);
    await userEvent.type(name, "Renamed");
    await userEvent.click(screen.getByRole("button", { name: "Dawn" }));
    await waitFor(() => expect(screen.getAllByRole("button", { name: "Save" })[0]).toBeTruthy());
    expect((screen.getByLabelText("Name") as HTMLInputElement).value).toBe("Renamed");
  });
  it("the class can't be changed once the character is made", async () => {
    fakeServer(routes(BOARD));
    renderWithApp(<App />, "/event/quanah/gear");
    expect(await screen.findByLabelText("Class")).toHaveProperty("disabled", true);
  });
  it("an open editor keeps its unsaved edits when the board reloads with the item's figures changed (Boss % counts)", async () => {
    const secondary = (lines: number) => qItem({ key: "secondary", name: "Princess No's Charm", letter: null, level: 140, starMax: 0, rule: "wse", skills: false, flameScore: null, flameBest: null, flames: false, saved: { have: true, stars: 0, flames: {}, potential: { rank: "legendary", lines: ["ATT +12%", "Boss Damage +40%", null] } }, lines: { lines, prime: 1 } });
    const withSecondary = (lines: number): QuanahBoard => ({ ...BOARD, sections: [{ ...BOARD.sections[0]!, groups: [{ key: "wse", title: "Secondary · Emblem", items: [secondary(lines)] }] }, BOARD.sections[1]!] });
    let boss = false;
    const server = fakeServer({ ...routes(BOARD), "GET /quanah": () => withSecondary(boss ? 2 : 1), "PUT /quanah/character": () => void (boss = true), "GET /quanah/items/secondary/options": { starMax: 0, flames: [], potential: { legendary: [[{ line: "ATT +12%", chance: 1 }], [{ line: "Boss Damage +40%", chance: 1 }], [{ line: "ATT +9%", chance: 1 }]] }, skills: null } });
    renderWithApp(<App />, "/event/quanah/gear");
    await userEvent.click(await screen.findByRole("button", { name: "Princess No's Charm" }));
    await userEvent.selectOptions(await screen.findByLabelText("Line 3", { exact: true }), "ATT +9%");
    await userEvent.click(screen.getByRole("button", { name: "Boss % counts" }));
    await waitFor(() => expect(server.calls.filter((c) => c.method === "GET" && c.path === "/quanah")).toHaveLength(2));
    await waitFor(() => expect(within(screen.getByText("Princess No's Charm", { selector: "button" }).closest("tr")!).getByTitle(/2 line/)).toBeTruthy());
    expect(screen.getByText("Unsaved changes")).toBeTruthy();
    expect((screen.getByLabelText("Line 3", { exact: true }) as HTMLSelectElement).value).toBe("ATT +9%");
  });
  it("deleting asks first, in the page", async () => {
    const server = fakeServer(routes(BOARD));
    renderWithApp(<App />, "/event/quanah/gear");
    await userEvent.click(await screen.findByRole("button", { name: "Delete…" }));
    const ask = screen.getByRole("group", { name: "Delete the Quanah character?" });
    expect(ask.textContent).toContain("Delete QuanahLeek and all of its gear?");
    await userEvent.click(within(ask).getByRole("button", { name: "Keep" }));
    expect(server.sent("DELETE", "/quanah/character")).toEqual([]);
    await userEvent.click(screen.getByRole("button", { name: "Delete…" }));
    await userEvent.click(within(screen.getByRole("group", { name: "Delete the Quanah character?" })).getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(server.sent("DELETE", "/quanah/character")).toHaveLength(1));
  });
});
