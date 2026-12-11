import { type QuanahCharacterInput, type QuanahItemInput, quanahItemInput, STAT_VALUE_DEFAULTS } from "@miku/shared";
import { bestFlameScore, flameScore, flameWeights } from "../calc/flames";
import { type FlameRow, flameGrid } from "../calc/gearDetails";
import { allQuanahItems, type BuildCount, buildCount, countLines, isDoublePrime, type LineCount, type LineRule, type QuanahDef, quanahCatalog, type TopLines } from "../calc/quanah";
import { db } from "../db";
import { branchesOf } from "../gameFigures/gear";
import { jobStats } from "../gameFigures/jobStats";
import { nearestLine, potentialOptions } from "../gameFigures/potential";
import { HOLOGRAM_SKILLS, LIBAE_PIECES, MAPAE, QUANAH_ENDS } from "../gameFigures/quanah";
import { HttpError } from "../http";
import { iconFiles } from "./icons";
import { parseSaved } from "./saved";

// The Quanah Gear tab (v6.0.0, event mode): the owner's one Quanah character, typed by hand (never in
// Nexon's rankings, never on the normal pages), and each item of its class's list as typed.

export interface QuanahCharacterView extends QuanahCharacterInput {
  createdAt: string;
}
export interface QuanahItemView {
  key: string;
  name: string;
  icon: string | null; // its picture's address (null: none downloaded, or a letter)
  letter: string | null;
  level: number;
  starMax: number;
  flames: boolean; // it can have flames
  potential: boolean; // it can have potential
  rule: LineRule;
  skills: boolean;
  ring: boolean;
  levelBox: boolean;
  levelConfirmed: boolean; // the Mapae's level: false until checked in game
  attBox: boolean;
  saved: QuanahItemInput; // as typed (none: not obtained, nothing set)
  lines: LineCount; // the potential lines that count
  doublePrime: boolean; // all three lines right, two of them prime (v6.1.1)
  flameScore: number | null; // the Flames page's score and best (null: no flames)
  flameBest: number | null;
}
export interface QuanahBoard {
  ends: string; // when the event world closes
  character: QuanahCharacterView | null;
  sections: { key: string; title: string; groups: { key: string; title: string; items: QuanahItemView[] }[] }[];
  build: BuildCount | null;
}

const BLANK: QuanahItemInput = { have: false, stars: 0, flames: {}, potential: null };

async function character(ownerId: string) {
  return db().quanahCharacter.findUnique({ where: { ownerId } });
}
async function savedItems(ownerId: string): Promise<Record<string, QuanahItemInput>> {
  const rows = await db().quanahItem.findMany({ where: { ownerId } });
  return Object.fromEntries(rows.flatMap((r) => {
    const v = parseSaved(r.data, quanahItemInput);
    return v ? [[r.item, v]] : [];
  }));
}

// The Legendary rank's lines: its first line's (only Legendary-value lines can be the first line: prime),
// and any line's (the Legendary and Unique values: what counts).
function topLines(def: QuanahDef): TopLines {
  const legendary = def.potential ? potentialOptions(def.potential, def.level).legendary : undefined;
  return { legendary: new Set(legendary?.[0]?.map((o) => o.line) ?? []), top: new Set(legendary?.flat().map((o) => o.line) ?? []) };
}

// What's saved, as it's shown and counted: a potential line the item can no longer roll (its level or
// the tables changed) reads as the nearest line it can, as on the normal Gear pages.
function readItem(def: QuanahDef, v: QuanahItemInput): QuanahItemInput {
  const p = v.potential;
  const options = p && def.potential ? potentialOptions(def.potential, def.level)[p.rank] : undefined;
  if (!p || !options) return v;
  return { ...v, potential: { ...p, lines: p.lines.map((l, i) => (l === null ? null : (nearestLine(l, options[i]!.map((o) => o.line)) ?? l))) } };
}

export async function quanahBoard(ownerId: string): Promise<QuanahBoard> {
  const c = await character(ownerId);
  if (!c) return { ends: QUANAH_ENDS, character: null, sections: [], build: null };
  const saved = await savedItems(ownerId);
  const icons = iconFiles();
  const stats = jobStats(c.job, branchesOf(c.job));
  const sections = quanahCatalog(c.job, { arcane: c.arcane, dawn: c.dawn }, saved).map((s) => ({
    key: s.key,
    title: s.title,
    groups: s.groups.map((g) => ({
      key: g.key,
      title: g.title,
      items: g.items.map((def): QuanahItemView => {
        const v = readItem(def, saved[def.key] ?? BLANK);
        const grid = flameGrid(def.di);
        const weights = stats && grid.length ? flameWeights(stats, STAT_VALUE_DEFAULTS, def.di.slot === "weapon") : null;
        return {
          key: def.key,
          name: def.name,
          icon: def.icon && icons.has(`${def.icon}.png`) ? `/item-icons/${def.icon}.png` : null,
          letter: def.letter,
          level: def.level,
          starMax: def.starMax,
          flames: grid.length > 0,
          potential: def.potential !== null,
          rule: def.rule,
          skills: def.skills,
          ring: def.ring,
          levelBox: def.levelBox,
          levelConfirmed: !def.levelBox || MAPAE.levelConfirmed,
          attBox: def.attBox,
          saved: v,
          lines: countLines(def.rule, v.potential?.lines ?? [], c.job, topLines(def), c.wseBoss),
          doublePrime: v.have && isDoublePrime(def.rule, v.potential?.lines ?? [], c.job, topLines(def), c.wseBoss),
          flameScore: weights ? flameScore(grid, weights, v.flames) / 100 : null,
          flameBest: weights ? bestFlameScore(grid, weights) / 100 : null,
        };
      }),
    })),
  }));
  const pieces = LIBAE_PIECES.filter((p) => p.skills).map((p) => saved[p.key]?.skills ?? []);
  return {
    ends: QUANAH_ENDS,
    character: { name: c.name, job: c.job as QuanahCharacterInput["job"], level: c.level, build: c.build as QuanahCharacterInput["build"], arcane: c.arcane, dawn: c.dawn, wseBoss: c.wseBoss, createdAt: c.createdAt.toISOString() },
    sections,
    build: buildCount(c.build as QuanahCharacterInput["build"], pieces),
  };
}

