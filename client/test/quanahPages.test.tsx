import { HEXA_DEFAULTS, QUANAH_BOSSES, QUANAH_PROGRESS_DEFAULTS, QUANAH_SETTINGS_DEFAULTS, type QuanahProgressInput, type QuanahSettingsInput } from "@miku/shared";
import { focusManager } from "@tanstack/react-query";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { App } from "../src/App";
import type { QuanahBoard, QuanahBossView, QuanahProgressBoard } from "../src/api/types";
import { BOARD as HEXA } from "./hexaFixtures";
import { BASE_ROUTES, fakeServer, renderWithApp } from "./server";

// Quanah's Progress, Settings and HEXA tabs (v6.1.0): what's shown and what's sent. The numbers are the server's
// (tested there).

const NL = { name: "QuanahLeek", job: "Night Lord" as const, level: 276, arcane: false, dawn: false };
const NONE: QuanahBoard = { ends: "2027-03-09T23:59:00Z", character: null, sections: [] };
const MINE: QuanahBoard = { ...NONE, character: { ...NL, createdAt: "2026-12-09T12:00:00.000Z" } };

type Sec = QuanahProgressBoard["sections"][number];
const s1: Sec = { key: "s1", title: "18/18", left: 0, total: 14, p90: 0, blocks: [{ activity: "Farming", where: "Proving Fields 1-1 / 1-2", hours: 0, p90: 0, rows: [{ name: "Skill lines", have: "/ 18", hours: 0, typed: "skills" }] }] };
const s2: Sec = {
  key: "s2",
  title: "Lv. 281",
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
        { name: "Level", have: "276 / 281", hours: 6 },
        { name: "Sol Janus", have: "12 / 20", hours: 3, from: "hexa" },
        { name: "Jewels at max level", have: "/ 18", hours: 0, along: true, typed: "jewels" },
        { name: "Orbs", have: "/ 6", hours: 0, along: true, typed: "orbs" },
      ],
    },
  ],
};
const s3: Sec = {
  key: "s3",
  title: "3-2 / 3-3 farming",
 
  left: 50,
  total: 60,
  p90: 80,
  blocks: [
    {
      activity: "Farming",
      where: "Advanced Fields",
      hours: 30,
      p90: 30,
      rows: [
        { name: "Quanah Crystals", have: "40,000 / 403,655", bosses: 344_000, hours: 11.2 },
        { name: "Gold tickets", have: "4 / 304", hours: 30 },
        { name: "Grindstones", have: "20 / 0", done: true, hours: 0 },
      ],
    },
    { activity: "Bossing", where: "", hours: 20, p90: 40, rows: [{ name: "Normal Malefic Star", have: "1 Gold · 3 / 7 Pitched · ~300 runs", hours: 20 }] },
    {
      activity: "Upgrading",
      where: "",
      hours: 0.5,
      p90: 0.6,
      rows: [
        {
          name: "Star Force",
          have: "9 items · ~600 taps · 30,400 Crystals",
          hours: 0.5,
          items: [
            { name: "Libae × 8", of: ["Hat", "Top"], goal: "21 → 22★", n: 480, cost: 30_400, fragments: false, hours: 0.4 },
            { name: "Inspector's Mapae", of: ["Inspector's Mapae"], goal: "0 → 22★", n: 120, cost: null, fragments: true, hours: 0.1 },
          ],
        },
      ],
    },
  ],
};
const s4: Sec = { key: "s4", title: "Post-endgame", left: null, total: null, p90: null, blocks: [{ activity: "Farming", where: "Advanced Fields", hours: null, p90: null, rows: [{ name: "Quanah Crystals", have: "0 / 400,000", hours: null }] }, { activity: "Bossing", where: "", hours: 5, p90: 5, rows: [{ name: "Double prime the Mapae", have: "/ 8,852 Mapae Frags used · 1 Gold · ~200 runs", hours: 5, typed: "mapaeUsed", target: 75 }] }] };
const PROGRESS: QuanahProgressBoard = { progress: { ...structuredClone(QUANAH_PROGRESS_DEFAULTS), gold: 4, orbs: 2, hoursADay: 3 }, sections: [s1, s2, s3, s4], overall: { total: null, left: null, p90: null }, items: {} };
const KNOWN: QuanahProgressBoard = { ...PROGRESS, sections: [s1, s2, s3, { ...s4, left: 10, total: 20, p90: 12 }], overall: { total: 136, left: 66, p90: 120 } };

