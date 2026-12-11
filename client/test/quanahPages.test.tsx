import { HEXA_DEFAULTS, QUANAH_BOSSES, QUANAH_PROGRESS_DEFAULTS, QUANAH_SETTINGS_DEFAULTS, type QuanahProgressInput, type QuanahSettingsInput } from "@miku/shared";
import { focusManager } from "@tanstack/react-query";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { App } from "../src/App";
import type { QuanahBoard, QuanahBossView, QuanahProgressBoard } from "../src/api/types";
import { BOARD as HEXA } from "./hexaFixtures";
import { BASE_ROUTES, fakeServer, renderWithApp } from "./server";

// Quanah's Progress, Settings and HEXA tabs (v6.1.0): what's shown and what's sent. The numbers are the server's
// (tested there).

const NL = { name: "QuanahLeek", job: "Night Lord" as const, level: 276, build: "EU" as const, arcane: false, dawn: false, wseBoss: false };
const NONE: QuanahBoard = { ends: "2027-03-09T23:59:00Z", character: null, sections: [], build: null };
const MINE: QuanahBoard = { ...NONE, character: { ...NL, createdAt: "2026-12-09T12:00:00.000Z" } };

type Sec = QuanahProgressBoard["sections"][number];
const s1: Sec = { key: "s1", title: "18/18", all: false, left: 0, total: 14, p90: 0, blocks: [{ activity: "Farming", where: "Proving Fields 1-1 / 1-2", hours: 0, p90: 0, rows: [{ name: "Skill lines", have: "18 / 18", hours: 0, from: "gear" }] }] };
const s2: Sec = {
  key: "s2",
  title: "Lv. 281",
  all: true,
  left: 6,
  total: 42,
  p90: 9,
  blocks: [
    {
      activity: "Battlesim",
      where: "Levelling Battlesim",
      hours: 6,
      p90: 6,
      rows: [
        { name: "Level", have: "276 / 281", hours: 6, from: "gear" },
        { name: "Sol Janus", have: "12 / 20 · 1,500 fragments", hours: 3, from: "hexa" },
        { name: "Orbs", have: "2 / 6", hours: 0, along: true, typed: "orbs" },
      ],
    },
  ],
};
const s3: Sec = {
  key: "s3",
  title: "3-2 / 3-3 farming",
  all: false,
  left: 50,
  total: 60,
  p90: 80,
  blocks: [
    {
      activity: "Farming",
      where: "Advanced Fields 3-2 / 3-3",
      hours: 30,
      p90: 30,
      rows: [
        { name: "Quanah Crystals", have: "40,000", hours: 11.2 },
        { name: "Gold tickets", have: "4 / 304", hours: 30 },
      ],
    },
    { activity: "Bossing", where: "", hours: 20, p90: 40, rows: [{ name: "Normal Malefic Star", have: "1 Gold · 3 / 7 Pitched · ~300 runs", hours: 20 }] },
  ],
};
const s4: Sec = { key: "s4", title: "Post-endgame", all: false, left: null, total: null, p90: null, blocks: [{ activity: "Farming", where: "Advanced Fields 3-2 / 3-3", hours: null, p90: null, rows: [{ name: "Level", have: "276 / 285", hours: null }] }] };
const PROGRESS: QuanahProgressBoard = { progress: { ...structuredClone(QUANAH_PROGRESS_DEFAULTS), gold: 4, orbs: 2 }, sections: [s1, s2, s3, s4], overall: { total: null, left: null, p90: null } };
const KNOWN: QuanahProgressBoard = { ...PROGRESS, sections: [s1, s2, s3, { ...s4, left: 10, total: 20, p90: 12 }], overall: { total: 136, left: 66, p90: 120 } };

const BOSSES: QuanahBossView[] = QUANAH_BOSSES.map((key) => ({ key, name: key, ticket: "Silver", drop: "a drop" }));
Object.assign(BOSSES[0]!, { name: "Normal Malefic Star", ticket: "Gold", drop: "a Pitched box" });
Object.assign(BOSSES[3]!, { name: "Hard Lucid", drop: "Dreamy Belt" });
Object.assign(BOSSES[8]!, { name: "Extreme Kalos", ticket: "Gold", drop: "an Eternal box" });
const routes = (board: QuanahBoard, progress: QuanahProgressBoard = PROGRESS) => ({ ...BASE_ROUTES, "GET /quanah": board, "GET /quanah/progress": progress, "PUT /quanah/progress": undefined, "GET /quanah/settings": QUANAH_SETTINGS_DEFAULTS, "PUT /quanah/settings": undefined, "GET /quanah/bosses": BOSSES, "GET /quanah/hexa": HEXA, "PUT /quanah/hexa": undefined });
const type = async (label: string, text: string) => {
  const box = screen.getByLabelText(label);
  await userEvent.clear(box);
  await userEvent.type(box, text);
  fireEvent.blur(box);
};

