import { describe, expect, it } from "vitest";
import { findPitched } from "../gameFigures/pitched";
import { type BossTick, dropDay, monthTaken, weekClear, isBossWeek, type LogClear, type LogDrop, logClears, PITCHED_BOSSES, pitchedBoss, pitchedTotals, pitchedWeeks, versionFor } from "./pitched";

const book = findPitched("cursed_spellbook")!;
const mitra = findPitched("mitras_rage")!;
const name = (v: { name: string } | null) => v?.name ?? null;

describe("versionFor", () => {
  it("an item with one version: that one, whatever the job", () => {
    expect(name(versionFor(findPitched("dreamy_belt")!, "Anything", undefined))).toBe("Dreamy Belt");
  });

  it("Cursed Spellbook by main stat: Red STR, Blue INT, Green DEX, Yellow LUK", () => {
    expect(name(versionFor(book, "Ren", ["Warrior"]))).toBe("Cursed Red Spellbook");
    expect(name(versionFor(book, "Bishop", ["Magician"]))).toBe("Cursed Blue Spellbook");
    expect(name(versionFor(book, "Mercedes", ["Bowman"]))).toBe("Cursed Green Spellbook");
    expect(name(versionFor(book, "Night Walker", ["Thief"]))).toBe("Cursed Yellow Spellbook");
    // a Pirate whose main stat is DEX (jobStats' exceptions), and one whose is STR
    expect(name(versionFor(book, "Corsair", ["Pirate"]))).toBe("Cursed Green Spellbook");
    expect(name(versionFor(book, "Buccaneer", ["Pirate"]))).toBe("Cursed Red Spellbook");
  });

  it("Mitra's Rage by branch", () => {
    expect(name(versionFor(mitra, "Ren", ["Warrior"]))).toBe("Mitra's Rage: Warrior");
    expect(name(versionFor(mitra, "Mercedes", ["Bowman"]))).toBe("Mitra's Rage: Bowman");
    expect(name(versionFor(mitra, "Lethe", ["Magician"]))).toBe("Mitra's Rage: Magician");
    expect(name(versionFor(mitra, "Night Walker", ["Thief"]))).toBe("Mitra's Rage: Thief");
    expect(name(versionFor(mitra, "Corsair", ["Pirate"]))).toBe("Mitra's Rage: Pirate");
  });

  it("Xenon: Yellow and Thief; Demon Avenger: Red and Warrior (the owner's picks)", () => {
    expect([name(versionFor(book, "Xenon", ["Thief", "Pirate"])), name(versionFor(mitra, "Xenon", ["Thief", "Pirate"]))]).toEqual(["Cursed Yellow Spellbook", "Mitra's Rage: Thief"]);
    expect([name(versionFor(book, "Demon Avenger", ["Warrior"])), name(versionFor(mitra, "Demon Avenger", ["Warrior"]))]).toEqual(["Cursed Red Spellbook", "Mitra's Rage: Warrior"]);
  });

  it("a job the gear list doesn't know: no version (the page shows the item's own name)", () => {
    expect(versionFor(book, "Someone New", undefined)).toBeNull();
    expect(versionFor(mitra, "Someone New", undefined)).toBeNull();
    expect(versionFor(mitra, "Someone New", ["Nobody"])).toBeNull();
  });
});

describe("PITCHED_BOSSES", () => {
  it("every boss and difficulty that drops a pitched item, in game order, with what it can drop", () => {
    expect(PITCHED_BOSSES.map((p) => `${p.difficulty} ${p.boss}: ${p.items.join(", ")}`)).toEqual([
      "Hard lotus: berserked",
      "Extreme lotus: berserked, total_control",
      "Hard damien: magic_eyepatch",
      "Hard lucid: dreamy_belt",
      "Hard will: cursed_spellbook",
      "Chaos gloom: endless_terror",
      "Hard verus_hilla: source_of_suffering",
      "Hard darknell: commanding_force_earring",
      "Hard chosen_seren: mitras_rage",
      "Extreme chosen_seren: mitras_rage",
      "Hard black_mage: genesis_badge",
      "Extreme black_mage: genesis_badge",
    ]);
    expect(pitchedBoss("lotus", "Normal")).toBeUndefined();
    expect(pitchedBoss("lucid", "Hard")?.items).toEqual(["dreamy_belt"]);
  });
});

// The log started Sat 5 Dec 2026, 10:00 UTC, in the boss week of Thu 3 Dec.
const START = new Date("2026-12-05T10:00:00Z");
const tick = (boss: string, difficulty: string, iso: string): BossTick => ({ boss, difficulty, clearedAt: new Date(iso) });

