import { HEXA_DEFAULTS, type HexaInput, hexaInput, QUANAH_PROGRESS_DEFAULTS, QUANAH_SETTINGS_DEFAULTS, QUANAH_SF_LEVELS, type QuanahProgressInput, quanahProgressInput, type QuanahSettingsInput, quanahSettingsInput, STAT_VALUE_DEFAULTS } from "@miku/shared";
import { levelCost } from "../calc/hexa";
import { allQuanahItems, countLines, countsForDouble, type QuanahDef } from "../calc/quanah";
import { type PlanInput, type PlanItem, type PlanSection, planStart, quanahPlan, type RollChances, type StarRun, sumOf } from "../calc/quanahPlan";
import { type Preset, rows, simulate, taps } from "../calc/starForce";
import { db } from "../db";
import { hexaJob } from "../gameFigures/hexa";
import { potentialOptions } from "../gameFigures/potential";
import { HttpError } from "../http";
import { type HexaBoard, hexaBoardFor } from "./hexa";
import { quanahBoard } from "./quanah";
import { overlay, parseSaved, readJson } from "./saved";

// Quanah's HEXA tab, Settings and Progress page (v6.1.0).

// ── Settings: one set per owner (the defaults until saved; a saved set missing a newer field takes its default) ──
export async function quanahSettings(ownerId: string): Promise<QuanahSettingsInput> {
  const row = await db().quanahSettings.findUnique({ where: { ownerId } });
  const saved = readJson(row?.data);
  // (a rate emptied on purpose stays empty, not back to its starting figure: v6.1.1)
  const rates = overlay({ rates: QUANAH_SETTINGS_DEFAULTS.rates }, saved, true);
  const v = quanahSettingsInput.safeParse({ ...overlay(QUANAH_SETTINGS_DEFAULTS, saved), ...rates });
  return v.success ? v.data : structuredClone(QUANAH_SETTINGS_DEFAULTS);
}
export async function saveQuanahSettings(ownerId: string, input: QuanahSettingsInput) {
  const data = JSON.stringify(input);
  await db().quanahSettings.upsert({ where: { ownerId }, create: { ownerId, data }, update: { data } });
}

async function character(ownerId: string) {
  const c = await db().quanahCharacter.findUnique({ where: { ownerId } });
  if (!c) throw new HttpError(404, "Make your Quanah character first");
  return c;
}

// ── HEXA: the HEXA page for the Quanah character (its level and class; the stat values' defaults: it has no
// Stats page). Its fragment calculator counts owned and per hour of farming (the input's per-day box is per hour
// here), so "how long" comes out in hours. ──
async function quanahHexaInput(ownerId: string): Promise<HexaInput> {
  const row = await db().quanahHexa.findUnique({ where: { ownerId } });
  return parseSaved(row?.data, hexaInput) ?? structuredClone(HEXA_DEFAULTS);
}
const quanahHexaFor = (c: { job: string; level: number }, input: HexaInput): HexaBoard => hexaBoardFor({ job: c.job, level: c.level }, { ...input, erdaRequest: false, dungeon: "none" }, STAT_VALUE_DEFAULTS);
export async function quanahHexaBoard(ownerId: string): Promise<HexaBoard> {
  const c = await character(ownerId);
  return quanahHexaFor(c, await quanahHexaInput(ownerId));
}
export async function saveQuanahHexa(ownerId: string, input: HexaInput) {
  await character(ownerId);
  const data = JSON.stringify(input);
  await db().quanahHexa.upsert({ where: { ownerId }, create: { ownerId, data }, update: { data } });
}

// ── what's typed on the Progress page ──
async function progressInput(ownerId: string): Promise<QuanahProgressInput> {
  const row = await db().quanahProgress.findUnique({ where: { ownerId } });
  return parseSaved(row?.data, quanahProgressInput) ?? structuredClone(QUANAH_PROGRESS_DEFAULTS);
}
export async function saveQuanahProgress(ownerId: string, input: QuanahProgressInput) {
  await character(ownerId);
  const data = JSON.stringify(input);
  await db().quanahProgress.upsert({ where: { ownerId }, create: { ownerId, data }, update: { data } });
}

