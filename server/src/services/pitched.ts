// The Pitched page (v5.0.0): the grid of Pitched Boss items each character has, its Pitched Whisper
// Crystals, and the weekly drop log. The log reads the Bosses page's ticks (never changes them) and
// keeps its own drops and added clears.
import { byHandWorld, type Difficulty, type PitchedClearInput, type PitchedDropInput, type PitchedHow, type PitchedItemInput } from "@miku/shared";
import { bossWeek, weeklyReset } from "../calc/bosses";
import { dropDay, isBossWeek, logClears, monthTaken, PITCHED_BOSSES, weekClear, type PitchedWeek, pitchedBoss, pitchedTotals, pitchedWeeks, versionFor } from "../calc/pitched";
import { addUtcDays, startOfUtcDay, utcDay } from "../calc/utcDays";
import { db } from "../db";
import { findBoss } from "../gameFigures/bosses";
import { gearFile } from "../gameFigures/gear";
import { findPitched, PITCHED_ITEMS, PITCHED_PATCH, type PitchedItem } from "../gameFigures/pitched";
import { HttpError } from "../http";
import { listCharacters, ownCharacter } from "./characters";
import { iconFiles } from "./icons";

// An item as one character has it: its version's name and picture (the item's own when the job's
// version isn't known).
export interface PitchedVersionView {
  name: string;
  icon: string | null;
}
export interface PitchedOwned {
  day: string;
  how: PitchedHow | null;
  boss: string | null;
  difficulty: Difficulty | null;
  byHand: boolean; // details set by hand: unticking asks first
}
export interface PitchedColumn {
  id: string;
  name: string;
  boss: string;
  bossName: string;
  difficulties: Difficulty[];
  cost: number; // Pitched Whisper Crystals
  icon: string | null;
}
export interface PitchedRow {
  id: number;
  name: string;
  job: string;
  level: number;
  avatar: string | null;
  byHand: boolean; // a Challenger character (the Challenger box is theirs only)
  items: Record<string, { version: PitchedVersionView; owned: PitchedOwned | null }>;
  has: number; // how many of the 10
  crystals: number;
}
export interface PitchedGrid {
  patch: string;
  columns: PitchedColumn[];
  characters: PitchedRow[]; // in tab order
  counts: Record<string, number>; // per item: how many of the world's characters have it
}

const iconOf = (gear: string, icons: Set<string>) => (icons.has(`${gear}.png`) ? `/item-icons/${gear}.png` : null);

function versionView(item: PitchedItem, job: string, icons: Set<string>): PitchedVersionView {
  const v = versionFor(item, job, gearFile().jobs[job]?.branches);
  return { name: v?.name ?? item.name, icon: iconOf((v ?? item.versions[0]!).gear, icons) };
}

const bossName = (boss: string) => findBoss(boss)?.name ?? boss;

// ── the grid ──

export async function pitchedGrid(ownerId: string, worldId: number): Promise<PitchedGrid> {
  const { characters } = await listCharacters(ownerId, worldId);
  const ids = characters.map((c) => c.id);
  // Stryker disable next-line ObjectLiteral: only narrows what's read; rows are matched to their character below
  const items = await db().pitchedItem.findMany({ where: { characterId: { in: ids } } });
  // Stryker disable next-line ObjectLiteral: the same narrowing
  const crystals = await db().pitchedCrystals.findMany({ where: { characterId: { in: ids } } });
  const icons = iconFiles();
  const rows = characters.map((c): PitchedRow => {
    const mine = items.filter((i) => i.characterId === c.id);
    const cells = Object.fromEntries(
      PITCHED_ITEMS.map((item) => {
        const o = mine.find((i) => i.item === item.id);
        const owned: PitchedOwned | null = o ? { day: o.day, how: o.how as PitchedHow | null, boss: o.boss, difficulty: o.difficulty as Difficulty | null, byHand: o.byHand } : null;
        return [item.id, { version: versionView(item, c.job, icons), owned }];
      }),
    );
    return {
      id: c.id,
      name: c.name,
      job: c.job,
      level: c.level,
      avatar: c.avatar,
      byHand: c.byHand,
      items: cells,
      has: Object.values(cells).filter((x) => x.owned).length,
      crystals: crystals.find((x) => x.characterId === c.id)?.count ?? 0,
    };
  });
  return {
    patch: PITCHED_PATCH,
    columns: PITCHED_ITEMS.map((i) => ({ id: i.id, name: i.name, boss: i.boss, bossName: bossName(i.boss), difficulties: i.difficulties, cost: i.cost, icon: iconOf(i.versions[0]!.gear, icons) })),
    characters: rows,
    counts: Object.fromEntries(PITCHED_ITEMS.map((i) => [i.id, rows.filter((r) => r.items[i.id]!.owned).length])),
  };
}