const BOSSES: QuanahBossView[] = QUANAH_BOSSES.map((key) => ({ key, name: key, ticket: "Silver", drop: "a drop", own: "pitched", pitched: null, dawn: null, eternal: null }));
const bossAt = (k: string) => BOSSES.find((b) => b.key === k)!;
Object.assign(BOSSES[0]!, { name: "Normal Malefic Star", ticket: "Gold", drop: "a Pitched box", eternal: "Eternal box" });
Object.assign(bossAt("chaosSlime"), { name: "Chaos Slime", drop: "Dawn ring", own: "dawn", dawn: "Dawn ring" });
Object.assign(bossAt("hardLucid"), { name: "Hard Lucid", drop: "Dreamy Belt", dawn: "Twilight Mark" });
Object.assign(bossAt("extremeKalos"), { name: "Extreme Kalos", ticket: "Gold", drop: "an Eternal box", own: "eternal", eternal: "Eternal box" });
const routes = (board: QuanahBoard, progress: QuanahProgressBoard = PROGRESS) => ({ ...BASE_ROUTES, "GET /quanah": board, "GET /quanah/progress": progress, "PUT /quanah/progress": undefined, "GET /quanah/settings": QUANAH_SETTINGS_DEFAULTS, "PUT /quanah/settings": undefined, "GET /quanah/bosses": BOSSES, "PUT /quanah/character": undefined, "GET /quanah/flame-goals": [{ goal: "libaeWeapon", noAtt: true, scores: [{ level: 160, score: 249 }] }, { goal: "stage4", noAtt: false, scores: [{ level: 160, score: 171 }, { level: 200, score: 187 }] }], "GET /quanah/hexa": HEXA, "PUT /quanah/hexa": undefined });
// The same, the settings and Progress's figures as last saved.
const remembering = (board: QuanahBoard, progress: QuanahProgressBoard = PROGRESS) => {
  let settings = QUANAH_SETTINGS_DEFAULTS;
  let typed = progress.progress;
  return { ...routes(board, progress), "GET /quanah/settings": () => settings, "PUT /quanah/settings": (b: QuanahSettingsInput) => void (settings = b), "GET /quanah/progress": () => ({ ...progress, progress: typed }), "PUT /quanah/progress": (b: QuanahProgressInput) => void (typed = b) };
};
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
    expect((overall.getByLabelText("Level") as HTMLInputElement).value).toBe("276");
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
  it("a line: on hand / all needed, what the stage's bosses drop after it, ✓ once nothing's needed (v6.2.2)", async () => {
    fakeServer(routes(MINE));
    renderWithApp(<App />, "/event/quanah/progress");
    await screen.findByRole("region", { name: "2. Lv. 281" });
    await userEvent.click(within(screen.getByRole("group", { name: "Sections" })).getByRole("button", { name: /3\. 3-2/ }));
    const sec = within(screen.getByRole("region", { name: "3. 3-2 / 3-3 farming" }));
    const line = (name: string) => sec.getByText(name).closest(".a-row")!.children[1]!.textContent;
    expect(line("Quanah Crystals")).toBe(" 40,000 / 403,655 · from bosses ~344,000");
    expect(line("Grindstones")).toBe(" 20 / 0 ✓");
    expect(line("Gold tickets")).toBe(" 4 / 304");
  });
  it("a line counted on another tab links there (Sol Janus: HEXA)", async () => {
    fakeServer(routes(MINE));
    renderWithApp(<App />, "/event/quanah/progress");
    const sec = within(await screen.findByRole("region", { name: "2. Lv. 281" }));
    expect(sec.queryByRole("link", { name: "Level" })).toBeNull();
    expect(sec.getByRole("link", { name: "Sol Janus" }).getAttribute("href")).toBe("/event/quanah/hexa");
  });
  it("what's on hand, the orbs and a Dimensional Skill are typed and saved", async () => {
    const s = fakeServer(routes(MINE));
    renderWithApp(<App />, "/event/quanah/progress");
    await screen.findByRole("region", { name: "2. Lv. 281" });
    await type("Gold on hand", "12");
    await type("Orbs", "9"); // at most 6: back to what's saved
    expect((screen.getByLabelText("Orbs") as HTMLInputElement).value).toBe("2");
    await type("Orbs", "6");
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
    await type("Skill lines", "11");
    await waitFor(() => expect((s.sent("PUT", "/quanah/progress") as QuanahProgressInput[])[1]!.skills).toBe(11));
    await waitFor(() => expect((s.sent("PUT", "/quanah/progress") as QuanahProgressInput[])[0]!.skillHours).toBe(20));
  });
  it("the time left: the event's days and the hours a day it takes; the day it's done at your own hours (v6.2.0)", async () => {
    const s = fakeServer(remembering({ ...MINE, ends: new Date(Date.now() + 10 * 86_400_000 + 60_000).toISOString() }, KNOWN));
    renderWithApp(<App />, "/event/quanah/progress");
    const event = await screen.findByRole("group", { name: "Time left in the event" });
    expect(event.textContent).toBe("11 days6.6 h a day"); // 66 h
    const own = screen.getByRole("group", { name: "At your own hours" });
    expect(own.textContent).toMatch(/done .*, after the event/); // 22 days at 3 h
    expect(own.querySelector(".warn")).toBeTruthy();
    await type("Hours a day", "12");
    await waitFor(() => expect((s.sent("PUT", "/quanah/progress") as QuanahProgressInput[])[0]!.hoursADay).toBe(12));
    await waitFor(() => expect(own.textContent).not.toContain("after the event"));
  });
  it("the level and % typed at the top: the level is the character's (v6.2.0)", async () => {
    const s = fakeServer(remembering(MINE));
    renderWithApp(<App />, "/event/quanah/progress");
    await screen.findByRole("region", { name: "Overall" });
    await type("Level", "277");
    await waitFor(() => expect(s.sent("PUT", "/quanah/character")).toEqual([{ ...NL, level: 277 }]));
    await type("% into the level", "42.5");
    await type("Mapae Frags on hand", "210");
    await waitFor(() => expect((s.sent("PUT", "/quanah/progress") as QuanahProgressInput[])[1]).toMatchObject({ pct: 42.5, mapae: 210 }));
  });
  it("3-2 or 3-3 picked in the farming's heading (v6.2.0)", async () => {
    const s = fakeServer(routes(MINE));
    renderWithApp(<App />, "/event/quanah/progress");
    await userEvent.click(await screen.findByRole("button", { name: /3\. 3-2/ }));
    const where = within(screen.getByRole("group", { name: "Where" }));
    expect(where.getByRole("button", { name: "3-3" }).getAttribute("aria-pressed")).toBe("true");
    await userEvent.click(where.getByRole("button", { name: "3-2" }));
    await waitFor(() => expect((s.sent("PUT", "/quanah/progress") as QuanahProgressInput[])[0]!.field).toBe("a32"));
  });
  it("Upgrading: a line opens to say what to do, item by item (v6.2.0)", async () => {
    fakeServer(routes(MINE));
    renderWithApp(<App />, "/event/quanah/progress");
    await userEvent.click(await screen.findByRole("button", { name: /3\. 3-2/ }));
    const line = screen.getByRole("button", { name: /Star Force/ });
    expect(line.textContent).toContain("9 items · ~600 taps · 30,400 Crystals30 min");
    expect(screen.queryByText("Libae × 8")).toBeNull();
    await userEvent.click(line);
    const items = [...screen.getByRole("group", { name: "Star Force" }).querySelectorAll(".a-item")].map((r) => [...r.children].map((c) => c.textContent));
    expect(items).toEqual([
      ["Libae × 8", "21 → 22★", "~480 taps", "30,400 Crystals", "24 min"],
      ["Inspector's Mapae", "0 → 22★", "~120 taps", "— Mapae Frags", "6 min"],
    ]);
  });
  it("two lines alike but for their cost (Dawn's Lv. 140 and 160 pieces): both shown, no clash (the review)", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const b = structuredClone(PROGRESS);
    const row = b.sections[2]!.blocks[2]!.rows[0]!;
    const dawn = { name: "Dawn × 2", of: ["a", "b"], goal: "0 → 22★", n: 405, cost: 17_638, fragments: false, hours: 0.3 };
    row.items = [dawn, { ...dawn, of: ["c", "d"], cost: 13_198 }];
    fakeServer(routes(MINE, b));
    renderWithApp(<App />, "/event/quanah/progress");
    await userEvent.click(await screen.findByRole("button", { name: /3\. 3-2/ }));
    await userEvent.click(screen.getByRole("button", { name: /Star Force/ }));
    expect(screen.getAllByText("Dawn × 2")).toHaveLength(2);
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });
  it("the Mapae's double prime: the Fragments used typed, its hours to the next percentile (v6.2.0)", async () => {
    const s = fakeServer(routes(MINE));
    renderWithApp(<App />, "/event/quanah/progress");
    await userEvent.click(await screen.findByRole("button", { name: /4\. Post-endgame/ }));
    expect(screen.getByText("Double prime the Mapae").closest(".a-row")!.querySelector(".h")!.textContent).toBe("5.0 h · 75th percentile");
    await type("Mapae Fragments used", "7000");
    await waitFor(() => expect((s.sent("PUT", "/quanah/progress") as QuanahProgressInput[])[0]!.mapaeUsed).toBe(7000));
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
    await type("Levelling Battlesim: hours a level", "5");
    await type("Levelling Battlesim: Crystals an hour", "6");
    await waitFor(() => expect(finish).toHaveLength(1));
    finish[0]!();
    await waitFor(() => expect(finish).toHaveLength(2));
    await new Promise((r) => setTimeout(r, 50)); // (a reload, if one was asked for, would be in by now)
    expect(gets(s, "/quanah/settings")).toBe(1);
    await type("Levelling Battlesim: Gold tickets an hour", "7");
    finish[1]!();
    await waitFor(() => expect(finish).toHaveLength(3));
    expect((s.sent("PUT", "/quanah/settings") as QuanahSettingsInput[])[2]!).toMatchObject({ levelHours: 5, rates: { levelSim: { crystals: 6, gold: 7 } } });
    finish[2]!();
    await waitFor(() => expect(gets(s, "/quanah/settings")).toBe(2));
  });
  it("Progress: the same", async () => {
    const { finish, hold } = heldSaves();
    const s = fakeServer({ ...routes(MINE), "PUT /quanah/progress": hold });
    renderWithApp(<App />, "/event/quanah/progress");
    await screen.findByRole("region", { name: "2. Lv. 281" });
    await type("Gold on hand", "12");
    await type("Silver on hand", "30");
    await waitFor(() => expect(finish).toHaveLength(1));
    finish[0]!();
    await waitFor(() => expect(finish).toHaveLength(2));
    await new Promise((r) => setTimeout(r, 50));
    await type("Orbs", "5");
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
    expect(overall.getAllByText("never")).toHaveLength(5); // %, left, 90%, hours a day, at your own hours
    await userEvent.click(screen.getByRole("button", { name: /4\. Post-endgame/ }));
    const sec = within(screen.getByRole("region", { name: "4. Post-endgame" }));
    expect(sec.getByText("Quanah Crystals").closest(".a-row")!.textContent).toContain("never");
    expect(sec.queryByText("—")).toBeNull();
  });
  it("a section shows only the activities it has (no — for one that isn't part of it)", async () => {
    fakeServer(routes(MINE, KNOWN));
    renderWithApp(<App />, "/event/quanah/progress");
    await userEvent.click(await screen.findByRole("button", { name: /3\. 3-2/ }));
    const sums = [...screen.getByRole("region", { name: "3. 3-2 / 3-3 farming" }).querySelectorAll(".p-sum3 > div")].map((d) => d.textContent);
    expect(sums).toHaveLength(3);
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
    await type("3-3 (party): EXP an hour", "3,000,000,000,000");
    await waitFor(() => expect(sent(s)).toHaveLength(1));
    expect(sent(s)[0]!.rates.a33.exp).toBe(3e12);
    expect(screen.queryByLabelText("Levelling Battlesim: EXP an hour")).toBeNull(); // (its hours a level instead)
    await type("Levelling Battlesim: HEXA fragments an hour", "lots");
    expect((screen.getByLabelText("Levelling Battlesim: HEXA fragments an hour") as HTMLInputElement).value).toBe("500");
    await type("Levelling Battlesim: HEXA fragments an hour", " ");
    await waitFor(() => expect(sent(s)).toHaveLength(2));
    expect(sent(s)[1]!.rates.levelSim.hexa).toBeNull();
  });
  it("a boss: its run time as m:ss, runs per drop; what a run gives, its Dawn piece and Eternal box only where it drops one", async () => {
    const s = fakeServer(routes(MINE));
    renderWithApp(<App />, "/event/quanah/settings");
    await screen.findByRole("region", { name: "Bosses" });
    await type("Hard Lucid: time a run (m:ss)", "2:40");
    await waitFor(() => expect(sent(s)).toHaveLength(1));
    expect(sent(s)[0]!.bosses.hardLucid).toEqual({ tickets: 2, runsPerDrop: 200, seconds: 160, crystals: 100, mapae: 0, dawnRuns: 25, eternalRuns: null });
    await type("Extreme Kalos: runs per drop", "20");
    await waitFor(() => expect(sent(s)).toHaveLength(2));
    expect(sent(s)[1]!.bosses.extremeKalos.runsPerDrop).toBe(20);
    await type("Normal Malefic Star: Mapae Fragments a run", "4");
    await waitFor(() => expect(sent(s)[2]!.bosses.normalStar.mapae).toBe(4));
    await type("Hard Lucid: runs per Twilight Mark", "30");
    await waitFor(() => expect(sent(s)[3]!.bosses.hardLucid.dawnRuns).toBe(30));
    await type("Normal Malefic Star: runs per Eternal box", "40");
    await waitFor(() => expect(sent(s)[4]!.bosses.normalStar.eternalRuns).toBe(40));
    // (the Dawn ring and Extreme Kalos's box are their boss's own drop)
    expect([screen.queryByLabelText("Chaos Slime: runs per Dawn ring"), screen.queryByLabelText("Extreme Kalos: runs per Eternal box")]).toEqual([null, null]);
  });
  it("each box goes back to its starting value with one click, once it's been changed (v6.2.0)", async () => {
    const s = fakeServer(remembering(MINE));
    renderWithApp(<App />, "/event/quanah/settings");
    await screen.findByRole("region", { name: "Bosses" });
    const reset = screen.getByRole("button", { name: "3-3 (party): Crystals an hour: back to its starting value" }) as HTMLButtonElement;
    expect(reset.disabled).toBe(true);
    await type("3-3 (party): Crystals an hour", "9000");
    await waitFor(() => expect(sent(s)[0]!.rates.a33.crystals).toBe(9000));
    await waitFor(() => expect(reset.disabled).toBe(false));
    await userEvent.click(reset);
    await waitFor(() => expect(sent(s).at(-1)!.rates.a33.crystals).toBe(8000));
    expect((screen.getByLabelText("3-3 (party): Crystals an hour") as HTMLInputElement).value).toBe("8000");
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
    await back("Hard Lucid: time a run (m:ss)", ["0:00", "20:00:00", "36001"], "2:00");
    await back("Normal Malefic Star: Mapae Fragments a run", ["-1", "1000001"], "3");
    await back("Grindstones a ring, Lv. 4 to 5", [" ", "1001"], "10");
    await userEvent.click(screen.getByRole("button", { name: "Costs" }));
    await back("A potential roll", [" "], "20");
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
    expect([cells[1]![0], cells[1]![2]]).toEqual(["Normal Malefic Star", "Gold"]);
    expect(cells.find((c) => c[0] === "Hard Lucid")![4]).toBe("Dreamy Belt");
  });
  it("the Costs tab: a tap each way by item level (Lv. 160 first), the Mapae's in fragments; rolls, seconds and flame goals", async () => {
    const s = fakeServer(remembering(MINE));
    renderWithApp(<App />, "/event/quanah/settings");
    await userEvent.click(await screen.findByRole("button", { name: "Costs" }));
    const [normal, modes] = screen.getAllByRole("table");
    expect(within(normal!).getAllByRole("row")).toHaveLength(1 + 15);
    expect(within(modes!).getAllByRole("row")).toHaveLength(1 + 7);
    expect(within(modes!).getAllByRole("columnheader").map((h) => h.textContent)).toEqual(["Star", "Mode 1", "Mode 2", "Mode 3", "Mode 4", "Safeguard"]);
    expect([screen.queryByLabelText("Lv. 160: 15→16★, Mode 4"), screen.queryByLabelText("Lv. 160: 18→19★, Safeguard")]).toEqual([null, null]);
    await type("Lv. 160: 21→22★, Mode 4", "90");
    await waitFor(() => expect(sent(s)).toHaveLength(1));
    const start = QUANAH_SETTINGS_DEFAULTS.sf["160"];
    expect(sent(s)[0]!.sf["160"]).toEqual(start.map((row, i) => (i === 21 ? [row[0], row[1], row[2], 90] : row)));
    await userEvent.click(screen.getByRole("button", { name: "Mapae" }));
    await type("Mapae: 0→1★", "2");
    await waitFor(() => expect(sent(s)[1]!.sf.mapae[0]).toEqual([2]));
    await type("A potential roll", "25");
    await type("Time a Star Force tap", "1.5");
    await type("Stage 4: Pitched, Eternals: flames", "500");
    await waitFor(() => expect(sent(s)[4]).toMatchObject({ cube: 25, secs: { tap: 1.5, roll: 2, flame: 2 }, flameGoals: { stage4: 500, stage3: 125 } }));
    expect(screen.getByText("Lv. 160: 171 · Lv. 200: 187")).toBeTruthy();
    expect(screen.getAllByText(/its ATT isn't typed/)).toHaveLength(1);
  });
});

