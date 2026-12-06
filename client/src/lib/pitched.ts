// The Pitched page's wording and small decisions (v5.0.0). Plain functions, tested.
import type { PitchedHow } from "@miku/shared";
import type { PitchedColumn, PitchedLogView, PitchedOwned, PitchedWeek } from "../api/types";

const MONTH = (d: Date) => d.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
const at = (day: string) => new Date(`${day}T00:00:00Z`);

// A boss week's label, from its Thursday to its Wednesday (UTC dates, as the game's): "Dec 3 – 9",
// or across a month "Nov 26 – Dec 2".
export function weekLabel(week: string): string {
  const a = at(week);
  const b = new Date(a.getTime() + 6 * 86_400_000);
  return a.getUTCMonth() === b.getUTCMonth() ? `${MONTH(a)} ${a.getUTCDate()} – ${b.getUTCDate()}` : `${MONTH(a)} ${a.getUTCDate()} – ${MONTH(b)} ${b.getUTCDate()}`;
}

// A UTC day: "Thu, Dec 3".
export const dayLabel = (day: string): string => at(day).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });

// "Hard Lucid".
export const clearName = (bosses: PitchedLogView["bosses"], boss: string, difficulty: string): string => `${difficulty} ${bosses[boss] ?? boss}`;

export const clearCount = (n: number): string => `${n} clear${n === 1 ? "" : "s"}`;

// How an item was got, in words; Challenger boxes only for Challenger characters.
export const HOW_LABELS: Record<PitchedHow, string> = { drop: "Boss drop", crafted: "Crafted (Whisper Crystals)", mysticFrontier: "Mystic Frontier box", challengerBox: "Challenger box" };
export const howOptions = (challenger: boolean): PitchedHow[] => (challenger ? ["drop", "crafted", "mysticFrontier", "challengerBox"] : ["drop", "crafted", "mysticFrontier"]);

// The grid's header row grouped by boss: each boss over its columns (Lotus over Berserked and Total
// Control).
export function bossGroups(columns: PitchedColumn[]): { boss: string; name: string; span: number }[] {
  const groups: { boss: string; name: string; span: number }[] = [];
  for (const c of columns) {
    const last = groups.at(-1);
    if (last?.boss === c.boss) last.span++;
    else groups.push({ boss: c.boss, name: c.bossName, span: 1 });
  }
  return groups;
}

// The bosses and difficulties a column's item drops from, for its details' "Which boss".
export const dropSources = (c: PitchedColumn): { boss: string; difficulty: string; label: string }[] => c.difficulties.map((d) => ({ boss: c.boss, difficulty: d, label: `${d} ${c.bossName}` }));

// Whether a ticked item's details are set (its box green with ✓), or still to set (orange, ~): set by
// hand in its details box, or filled in from a logged drop (which says how, and from which boss).
export const detailsSet = (o: PitchedOwned): boolean => o.byHand || o.how !== null;

// A ticked cell's hover text: "Dreamy Belt: got Thu, Oct 1 · Boss drop (Hard Lucid)".
export function ownedText(name: string, o: PitchedOwned, bossName: string): string {
  const how = o.how ? ` · ${HOW_LABELS[o.how]}${o.how === "drop" && o.difficulty ? ` (${o.difficulty} ${bossName})` : ""}` : "";
  return `${name}: got ${dayLabel(o.day)}${how}`;
}

// What + Drop offers for a week: each clear's items not logged yet, as this character's version, with
// the clear it'd go on, and whether the character has it already (then the grid isn't asked about).
export function dropOffers(week: PitchedWeek, log: PitchedLogView, has: (item: string) => boolean) {
  return week.offers.map((o) => ({ ...o, name: log.items[o.item]?.name ?? o.item, from: clearName(log.bosses, o.boss, o.difficulty), has: has(o.item) }));
}

// The week's drops, by name (this character's version).
export const dropNames = (week: PitchedWeek, log: PitchedLogView): { boss: string; item: string; name: string; from: string }[] =>
  week.drops.map((d) => ({ boss: d.boss, item: d.item, name: log.items[d.item]?.name ?? d.item, from: clearName(log.bosses, d.boss, d.difficulty) }));

// The days a clear added in a week can be on: its Thursday to its Wednesday, none after today.
export function daysOf(week: string, today: string): string[] {
  const days: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(at(week).getTime() + i * 86_400_000).toISOString().slice(0, 10);
    if (d <= today) days.push(d);
  }
  return days;
}
