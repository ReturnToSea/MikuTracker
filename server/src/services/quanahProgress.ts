import { HEXA_DEFAULTS, type HexaInput, hexaInput, QUANAH_FLAME_GOALS, QUANAH_MODE_FROM, QUANAH_PROGRESS_DEFAULTS, QUANAH_SETTINGS_DEFAULTS, QUANAH_SF_LEVELS, QUANAH_SF_STARS, type QuanahFlameGoal, quanahModes, type QuanahProgressInput, quanahProgressInput, type QuanahSettingsInput, quanahSettingsInput, type QuanahSfColumn, STAT_VALUE_DEFAULTS } from "@miku/shared";
import { chanceAtLeast, flameDistribution, flameWeights } from "../calc/flames";
import { flameGrid } from "../calc/gearDetails";
import { levelCost } from "../calc/hexa";
import { allQuanahItems, countLines, countsForDouble, isBoss, type QuanahDef, quanahCatalog } from "../calc/quanah";
import { goalsOf, type ItemGroup, type PlanItem, type RollChances, type StarRun, type StarSpend } from "../calc/quanahGoals";
import { type ItemNeed, type PlanInput, type PlanSection, planStart, quanahPlan, sumOf } from "../calc/quanahPlan";
import { choices, rows, simulate, taps } from "../calc/starForce";
import { db } from "../db";
import { branchesOf } from "../gameFigures/gear";
import { hexaJob } from "../gameFigures/hexa";
import { jobStats } from "../gameFigures/jobStats";
import { potentialOptions } from "../gameFigures/potential";
import { HttpError } from "../http";
import { erdaForPlan, erdaLinkTree, erdaState } from "./erdaLink";
import { hasErdaLink } from "../gameFigures/erdaLink";
import { type HexaBoard, hexaBoardFor } from "./hexa";
import { quanahBoard, savedItems, topLines, typedOnGear } from "./quanah";
import { overlay, parseSaved, readJson } from "./saved";

// Quanah's HEXA tab, Settings and Progress page (v6.1.0).

