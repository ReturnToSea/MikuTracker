import { type QuanahCharacterInput, type QuanahItemInput, quanahItemInput, STAT_VALUE_DEFAULTS } from "@miku/shared";
import { bestFlameScore, flameScore, flameWeights } from "../calc/flames";
import { type FlameRow, flameGrid } from "../calc/gearDetails";
import { allQuanahItems, buildCount, countLines, hasSpares, isDoublePrime, type LineCount, type LineRule, PICK_RANKS, type Picks, type QuanahDef, quanahCatalog, quanahPicks, takesBossMax, type TopLines, usualModes } from "../calc/quanah";
import { db } from "../db";
import { branchesOf } from "../gameFigures/gear";
import { jobStats } from "../gameFigures/jobStats";
import { nearestLine, potentialOptions } from "../gameFigures/potential";
import { LIBAE_PIECES, QUANAH_ENDS, type QuanahBuild } from "../gameFigures/quanah";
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
  ring: boolean;
  attBox: boolean;
  bossBox: boolean; // a secondary: how many of its double prime's lines can be Boss Damage % (v6.2.0; an emblem can't roll it)
  modes: number[]; // how it's starred from 15★ to 21★: its own picks, or its kind's usual way (v6.2.0)
  spares: boolean; // its spare copies are typed on it (not Libae's or the Mapae: never short of them; the Eternals': boxes, on Progress)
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
}

const BLANK: QuanahItemInput = { have: false, stars: 0, flames: {}, potential: null };

async function character(ownerId: string) {
  return db().quanahCharacter.findUnique({ where: { ownerId } });
}
export async function savedItems(ownerId: string): Promise<Record<string, QuanahItemInput>> {
  const rows = await db().quanahItem.findMany({ where: { ownerId } });
  return Object.fromEntries(rows.flatMap((r) => {
    const v = parseSaved(r.data, quanahItemInput);
    return v ? [[r.item, v]] : [];
  }));
}

// The Legendary rank's lines: its first line's (only Legendary-value lines can be the first line: prime),
// and any line's (the Legendary and Unique values: what counts).
export function topLines(def: Pick<QuanahDef, "potential" | "level">): TopLines {
  const legendary = def.potential ? potentialOptions(def.potential, def.level).legendary : undefined;
  return { legendary: new Set(legendary?.[0]?.map((o) => o.line) ?? []), top: new Set(legendary?.flat().map((o) => o.line) ?? []) };
}

// What's saved, as it's shown and counted: a potential line the item can no longer roll (its level or
// the tables changed) reads as the nearest line it can, as on the normal Gear pages. Since v6.2.2 (the owner) only the
// picker's lines and ranks are read: a line it doesn't offer is an empty one, an Epic or Rare potential none (so its
// rank-ups count from Rare); they're cleared when the item is next saved.
function readItem(def: QuanahDef, v: QuanahItemInput, job: string): QuanahItemInput {
  const p = v.potential;
  if (p && !(PICK_RANKS as readonly string[]).includes(p.rank)) return { ...v, potential: null };
  const all = def.potential ? potentialOptions(def.potential, def.level) : undefined;
  const options = p && all?.[p.rank];
  if (!p || !options) return v;
  const picks = quanahPicks(def.rule, job, all)[p.rank as keyof Picks]!;
  const read = (l: string | null, i: number) => {
    const near = l === null ? null : (nearestLine(l, options[i]!.map((o) => o.line)) ?? l);
    return near !== null && picks[i]!.includes(near) ? near : null;
  };
  return { ...v, potential: { ...p, lines: p.lines.map(read) } };
}

export async function quanahBoard(ownerId: string): Promise<QuanahBoard> {
  const c = await character(ownerId);
  if (!c) return { ends: QUANAH_ENDS, character: null, sections: [] };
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
        const v = readItem(def, saved[def.key] ?? BLANK, c.job);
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
          ring: def.ring,
          attBox: def.attBox,
          bossBox: takesBossMax(def),
          modes: v.modes ?? usualModes(def.key),
          spares: hasSpares(def),
          saved: v,
          lines: countLines(def.rule, v.potential?.lines ?? [], c.job, topLines(def)),
          doublePrime: v.have && isDoublePrime(def.rule, v.potential?.lines ?? [], c.job, topLines(def), v.bossMax),
          flameScore: weights ? flameScore(grid, weights, v.flames) / 100 : null,
          flameBest: weights ? bestFlameScore(grid, weights) / 100 : null,
        };
      }),
    })),
  }));
  return {
    ends: QUANAH_ENDS,
    character: { name: c.name, job: c.job as QuanahCharacterInput["job"], level: c.level, arcane: c.arcane, dawn: c.dawn, createdAt: c.createdAt.toISOString() },
    sections,
  };
}

