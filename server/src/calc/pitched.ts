// The Pitched page's maths (v5.0.0): which version of an item a character has, the drop log's
// weeks, and its totals. Pure: the database and the clock come in as arguments.
import type { Difficulty } from "@miku/shared";
import { BOSSES } from "../gameFigures/bosses";
import { jobStats } from "../gameFigures/jobStats";
import { MITRA_BRANCHES, PITCHED_ITEMS, type PitchedItem, type PitchedVersion, SPELLBOOK_STATS, VERSION_EXCEPTIONS } from "../gameFigures/pitched";
import { bossWeek } from "./bosses";
import { addUtcDays, startOfUtcDay, utcDay } from "./utcDays";

// ── versions ──

// The version of an item a character's job has: Cursed Spellbook by main stat, Mitra's Rage by
// branch, Xenon's and Demon Avenger's set by hand (VERSION_EXCEPTIONS). Null: a job whose stat or
// branch isn't known (one added to the game later): the page shows the item's own name.
export function versionFor(item: PitchedItem, job: string, branches: string[] | undefined): PitchedVersion | null {
  if (!item.by) return item.versions[0]!;
  const exception = Object.hasOwn(VERSION_EXCEPTIONS, job) ? VERSION_EXCEPTIONS[job]! : null;
  const i =
    item.by === "stat"
      ? SPELLBOOK_STATS.indexOf(exception?.stat ?? jobStats(job, branches)?.main[0] ?? ("" as never))
      : MITRA_BRANCHES.indexOf((exception?.branch ?? branches?.[0] ?? "") as (typeof MITRA_BRANCHES)[number]);
  return i < 0 ? null : item.versions[i]!;
}

// ── the bosses and difficulties that drop pitched items ──

export interface PitchedBoss {
  boss: string;
  difficulty: Difficulty;
  items: string[]; // the pitched items it can drop, in column order
}

// Every boss and difficulty that drops a pitched item, in game order (then easiest first).
export const PITCHED_BOSSES: readonly PitchedBoss[] = BOSSES.flatMap((b) =>
  b.difficulties.flatMap(({ difficulty }) => {
    const items = PITCHED_ITEMS.filter((i) => i.boss === b.id && i.difficulties.includes(difficulty)).map((i) => i.id);
    return items.length ? [{ boss: b.id, difficulty, items }] : [];
  }),
);
export const pitchedBoss = (boss: string, difficulty: string): PitchedBoss | undefined => PITCHED_BOSSES.find((p) => p.boss === boss && p.difficulty === difficulty);
const bossOrder = (boss: string, difficulty: string) => PITCHED_BOSSES.findIndex((p) => p.boss === boss && p.difficulty === difficulty);
const itemOrder = (item: string) => PITCHED_ITEMS.findIndex((i) => i.id === item);

// ── the log ──

// A Bosses-page tick, as the log reads it.
export interface BossTick {
  boss: string;
  difficulty: string;
  clearedAt: Date;
}
// A clear added in the log.
export interface LogClear {
  week: string;
  boss: string;
  difficulty: string;
  day: string | null;
}
export interface LogDrop {
  week: string;
  boss: string;
  difficulty: string;
  item: string;
}

export interface WeekClear {
  boss: string;
  difficulty: Difficulty;
  day: string | null; // the UTC day, when known (a clear added without one: null)
  source: "bosses" | "log";
}
export interface PitchedWeek {
  week: string; // its first day, a Thursday
  clears: WeekClear[]; // in game order
  drops: LogDrop[]; // in game order, then column order
  offers: { boss: string; difficulty: Difficulty; item: string }[]; // what + Drop can still log
}

// The Bosses page's ticks made since the log started, each in the boss week it was made (a monthly
// Black Mage tick too), one per boss a week: the earlier (Black Mage, monthly, can be ticked twice in
// one boss week, Nov 30 for November and Dec 2 for December: the week counts one clear, the owner,
// 2026-12-05). Every difficulty: a tick without pitched drops (Normal Lotus) still takes that week's
// clear of the boss (the game allows one difficulty a week).
function bossesWeeks(start: Date, ticks: BossTick[]) {
  const taken = new Set<string>();
  return [...ticks]
    .filter((t) => t.clearedAt >= start)
    .sort((a, b) => a.clearedAt.getTime() - b.clearedAt.getTime())
    .map((t) => ({ week: bossWeek(t.clearedAt), boss: t.boss, difficulty: t.difficulty as Difficulty, day: utcDay(t.clearedAt), source: "bosses" as const }))
    .filter((c) => !taken.has(`${c.week} ${c.boss}`) && Boolean(taken.add(`${c.week} ${c.boss}`)));
}