describe("the Quanah Progress tab", () => {
  it("with no Quanah character: where to make it, nothing asked for", async () => {
    const s = fakeServer(routes(NONE));
    renderWithApp(<App />, "/event/quanah/progress");
    const note = await screen.findByText(/Make your Quanah character on the/);
    expect(within(note).getByRole("link").getAttribute("href")).toBe("/event/quanah/gear");
    expect(s.calls.some((c) => c.path === "/quanah/progress")).toBe(false);
  });
  it("% complete, hours left, 90% and the level; the bar a stretch per section, with a tick between", async () => {
    fakeServer(routes(MINE, KNOWN));
    renderWithApp(<App />, "/event/quanah/progress");
    const overall = within(await screen.findByRole("region", { name: "Overall" }));
    expect(overall.getByText("51%")).toBeTruthy(); // 1 − 66 ÷ 136
    expect(overall.getByText("66 h")).toBeTruthy();
    expect(overall.getByText(/left of 136 h/)).toBeTruthy();
    expect(overall.getByText("120 h")).toBeTruthy();
    expect(overall.getByText("Lv. 276")).toBeTruthy();
    const track = overall.getByRole("img");
    expect(track.querySelectorAll(".p-fill")).toHaveLength(4);
    expect(track.querySelectorAll(".p-tick")).toHaveLength(3);
  });
  it("hours not known yet: — and equal stretches", async () => {
    fakeServer(routes(MINE));
    renderWithApp(<App />, "/event/quanah/progress");
    const overall = within(await screen.findByRole("region", { name: "Overall" }));
    expect(overall.getAllByText("—").length).toBeGreaterThanOrEqual(2);
    expect([...overall.getByRole("img").querySelectorAll<HTMLElement>(".p-tick")].map((t) => t.style.left)).toEqual(["25%", "50%", "75%"]);
  });
  it("opens on the first section not done; another picked shows its blocks, the longest farming need marked", async () => {
    fakeServer(routes(MINE));
    renderWithApp(<App />, "/event/quanah/progress");
    await screen.findByRole("region", { name: "2. Lv. 281" });
    const nav = within(screen.getByRole("group", { name: "Sections" }));
    expect(nav.getByRole("button", { name: /1\. 18\/18/ }).textContent).toContain("✓");
    expect(nav.getByRole("button", { name: /2\. Lv\. 281/ }).getAttribute("aria-pressed")).toBe("true");
    await userEvent.click(nav.getByRole("button", { name: /3\. 3-2/ }));
    const sec = within(screen.getByRole("region", { name: "3. 3-2 / 3-3 farming" }));
    expect(screen.queryByRole("region", { name: "2. Lv. 281" })).toBeNull();
    const gold = sec.getByText("Gold tickets").closest(".a-row")!;
    expect(gold.classList.contains("longest")).toBe(true);
    expect(sec.getByText("Quanah Crystals").closest(".a-row")!.classList.contains("longest")).toBe(false);
    expect(sec.getByText("1 Gold · 3 / 7 Pitched · ~300 runs")).toBeTruthy();
    expect(sec.getAllByText("90% 40 h").length).toBeGreaterThan(0); // the bossing's 90%, apart from its average
  });
  it("each part links to where it's counted (the Gear and HEXA tabs)", async () => {
    fakeServer(routes(MINE));
    renderWithApp(<App />, "/event/quanah/progress");
    const sec = within(await screen.findByRole("region", { name: "2. Lv. 281" }));
    expect(sec.getByRole("link", { name: "Level" }).getAttribute("href")).toBe("/event/quanah/gear");
    expect(sec.getByRole("link", { name: "Sol Janus" }).getAttribute("href")).toBe("/event/quanah/hexa");
  });
  it("the tickets on hand, the orbs and a Dimensional Skill are typed and saved", async () => {
    const s = fakeServer(routes(MINE));
    renderWithApp(<App />, "/event/quanah/progress");
    await screen.findByRole("region", { name: "2. Lv. 281" });
    await type("Gold tickets on hand", "12");
    await type("Orbs used", "9"); // at most 6
    await type("ATT% level", "4");
    await waitFor(() => expect(s.sent("PUT", "/quanah/progress")).toHaveLength(3));
    const [gold, orbs, att] = s.sent("PUT", "/quanah/progress") as QuanahProgressInput[];
    expect(gold).toMatchObject({ gold: 12, silver: 0, orbs: 2 });
    expect(orbs!.orbs).toBe(6);
    expect(att!.dims[0]).toEqual({ name: "ATT%", level: 4 });
    // an additional skill's name, saved when it's left
    const name = screen.getByLabelText("Additional skill 1");
    await userEvent.type(name, "Boss DMG%");
    expect(s.sent("PUT", "/quanah/progress")).toHaveLength(3);
    fireEvent.blur(name);
    await waitFor(() => expect((s.sent("PUT", "/quanah/progress") as QuanahProgressInput[]).at(-1)!.dims[3]!.name).toBe("Boss DMG%"));
  });
  it("18/18's hours typed in its section", async () => {
    const s = fakeServer(routes(MINE));
    renderWithApp(<App />, "/event/quanah/progress");
    await userEvent.click(await screen.findByRole("button", { name: /1\. 18\/18/ }));
    await type("18/18's hours", "20");
    await waitFor(() => expect((s.sent("PUT", "/quanah/progress") as QuanahProgressInput[])[0]!.skillHours).toBe(20));
  });
});