function known(itemId: string): PitchedItem {
  const item = findPitched(itemId);
  if (!item) throw new HttpError(404, "Not found");
  return item;
}

// A real calendar day, not after today.
function pastDay(day: string, what: string): string {
  try {
    startOfUtcDay(day);
  } catch {
    throw new HttpError(400, `${what} isn't a real day: ${day}`);
  }
  if (day > utcDay(new Date())) throw new HttpError(400, `${what} can't be in the future`);
  return day;
}

// Ticks an item in the grid, or saves its details. {} ticks it with today's date and no details
// (an item already ticked stays as it is); any detail saves them all as given, marked as set by hand.
export async function setPitchedItem(ownerId: string, characterId: number, itemId: string, input: PitchedItemInput) {
  const c = await ownCharacter(ownerId, characterId);
  const item = known(itemId);
  const where = { characterId_item: { characterId, item: itemId } };
  if (input.day === undefined && input.how === undefined && input.boss === undefined) {
    await db().pitchedItem.upsert({ where, create: { characterId, item: itemId, day: utcDay(new Date()) }, update: {} });
    return;
  }
  // (no day sent: the day already saved stays; a new tick's is today)
  const saved = await db().pitchedItem.findUnique({ where });
  const day = input.day === undefined ? (saved?.day ?? utcDay(new Date())) : pastDay(input.day, "The day it was got");
  if (input.how === "challengerBox" && !byHandWorld(c.worldId)) throw new HttpError(400, "Only Challenger World characters get Challenger boxes");
  if (input.boss !== undefined && !pitchedBoss(input.boss, input.difficulty!)?.items.includes(itemId)) throw new HttpError(400, `${input.difficulty} ${bossName(input.boss)} doesn't drop ${item.name}`);
  const data = { day, how: input.how ?? null, boss: input.boss ?? null, difficulty: input.difficulty ?? null, byHand: true };
  const drop = input.how === "drop" && input.boss !== undefined ? { day, boss: input.boss, difficulty: input.difficulty! } : null;
  const before = saved ? asDrop(saved) : null;
  const start = await logStart(ownerId);
  await db().$transaction(async (tx) => {
    await tx.pitchedItem.upsert({ where, create: { characterId, item: itemId, ...data }, update: data });
    await followGrid(tx, characterId, item, before, drop, start);
  });
}

export async function untickPitchedItem(ownerId: string, characterId: number, itemId: string) {
  await ownCharacter(ownerId, characterId);
  const item = known(itemId);
  const start = await logStart(ownerId);
  const saved = await db().pitchedItem.findUnique({ where: { characterId_item: { characterId, item: itemId } } });
  await db().$transaction(async (tx) => {
    await tx.pitchedItem.deleteMany({ where: { characterId, item: itemId } });
    await followGrid(tx, characterId, item, saved ? asDrop(saved) : null, null, start);
  });
}

type Tx = Parameters<Parameters<ReturnType<typeof db>["$transaction"]>[0]>[0];

type GridDrop = { day: string; boss: string; difficulty: Difficulty };
// A saved grid item as the drop it says it was (null: not a boss drop).
const asDrop = (i: { how: string | null; boss: string | null; difficulty: string | null; day: string }): GridDrop | null =>
  i.how === "drop" && i.boss && i.difficulty ? { day: i.day, boss: i.boss, difficulty: i.difficulty as Difficulty } : null;
const sameDrop = (a: GridDrop | null, b: GridDrop | null) =>
  a === b || (a !== null && b !== null && a.boss === b.boss && a.difficulty === b.difficulty && bossWeek(startOfUtcDay(a.day)) === bossWeek(startOfUtcDay(b.day)));

// The clear the grid added for a week's boss goes once no drop is left on it (removing the drop the
// grid logged, in the grid or the log).
async function releaseGridClear(tx: Tx, characterId: number, week: string, boss: string) {
  if ((await tx.pitchedDrop.count({ where: { characterId, week, boss } })) === 0) await tx.pitchedClear.deleteMany({ where: { characterId, week, boss, fromGrid: true } });
}