// The clear that takes a boss's week, if any, of any difficulty: its Bosses tick, else a clear added
// in the log. What adding a clear and the grid's drops check against.
export function weekClear(start: Date, ticks: BossTick[], added: LogClear[], week: string, boss: string): (WeekClear & { week: string }) | undefined {
  return [...bossesWeeks(start, ticks), ...added.map((c) => ({ ...c, difficulty: c.difficulty as Difficulty, source: "log" as const }))].find((c) => c.week === week && c.boss === boss);
}

// The log's clears: the Bosses page's ticks of a pitched boss and difficulty (bossesWeeks), and the
// clears added in the log. One clear per boss a week (the game's rule): a Bosses tick wins over a
// clear added for the same week and boss, whatever its difficulty (the added one stays saved, and
// shows again if the tick goes). The one place that says what a week's clears are.
export function logClears(start: Date, ticks: BossTick[], added: LogClear[]): (WeekClear & { week: string })[] {
  const fromTicks = bossesWeeks(start, ticks);
  const taken = new Set(fromTicks.map((c) => `${c.week} ${c.boss}`));
  const fromLog = added
    .filter((c) => pitchedBoss(c.boss, c.difficulty) && !taken.has(`${c.week} ${c.boss}`))
    .map((c) => ({ week: c.week, boss: c.boss, difficulty: c.difficulty as Difficulty, day: c.day, source: "log" as const }));
  return [...fromTicks.filter((c) => pitchedBoss(c.boss, c.difficulty)), ...fromLog];
}

// A monthly boss (Black Mage) clears once a month: whether the log already has a clear of it in that
// month (a clear's month: its day's, else its week's Thursday's).
export const monthTaken = (clears: { boss: string; day: string | null; week: string }[], boss: string, month: string): boolean =>
  clears.some((c) => c.boss === boss && (c.day ?? c.week).slice(0, 7) === month);

// Every boss week from the one the log started in to the one `now` is in, newest first, each with
// its clears, its drops (a drop stays even if its clear is gone: a Bosses tick removed later), and
// what each clear could still drop.
export function pitchedWeeks(start: Date, now: Date, clears: (WeekClear & { week: string })[], drops: LogDrop[]): PitchedWeek[] {
  const weeks: PitchedWeek[] = [];
  for (let week = bossWeek(now); week >= bossWeek(start); week = addUtcDays(week, -7)) {
    const these = clears.filter((c) => c.week === week).sort((a, b) => bossOrder(a.boss, a.difficulty) - bossOrder(b.boss, b.difficulty));
    const dropped = drops.filter((d) => d.week === week).sort((a, b) => bossOrder(a.boss, a.difficulty) - bossOrder(b.boss, b.difficulty) || itemOrder(a.item) - itemOrder(b.item));
    const offers = these.flatMap((c) => pitchedBoss(c.boss, c.difficulty)!.items.filter((item) => !dropped.some((d) => d.boss === c.boss && d.item === item)).map((item) => ({ boss: c.boss, difficulty: c.difficulty, item })));
    weeks.push({ week, clears: these.map(({ week: _, ...c }) => c), drops: dropped, offers });
  }
  return weeks;
}

// The clears and drops of each boss and difficulty since the log started, in game order; only
// those with a clear or a drop.
export function pitchedTotals(clears: { boss: string; difficulty: string }[], drops: LogDrop[]): { boss: string; difficulty: Difficulty; clears: number; drops: string[] }[] {
  return PITCHED_BOSSES.map((p) => ({
    boss: p.boss,
    difficulty: p.difficulty,
    clears: clears.filter((c) => c.boss === p.boss && c.difficulty === p.difficulty).length,
    drops: drops.filter((d) => d.boss === p.boss && d.difficulty === p.difficulty).map((d) => d.item).sort((a, b) => itemOrder(a) - itemOrder(b)),
  })).filter((t) => t.clears > 0 || t.drops.length > 0);
}

// The day a grid tick gets from a logged drop: its clear's day, or else its week's first day.
export const dropDay = (week: string, clearDay: string | null): string => clearDay ?? week;

// Whether `week` names a boss week (a Thursday, as a real calendar day).
export function isBossWeek(week: string): boolean {
  try {
    return bossWeek(startOfUtcDay(week)) === week;
  } catch {
    return false;
  }
}
