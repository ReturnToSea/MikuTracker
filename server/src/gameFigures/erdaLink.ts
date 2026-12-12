import { readFileSync } from "node:fs";
import path from "node:path";

// Erel Light's Erda Link (v6.3.0): the SHINE classes' 6th job tree in place of the HEXA Matrix. Its figures:
// `erda-link.json`, rebuilt by hand with `node scripts/erda-link-data.mjs` from masonym.dev's datamine (the game's own
// data: every stone, the tree's nodes and what each needs first, the cost tables, the SHINE Stones' chances), checked
// against the owner's Discord sheet (every table agrees: tempdata/v63/RESEARCH.md). Read on first use.

export type Category = "origin" | "skill" | "rush" | "boost" | "ultimate" | "SHINE";
export interface ErdaStone {
  id: number;
  category: Exclude<Category, "SHINE">;
  cost: string; // the cost table it uses ("default", "half", "solJanus", "rushEnd", "origin", …)
  max: number;
  name: string;
  desc: string;
  passives: Record<string, Record<string, number>>[]; // by level: each stat's amount
  icon: string; // "<category>/<id>" in masonym's copies
}
export interface ErdaNodeFigure {
  index: number;
  sector: string;
  stone: number;
  x: number | null; // its place on the 1,800 × 1,440 board (none: a SHINE Stone, drawn under the tree)
  y: number | null;
  and: number[]; // nodes that all must be leveled first
  or: number[]; // nodes one of which must be (none: from the core)
}
export interface Condition {
  type: "stone" | "level" | "stonelevel";
  stoneType?: string;
  count?: number;
  level?: string;
  lv?: number;
}
export interface ShineFigure {
  id: number;
  order: number;
  max: number;
  conditions: Condition[];
  chances: [success: number, fail: number, drop: number][]; // in %, the attempt to reach each level 1…20
  passives: Record<string, Record<string, number>>[];
}
type Cost = { fragments: number; solErda?: number; meso?: number };
export interface ErdaFigures {
  generated: string;
  source: string;
  nodes: ErdaNodeFigure[];
  stones: ErdaStone[];
  costs: { activation: Record<string, Record<string, Cost>>; enforcement: Record<string, Record<string, Record<string, Cost>>> };
  shine: ShineFigure[];
}

let figures: ErdaFigures | undefined;
export function erdaFigures(): ErdaFigures {
  figures ??= JSON.parse(readFileSync(path.join(import.meta.dirname, "erda-link.json"), "utf8")) as ErdaFigures;
  return figures;
}
// The classes that have Erda Link (their tree in the figures: Erel Light's only, until v6.5.0): @miku/shared's.
export { hasErdaLink } from "@miku/shared";
// A SHINE Stone's activation (the owner's sheet: 7 Sol Erda; masonym's datamine also says 100 fragments, which the owner
// doesn't remember paying).
export const SHINE_ACTIVATION = { solErda: 7, fragments: 0 } as const;
// SHINE Stones wanted to start (the owner: the recommended order takes them to 16; past it they rarely succeed).
export const SHINE_WANT = 16;