// A boss drop saved in the grid is logged too (the owner, 2026-12-05): the drop on its week, and the
// clear of that boss if the week has none (marked as added here). Only when the item's drop changes
// (its boss, difficulty or week; or it's set, unset or unticked): saving the same details again
// leaves the log as it is, so a drop removed in the log stays removed (the owner, after the second
// review). Then what the grid logged before is taken back (a clear only once no drop is left on it)
// and the new one logged, unless the item's earlier drop is in the log itself (it ticked the grid:
// not logged a second time, the owner) or the same drop already is. Drops and clears logged in the
// log itself are never touched. A day before the log started logs nothing; that boss cleared on
// another difficulty that week, or a monthly boss already cleared that month, is refused.
async function followGrid(tx: Tx, characterId: number, item: PitchedItem, before: GridDrop | null, drop: GridDrop | null, start: Date) {
  if (sameDrop(before, drop)) return;
  const made = await tx.pitchedDrop.findMany({ where: { characterId, item: item.id, fromGrid: true } });
  await tx.pitchedDrop.deleteMany({ where: { characterId, item: item.id, fromGrid: true } });
  for (const d of made) await releaseGridClear(tx, characterId, d.week, d.boss);
  if (!drop) return;
  const week = bossWeek(startOfUtcDay(drop.day));
  if (week < bossWeek(start)) return;
  const own = (w: string, boss: string) => tx.pitchedDrop.count({ where: { characterId, week: w, boss, item: item.id, fromGrid: false } });
  if (before && (await own(bossWeek(startOfUtcDay(before.day)), before.boss))) return;
  if (await own(week, drop.boss)) return;
  const name = `${drop.difficulty} ${bossName(drop.boss)}`;
  const ticks = await tx.bossClear.findMany({ where: { characterId, boss: drop.boss, clearedAt: { gte: start } } });
  const added = await tx.pitchedClear.findMany({ where: { characterId, boss: drop.boss } });
  const clear = weekClear(start, ticks, added, week, drop.boss);
  if (clear && clear.difficulty !== drop.difficulty)
    throw new HttpError(409, `${bossName(drop.boss)} was cleared on ${clear.difficulty} that week (${clear.source === "bosses" ? "the Bosses page" : "the log"}), not as ${name}`);
  if (!clear) {
    if (findBoss(drop.boss)?.kind === "monthly" && monthTaken(logClears(start, ticks, added), drop.boss, drop.day.slice(0, 7))) throw new HttpError(409, `${bossName(drop.boss)} is already cleared that month (once a month)`);
    await tx.pitchedClear.create({ data: { characterId, week, boss: drop.boss, difficulty: drop.difficulty, day: drop.day, fromGrid: true } });
  }
  await tx.pitchedDrop.create({ data: { characterId, week, boss: drop.boss, difficulty: drop.difficulty, item: item.id, fromGrid: true } });
}

export async function setPitchedCrystals(ownerId: string, characterId: number, count: number) {
  await ownCharacter(ownerId, characterId);
  await db().pitchedCrystals.upsert({ where: { characterId }, create: { characterId, count }, update: { count } });
}

// ── the log ──

// When the owner's log started. Its migration started it for the owners already there; an owner it
// didn't (a fresh install) starts when their first character was added, so nothing ticked on the
// Bosses page since then is missed (the owner, 2026-12-05); with no character yet, now.
export async function logStart(ownerId: string): Promise<Date> {
  const found = await db().pitchedLog.findUnique({ where: { ownerId } });
  if (found) return found.startedAt;
  const first = await db().character.findFirst({ where: { ownerId }, orderBy: { addedAt: "asc" }, select: { addedAt: true } });
  return (await db().pitchedLog.upsert({ where: { ownerId }, create: { ownerId, startedAt: first?.addedAt ?? new Date() }, update: {} })).startedAt;
}

export interface PitchedLogView {
  start: string; // the week the log started in
  resetsAt: Date; // the next weekly reset: a new week starts in the log
  bosses: Record<string, string>; // each pitched boss's name
  choices: { boss: string; difficulty: Difficulty }[]; // the clears that can be added: every pitched boss and difficulty, in game order
  items: Record<string, PitchedVersionView>; // this character's version of each item
  weeks: PitchedWeek[]; // newest first
  totals: ReturnType<typeof pitchedTotals>;
}

// Everything the log knows of a character: its clears (Bosses ticks since the start, and those
// added here), its drops.
async function logOf(ownerId: string, characterId: number) {
  const start = await logStart(ownerId);
  const [ticks, added, drops] = await Promise.all([
    db().bossClear.findMany({ where: { characterId, clearedAt: { gte: start } } }),
    db().pitchedClear.findMany({ where: { characterId } }),
    db().pitchedDrop.findMany({ where: { characterId }, select: { week: true, boss: true, difficulty: true, item: true } }),
  ]);
  return { start, clears: logClears(start, ticks, added), ticks, added, drops };
}

export async function pitchedLog(ownerId: string, characterId: number): Promise<PitchedLogView> {
  const c = await ownCharacter(ownerId, characterId);
  const { start, clears, drops } = await logOf(ownerId, characterId);
  const icons = iconFiles();
  return {
    start: bossWeek(start),
    resetsAt: weeklyReset(bossWeek(new Date())),
    bosses: Object.fromEntries(PITCHED_BOSSES.map((p) => [p.boss, bossName(p.boss)])),
    choices: PITCHED_BOSSES.map(({ boss, difficulty }) => ({ boss, difficulty })),
    items: Object.fromEntries(PITCHED_ITEMS.map((i) => [i.id, versionView(i, c.job, icons)])),
    weeks: pitchedWeeks(start, new Date(), clears, drops),
    totals: pitchedTotals(clears, drops),
  };
}

