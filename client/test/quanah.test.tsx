import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { App } from "../src/App";
import { QUANAH_PROGRESS_DEFAULTS, type QuanahItemInput, type QuanahProgressInput } from "@miku/shared";
import type { QuanahBoard, QuanahItemView, QuanahProgressBoard, QuanahStarForce } from "../src/api/types";
import { qItem } from "./quanahFixtures";
import { BASE_ROUTES, fakeServer, renderWithApp } from "./server";

const NL = { name: "QuanahLeek", job: "Night Lord" as const, level: 276, arcane: false, dawn: false };
const EMPTY: QuanahBoard = { ends: "2027-03-09T23:59:00Z", character: null, sections: [] };
const hat = qItem({ saved: { have: true, stars: 22, flames: { LUK: 6 }, potential: { rank: "legendary", lines: ["LUK +13%", "LUK +10%", null] } }, lines: { lines: 2, prime: 1 }, flameScore: 54, flameBest: 239.93 });
const ring: QuanahItemView = qItem({ key: "ring-restraint", name: "Ring of Restraint", icon: "/item-icons/1113098.png", letter: null, level: 110, starMax: 0, flames: false, potential: false, rule: "stat", ring: true, flameScore: null, flameBest: null });
const BOARD: QuanahBoard = {
  ends: "2027-03-09T23:59:00Z",
  character: { ...NL, createdAt: "2026-10-20T19:00:00.000Z" },
  sections: [
    { key: "in", title: "In Quanah", groups: [{ key: "libae", title: "Libae's Supercharged", items: [hat] }, { key: "rings", title: "Rings", items: [ring] }] },
    { key: "post", title: "Post Quanah", groups: [{ key: "eternal", title: "Eternal", items: [] }] },
  ],
};
const HAT_OPTIONS = {
  starMax: 30,
  flames: [{ stat: "LUK", values: [null, null, 27, 36, 45, 54, 63] }],
  // (line 2 can also roll Max MP %, which the picker doesn't offer)
  potential: { legendary: [[{ line: "LUK +13%", chance: 1 }], [{ line: "LUK +10%", chance: 1 }, { line: "LUK +13%", chance: 1 }, { line: "Max MP +12%", chance: 1 }], [{ line: "LUK +10%", chance: 1 }]], unique: [[{ line: "LUK +10%", chance: 1 }], [], []] },
  // the picker's (v6.2.2): its own lines and order
  picks: { legendary: [["LUK +13%", "Skill Cooldown -2 sec"], ["LUK +13%", "LUK +10%"], ["LUK +10%"]], unique: [["LUK +10%"], [], []] },
};
const mark = qItem({ key: "dawn-1012757", name: "Twilight Mark", letter: null, level: 140, starMax: 22, rule: "stat", spares: true, saved: { have: false, stars: 0, flames: {}, potential: null, copies: 2 } });
const ETERNAL = qItem({ key: "eternal-gloves", name: "Eternal Gloves", level: 250, starMax: 22, modes: [3, 3, 3, 3, 3, 3, 3] });
const ways = (names: string[]) => names.map((name, i) => ({ name, success: 0.3 + i / 100, boom: name === "Safeguard" || name === "Mode 4" ? 0 : 0.02, cost: 40 + i }));
const STARS: QuanahStarForce = { stars: [15, 16, 17, 18, 19, 20, 21].map((star) => ({ star, ways: ways(star < 18 ? ["Mode 1", "Mode 2", "Mode 3", "Safeguard"] : ["Mode 1", "Mode 2", "Mode 3", "Mode 4"]) })), run: { cost: 12_000, taps: 300, booms: 7.4 } };
const PROGRESS: QuanahProgressBoard = { progress: structuredClone(QUANAH_PROGRESS_DEFAULTS), sections: [], overall: { total: 1, left: 1, p90: 1 }, items: { "libae-hat": { cost: 4200, hours: 0.2, booms: 0 }, "dawn-1012757": { cost: 12_000, hours: 1.5, booms: 7.4 }, mapae: { cost: 700, hours: 0.1, booms: 1 } } };
const routes = (board: QuanahBoard) => ({ ...BASE_ROUTES, "GET /quanah/progress": PROGRESS, "PUT /quanah/progress": undefined, "GET /quanah/items/libae-hat/star-force": STARS, "GET /quanah/items/dawn-1012757/star-force": STARS, "PUT /quanah/items/dawn-1012757": undefined, "GET /quanah/items/dawn-1012757/options": { starMax: 22, flames: [], potential: null }, "GET /quanah": board, "GET /quanah/items/libae-hat/options": HAT_OPTIONS, "GET /quanah/items/ring-restraint/options": { starMax: 0, flames: [], potential: null }, "PUT /quanah/character": undefined, "DELETE /quanah/character": undefined, "PUT /quanah/items/libae-hat": undefined, "PUT /quanah/items/ring-restraint": undefined });

