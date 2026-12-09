import { HEXA_DEFAULTS, type HexaInput, type HexaStat } from "@miku/shared";
import type { HexaBoard } from "../src/api/types";

// A made-up HEXA board (the HEXA page's and the Quanah HEXA tab's tests): the numbers are the server's to work
// out (tested there); here, what the page shows and does.
export const NODES: HexaBoard["nodes"] = [
  ["origin", "Divided Heavens", "skill", 1],
  ["ascent", "Heartbound Verse", "skill", 0],
  ["mastery1", "Plum Blossom: Storm", "mastery", 0],
  ["mastery2", "Spirit Strike", "mastery", 0],
  ["mastery3", "Wish Unending", "mastery", 0],
  ["mastery4", "Raining Blossoms", "mastery", 0],
  ["boost1", "Thousand Blossom Flurry", "boost", 0],
  ["boost2", "Soul Immeasurable", "boost", 0],
  ["boost3", "Dancing Annihilation", "boost", 0],
  ["boost4", "Blade of the Unbound Heart", "boost", 0],
  ["janus", "Sol Janus", "common", 0],
  ["hecate", "Sol Hecate", "common", 0],
  ["common3", "Lotus Flower", "common", 0],
].map(([key, name, group, min]) => ({ key, name, group, icon: key === "origin" ? "/item-icons/hexa/Len_1.png" : null, min, max: 30 }) as HexaBoard["nodes"][number]);
export const row = (node: string, name: string, from: number, to: number, frags: number, fd: number, total: number, days: number | null, partial = false) => ({ node, name, icon: null, from, to, cost: { erda: 3, frags }, fd, partial, total: { erda: 3, frags: total }, days, estimate: { cost: node.startsWith("stat"), fd: node.startsWith("stat") || partial } });
export const line = (stat: HexaStat | null, level: number) => ({ stat, level });
export const INPUT: HexaInput = {
  ...structuredClone(HEXA_DEFAULTS),
  stats: [
    { lines: [line("att", 4), line("mainStat", 8), line("critDmg", 8)], unlocked: true },
    { lines: [line("bossDmg", 2), line(null, 0), line(null, 0)], unlocked: true },
    { lines: [line(null, 0), line(null, 0), line(null, 0)], unlocked: false },
  ],
};
export const step = (node: string, name: string, from: number, to: number, fd: number, done: boolean, days: number | null) => ({ node, name, icon: null, from, to, cost: { erda: 3, frags: 50 }, fd, estimate: { cost: node.startsWith("stat"), fd: node.startsWith("stat") }, done, days });
export const BOARD: HexaBoard = {
  known: true,
  input: INPUT,
  nodes: NODES,
  invested: { erda: 25, frags: 3000, exact: false },
  left: { erda: 1439, frags: 38743, exact: true },
  stats: [
    { lines: INPUT.stats[0].lines, rank: 20, unlocked: true, needs: null, spent: { erda: 5, frags: 351.2 }, left: { erda: 0, frags: 0 }, worked: ["att", "mainStat", "critDmg"], assumed: false, fdNow: 4.86, fdToCome: 0 },
    { lines: INPUT.stats[1].lines, rank: 2, unlocked: true, needs: null, spent: { erda: 10, frags: 220 }, left: { erda: 0, frags: 298.4 }, worked: ["bossDmg", "att", "mainStat"], assumed: true, fdNow: 0.19, fdToCome: 3.51 },
    { lines: INPUT.stats[2].lines, rank: 0, unlocked: false, needs: null, spent: { erda: 0, frags: 0 }, left: { erda: 15, frags: 673.1 }, worked: ["ied", "att", "mainStat"], assumed: true, fdNow: 0, fdToCome: 3.87 },
  ],
  priority: [
    row("mastery3", "Wish Unending", 0, 1, 50, 5.33, 50, 0),
    row("hecate", "Sol Hecate", 0, 1, 125, 3.75, 175, 2.5),
    row("stat2", "HEXA Stat II", 2, 20, 298, 3.51, 473, 40),
    row("boost1", "Thousand Blossom Flurry", 1, 4, 300, 0.12, 773, null, true),
  ],
  fdToDesired: 89.97,
  fragments: { perWeek: 160, needed: 38714.5, days: 1283.4 },
  order: [
    step("mastery3", "Wish Unending", 0, 1, 5.33, true, 0),
    step("mastery1", "Plum Blossom: Storm", 0, 1, 2.06, false, 0),
    step("stat1", "HEXA Stat I", 0, 20, 3.92, true, 0),
    step("hecate", "Sol Hecate", 0, 1, 3.75, false, 2.5),
    step("origin", "Divided Heavens", 29, 30, 1.2, false, null),
  ],
  icons: { stat: null, erda: "/item-icons/hexa/sol-erda.png", frags: null },
  // (made-up figures, not the game's: the page shows and adds the server's)
  figures: { erdaRequest: 91, dungeons: { none: 0, highMountain: 41, anglerCompany: 56, nightmareParadise: 71 } },
  source: "MapleScouter (GMS, Heroic)",
  attNode: null,
};