describe("logClears", () => {
  it("Bosses ticks of a pitched boss and difficulty from the log's start on, each in its boss week and UTC day", () => {
    const ticks = [
      tick("lucid", "Hard", "2026-12-05T09:59:59Z"), // a second before the start: not counted (the owner)
      tick("will", "Hard", "2026-12-05T10:00:00Z"), // exactly at the start: counted
      tick("lotus", "Normal", "2026-12-06T00:00:00Z"), // Normal Lotus drops no pitched item
      tick("zakum", "Chaos", "2026-12-06T00:00:00Z"),
      tick("damien", "Hard", "2026-12-09T23:59:59Z"), // Wed: still the week of Dec 3
      tick("damien", "Hard", "2026-12-10T00:00:00Z"), // Thu 00:00: the week of Dec 10
      tick("black_mage", "Hard", "2026-12-16T05:00:00Z"), // monthly: in the week it was ticked
    ];
    expect(logClears(START, ticks, [])).toEqual([
      { week: "2026-12-03", boss: "will", difficulty: "Hard", day: "2026-12-05", source: "bosses" },
      { week: "2026-12-03", boss: "damien", difficulty: "Hard", day: "2026-12-09", source: "bosses" },
      { week: "2026-12-10", boss: "damien", difficulty: "Hard", day: "2026-12-10", source: "bosses" },
      { week: "2026-12-10", boss: "black_mage", difficulty: "Hard", day: "2026-12-16", source: "bosses" },
    ]);
  });

  it("clears added in the log, any week (before the start too), unless a Bosses tick has that boss that week", () => {
    const added: LogClear[] = [
      { week: "2026-11-26", boss: "lucid", difficulty: "Hard", day: null },
      { week: "2026-12-03", boss: "will", difficulty: "Hard", day: "2026-12-04" }, // the Bosses tick wins
      { week: "2026-12-03", boss: "lucid", difficulty: "Hard", day: "2026-12-04" },
      { week: "2026-12-03", boss: "lotus", difficulty: "Normal", day: null }, // not pitched (a patch moved it): left out
    ];
    expect(logClears(START, [tick("will", "Hard", "2026-12-06T01:00:00Z")], added)).toEqual([
      { week: "2026-12-03", boss: "will", difficulty: "Hard", day: "2026-12-06", source: "bosses" },
      { week: "2026-11-26", boss: "lucid", difficulty: "Hard", day: null, source: "log" },
      { week: "2026-12-03", boss: "lucid", difficulty: "Hard", day: "2026-12-04", source: "log" },
    ]);
  });
});

describe("logClears: one Bosses clear per boss a week", () => {
  it("two ticks of a monthly boss in one boss week (two months): the earlier counts", () => {
    const later = tick("black_mage", "Hard", "2026-12-06T05:00:00Z");
    const earlier = tick("black_mage", "Extreme", "2026-12-05T11:00:00Z");
    expect(logClears(START, [later, earlier], [])).toEqual([{ week: "2026-12-03", boss: "black_mage", difficulty: "Extreme", day: "2026-12-05", source: "bosses" }]);
    // in two different weeks, both
    expect(logClears(START, [earlier, tick("black_mage", "Hard", "2026-12-10T05:00:00Z")], []).map((c) => c.week)).toEqual(["2026-12-03", "2026-12-10"]);
  });
});

describe("weekClear and monthTaken", () => {
  it("what takes a boss's week: its Bosses tick of any difficulty (the earlier), else a clear added in the log", () => {
    const added: LogClear[] = [{ week: "2026-12-03", boss: "lotus", difficulty: "Hard", day: null }];
    expect(weekClear(START, [tick("lotus", "Normal", "2026-12-06T00:00:00Z")], added, "2026-12-03", "lotus")).toEqual({ week: "2026-12-03", boss: "lotus", difficulty: "Normal", day: "2026-12-06", source: "bosses" });
    expect(weekClear(START, [], added, "2026-12-03", "lotus")).toMatchObject({ difficulty: "Hard", source: "log" });
    expect(weekClear(START, [tick("lotus", "Normal", "2026-12-05T09:00:00Z")], [], "2026-12-03", "lotus")).toBeUndefined(); // before the start
    expect(weekClear(START, [], added, "2026-12-10", "lotus")).toBeUndefined();
  });

  it("a Bosses tick of any difficulty hides a clear added for that week; a Normal one isn't in the log itself", () => {
    expect(logClears(START, [tick("lotus", "Normal", "2026-12-06T00:00:00Z")], [{ week: "2026-12-03", boss: "lotus", difficulty: "Hard", day: null }])).toEqual([]);
  });

  it("a monthly boss's month is taken by a clear on a day in it, or with no day by its week's Thursday", () => {
    const clears = [{ boss: "black_mage", day: "2026-12-02", week: "2026-11-26" }, { boss: "lucid", day: null, week: "2026-12-31" }];
    expect([monthTaken(clears, "black_mage", "2026-12"), monthTaken(clears, "black_mage", "2026-11"), monthTaken(clears, "lucid", "2026-12")]).toEqual([true, false, true]);
  });
});