// ── Settings: one set per owner (the defaults until saved; a saved set missing a newer field takes its default) ──
// One saved before v6.2.0, in today's shape: 3-2 / 3-3's one row was 3-3's (3-2's a fifth less, as its defaults are), a
// star had one cost (its other ways the game's multiples of it) and Normal Star's Mapae Fragments were on their own.
type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json => v !== null && typeof v === "object" && !Array.isArray(v);
export function settingsToday(saved: unknown): unknown {
  if (!isObject(saved)) return saved;
  const out: Json = { ...saved };
  if (isObject(saved.rates) && isObject(saved.rates.advanced) && !("a33" in saved.rates)) {
    const { advanced, ...rates } = saved.rates as { advanced: Json } & Json;
    const less = Object.fromEntries(Object.entries(advanced).map(([k, v]) => [k, typeof v === "number" && k !== "exp" && k !== "grindstones" ? Math.floor((v * 4) / 5) : null]));
    out.rates = { ...rates, a33: advanced, a32: less };
  }
  if (isObject(saved.bosses) && typeof saved.mapaePerStarRun === "number" && isObject(saved.bosses.normalStar) && !("mapae" in saved.bosses.normalStar)) {
    out.bosses = { ...saved.bosses, normalStar: { ...saved.bosses.normalStar, mapae: saved.mapaePerStarRun } };
  }
  if (isObject(saved.sf)) {
    out.sf = Object.fromEntries(
      Object.entries(saved.sf).map(([k, list]) => {
        const start = QUANAH_SETTINGS_DEFAULTS.sf[k as QuanahSfColumn];
        if (!Array.isArray(list) || !start || list.some((x) => Array.isArray(x))) return [k, list];
        // (one not typed then: the starting costs)
        return [k, list.map((c, star) => (typeof c !== "number" ? start[star] : star < QUANAH_MODE_FROM ? [c] : start[star]!.map((x) => Math.round((c * x!) / start[star]![0]!))))];
      }),
    );
  }
  return out;
}
export async function quanahSettings(ownerId: string): Promise<QuanahSettingsInput> {
  const row = await db().quanahSettings.findUnique({ where: { ownerId } });
  const saved = settingsToday(readJson(row?.data));
  // (a rate, or what a boss gives or takes, emptied on purpose stays empty, not back to its starting figure: v6.1.1)
  const { rates, bosses } = QUANAH_SETTINGS_DEFAULTS;
  const v = quanahSettingsInput.safeParse({ ...overlay(QUANAH_SETTINGS_DEFAULTS, saved), ...overlay({ rates, bosses }, saved, true) });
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
// Stats page). One fragment a day comes in, so each "how long" is a number of fragments still needed: the page says
// those, and the hours of what's left at each activity's rate (Settings': v6.2.0). ──
async function quanahHexaInput(ownerId: string): Promise<HexaInput> {
  const row = await db().quanahHexa.findUnique({ where: { ownerId } });
  return parseSaved(row?.data, hexaInput) ?? structuredClone(HEXA_DEFAULTS);
}
const quanahHexaFor = (c: { job: string; level: number }, input: HexaInput): HexaBoard => hexaBoardFor({ job: c.job, level: c.level }, { ...input, perDay: 1, erdaRequest: false, dungeon: "none" }, STAT_VALUE_DEFAULTS);
export async function quanahHexaBoard(ownerId: string): Promise<HexaBoard> {
  const c = await character(ownerId);
  // (an Erel Light's row holds its Erda Link: v6.3.0, GET /api/quanah/erda-link)
  if (hasErdaLink(c.job)) throw new HttpError(400, `${c.job} has Erda Link, not the HEXA Matrix`);
  return quanahHexaFor(c, await quanahHexaInput(ownerId));
}
export async function saveQuanahHexa(ownerId: string, input: HexaInput) {
  const c = await character(ownerId);
  // (an Erel Light's HEXA tab is its Erda Link, saved in the same row: v6.3.0)
  if (hasErdaLink(c.job)) throw new HttpError(400, `${c.job} has Erda Link, not the HEXA Matrix`);
  const data = JSON.stringify(input);
  await db().quanahHexa.upsert({ where: { ownerId }, create: { ownerId, data }, update: { data } });
}

// ── what's typed on the Progress page (saved before a field was added: its default; 18 / 18 and the jewels, v6.2.0:
// what was typed on the gear until then) ──
async function progressInput(ownerId: string): Promise<QuanahProgressInput> {
  const row = await db().quanahProgress.findUnique({ where: { ownerId } });
  const saved = readJson(row?.data);
  const start = { ...QUANAH_PROGRESS_DEFAULTS, ...(isObject(saved) && "skills" in saved ? {} : await typedOnGear(ownerId)) };
  const v = quanahProgressInput.safeParse(overlay(start, saved));
  return v.success ? v.data : structuredClone(start);
}
export async function saveQuanahProgress(ownerId: string, input: QuanahProgressInput) {
  await character(ownerId);
  const data = JSON.stringify(input);
  await db().quanahProgress.upsert({ where: { ownerId }, create: { ownerId, data }, update: { data } });
}

// ── the plan's input ──
// The Star Force cost column for an item: the Mapae's own, its level's, or the nearest typed level at or below it.
export function sfColumn(key: string, level: number): QuanahSfColumn {
  if (key === "mapae") return "mapae";
  const at = QUANAH_SF_LEVELS.findLast((l) => Number(l) <= level);
  return at ?? QUANAH_SF_LEVELS[0];
}
// Star Force from `from` to `to` in Quanah's costs, each star its picked way (`modes`: from 15★ up). Its cost is null when one
// isn't typed for a star the run can tap (its stars from where a boom can drop to, 12★, or from `from` if lower, up to `to`).
const SF_RUNS = 400;
export function starRun(level: number, from: number, to: number, costs: QuanahSettingsInput["sf"]["160"], modes: readonly number[], seed: number): StarRun {
  if (to <= from) return { avg: { cost: 0, taps: 0, booms: 0 }, sample: () => ({ cost: 0, taps: 0, booms: 0 }) };
  const way = (star: number) => (star < QUANAH_MODE_FROM ? 0 : modes[star - QUANAH_MODE_FROM]!);
  let known = true;
  for (let star = Math.min(from, 12); star < to; star++) if (costs[star]![way(star)]! === null) known = false;
  const o = { events: [] as const, mvp: "none" as const, costs: (star: number, w: number) => costs[star]![w] ?? 0 };
  const picks = Object.fromEntries(Array.from({ length: to }, (_, star) => [star, star < QUANAH_MODE_FROM ? "—" : quanahModes(star)[way(star)]!]));
  const list = taps(level, to, o, 0, picks);
  const path = rows(list, from, to, o, () => 0);
  const sum = (k: "avgCost" | "avgTaps" | "avgBooms") => path.reduce((a, r) => a + r.tap[k], 0);
  let sims: ReturnType<typeof simulate> | null = null;
  return {
    avg: { cost: known ? sum("avgCost") : null, taps: sum("avgTaps"), booms: sum("avgBooms") },
    sample: (rnd) => {
      sims ??= simulate(list, path, to, 0, SF_RUNS, seed);
      const i = Math.floor(rnd() * SF_RUNS);
      return { cost: known ? sims.costs[i]! : null, taps: sims.taps[i]!, booms: sims.booms[i]! };
    },
  };
}
// The Gear tab's editor (v6.2.0): each way to tap at each star from 15★, and what its picks take from where it stands to
// 22★ on average, before they're saved.
export interface QuanahStarForce {
  stars: { star: number; ways: { name: string; success: number; boom: number; cost: number | null }[] }[];
  run: StarSpend;
}
export async function quanahStarForce(ownerId: string, key: string, stars: number, modes: number[]): Promise<QuanahStarForce> {
  const c = await character(ownerId);
  const settings = await quanahSettings(ownerId);
  const def = allQuanahItems(c.job).find((d) => d.key === key);
  if (!def || def.starMax === 0) throw new HttpError(404, "This item takes no stars in Quanah");
  const costs = settings.sf[sfColumn(key, def.level)];
  const to = Math.min(QUANAH_SF_STARS, def.starMax);
  return {
    stars: Array.from({ length: Math.max(0, to - QUANAH_MODE_FROM) }, (_, i) => {
      const star = QUANAH_MODE_FROM + i;
      return { star, ways: choices(star, def.level, { events: [], mvp: "none" }).map((w, j) => ({ name: w.pick, success: w.success, boom: w.boom, cost: costs[star]![j]! })) };
    }),
    run: starRun(def.level, stars, to, costs, modes, 1).avg,
  };
}

// A roll's chances at Legendary of 2 or 3 lines that count and of a double prime (each line its own options and chances;
// `bossMax`: the most Boss Damage % lines a weapon's, secondary's or emblem's double prime can have); on gloves (v6.2.2)
// of a Crit Damage line, of one among 2 that count, and their double prime: 2 Crit Damage lines, the third anything.
export function rollChances(def: Pick<QuanahDef, "potential" | "level" | "rule">, job: string, bossMax = 0): RollChances | null {
  if (!def.potential) return null;
  const leg = potentialOptions(def.potential, def.level).legendary;
  if (!leg) return null;
  const top = topLines(def);
  // each line's outcomes, alike ones together: whether it counts; toward a double prime, prime or right, Boss or not
  interface Outcome { chance: number; count: boolean; prime: boolean; right: boolean; boss: boolean; crit: boolean }
  const per = leg.map((line) => {
    const alike = new Map<string, Outcome>();
    let told = 0;
    for (const o of line) {
      const c = countLines(def.rule, [o.line], job, top);
      const x = { count: c.lines > 0, prime: c.prime > 0, right: c.lines > 0 && countsForDouble(o.line), boss: isBoss(o.line), crit: def.rule === "gloves" && c.prime > 0 };
      const k = JSON.stringify(x);
      alike.set(k, { ...x, chance: (alike.get(k)?.chance ?? 0) + o.chance / 100 });
      told += o.chance / 100;
    }
    // (the tables' chances are rounded: what's missing counts as nothing)
    if (told < 1) alike.set("rest", { chance: 1 - told, count: false, prime: false, right: false, boss: false, crit: false });
    return [...alike.values()];
  });
  const out: RollChances = { lines2: 0, lines3: 0, double: 0, crit: 0, crit2: 0 };
  for (const a of per[0]!) for (const b of per[1]!) for (const c of per[2]!) {
    const roll = [a, b, c];
    const chance = a.chance * b.chance * c.chance;
    const n = (f: (o: Outcome) => boolean) => roll.filter(f).length;
    const counted = n((o) => o.count);
    if (counted >= 2) out.lines2 += chance;
    if (counted === 3) out.lines3 += chance;
    const crits = n((o) => o.crit);
    if (crits >= 1) out.crit += chance;
    if (crits >= 1 && counted >= 2) out.crit2 += chance;
    if (def.rule === "gloves" ? crits >= 2 : n((o) => o.right) === 3 && n((o) => o.prime) >= 2 && n((o) => o.right && o.boss) <= bossMax) out.double += chance;
  }
  return out;
}
// What an item's double prime is called, and what its 3 lines can be.
const doubleText = (def: QuanahDef, bossMax: number) => (def.rule === "gloves" ? "2 Crit Damage" : def.rule !== "wse" ? "double prime" : bossMax === 0 || def.key !== "secondary" ? "double prime, ATT" : bossMax === 3 ? "double prime, ATT or Boss" : `double prime, ${bossMax} Boss at most`);
const canRollBoss = (def: QuanahDef) => def.rule === "wse" && def.potential !== "emblem";

// ── flames: the score one flame in so many reaches, for each kind of item ──
const scoreOf = new Map<string, { score: number; avg: number }>();
function flameGoalOf(def: QuanahDef, job: string, flames: number): { score: number; avg: number } | null {
  const grid = flameGrid(def.di);
  const stats = jobStats(job, branchesOf(job));
  if (!grid.length || !stats) return null;
  const key = `${job}|${def.di.slot === "weapon"}|${def.level}|${def.di.flames}|${JSON.stringify(def.di.stats.att ?? 0)}|${def.di.stats.matt ?? 0}|${grid.length}|${flames}`;
  const kept = scoreOf.get(key);
  if (kept) return kept;
  const dist = flameDistribution(grid, flameWeights(stats, STAT_VALUE_DEFAULTS, def.di.slot === "weapon"), def.di.flames === "boss");
  // the best score at least one flame in `flames` reaches
  const at = dist.findLast(([s]) => chanceAtLeast(dist, s / 100) >= 1 / flames) ?? dist[0]!;
  const goal = { score: at[0] / 100, avg: 1 / chanceAtLeast(dist, at[0] / 100) };
  if (scoreOf.size > 500) scoreOf.clear();
  scoreOf.set(key, goal);
  return goal;
}
const noAtt = (d: QuanahDef) => d.attBox && !(d.di.stats.att || d.di.stats.matt);
// The Settings page's: each goal's score by item level, for the Quanah character's class (none: no character).
export interface FlameGoalView {
  goal: QuanahFlameGoal;
  noAtt: boolean; // Libae's weapon without its attack typed: a score too low (its attack flames are a share of it)
  scores: { level: number; score: number }[];
}
export async function quanahFlameGoals(ownerId: string): Promise<FlameGoalView[]> {
  const c = await db().quanahCharacter.findUnique({ where: { ownerId } });
  if (!c) return [];
  const [settings, defs] = await Promise.all([quanahSettings(ownerId), shownDefs(ownerId, c.job, { arcane: true, dawn: true })]);
  // (with Arcane on, three Eternals aren't listed: alike to those that are)
  return QUANAH_FLAME_GOALS.map((goal) => {
    const byLevel = new Map<number, number>();
    for (const d of defs) {
      const g = Object.values(goalsOf(d.key).flames).includes(goal) ? flameGoalOf(d, c.job, settings.flameGoals[goal]) : null;
      if (g) byLevel.set(d.level, Math.max(byLevel.get(d.level) ?? 0, g.score));
    }
    return { goal, noAtt: goal === "libaeWeapon" && defs.some(noAtt), scores: [...byLevel].sort(([a], [b]) => a - b).map(([level, score]) => ({ level, score })) };
  });
}

// ── the plan ──
// Hours as sent: null when a Setting isn't typed yet, "never" when nothing typed there can give what's needed (the
// plan's endless hours, which JSON can't carry: v6.1.1).
export type Hours = number | "never" | null;
const sent = (h: number | null): Hours => (h === Infinity ? "never" : h);
export interface QuanahProgressBoard {
  progress: QuanahProgressInput;
  sections: (PlanSection<Hours> & { total: Hours })[];
  overall: { total: Hours; left: Hours; p90: Hours };
  items: Record<string, ItemNeed>; // what each item still takes (the Gear tab)
}
const GROUP_OF: Record<string, ItemGroup> = { libae: "libae", wse: "wse", pitched: "pitched", dawn: "dawn", mapae: "mapae", eternal: "eternal", arcane: "arcane", after: "arcane" };

// The items shown, with the attack typed on Libae's weapon.
async function shownDefs(ownerId: string, job: string, show: { arcane: boolean; dawn: boolean }): Promise<(QuanahDef & { group: ItemGroup | null })[]> {
  return quanahCatalog(job, show, await savedItems(ownerId)).flatMap((s) => s.groups.flatMap((g) => g.items.map((d) => ({ ...d, group: GROUP_OF[g.key] ?? null }))));
}

// What Progress needs from the HEXA tab (anyone but an Erel Light): Sol Janus's and Sol Hecate's levels and fragments to
// 20, the rest of what's wanted, the owned; from nothing too.
function hexaPlan(c: { job: string; level: number }, hexaTyped: HexaInput): (fresh: boolean) => PlanInput["hexa"] {
  // (worked out as if no fragments were owned: the plan gives those to Sol Janus, then Sol Hecate, then the rest: v6.2.2)
  const hexa = quanahHexaFor(c, { ...hexaTyped, owned: 0 });
  const job = hexaJob(c.job);
  const janusT = job?.nodes.find((n) => n.key === "janus")?.costs;
  const hecateT = job?.nodes.find((n) => n.key === "hecate")?.costs;
  const cur = hexa.input.current;
  // Sol Janus and Sol Hecate to 20: the fragments of the levels left (the owner: by level)
  const frags = (t: typeof janusT, from: number, to: number) => (t ? levelCost(t, Math.min(from, to), to).frags : 0);
  // the rest of what's wanted: everything the HEXA tab counts (Sol Janus only when ticked there) but those two's
  // levels up to 20 (only the ones wanted: the rest of them isn't in it), from the levels now or from nothing
  const want = (k: "janus" | "hecate") => Math.min(20, Math.max(cur[k], hexa.input.desired[k]));
  const restFrom = (all: number, janus: number, hecate: number) => Math.max(0, all - (hexa.input.janus ? frags(janusT, janus, want("janus")) : 0) - frags(hecateT, hecate, want("hecate")));
  const restLeft = restFrom(hexa.fragments.needed, cur.janus, cur.hecate);
  const restAll = restFrom(hexa.invested.frags + hexa.fragments.needed, 0, 0);
  return (fresh) =>
    fresh
      ? { janus: 0, hecate: 0, janusFrags: frags(janusT, 0, 20), hecateFrags: frags(hecateT, 0, 20), restFrags: restAll, owned: 0, known: job !== null }
      : { janus: cur.janus, hecate: cur.hecate, janusFrags: frags(janusT, cur.janus, 20), hecateFrags: frags(hecateT, cur.hecate, 20), restFrags: restLeft, owned: hexaTyped.owned, known: job !== null };
}

export async function quanahProgressBoard(ownerId: string): Promise<QuanahProgressBoard> {
  const c = await character(ownerId);
  const erdaClass = hasErdaLink(c.job);
  const [board, settings, progress, defs, erdaSaved, hexaTyped] = await Promise.all([quanahBoard(ownerId), quanahSettings(ownerId), progressInput(ownerId), shownDefs(ownerId, c.job, c), erdaClass ? erdaState(ownerId, c.level) : null, erdaClass ? null : quanahHexaInput(ownerId)]);
  const views = new Map(board.sections.flatMap((s) => s.groups.flatMap((g) => g.items)).map((i) => [i.key, i]));
  // (each run worked out once for the items alike: the simulated players all draw from it)
  const runsKept = new Map<string, StarRun>();
  const item = (def: QuanahDef & { group: ItemGroup | null }, fresh: boolean): PlanItem => {
    const v = views.get(def.key)!;
    const sv = fresh ? null : v.saved;
    const column = sfColumn(def.key, def.level);
    const bossMax = v.saved.bossMax ?? 0;
    return {
      key: def.key,
      name: def.name,
      group: def.group ?? "wse",
      have: Boolean(sv?.have),
      stars: sv?.stars ?? 0,
      sfMax: def.starMax,
      rank: sv?.potential?.rank ?? null,
      lines: sv ? v.lines.lines : 0,
      // (on gloves only Crit Damage is prime: its prime lines are its Crit Damage lines)
      crits: sv && def.rule === "gloves" ? v.lines.prime : 0,
      double: sv ? v.doublePrime : false,
      rolls: rollChances(def, c.job, bossMax),
      doubleText: doubleText(def, bossMax),
      mixText: canRollBoss(def) ? ", ATT or Boss" : "",
      sf: (from, to) => {
        const k = `${column}|${v.modes.join("")}|${from}-${to}`;
        if (!runsKept.has(k)) runsKept.set(k, starRun(def.level, from, to, settings.sf[column], v.modes, 1000 + runsKept.size));
        return runsKept.get(k)!;
      },
      score: sv ? (v.flameScore ?? 0) : 0,
      flame: v.flames ? (goal) => flameGoalOf(def, c.job, settings.flameGoals[goal])! : null,
      flameNote: noAtt(def) ? ", its ATT not typed" : "",
      copies: sv?.copies ?? 0,
      ring: def.ring ? (sv?.ring ?? 0) : undefined,
    };
  };
  // the HEXA input: an Erel Light's Erda Link (v6.3.0: Janus and Hecate by level, the rest of what's wanted, SHINE Stones drawn
  // for each simulated player), anyone else's HEXA tab
  const erda = erdaSaved ? erdaForPlan(erdaLinkTree(), erdaSaved) : null;
  const hexaOf = erda ? (fresh: boolean): PlanInput["hexa"] => (fresh ? { janus: 0, hecate: 0, janusFrags: erda.janusAll, hecateFrags: erda.hecateAll, restFrags: erda.restAll, owned: 0, known: true } : { janus: erda.janus, hecate: erda.hecate, janusFrags: erda.janusFrags, hecateFrags: erda.hecateFrags, restFrags: erda.restFrags, owned: erda.owned, known: true, restDraw: erda.restDraw }) : hexaPlan(c, hexaTyped!);
  const input = (fresh: boolean): PlanInput => ({
    level: fresh ? 260 : c.level,
    items: Object.fromEntries(defs.map((d) => [d.key, item(d, fresh)])),
    hexa: hexaOf(fresh),
    // (from the start: nothing on hand, done or used)
    progress: fresh ? { ...QUANAH_PROGRESS_DEFAULTS, skillHours: progress.skillHours, field: progress.field } : progress,
    settings,
  });
  const plan = quanahPlan(input(false));
  // (never less than what's left: where an item stands can put work in a later stage than from nothing, a piece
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
  return { progress, sections, overall: { total: sent(sumOf(totals)), left: sent(sumOf(plan.sections.map((s) => s.left))), p90: sent(plan.p90) }, items: plan.items };
}