describe("the Quanah HEXA tab", () => {
  it("its Settings (the rates) can't load: says so, with no empty table (the review)", async () => {
    const { "GET /quanah/settings": _, ...rest } = routes(MINE);
    fakeServer(rest);
    renderWithApp(<App />, "/event/quanah/hexa");
    const calc = within(await screen.findByRole("region", { name: "Fragment calculator" }));
    expect((await screen.findByRole("alert")).textContent).toContain("No fake for GET /quanah/settings");
    expect(calc.queryByRole("table")).toBeNull();
  });
  it("with no Quanah character: says to make it", async () => {
    fakeServer(routes(NONE));
    renderWithApp(<App />, "/event/quanah/hexa");
    expect(await screen.findByText(/Make your Quanah character/)).toBeTruthy();
  });
  it("the HEXA page: its fragments owned, saved apart from the roster's; the hours for what's left at each activity's rate, in place of a day's farming (v6.2.0)", async () => {
    const s = fakeServer({ ...routes(MINE), "GET /quanah/hexa": { ...HEXA, fragments: { ...HEXA.fragments, days: 4500 } } });
    renderWithApp(<App />, "/event/quanah/hexa");
    const calc = within(await screen.findByRole("region", { name: "Fragment calculator" }));
    expect(calc.queryByRole("checkbox", { name: "Erda's Request" })).toBeNull();
    expect(calc.queryByLabelText(/an hour/)).toBeNull();
    expect(calc.getByRole("status").textContent).toContain("4,500 more");
    await waitFor(() => expect(calc.getAllByRole("row").map((r) => [...r.children].map((c) => c.textContent)).slice(1)).toEqual([
      ["Proving Fields 1-1 / 1-2", "20", "225 h"],
      ["Levelling Battlesim", "500", "9.0 h"],
      ["Fragment-focused Battlesim", "900", "5.0 h"],
      ["3-2 (solo)", "80", "56 h"],
      ["3-3 (party)", "100", "45 h"],
    ]));
    await type("Fragments owned", "900");
    await waitFor(() => expect(s.sent("PUT", "/quanah/hexa")).toHaveLength(1));
    expect((s.sent("PUT", "/quanah/hexa")[0] as typeof HEXA_DEFAULTS).owned).toBe(900);
    expect(s.calls.some((c) => c.method === "PUT" && c.path.startsWith("/hexa"))).toBe(false);
  });
});
