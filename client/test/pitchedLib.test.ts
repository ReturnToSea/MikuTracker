import { describe, expect, it } from "vitest";
import type { PitchedColumn, PitchedLogView, PitchedWeek } from "../src/api/types";
import { bossGroups, clearCount, clearName, dayLabel, daysOf, detailsSet, dropNames, dropOffers, dropSources, howOptions, ownedText, weekLabel } from "../src/lib/pitched";

const col = (id: string, boss: string, bossName: string, difficulties: PitchedColumn["difficulties"]): PitchedColumn => ({ id, name: id, boss, bossName, difficulties, cost: 130, icon: null });

describe("weekLabel and dayLabel", () => {
  it("a boss week Thursday to Wednesday, the month once when it doesn't change", () => {
    expect(weekLabel("2026-12-03")).toBe("Dec 3 – 9");
    expect(weekLabel("2026-11-26")).toBe("Nov 26 – Dec 2");
    expect(weekLabel("2026-12-31")).toBe("Dec 31 – Jan 6");
    expect(weekLabel("2026-10-22")).toBe("Oct 22 – 28");
  });

  it("a UTC day, whatever the computer's time zone", () => {
    expect(dayLabel("2026-12-03")).toBe("Thu, Dec 3");
    expect(dayLabel("2027-01-01")).toBe("Fri, Jan 1");
  });
});

describe("words", () => {
  it("clear names and counts", () => {
    expect(clearName({ lucid: "Lucid" }, "lucid", "Hard")).toBe("Hard Lucid");
    expect(clearName({}, "new_boss", "Normal")).toBe("Normal new_boss");
    expect([clearCount(0), clearCount(1), clearCount(6)]).toEqual(["0 clears", "1 clear", "6 clears"]);
  });

  it("how an item was got: the Challenger box only for Challenger characters", () => {
    expect(howOptions(false)).toEqual(["drop", "crafted", "mysticFrontier"]);
    expect(howOptions(true)).toEqual(["drop", "crafted", "mysticFrontier", "challengerBox"]);
  });

  it("a tick's details are set (green) when set by hand or filled in from a drop; a plain tick is still to set (orange)", () => {
    const tick = { day: "2026-10-01", how: null, boss: null, difficulty: null, byHand: false };
    expect(detailsSet(tick)).toBe(false);
    expect(detailsSet({ ...tick, byHand: true })).toBe(true); // saved from its details box, even with "Not said"
    expect(detailsSet({ ...tick, how: "drop", boss: "lucid", difficulty: "Hard" })).toBe(true); // from a logged drop
  });

  it("a ticked cell's hover text", () => {
    expect(ownedText("Dreamy Belt", { day: "2026-10-01", how: "drop", boss: "lucid", difficulty: "Hard", byHand: false }, "Lucid")).toBe("Dreamy Belt: got Thu, Oct 1 · Boss drop (Hard Lucid)");
    expect(ownedText("Dreamy Belt", { day: "2026-10-01", how: "crafted", boss: null, difficulty: null, byHand: true }, "Lucid")).toBe("Dreamy Belt: got Thu, Oct 1 · Crafted (Whisper Crystals)");
    expect(ownedText("Dreamy Belt", { day: "2026-10-01", how: null, boss: null, difficulty: null, byHand: false }, "Lucid")).toBe("Dreamy Belt: got Thu, Oct 1");
  });
});

describe("the grid's header", () => {
  it("bosses over their columns, in order", () => {
    const columns = [col("berserked", "lotus", "Lotus", ["Hard", "Extreme"]), col("total_control", "lotus", "Lotus", ["Extreme"]), col("magic_eyepatch", "damien", "Damien", ["Hard"]), col("x", "lotus", "Lotus", ["Hard"])];
    expect(bossGroups(columns)).toEqual([
      { boss: "lotus", name: "Lotus", span: 2 },
      { boss: "damien", name: "Damien", span: 1 },
      { boss: "lotus", name: "Lotus", span: 1 },
    ]);
    expect(bossGroups([])).toEqual([]);
  });

  it("which bosses an item drops from, for its details", () => {
    expect(dropSources(col("berserked", "lotus", "Lotus", ["Hard", "Extreme"]))).toEqual([
      { boss: "lotus", difficulty: "Hard", label: "Hard Lotus" },
      { boss: "lotus", difficulty: "Extreme", label: "Extreme Lotus" },
    ]);
  });
});

describe("the log", () => {
  const log = {
    bosses: { lotus: "Lotus", chosen_seren: "Chosen Seren" },
    items: { berserked: { name: "Berserked", icon: null }, total_control: { name: "Total Control", icon: null }, mitras_rage: { name: "Mitra's Rage: Thief", icon: null } },
  } as unknown as PitchedLogView;
  const week: PitchedWeek = {
    week: "2026-12-03",
    clears: [],
    drops: [{ week: "2026-12-03", boss: "lotus", difficulty: "Extreme", item: "total_control" }],
    offers: [
      { boss: "lotus", difficulty: "Extreme", item: "berserked" },
      { boss: "chosen_seren", difficulty: "Hard", item: "mitras_rage" },
    ],
  };

  it("+ Drop's choices: the character's version, the clear, and whether it has it", () => {
    expect(dropOffers(week, log, (item) => item === "berserked")).toEqual([
      { boss: "lotus", difficulty: "Extreme", item: "berserked", name: "Berserked", from: "Extreme Lotus", has: true },
      { boss: "chosen_seren", difficulty: "Hard", item: "mitras_rage", name: "Mitra's Rage: Thief", from: "Hard Chosen Seren", has: false },
    ]);
  });

  it("the week's drops by name", () => {
    expect(dropNames(week, log)).toEqual([{ boss: "lotus", item: "total_control", name: "Total Control", from: "Extreme Lotus" }]);
  });

  it("the days a clear can be added on: its week, none after today", () => {
    expect(daysOf("2026-11-26", "2026-12-05")).toEqual(["2026-11-26", "2026-11-27", "2026-11-28", "2026-11-29", "2026-11-30", "2026-12-01", "2026-12-02"]);
    expect(daysOf("2026-12-03", "2026-12-05")).toEqual(["2026-12-03", "2026-12-04", "2026-12-05"]);
    expect(daysOf("2026-12-03", "2026-12-03")).toEqual(["2026-12-03"]);
  });
});