// What was typed on the gear until v6.2.0 (a Libae piece's skill lines and max-level jewels): 18 / 18's and the jewels'
// starting numbers on Progress.
export async function typedOnGear(ownerId: string): Promise<{ skills: number; jewels: number }> {
  const c = await character(ownerId);
  const saved = await savedItems(ownerId);
  const pieces = LIBAE_PIECES.filter((p) => p.skills).map((p) => saved[p.key]);
  return { skills: c?.build ? buildCount(c.build as QuanahBuild, pieces.map((p) => p?.skills ?? [])).have : 0, jewels: pieces.reduce((a, p) => a + (p?.jewels ?? 0), 0) };
}

// Makes the Quanah character, or changes it. Its class can't change (the owner: its gear is the class's;
// delete it and make it again).
export async function saveQuanahCharacter(ownerId: string, input: QuanahCharacterInput) {
  const c = await character(ownerId);
  if (c && c.job !== input.job) throw new HttpError(409, "The class can't change: delete the Quanah character and make it again.");
  await db().quanahCharacter.upsert({ where: { ownerId }, create: { ownerId, ...input, build: "" }, update: input });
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
  // (an attack being typed in place of the saved one; not given: the saved one)
  const given = Object.fromEntries(Object.entries(typed).filter(([, v]) => v !== undefined));
  const def = allQuanahItems(c.job, { ...saved, [key]: { ...saved[key], ...given } as QuanahItemInput }).find((d) => d.key === key);
  if (!def) throw new HttpError(404, "Unknown item");
  return { def, job: c.job };
}

// What can be set on an item: its star range, its flame grid, its potential lines per rank, and the picker's (v6.2.2: the
// ranks and lines it offers, in its order; null: no potential).
export interface QuanahItemOptions {
  starMax: number;
  flames: FlameRow[];
  potential: Partial<Record<string, { line: string; chance: number }[][]>> | null;
  picks: Picks | null;
}
export async function quanahItemOptions(ownerId: string, key: string, att?: number): Promise<QuanahItemOptions> {
  const { def, job } = await itemFor(ownerId, key, { att });
  const potential = def.potential ? potentialOptions(def.potential, def.level) : null;
  return { starMax: def.starMax, flames: flameGrid(def.di), potential, picks: potential ? quanahPicks(def.rule, job, potential) : null };
}

// Saves an item, each value checked against what the item can have.
export async function saveQuanahItem(ownerId: string, key: string, input: QuanahItemInput) {
  const { def } = await itemFor(ownerId, key, { att: input.att });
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
  if (input.modes !== undefined && def.starMax === 0) throw new HttpError(400, "This item takes no stars in Quanah");
  if (input.copies !== undefined && !hasSpares(def)) throw new HttpError(400, "This item's spares aren't counted");
  if (input.bossMax !== undefined && !takesBossMax(def)) throw new HttpError(400, "Only a secondary's double prime can have Boss Damage % lines");
  if (input.ring !== undefined && !def.ring) throw new HttpError(400, "Only the rings have a level here");
  if (def.ring && (input.stars > 0 || input.potential || Object.keys(input.flames).length > 0)) throw new HttpError(400, "The rings take only a level here");
  // (the Mapae's level was typed until v6.2.2: it's Lv. 160)
  if (input.level !== undefined) throw new HttpError(400, "An item's level can't be typed");
  if (input.att !== undefined && !def.attBox) throw new HttpError(400, "Only Libae's weapon's attack can be typed");
  // (what was typed here before v6.2.0 is kept: Progress's 18 / 18 and jewels start from it until they're typed)
  const old = (await savedItems(ownerId))[key];
  const { skills, jewels } = old ?? {};
  const data = JSON.stringify({ ...input, skills, jewels });
  await db().quanahItem.upsert({ where: { ownerId_item: { ownerId, item: key } }, create: { ownerId, item: key, data }, update: { data } });
}