describe("event mode's rail", () => {
  it("the Event tab swaps the rail: Quanah's group (Progress, Gear, HEXA, Rates, Settings), Themes and Back", async () => {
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
      ["Rates", "/event/quanah/rates"],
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
    await userEvent.click(make);
    await waitFor(() => expect(server.sent("PUT", "/quanah/character")).toEqual([{ name: "QuanahLeek", job: "Bishop", level: 265, arcane: false, dawn: false }]));
  });
  it("a row per item: stars, the lines that count, the flame score, its copies, what it still takes", async () => {
    fakeServer(routes(BOARD));
    renderWithApp(<App />, "/event/quanah/gear");
    const row = (await screen.findByRole("button", { name: "Libae's Supercharged Hat" })).closest("tr")!;
    const cells = () => within(row).getAllByRole("cell").map((c) => c.textContent).slice(2);
    await waitFor(() => expect(cells()).toEqual(["160", "22 / 30", "L ●●●", "54 / 240", "—", "4,200", "12 min"]));
    // two of the three dots on
    expect(row.querySelectorAll(".dots span.off")).toHaveLength(1);
    expect(screen.getByText(/0 \/ 1 at 22★ 3L/)).toBeTruthy();
    expect(screen.getByText("Total to upgrade").textContent).toBe("Total to upgrade 12 min4,200 Crystals0 Mapae Fragments");
  });
  it("a row opens its editor; Save sends what's changed, as the item has it", async () => {
    const server = fakeServer(routes(BOARD));
    renderWithApp(<App />, "/event/quanah/gear");
    await userEvent.click(await screen.findByRole("button", { name: "Libae's Supercharged Hat" }));
    await screen.findByLabelText("Line 3");
    await userEvent.click(screen.getByRole("button", { name: "23 stars" }));
    await userEvent.click(screen.getByRole("button", { name: "LUK tier 7" }));
    const saves = screen.getAllByRole("button", { name: "Save" });
    await userEvent.click(saves.at(-1)!);
    await waitFor(() =>
      expect(server.sent("PUT", "/quanah/items/libae-hat")).toEqual([{ have: true, stars: 23, flames: { LUK: 7 }, potential: { rank: "legendary", lines: ["LUK +13%", "LUK +10%", null] } }]),
    );
  });
  it("the potential picker (v6.2.2): None, Unique and Legendary only; each line the server's short list in its order", async () => {
    fakeServer(routes(BOARD));
    renderWithApp(<App />, "/event/quanah/gear");
    await userEvent.click(await screen.findByRole("button", { name: "Libae's Supercharged Hat" }));
    const options = (label: string) => [...(screen.getByLabelText(label) as HTMLSelectElement).options].map((o) => o.textContent);
    await screen.findByLabelText("Line 1");
    expect(options("Rank")).toEqual(["None", "Unique", "Legendary"]);
    expect(options("Line 1")).toEqual(["—", "LUK +13%", "Skill Cooldown -2 sec"]);
    // Unique keeps only the lines it offers too
    await userEvent.selectOptions(screen.getByLabelText("Rank"), "unique");
    expect((screen.getByLabelText("Line 1") as HTMLSelectElement).value).toBe("");
    expect(options("Line 1")).toEqual(["—", "LUK +10%"]);
    // no item level box (the Mapae is Lv. 160 since v6.2.2)
    expect(screen.queryByLabelText("Item level")).toBeNull();
  });
  it("a saved line the item can roll but the picker doesn't offer shows as —", async () => {
    const odd = qItem({ saved: { have: true, stars: 0, flames: {}, potential: { rank: "legendary", lines: ["LUK +13%", "Max MP +12%", null] } } });
    fakeServer(routes({ ...BOARD, sections: [{ ...BOARD.sections[0]!, groups: [{ key: "libae", title: "Libae", items: [odd] }] }] }));
    renderWithApp(<App />, "/event/quanah/gear");
    await userEvent.click(await screen.findByRole("button", { name: "Libae's Supercharged Hat" }));
    await screen.findByLabelText("Line 2");
    expect((screen.getByLabelText("Line 2") as HTMLSelectElement).value).toBe("");
    expect((screen.getByLabelText("Line 1") as HTMLSelectElement).value).toBe("LUK +13%");
  });
  it("a ring: just its level", async () => {
    const server = fakeServer(routes(BOARD));
    renderWithApp(<App />, "/event/quanah/gear");
    await userEvent.click(await screen.findByRole("button", { name: "Ring of Restraint" }));
    await userEvent.click(within(screen.getByRole("group", { name: "Ring level" })).getByRole("button", { name: "Lv. 5" }));
    await userEvent.click(screen.getAllByRole("button", { name: "Save" }).at(-1)!);
    await waitFor(() => expect(server.sent("PUT", "/quanah/items/ring-restraint")).toEqual([{ have: true, stars: 0, flames: {}, potential: null, ring: 5 }]));
  });
  it("the Dawn and Arcane buttons save on the character", async () => {
    const server = fakeServer(routes(BOARD));
    renderWithApp(<App />, "/event/quanah/gear");
    await userEvent.click(await screen.findByRole("button", { name: "Dawn" }));
    await userEvent.click(screen.getByRole("button", { name: "Arcane" }));
    await waitFor(() => expect(server.sent("PUT", "/quanah/character")).toEqual([{ ...NL, dawn: true }, { ...NL, arcane: true }]));
  });
  it("two buttons clicked before the board reloads: the second builds on the first (both stay on)", async () => {
    let loads = 0;
    const server = fakeServer({ ...routes(BOARD), "GET /quanah": () => (++loads === 1 ? BOARD : new Promise(() => {})) });
    renderWithApp(<App />, "/event/quanah/gear");
    await userEvent.click(await screen.findByRole("button", { name: "Dawn" }));
    await userEvent.click(screen.getByRole("button", { name: "Arcane" }));
    await waitFor(() => expect(server.sent("PUT", "/quanah/character")).toEqual([{ ...NL, dawn: true }, { ...NL, dawn: true, arcane: true }]));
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
  it("an open editor keeps its unsaved edits when the board reloads with the item's figures changed (another button clicked)", async () => {
    const secondary = (lines: number) => qItem({ key: "secondary", name: "Princess No's Charm", letter: null, level: 140, starMax: 0, rule: "wse", flameScore: null, flameBest: null, flames: false, saved: { have: true, stars: 0, flames: {}, potential: { rank: "legendary", lines: ["ATT +12%", "Boss Damage +40%", null] } }, lines: { lines, prime: 1 } });
    const withSecondary = (lines: number): QuanahBoard => ({ ...BOARD, sections: [{ ...BOARD.sections[0]!, groups: [{ key: "wse", title: "Secondary · Emblem", items: [secondary(lines)] }] }, BOARD.sections[1]!] });
    let boss = false;
    const server = fakeServer({ ...routes(BOARD), "GET /quanah": () => withSecondary(boss ? 2 : 1), "PUT /quanah/character": () => void (boss = true), "GET /quanah/items/secondary/options": { starMax: 0, flames: [], potential: { legendary: [[{ line: "ATT +12%", chance: 1 }], [{ line: "Boss Damage +40%", chance: 1 }], [{ line: "ATT +9%", chance: 1 }]] }, picks: { legendary: [["ATT +12%"], ["Boss Damage +40%"], ["ATT +9%"]] } } });
    renderWithApp(<App />, "/event/quanah/gear");
    await userEvent.click(await screen.findByRole("button", { name: "Princess No's Charm" }));
    await userEvent.selectOptions(await screen.findByLabelText("Line 3", { exact: true }), "ATT +9%");
    await userEvent.click(screen.getByRole("button", { name: "Dawn" }));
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

describe("how an item is starred, on the Gear tab (v6.2.0)", () => {
  const board: QuanahBoard = { ...BOARD, sections: [{ ...BOARD.sections[0]!, groups: [{ key: "dawn", title: "Dawn", items: [mark] }] }, { ...BOARD.sections[1]!, groups: [{ key: "eternal", title: "Eternal", items: [ETERNAL] }] }] };
  const open = async () => {
    const server = fakeServer(routes(board));
    renderWithApp(<App />, "/event/quanah/gear");
    await userEvent.click(await screen.findByRole("button", { name: "Twilight Mark" }));
    await screen.findByRole("button", { name: "15★: Mode 1" });
    return server;
  };
  const save = () => userEvent.click(screen.getAllByRole("button", { name: "Save" }).at(-1)!);
  const pressed = (star: number) => screen.getAllByRole("button", { name: new RegExp(`^${star}★: `) }).map((b) => b.getAttribute("aria-pressed") === "true");
  const sent = (s: Awaited<ReturnType<typeof open>>) => s.sent("PUT", "/quanah/items/dawn-1012757") as QuanahItemInput[];
  it("a row a star from 15★, the way picked with its chances and cost; another way is asked for and saved", async () => {
    const s = await open();
    const row = screen.getByRole("button", { name: "16★: Safeguard" }).closest("tr")!;
    expect([...row.querySelectorAll("td")].slice(1).map((c) => c.textContent)).toEqual(["30.0%", "2.0%", "40"]);
    await userEvent.click(screen.getByRole("button", { name: "16★: Safeguard" }));
    expect(pressed(16)).toEqual([false, false, false, true]);
    expect([...row.querySelectorAll("td")].slice(1).map((c) => c.textContent)).toEqual(["33.0%", "0.0%", "43"]);
    await waitFor(() => expect(s.calls.some((c) => c.path.includes("/star-force") && JSON.stringify(c).includes("modes=0,3,0,0,0,0,0"))).toBe(true));
    await save();
    await waitFor(() => expect(sent(s)[0]!.modes).toEqual([0, 3, 0, 0, 0, 0, 0]));
  });
  it("Safest and No Safeguard set every star of this item", async () => {
    await open();
    await userEvent.click(screen.getByRole("button", { name: "Safest" }));
    expect([15, 18, 21].map((n) => pressed(n).indexOf(true))).toEqual([3, 3, 3]);
    await userEvent.click(screen.getByRole("button", { name: "No Safeguard" }));
    expect([15, 18, 21].map((n) => pressed(n).indexOf(true))).toEqual([0, 0, 0]);
  });
  it("its copies on hand of what it takes (itself and its booms), and what's still to farm", async () => {
    const s = await open();
    expect(screen.getByLabelText("Copies on hand").closest("label")!.textContent).toBe("Copies / 8.4");
    expect(screen.getByText(/more to farm/).textContent).toBe("12,000 Crystals · 7.4 booms · 6.4 more to farm");
    await userEvent.clear(screen.getByLabelText("Copies on hand"));
    await userEvent.type(screen.getByLabelText("Copies on hand"), "9");
    expect(screen.getByText("Unsaved changes")).toBeTruthy(); // as it's typed, so Save can be clicked right away (the review)
    expect(screen.queryByText(/more to farm/)).toBeNull();
    await save();
    await waitFor(() => expect(sent(s)[0]!.copies).toBe(9));
    expect(sent(s)[0]!.modes).toBeUndefined();
  });
  it("the Eternal boxes on hand, on the group's heading: saved with Progress's figures", async () => {
    const server = fakeServer(routes(board));
    renderWithApp(<App />, "/event/quanah/gear");
    const rare = await screen.findByLabelText("Eternal boxes on hand: gloves, cape or shoes");
    await userEvent.clear(rare);
    await userEvent.type(rare, "2{Enter}");
    await waitFor(() => expect((server.sent("PUT", "/quanah/progress") as QuanahProgressInput[])[0]).toMatchObject({ rareBoxes: 2, boxes: 0 }));
  });
  it("a secondary's double prime: ATT only, or ATT and Boss with so many Boss lines", async () => {
    const charm = qItem({ key: "secondary", name: "Princess No's Charm", letter: null, starMax: 0, flames: false, rule: "wse", bossBox: true, saved: { have: true, stars: 0, flames: {}, potential: null } });
    const server = fakeServer({ ...routes({ ...board, sections: [{ ...board.sections[0]!, groups: [{ key: "wse", title: "WSE", items: [charm] }] }] }), "GET /quanah/items/secondary/options": { starMax: 0, flames: [], potential: {} }, "PUT /quanah/items/secondary": undefined });
    renderWithApp(<App />, "/event/quanah/gear");
    await userEvent.click(await screen.findByRole("button", { name: "Princess No's Charm" }));
    await userEvent.click(await screen.findByRole("button", { name: "ATT and Boss" }));
    await userEvent.selectOptions(screen.getByLabelText("Most Boss lines"), "2");
    await save();
    await waitFor(() => expect((server.sent("PUT", "/quanah/items/secondary") as QuanahItemInput[])[0]!.bossMax).toBe(2));
  });
});