describe("pitchedWeeks", () => {
  const drop = (week: string, boss: string, difficulty: string, item: string): LogDrop => ({ week, boss, difficulty, item });

  it("one week, the start's, when nothing has happened", () => {
    expect(pitchedWeeks(START, START, [], [])).toEqual([{ week: "2026-12-03", clears: [], drops: [], offers: [] }]);
  });

  it("every week from the start's to now's, newest first; clears in game order; drops; what + Drop still offers", () => {
    const now = new Date("2026-12-18T12:00:00Z"); // the week of Dec 17
    const clears = logClears(
      START,
      [tick("chosen_seren", "Hard", "2026-12-12T00:00:00Z"), tick("lotus", "Extreme", "2026-12-11T00:00:00Z"), tick("lucid", "Hard", "2026-12-05T11:00:00Z")],
      [{ week: "2026-12-10", boss: "will", difficulty: "Hard", day: null }],
    );
    const drops = [drop("2026-12-10", "lotus", "Extreme", "total_control"), drop("2026-12-10", "chosen_seren", "Hard", "mitras_rage"), drop("2026-12-03", "darknell", "Hard", "commanding_force_earring")];
    const weeks = pitchedWeeks(START, now, clears, drops);
    expect(weeks.map((w) => w.week)).toEqual(["2026-12-17", "2026-12-10", "2026-12-03"]);
    expect(weeks[0]).toEqual({ week: "2026-12-17", clears: [], drops: [], offers: [] });
    expect(weeks[1]).toEqual({
      week: "2026-12-10",
      clears: [
        { boss: "lotus", difficulty: "Extreme", day: "2026-12-11", source: "bosses" },
        { boss: "will", difficulty: "Hard", day: null, source: "log" },
        { boss: "chosen_seren", difficulty: "Hard", day: "2026-12-12", source: "bosses" },
      ],
      drops: [drop("2026-12-10", "lotus", "Extreme", "total_control"), drop("2026-12-10", "chosen_seren", "Hard", "mitras_rage")],
      // Extreme Lotus still offers Berserked (Total Control is logged); Seren nothing more
      offers: [
        { boss: "lotus", difficulty: "Extreme", item: "berserked" },
        { boss: "will", difficulty: "Hard", item: "cursed_spellbook" },
      ],
    });
    // a drop whose clear is gone (its Bosses tick removed) still shows; the week's Lucid offers its belt
    expect(weeks[2]).toEqual({
      week: "2026-12-03",
      clears: [{ boss: "lucid", difficulty: "Hard", day: "2026-12-05", source: "bosses" }],
      drops: [drop("2026-12-03", "darknell", "Hard", "commanding_force_earring")],
      offers: [{ boss: "lucid", difficulty: "Hard", item: "dreamy_belt" }],
    });
  });

  it("two drops from one clear: in column order, whatever order they were logged in", () => {
    const clears = logClears(START, [tick("lotus", "Extreme", "2026-12-06T00:00:00Z")], []);
    const w = pitchedWeeks(START, START, clears, [drop("2026-12-03", "lotus", "Extreme", "total_control"), drop("2026-12-03", "lotus", "Extreme", "berserked")]);
    expect(w[0]!.drops.map((d) => d.item)).toEqual(["berserked", "total_control"]);
    expect(w[0]!.offers).toEqual([]);
  });

  it("weeks across a new year", () => {
    expect(pitchedWeeks(new Date("2026-12-28T00:00:00Z"), new Date("2027-01-08T00:00:00Z"), [], []).map((w) => w.week)).toEqual(["2027-01-07", "2026-12-31", "2026-12-24"]);
  });
});

describe("pitchedTotals", () => {
  it("clears and drops per boss and difficulty, in game order, only those with any", () => {
    const clears = [
      { boss: "lucid", difficulty: "Hard" },
      { boss: "lotus", difficulty: "Hard" },
      { boss: "lucid", difficulty: "Hard" },
      { boss: "lucid", difficulty: "Normal" }, // not pitched
    ];
    const drops: LogDrop[] = [
      { week: "2026-12-03", boss: "lucid", difficulty: "Hard", item: "dreamy_belt" },
      // a drop whose clear is gone still counts as a drop
      { week: "2026-12-03", boss: "darknell", difficulty: "Hard", item: "commanding_force_earring" },
    ];
    expect(pitchedTotals(clears, drops)).toEqual([
      { boss: "lotus", difficulty: "Hard", clears: 1, drops: [] },
      { boss: "lucid", difficulty: "Hard", clears: 2, drops: ["dreamy_belt"] },
      { boss: "darknell", difficulty: "Hard", clears: 0, drops: ["commanding_force_earring"] },
    ]);
    expect(pitchedTotals([], [])).toEqual([]);
  });

  it("a boss's drops in column order", () => {
    const d = (item: string): LogDrop => ({ week: "2026-12-03", boss: "lotus", difficulty: "Extreme", item });
    expect(pitchedTotals([], [d("total_control"), d("berserked")])[0]!.drops).toEqual(["berserked", "total_control"]);
  });
});

describe("dropDay and isBossWeek", () => {
  it("a drop's grid day: its clear's day, else its week's Thursday", () => {
    expect(dropDay("2026-12-03", "2026-12-05")).toBe("2026-12-05");
    expect(dropDay("2026-12-03", null)).toBe("2026-12-03");
  });

  it("a boss week is a real Thursday", () => {
    expect(isBossWeek("2026-12-03")).toBe(true);
    expect(isBossWeek("2026-12-04")).toBe(false); // a Friday
    expect(isBossWeek("2026-02-30")).toBe(false); // not a day
    expect(isBossWeek("soon")).toBe(false);
  });
});