// Makes the Quanah character, or changes it. Its class can't change (the owner: its gear is the class's;
// delete it and make it again).
export async function saveQuanahCharacter(ownerId: string, input: QuanahCharacterInput) {
  const c = await character(ownerId);
  if (c && c.job !== input.job) throw new HttpError(409, "The class can't change: delete the Quanah character and make it again.");
  await db().quanahCharacter.upsert({ where: { ownerId }, create: { ownerId, ...input }, update: input });
}
// Deleting the Quanah character takes its gear with it.
export async function deleteQuanahCharacter(ownerId: string) {
  if (!(await character(ownerId))) throw new HttpError(404, "There's no Quanah character");
  // (its HEXA plan and the Progress page's figures go with it; Settings stay: they're the owner's, v6.1.0)
  await db().$transaction([db().quanahItem.deleteMany({ where: { ownerId } }), db().quanahHexa.deleteMany({ where: { ownerId } }), db().quanahProgress.deleteMany({ where: { ownerId } }), db().quanahCharacter.delete({ where: { ownerId } })]);
}

// The item as the character's class has it, from every item it can have (the Arcane and Dawn items
// included, shown or not, so a button change never loses what's typed). 404 for one it can't have.
async function itemFor(ownerId: string, key: string, typed: Partial<QuanahItemInput> = {}) {
  const c = await character(ownerId);
  if (!c) throw new HttpError(404, "Make your Quanah character first");
  const saved = await savedItems(ownerId);
  // (a level or attack being typed in place of the saved one; not given: the saved one)
  const given = Object.fromEntries(Object.entries(typed).filter(([, v]) => v !== undefined));
  const def = allQuanahItems(c.job, { ...saved, [key]: { ...saved[key], ...given } as QuanahItemInput }).find((d) => d.key === key);
  if (!def) throw new HttpError(404, "Unknown item");
  return { def, job: c.job };
}

// What can be set on an item: its star range, its flame grid, its potential lines per rank.
export interface QuanahItemOptions {
  starMax: number;
  flames: FlameRow[];
  potential: Partial<Record<string, { line: string; chance: number }[][]>> | null;
  skills: readonly string[] | null;
}
export async function quanahItemOptions(ownerId: string, key: string, level?: number, att?: number): Promise<QuanahItemOptions> {
  const { def } = await itemFor(ownerId, key, { level, att });
  return { starMax: def.starMax, flames: flameGrid(def.di), potential: def.potential ? potentialOptions(def.potential, def.level) : null, skills: def.skills ? HOLOGRAM_SKILLS : null };
}

// Saves an item, each value checked against what the item can have.
export async function saveQuanahItem(ownerId: string, key: string, input: QuanahItemInput) {
  const { def } = await itemFor(ownerId, key, { level: input.level, att: input.att });
  if (input.stars > def.starMax) throw new HttpError(400, def.starMax === 0 ? "This item takes no stars in Quanah" : `Stars go up to ${def.starMax} on this item`);
  const grid = flameGrid(def.di);
  for (const [stat, tier] of Object.entries(input.flames)) {
    const value = grid.find((r) => r.stat === stat)?.values[tier - 1];
    if (value === null || value === undefined) throw new HttpError(400, grid.length === 0 ? "This item can't have flames" : `This item can't roll ${stat} at tier ${tier}`);
  }
  if (input.potential) {
    const lines = def.potential ? potentialOptions(def.potential, def.level)[input.potential.rank] : undefined;
    if (!lines) throw new HttpError(400, "This item can't have potential");
    input.potential.lines.forEach((line, i) => {
      if (line !== null && !lines[i]!.some((o) => o.line === line)) throw new HttpError(400, `Line ${i + 1} can't be "${line}" on this item`);
    });
  }
  if ((input.skills !== undefined || input.jewels !== undefined) && !def.skills) throw new HttpError(400, "Only Libae's hat, top, bottom, shoes, gloves and cape have skill lines and jewels");
  for (const s of input.skills ?? []) if (s !== null && !(HOLOGRAM_SKILLS as readonly string[]).includes(s)) throw new HttpError(400, `Unknown skill line "${s}"`);
  if (input.ring !== undefined && !def.ring) throw new HttpError(400, "Only the rings have a level here");
  if (def.ring && (input.stars > 0 || input.potential || Object.keys(input.flames).length > 0)) throw new HttpError(400, "The rings take only a level here");
  if (input.level !== undefined && !def.levelBox) throw new HttpError(400, "Only the Inspector's Mapae's level can be typed");
  if (input.att !== undefined && !def.attBox) throw new HttpError(400, "Only Libae's weapon's attack can be typed");
  await db().quanahItem.upsert({ where: { ownerId_item: { ownerId, item: key } }, create: { ownerId, item: key, data: JSON.stringify(input) }, update: { data: JSON.stringify(input) } });
}
