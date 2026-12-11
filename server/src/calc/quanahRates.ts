import { QUANAH_PLACES, QUANAH_RESOURCES, type QuanahBoss, type QuanahGot, type QuanahLogInput, type QuanahPlace } from "@miku/shared";
import { QUANAH_BOSS_FIGURES } from "../gameFigures/quanah";

// The Quanah Rates page (v6.2.0, the owner's design): what farming a place an hour, or running a boss once, gives, from
// its logs. Pure. A place's counted logs count together: everything they gave over all of their time.

export interface PlaceField {
  key: QuanahGot;
  label: string;
  setting?: "runsPerDrop" | "dawnRuns" | "eternalRuns"; // a boss's drop: Settings' figure for it
}
export interface Place {
  key: QuanahPlace;
  name: string;
  boss: boolean;
  fields: PlaceField[]; // what a log of it can have
}
const LABELS: Record<(typeof QUANAH_RESOURCES)[number], string> = { exp: "EXP", crystals: "Crystals", gold: "Gold", silver: "Silver", grindstones: "Grindstones", mapae: "Mapae Frags", hexa: "HEXA frags" };
const FARMS = { a32: "3-2 (solo)", a33: "3-3 (party)", fragSim: "Battlesim: fragments", levelSim: "Battlesim: EXP" } as const;
const isFarm = (k: QuanahPlace): k is keyof typeof FARMS => Object.hasOwn(FARMS, k);
const label = (key: (typeof QUANAH_RESOURCES)[number]): PlaceField => ({ key, label: LABELS[key] });
function bossFields(b: QuanahBoss): PlaceField[] {
  const f = QUANAH_BOSS_FIGURES[b];
  return [
    { key: "runs", label: "Runs" },
    ...(["crystals", "mapae", "grindstones", "hexa"] as const).map(label),
    ...(f.own === "pitched" ? [{ key: "pitched" as const, label: f.pitched ? f.drop : "Pitched box", setting: "runsPerDrop" as const }] : []),
    ...(f.dawn ? [{ key: "dawn" as const, label: f.dawn, setting: f.own === "dawn" ? ("runsPerDrop" as const) : ("dawnRuns" as const) }] : []),
    ...(f.eternal ? [{ key: "eternal" as const, label: "Eternal box", setting: f.own === "eternal" ? ("runsPerDrop" as const) : ("eternalRuns" as const) }] : []),
  ];
}
export const PLACES: readonly Place[] = QUANAH_PLACES.map((key) => (isFarm(key) ? { key, name: FARMS[key], boss: false, fields: QUANAH_RESOURCES.map(label) } : { key, name: QUANAH_BOSS_FIGURES[key].name, boss: true, fields: bossFields(key) }));

// What a log says that its place doesn't have (null: it's fine). A boss's log needs its runs.
export function logProblem(log: QuanahLogInput): string | null {
  const place = PLACES.find((p) => p.key === log.place)!;
  for (const [k, v] of Object.entries(log.got)) if (v !== undefined && !place.fields.some((f) => f.key === k)) return `${place.name} has no "${k}"`;
  if (place.boss && !(log.got.runs && log.got.runs >= 1 && Number.isInteger(log.got.runs))) return "A boss's log needs its runs";
  return null;
}

export interface PlaceRates {
  logs: number; // counted or not
  minutes: number; // of the counted ones
  runs: number;
  seconds: number | null; // a boss: a run's time
  // farming: each thing an hour; a boss: Crystals, Fragments and Grindstones a run, and for a drop the runs it takes
  // (`runsPer`, null: none yet) with how many there were, over how many hours or runs. Only what a counted log has.
  values: Partial<Record<QuanahGot, { value: number | null; total: number; over: number; runsPer?: true }>>;
}
const DROPS: readonly QuanahGot[] = ["pitched", "dawn", "eternal"];
export function placeRates(place: Place, logs: readonly Pick<QuanahLogInput, "minutes" | "counted" | "got">[]): PlaceRates {
  const on = logs.filter((l) => l.counted);
  const minutes = on.reduce((a, l) => a + l.minutes, 0);
  const sum = (k: QuanahGot) => on.reduce((a, l) => a + (l.got[k] ?? 0), 0);
  const runs = place.boss ? sum("runs") : 0;
  const values: PlaceRates["values"] = {};
  for (const { key } of place.fields) {
    if (key === "runs" || !on.some((l) => l.got[key] !== undefined)) continue;
    const total = sum(key);
    // (a log that leaves a thing empty didn't write it down: its time or runs don't count for that thing)
    const told = on.filter((l) => l.got[key] !== undefined);
    const over = place.boss ? told.reduce((a, l) => a + (l.got.runs ?? 0), 0) : told.reduce((a, l) => a + l.minutes, 0) / 60;
    values[key] = DROPS.includes(key) ? { value: total > 0 ? over / total : null, total, over, runsPer: true } : { value: total / over, total, over };
  }
  return { logs: logs.length, minutes, runs, seconds: place.boss && runs > 0 ? (minutes * 60) / runs : null, values };
}