// Each save finishes when the test says; the fake server's answers never change (as a reload of older figures looks).
const heldSaves = () => {
  const finish: (() => void)[] = [];
  return { finish, hold: () => new Promise((r) => finish.push(() => r(undefined))) };
};
const gets = (s: ReturnType<typeof fakeServer>, path: string) => s.calls.filter((c) => c.method === "GET" && c.path === path).length;

describe("quick edits all count (v6.1.1)", () => {
  it("Settings: each built on the one before, even when a save finishes in between; loaded again only after the last", async () => {
    const { finish, hold } = heldSaves();
    const s = fakeServer({ ...routes(MINE), "PUT /quanah/settings": hold });
    renderWithApp(<App />, "/event/quanah/settings");
    await screen.findByRole("region", { name: "Bosses" });
    await type("Levelling Battlesim: EXP an hour", "5");
    await type("Levelling Battlesim: Crystals an hour", "6");
    await waitFor(() => expect(finish).toHaveLength(1));
    finish[0]!();
    await waitFor(() => expect(finish).toHaveLength(2));
    await new Promise((r) => setTimeout(r, 50)); // (a reload, if one was asked for, would be in by now)
    expect(gets(s, "/quanah/settings")).toBe(1);
    await type("Levelling Battlesim: Gold tickets an hour", "7");
    finish[1]!();
    await waitFor(() => expect(finish).toHaveLength(3));
    expect((s.sent("PUT", "/quanah/settings") as QuanahSettingsInput[])[2]!.rates.levelSim).toMatchObject({ exp: 5, crystals: 6, gold: 7 });
    finish[2]!();
    await waitFor(() => expect(gets(s, "/quanah/settings")).toBe(2));
  });
  it("Progress: the same", async () => {
    const { finish, hold } = heldSaves();
    const s = fakeServer({ ...routes(MINE), "PUT /quanah/progress": hold });
    renderWithApp(<App />, "/event/quanah/progress");
    await screen.findByRole("region", { name: "2. Lv. 281" });
    await type("Gold tickets on hand", "12");
    await type("Silver tickets on hand", "30");
    await waitFor(() => expect(finish).toHaveLength(1));
    finish[0]!();
    await waitFor(() => expect(finish).toHaveLength(2));
    await new Promise((r) => setTimeout(r, 50));
    await type("Orbs used", "5");
    finish[1]!();
    await waitFor(() => expect(finish).toHaveLength(3));
    expect(s.sent("PUT", "/quanah/progress")[2]).toMatchObject({ gold: 12, silver: 30, orbs: 5 });
    finish[2]!();
    await waitFor(() => expect(gets(s, "/quanah/progress")).toBe(2));
  });
});

