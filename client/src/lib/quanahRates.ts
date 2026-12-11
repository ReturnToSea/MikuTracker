import type { QuanahActivity, QuanahBoss, QuanahGot, QuanahLogInput, QuanahSettingsInput } from "@miku/shared";
import type { QuanahRatesBoard } from "../api/types";
import { fmtExp } from "./format";
import { minutesText, parseExp, readBox } from "./quanahSettings";

// The Quanah Rates page's display logic (v6.2.0), as plain functions.

type Place = QuanahRatesBoard["places"][number];
type Value = NonNullable<Place["rates"]["values"][QuanahGot]>;

// How long logs took: "2 h 05 m", "45 m".
export const spentText = (minutes: number): string => (minutes < 60 ? `${minutes} m` : `${Math.floor(minutes / 60).toLocaleString("en-US")} h ${String(minutes % 60).padStart(2, "0")} m`);

// An amount as shown: EXP short (5.12T), the rest with commas, the smaller the more decimals
// (91.2, 2.45, 0.033: they're to be copied into Settings).
export function amountText(key: QuanahGot, n: number): string {
  if (key === "exp") return fmtExp(n);
  return n.toLocaleString("en-US", n < 1 ? { maximumSignificantDigits: 2 } : { maximumFractionDigits: n < 10 ? 2 : n < 100 ? 1 : 0 });
}
// A thing's rate: an hour's or a run's amount ("2.5"), a drop's runs ("91 runs", "0 in 40 runs").
export function rateText(key: QuanahGot, v: Value | undefined): string {
  if (!v) return "—";
  if (!v.runsPer) return amountText(key, v.value!);
  return v.value === null ? `0 in ${amountText("runs", v.over)} runs` : `${amountText("runs", v.value)} runs`;
}
// A drop seen only a few times says little yet: "3 so far".
const FEW = 5;
export const fewText = (v: Value | undefined): string => (v?.runsPer && v.total > 0 && v.total < FEW ? `${v.total} so far` : "");

// What Settings has for the same thing ("—": nothing typed, or Settings has no such figure).
export function settingFor(place: Place, f: Place["fields"][number] | "time", s: QuanahSettingsInput): string {
  const text = (key: QuanahGot, n: number | null | undefined, unit = "") => (n === null || n === undefined ? "—" : `${amountText(key, n)}${unit}`);
  if (place.key === "levelSim" && f !== "time" && f.key === "exp") return `${s.levelHours} h a level`;
  if (!place.boss) return f === "time" ? "" : text(f.key, (s.rates[place.key as QuanahActivity] as Record<string, number | null>)[f.key]);
  const b = s.bosses[place.key as QuanahBoss];
  if (f === "time") return b.seconds === null ? "—" : minutesText(b.seconds);
  if (f.key === "runs") return "";
  if (f.setting) return text(f.key, b[f.setting], " runs");
  return f.key === "crystals" || f.key === "mapae" ? text(f.key, b[f.key]) : "—";
}

// ── a log being typed ──
export type LogDraft = Record<string, string>; // "h", "m", and a thing each
export function draftOfLog(log: Pick<QuanahLogInput, "minutes" | "got"> | null): LogDraft {
  if (!log) return {};
  const got = Object.fromEntries(Object.entries(log.got).flatMap(([k, v]) => (v === undefined ? [] : [[k, String(v)]])));
  return { ...got, ...(log.minutes >= 60 ? { h: String(Math.floor(log.minutes / 60)) } : {}), ...(log.minutes % 60 || log.minutes === 0 ? { m: String(log.minutes % 60) } : {}) };
}
// What's typed as a log, or what's wrong with it ("" while there's nothing typed yet). A box left empty isn't in the log.
export function readLog(place: Place, d: LogDraft, counted = true): QuanahLogInput | string {
  const filled = Object.entries(d).filter(([, v]) => v.trim() !== "");
  if (filled.length === 0) return "";
  const num = (k: string, whole = false) => readBox(d[k] ?? "", { max: 1e15, empty: true, whole }, k === "exp" ? parseExp : undefined);
  const [h, m] = [num("h"), num("m")];
  if (h === undefined || m === undefined) return "The time isn't a number";
  const minutes = Math.round((h ?? 0) * 60 + (m ?? 0));
  const got: QuanahLogInput["got"] = {};
  for (const f of place.fields) {
    const v = num(f.key, f.key === "runs");
    if (v === undefined) return `${f.label} isn't a number`;
    if (v !== null) got[f.key] = v;
  }
  if (minutes < 1) return "A log needs its time";
  if (place.boss && !got.runs) return "A boss's log needs its runs";
  return { place: place.key, minutes, counted, got };
}