// ── the plan's input ──
// The Star Force cost column for an item's level: its own, or the nearest typed level at or below it.
export function sfColumn(level: number): (typeof QUANAH_SF_LEVELS)[number] {
  const levels = QUANAH_SF_LEVELS.map(Number);
  const at = levels.filter((l) => l <= level).at(-1) ?? levels[0]!;
  return String(at) as (typeof QUANAH_SF_LEVELS)[number];
}
// How each kind is starred (the owner): Pitched and the Eternal gloves, cape and shoes Safeguarded with Modes
// 4-4-4-4 (spares are hard to get), the Eternal hat, top, bottom and shoulder too when the Settings say so;
// Libae, the Mapae, Arcane and Dawn the cheapest per star (infinite or easy spares).
export function presetOf(key: string, s: QuanahSettingsInput): Preset {
  if (key.startsWith("pitched-") || ["eternal-gloves", "eternal-cape", "eternal-shoes"].includes(key)) return "4444";
  if (["eternal-hat", "eternal-top", "eternal-bottom", "eternal-shoulder"].includes(key)) return s.safeguardEasyEternals ? "4444" : null;
  return null;
}
// Star Force from `from` to `to` in Quanah's costs (null: a cost not typed for a star the run can tap: its
// stars from where a boom can drop to, 12★, or from `from` if lower, up to `to`).
const SF_RUNS = 400;
export function starRun(level: number, from: number, to: number, costs: readonly (number | null)[], preset: Preset, seed: number): StarRun | null {
  if (to <= from) return { avg: 0, sample: () => 0 };
  for (let star = Math.min(from, 12); star < to; star++) if (costs[star] === null || costs[star] === undefined) return null;
  const o = { events: [] as const, mvp: "none" as const, tapCost: (star: number) => costs[star] ?? 0 };
  const list = taps(level, to, o, 0, preset);
  const path = rows(list, from, to, o, () => 0);
  const avg = path.reduce((a, r) => a + r.tap.avgCost, 0);
  let sims: Float64Array | null = null;
  return {
    avg,
    sample: (rnd) => {
      sims ??= simulate(list, path, to, 0, SF_RUNS, seed).costs;
      return sims[Math.floor(rnd() * SF_RUNS)]!;
    },
  };
}
// A roll's chances at Legendary of 2 or 3 lines that count and of a double prime (each line its own options and chances).
export function rollChances(def: QuanahDef, job: string, wseBoss: boolean): RollChances | null {
  if (!def.potential) return null;
  const leg = potentialOptions(def.potential, def.level).legendary;
  if (!leg) return null;
  const first = new Set(leg[0]!.map((o) => o.line));
  const top = { legendary: first, top: new Set(leg.flat().map((o) => o.line)) };
  // each line: the chance it counts; toward a double prime, the chance it's prime, and that it's right but not prime
  const per = leg.map((line) => {
    let count = 0;
    let prime = 0;
    let right = 0;
    for (const o of line) {
      const c = countLines(def.rule, [o.line], job, top, wseBoss);
      if (c.lines) count += o.chance / 100;
      if (c.prime) prime += o.chance / 100;
      else if (c.lines && countsForDouble(o.line)) right += o.chance / 100;
    }
    return { count: Math.min(1, count), prime: Math.min(1, prime), right };
  });
  // the chance of at least n of the 3 (each line on its own)
  const atLeast = (n: number) => {
    let dist = [1, 0, 0, 0];
    for (const l of per) {
      const q = l.count;
      const next = [0, 0, 0, 0];
      dist.forEach((p, k) => {
        next[k]! += p * (1 - q);
        if (k < 3) next[k + 1]! += p * q;
      });
      dist = next;
    }
    return dist.slice(n).reduce((a, b) => a + b, 0);
  };
  // double prime: all three prime, or two prime and the third right
  const [a, b, c] = per as [(typeof per)[number], (typeof per)[number], (typeof per)[number]];
  const double = a.prime * b.prime * c.prime + a.right * b.prime * c.prime + a.prime * b.right * c.prime + a.prime * b.prime * c.right;
  return { lines2: atLeast(2), lines3: atLeast(3), double };
}

// Hours as sent: null when a Setting isn't typed yet, "never" when nothing typed there can give what's needed (the
// plan's endless hours, which JSON can't carry: v6.1.1).
export type Hours = number | "never" | null;
const sent = (h: number | null): Hours => (h === Infinity ? "never" : h);
export interface QuanahProgressBoard {
  progress: QuanahProgressInput;
  sections: (PlanSection<Hours> & { total: Hours })[];
  overall: { total: Hours; left: Hours; p90: Hours };
}