describe("never, and what isn't known (v6.1.1)", () => {
  it('"never" on the line, the section and the whole', async () => {
    const no: QuanahProgressBoard = structuredClone(PROGRESS);
    Object.assign(no.sections[3]!, { left: "never", total: "never", p90: "never" });
    Object.assign(no.sections[3]!.blocks[0]!, { hours: "never", p90: "never" });
    Object.assign(no.sections[3]!.blocks[0]!.rows[0]!, { hours: "never" });
    no.overall = { total: "never", left: "never", p90: "never" };
    fakeServer(routes(MINE, no));
    renderWithApp(<App />, "/event/quanah/progress");
    const overall = within(await screen.findByRole("region", { name: "Overall" }));
    expect(overall.getAllByText("never")).toHaveLength(3); // %, left, 90%
    await userEvent.click(screen.getByRole("button", { name: /4\. Post-endgame/ }));
    const sec = within(screen.getByRole("region", { name: "4. Post-endgame" }));
    expect(sec.getByText("Level").closest(".a-row")!.textContent).toContain("never");
    expect(sec.queryByText("—")).toBeNull();
  });
  it("a section shows only the activities it has (no — for one that isn't part of it)", async () => {
    fakeServer(routes(MINE, KNOWN));
    renderWithApp(<App />, "/event/quanah/progress");
    await userEvent.click(await screen.findByRole("button", { name: /3\. 3-2/ }));
    const sums = [...screen.getByRole("region", { name: "3. 3-2 / 3-3 farming" }).querySelectorAll(".p-sum3 > div")].map((d) => d.textContent);
    expect(sums).toHaveLength(2);
    expect(sums.join()).not.toContain("Battlesim");
  });
  it("Settings loads again when coming back to the window (another tab may have changed it)", async () => {
    const s = fakeServer(routes(MINE));
    renderWithApp(<App />, "/event/quanah/settings");
    await screen.findByRole("region", { name: "Bosses" });
    focusManager.setFocused(false);
    focusManager.setFocused(true);
    focusManager.setFocused(undefined);
    await waitFor(() => expect(gets(s, "/quanah/settings")).toBe(2));
  });
  it("coming back to the window doesn't work the page out again", async () => {
    const s = fakeServer(routes(MINE));
    renderWithApp(<App />, "/event/quanah/progress");
    await screen.findByRole("region", { name: "Overall" });
    focusManager.setFocused(false);
    focusManager.setFocused(true);
    focusManager.setFocused(undefined);
    await waitFor(() => expect(gets(s, "/quanah")).toBeGreaterThan(1)); // (the character's board does load again)
    expect(gets(s, "/quanah/progress")).toBe(1);
  });
});