// A week the log has: a boss week from the one it started in to this one.
function logWeek(week: string, start: Date): string {
  if (!isBossWeek(week)) throw new HttpError(400, `${week} isn't the start of a boss week (a Thursday)`);
  if (week < bossWeek(start)) throw new HttpError(400, "That week is before the drop log started");
  if (week > bossWeek(new Date())) throw new HttpError(400, "That week hasn't started yet");
  return week;
}

// Logs a pitched item a week's clear of a boss dropped, and ticks it in the grid if asked (and not
// ticked yet): got on the clear's day, a drop from that boss.
export async function addPitchedDrop(ownerId: string, characterId: number, input: PitchedDropInput) {
  await ownCharacter(ownerId, characterId);
  const item = known(input.item);
  const { start, clears, drops } = await logOf(ownerId, characterId);
  logWeek(input.week, start);
  const clear = clears.find((c) => c.week === input.week && c.boss === input.boss);
  if (!clear) throw new HttpError(409, `No clear of ${bossName(input.boss)} that week. Tick it on the Bosses page, or add the clear here first.`);
  if (!pitchedBoss(clear.boss, clear.difficulty)!.items.includes(item.id)) throw new HttpError(400, `${clear.difficulty} ${bossName(clear.boss)} doesn't drop ${item.name}`);
  if (drops.some((d) => d.week === input.week && d.boss === input.boss && d.item === item.id)) throw new HttpError(409, `${item.name} is already logged for that clear`);
  const drop = { characterId, week: input.week, boss: clear.boss, difficulty: clear.difficulty, item: item.id };
  const tick = { characterId, item: item.id, day: dropDay(input.week, clear.day), how: "drop", boss: clear.boss, difficulty: clear.difficulty };
  await db().$transaction([
    db().pitchedDrop.create({ data: drop }),
    ...(input.tick ? [db().pitchedItem.upsert({ where: { characterId_item: { characterId, item: item.id } }, create: tick, update: {} })] : []),
  ]);
}

// Removing a drop the grid logged takes the clear it added too, once no drop is left on it (else it
// would stay in the log for good: the grid only takes back what it can still find).
export async function removePitchedDrop(ownerId: string, characterId: number, week: string, boss: string, item: string) {
  await ownCharacter(ownerId, characterId);
  await db().$transaction(async (tx) => {
    const { count } = await tx.pitchedDrop.deleteMany({ where: { characterId, week, boss, item } });
    if (!count) throw new HttpError(404, "Not found");
    await releaseGridClear(tx, characterId, week, boss);
  });
}

// Adds a clear the Bosses page doesn't have (a forgotten week): one per boss a week.
export async function addPitchedClear(ownerId: string, characterId: number, input: PitchedClearInput) {
  await ownCharacter(ownerId, characterId);
  const { start, clears, ticks, added } = await logOf(ownerId, characterId);
  logWeek(input.week, start);
  if (!pitchedBoss(input.boss, input.difficulty)) throw new HttpError(400, `${input.difficulty} ${bossName(input.boss)} doesn't drop pitched items`);
  if (input.day !== null) {
    pastDay(input.day, "The day of the clear");
    if (input.day < input.week || input.day > addUtcDays(input.week, 6)) throw new HttpError(400, "The day of the clear must be in its week");
  }
  if (weekClear(start, ticks, added, input.week, input.boss)) throw new HttpError(409, `${bossName(input.boss)} is already cleared that week (once a week)`);
  if (findBoss(input.boss)?.kind === "monthly" && monthTaken(clears, input.boss, (input.day ?? input.week).slice(0, 7))) throw new HttpError(409, `${bossName(input.boss)} is already cleared that month (once a month)`);
  await db().pitchedClear.create({ data: { characterId, ...input } });
}

// Removes a clear added in the log, with the drops logged on it (the page asks first). A clear
// the Bosses page has can't be removed here; and if a Bosses tick covers the same boss that week,
// the drops are that clear's and stay.
export async function removePitchedClear(ownerId: string, characterId: number, week: string, boss: string) {
  await ownCharacter(ownerId, characterId);
  const where = { characterId, week, boss };
  if (!(await db().pitchedClear.findFirst({ where }))) throw new HttpError(404, "Not found");
  const { clears } = await logOf(ownerId, characterId);
  const ticked = clears.some((c) => c.week === week && c.boss === boss && c.source === "bosses");
  await db().$transaction([db().pitchedClear.deleteMany({ where }), ...(ticked ? [] : [db().pitchedDrop.deleteMany({ where })])]);
}