export async function quanahProgressBoard(ownerId: string): Promise<QuanahProgressBoard> {
  const c = await character(ownerId);
  const [board, settings, progress, hexaTyped] = await Promise.all([quanahBoard(ownerId), quanahSettings(ownerId), progressInput(ownerId), quanahHexaInput(ownerId)]);
  // (worked out as if no fragments were owned: those are taken off below, from the rest of the HEXA only)
  const hexa = quanahHexaFor(c, { ...hexaTyped, owned: 0 });
  const views = new Map(board.sections.flatMap((s) => s.groups.flatMap((g) => g.items)).map((i) => [i.key, i]));
  const saved = Object.fromEntries([...views].map(([k, v]) => [k, v.saved]));
  const defs = allQuanahItems(c.job, saved);
  const item = (def: QuanahDef, fresh: boolean, i: number): PlanItem => {
    const v = views.get(def.key);
    const sv = fresh ? undefined : v?.saved;
    const level = def.level;
    const costs = def.key === "mapae" ? settings.sf.mapae : settings.sf[sfColumn(level)];
    const stars = sv?.have ? sv.stars : 0;
    // (each run worked out once: the 90%'s simulated players all draw from it)
    const runsKept = new Map<string, StarRun | null>();
    return {
      key: def.key,
      name: def.name,
      have: Boolean(sv?.have),
      stars,
      rank: sv?.have ? (sv.potential?.rank ?? null) : null,
      lines: fresh ? 0 : (v?.lines.lines ?? 0),
      double: fresh ? false : (v?.doublePrime ?? false),
      rolls: rollChances(def, c.job, c.wseBoss),
      sf: (from, to) => {
        if (def.starMax === 0) return null;
        const t = Math.min(to, def.starMax);
        const k = `${from}-${t}`;
        if (!runsKept.has(k)) runsKept.set(k, starRun(level, from, t, costs, presetOf(def.key, settings), 1000 + i));
        return runsKept.get(k)!;
      },
      sfMax: def.starMax,
      ring: def.ring ? (sv?.ring ?? 0) : undefined,
    };
  };
  const job = hexaJob(c.job);
  const janusT = job?.nodes.find((n) => n.key === "janus")?.costs;
  const hecateT = job?.nodes.find((n) => n.key === "hecate")?.costs;
  const cur = hexa.input.current;
  // Sol Janus and Sol Hecate to 20: the fragments of the levels left (the owner: by level, whatever's owned)
  const frags = (t: typeof janusT, from: number, to: number) => (t ? levelCost(t, Math.min(from, to), to).frags : 0);
  // the rest of what's wanted: everything the HEXA tab counts (Sol Janus only when ticked there) but those two's
  // levels up to 20 (only the ones wanted: the rest of them isn't in it), from the levels now or from nothing
  const want = (k: "janus" | "hecate") => Math.min(20, Math.max(cur[k], hexa.input.desired[k]));
  const restFrom = (all: number, janus: number, hecate: number) => Math.max(0, all - (hexa.input.janus ? frags(janusT, janus, want("janus")) : 0) - frags(hecateT, hecate, want("hecate")));
  const restLeft = Math.max(0, restFrom(hexa.fragments.needed, cur.janus, cur.hecate) - hexaTyped.owned);
  const restAll = restFrom(hexa.invested.frags + hexa.fragments.needed, 0, 0);
  const skillPieces = ["libae-hat", "libae-top", "libae-bottom", "libae-shoes", "libae-gloves", "libae-cape"];
  const input = (fresh: boolean): PlanInput => ({
    level: fresh ? 260 : c.level,
    items: Object.fromEntries(defs.map((d, i) => [d.key, item(d, fresh, i)])),
    show: { arcane: c.arcane, dawn: c.dawn },
    build: { have: fresh ? 0 : (board.build?.have ?? 0), total: 18 },
    jewels: fresh ? 0 : skillPieces.reduce((a, k) => a + (views.get(k)?.saved.jewels ?? 0), 0),
    hexa: fresh
      ? { janus: 0, hecate: 0, janusFrags: frags(janusT, 0, 20), hecateFrags: frags(hecateT, 0, 20), restFrags: restAll, wantedShare: 0 }
      : { janus: cur.janus, hecate: cur.hecate, janusFrags: frags(janusT, cur.janus, 20), hecateFrags: frags(hecateT, cur.hecate, 20), restFrags: restLeft, wantedShare: restAll > 0 ? 1 - restLeft / restAll : 1 },
    progress: fresh ? { ...progress, gold: 0, silver: 0, orbs: 0 } : progress,
    settings,
  });
  const plan = quanahPlan(input(false));
  // (never less than what's left: where an item stands can put work in a later section than from nothing, a piece
  // with its lines at Unique its rank-up)
  const totals = planStart(input(true)).map((t, i) => {
    const left = plan.sections[i]!.left;
    return t === null || left === null ? t : Math.max(t, left);
  });
  const sections = plan.sections.map((s, i) => ({
    ...s,
    total: sent(totals[i]!),
    left: sent(s.left),
    p90: sent(s.p90),
    blocks: s.blocks.map((b) => ({ ...b, hours: sent(b.hours), p90: sent(b.p90), rows: b.rows.map((r) => ({ ...r, hours: sent(r.hours) })) })),
  }));
  return { progress, sections, overall: { total: sent(sumOf(totals)), left: sent(sumOf(plan.sections.map((s) => s.left))), p90: sent(plan.p90) } };
}