describe("the Quanah Settings tab", () => {
  const sent = (s: ReturnType<typeof fakeServer>) => s.sent("PUT", "/quanah/settings") as QuanahSettingsInput[];
  it("a rate typed (commas fine) or emptied is saved; text that isn't a number goes back, nothing sent", async () => {
    const s = fakeServer(routes(MINE));
    renderWithApp(<App />, "/event/quanah/settings");
    await screen.findByRole("region", { name: "Farm rates" });
    await type("Advanced Fields 3-2 / 3-3: EXP an hour", "2,000,000,000,000");
    await waitFor(() => expect(sent(s)).toHaveLength(1));
    expect(sent(s)[0]!.rates.advanced.exp).toBe(2e12);
    await type("Levelling Battlesim: HEXA fragments an hour", "lots");
    expect((screen.getByLabelText("Levelling Battlesim: HEXA fragments an hour") as HTMLInputElement).value).toBe("500");
    await type("Levelling Battlesim: HEXA fragments an hour", " ");
    await waitFor(() => expect(sent(s)).toHaveLength(2));
    expect(sent(s)[1]!.rates.levelSim.hexa).toBeNull();
  });
  it("a boss: its run time as m:ss, runs per drop; Normal Star's Mapae Fragments a run; the easy Eternals' Safeguard", async () => {
    const s = fakeServer(routes(MINE));
    renderWithApp(<App />, "/event/quanah/settings");
    await screen.findByRole("region", { name: "Bosses" });
    await type("Hard Lucid: time a run (m:ss)", "2:40");
    await waitFor(() => expect(sent(s)).toHaveLength(1));
    expect(sent(s)[0]!.bosses.hardLucid).toEqual({ tickets: 2, runsPerDrop: 200, seconds: 160 });
    await type("Extreme Kalos: runs per drop", "20");
    await waitFor(() => expect(sent(s)).toHaveLength(2));
    expect(sent(s)[1]!.bosses.extremeKalos.runsPerDrop).toBe(20);
    await type("Normal Malefic Star: Mapae Fragments a run", "4");
    await waitFor(() => expect(sent(s)[2]!.mapaePerStarRun).toBe(4));
    await userEvent.click(screen.getByRole("checkbox", { name: /Safeguard the Eternal hat/ }));
    await waitFor(() => expect(sent(s)[3]!.safeguardEasyEternals).toBe(true));
  });
  it("a box that must have a number goes back to the saved one, nothing sent: emptied, too small, too big (v6.1.1)", async () => {
    const s = fakeServer(routes(MINE));
    renderWithApp(<App />, "/event/quanah/settings");
    await screen.findByRole("region", { name: "Bosses" });
    const back = async (label: string, bad: string[], saved: string) => {
      for (const v of bad) {
        await type(label, v);
        expect([label, v, (screen.getByLabelText(label) as HTMLInputElement).value]).toEqual([label, v, saved]);
      }
    };
    await back("Hard Lucid: tickets a run", [" ", "11", "-1"], "2");
    await back("Hard Lucid: runs per drop", [" ", "0", "0.5", "1000001"], "200");
    await back("Hard Lucid: time a run (m:ss)", ["0:00", "20:00:00", "36001"], "");
    await back("Normal Malefic Star: Mapae Fragments a run", [" ", "1001"], "3");
    await back("Grindstones a ring, Lv. 4 to 5", [" ", "1001"], "10");
    await userEvent.click(screen.getByRole("button", { name: "Costs" }));
    await back("A cube (a potential roll, like a Bright Cube)", [" "], "20");
    await back("A flame", [" "], "10");
    await back("The Mapae: a potential roll", [" "], "2");
    expect(sent(s)).toEqual([]);
  });
  it("a whole number where one's needed: rounded, the box showing what's saved", async () => {
    const s = fakeServer(routes(MINE));
    renderWithApp(<App />, "/event/quanah/settings");
    await screen.findByRole("region", { name: "Bosses" });
    await type("Hard Lucid: tickets a run", "2.4");
    expect((screen.getByLabelText("Hard Lucid: tickets a run") as HTMLInputElement).value).toBe("2");
    expect(sent(s)).toEqual([]);
    await type("Hard Lucid: tickets a run", "2.6");
    await waitFor(() => expect(sent(s)[0]!.bosses.hardLucid.tickets).toBe(3));
  });
  it("each boss's name, ticket and drop: the server's", async () => {
    fakeServer(routes(MINE));
    renderWithApp(<App />, "/event/quanah/settings");
    const cells = within(await screen.findByRole("region", { name: "Bosses" })).getAllByRole("row").map((r) => [...r.querySelectorAll("td")].map((d) => d.textContent));
    expect(cells[1]!.slice(0, 2)).toEqual(["Normal Malefic Star", "Gold"]);
    expect(cells[4]![4]).toBe("Dreamy Belt");
  });
  it("the Costs tab: Star Force a tap by item level and star, the Mapae's in fragments; a cube's cost", async () => {
    const s = fakeServer(routes(MINE));
    renderWithApp(<App />, "/event/quanah/settings");
    await userEvent.click(await screen.findByRole("button", { name: "Costs" }));
    const table = within(screen.getByRole("region", { name: "Star Force costs" }));
    expect(table.getAllByRole("row")).toHaveLength(1 + 22);
    expect(table.getAllByRole("columnheader").map((h) => h.textContent)).toEqual(["Star", "Lv. 140", "Lv. 160", "Lv. 200", "Lv. 250", "Mapae"]);
    await type("Lv. 160: 21→22★", "90");
    await waitFor(() => expect(sent(s)).toHaveLength(1));
    expect(sent(s)[0]!.sf["160"][21]).toBe(90);
    expect(sent(s)[0]!.sf["160"].filter((x) => x !== null)).toEqual([90]);
    await type("A cube (a potential roll, like a Bright Cube)", "25");
    await waitFor(() => expect(sent(s)[1]!.cube).toBe(25));
  });
});

describe("the Quanah HEXA tab", () => {
  it("with no Quanah character: says to make it", async () => {
    fakeServer(routes(NONE));
    renderWithApp(<App />, "/event/quanah/hexa");
    expect(await screen.findByText(/Make your Quanah character/)).toBeTruthy();
  });
  it("the HEXA page, its fragments owned and an hour of farming (no weekly ones), saved apart from the roster's", async () => {
    const s = fakeServer(routes(MINE));
    renderWithApp(<App />, "/event/quanah/hexa");
    const calc = within(await screen.findByRole("region", { name: "Fragment calculator" }));
    expect(calc.queryByRole("checkbox", { name: "Erda's Request" })).toBeNull();
    expect(calc.getByText(/h of farming/)).toBeTruthy();
    const box = calc.getByLabelText("Fragments an hour of farming");
    await userEvent.clear(box);
    await userEvent.type(box, "900");
    fireEvent.blur(box);
    await waitFor(() => expect(s.sent("PUT", "/quanah/hexa")).toHaveLength(1));
    expect((s.sent("PUT", "/quanah/hexa")[0] as typeof HEXA_DEFAULTS).perDay).toBe(900);
    expect(s.calls.some((c) => c.method === "PUT" && c.path.startsWith("/hexa"))).toBe(false);
  });
});
