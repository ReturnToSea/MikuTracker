import { QUANAH_MODE_FROM, QUANAH_PICK_RANKS, QUANAH_SAFEST, QUANAH_SF_STARS, type QuanahItemInput } from "@miku/shared";
import { branchesOf, FLAME_KINDS, fits, type GearItem, gearFile, itemKey } from "../gameFigures/gear";
import { jobStats } from "../gameFigures/jobStats";
import { PITCHED_ITEMS } from "../gameFigures/pitched";
import { BUILD_LINES, BUILDS, classEmblemOf, type HologramSkill, type QuanahBuild, LEAVING_STAR_MAX, LIBAE_LEVEL, LIBAE_PIECES, LIBAE_STAR_MAX, MAPAE, QUANAH_RINGS } from "../gameFigures/quanah";
import { classStatsOf, type DetailItem } from "./gearDetails";
import { versionFor } from "./pitched";

// The Quanah Gear tab (v6.0.0): which items a character's class gets, and what's counted on them. Pure:
// the class and what's typed come in, the lists and counts go out.

// How an item's potential lines are counted (the owner, 2026-12-09): "stat" for armor and accessories
// (the class's main stat %, prime at the Legendary value; all stats % at the Legendary value, not
// prime), "hat" the same plus skill cooldown lines (prime), "gloves" the same plus Crit Damage %, the only prime line on
// gloves (v6.2.2, the owner: 8% Crit Damage is worth ~30% of the main stat), "wse" for the weapon, secondary and emblem
// (ATT %, Magic ATT % for mages, and Boss Damage %, mixed: the owner, v6.2.0; prime at the Legendary value).
export type LineRule = "stat" | "hat" | "gloves" | "wse";

export interface QuanahDef {
  key: string;
  name: string;
  icon: string | null; // the gear list's (or the class emblem's) picture id; null: a letter
  letter: string | null;
  level: number;
  starMax: number; // 0: no stars in Quanah
  di: DetailItem; // for its flame grid
  potential: string | null; // the kind of item its lines are (null: no potential)
  rule: LineRule;
  ring: boolean; // a ring: just its level
  attBox: boolean; // the Libae weapon: its own attack is typed (for its attack flames)
}
export interface QuanahGroup {
  key: string;
  title: string;
  items: QuanahDef[];
}
export interface QuanahSection {
  key: "in" | "post";
  title: string;
  groups: QuanahGroup[];
}

// The rule an armor or accessory slot's lines are counted by.
const ruleOf = (slot: string): LineRule => (slot === "hat" ? "hat" : slot === "gloves" ? "gloves" : "stat");

// A gear-list item as a Quanah item: its own figures, its stars capped at what can leave Quanah (22).
function fromGear(item: GearItem, key: string, starMax = Math.min(item.starMax ?? 0, LEAVING_STAR_MAX)): QuanahDef {
  const { jobs } = gearFile();
  const branches = item.jobs?.flatMap((j) => (Object.hasOwn(jobs, j) ? jobs[j]!.branches : [j])) ?? null;
  return {
    key,
    name: item.name,
    icon: String(item.id),
    letter: null,
    level: item.level ?? 0,
    starMax,
    di: { slot: item.slot, level: item.level ?? 0, stats: item.stats ?? {}, classStats: classStatsOf(branches), starMin: 0, starMax, flames: item.flames ?? null, type: item.type },
    potential: item.potential ?? null,
    rule: ruleOf(item.slot),
    ring: false,
        attBox: false,
  };
}

// The items, by section and group, for a class: In Quanah (Libae's 8, the class's own secondary and
// emblem, the Pitched items, the Dawn set when shown, the Mapae, the rings) and Post Quanah (the
// Eternal pieces, or Eternal hat, top, bottom, shoulder and Arcane gloves, cape, shoes; a weapon for
// after the leap). An item the gear list has none of for the class (Zero's Arcane weapon) is left out.
export function quanahCatalog(job: string, show: { arcane: boolean; dawn: boolean }, typed: Record<string, Pick<QuanahItemInput, "att">> = {}): QuanahSection[] {
  const { items } = gearFile();
  const branches = branchesOf(job);
  const stats = jobStats(job, branches);
  const mine = (i: GearItem) => fits(i, job);
  const byKey = new Map(items.map((i) => [itemKey(i), i]));

  const libae = LIBAE_PIECES.map((p): QuanahDef => {
    const att = typed[p.key]?.att ?? 0;
    const di: DetailItem = { slot: p.slot, level: LIBAE_LEVEL, stats: p.slot === "weapon" ? (stats?.magic ? { matt: att } : { att }) : {}, classStats: classStatsOf(branches ?? null), starMin: 0, starMax: LIBAE_STAR_MAX, flames: FLAME_KINDS.has(p.slot) ? "boss" : null };
    return { key: p.key, name: `Libae's Supercharged ${p.name}`, icon: null, letter: p.letter, level: LIBAE_LEVEL, starMax: LIBAE_STAR_MAX, di, potential: p.slot, rule: p.slot === "weapon" ? "wse" : ruleOf(p.slot), ring: false, attBox: p.slot === "weapon" };
  });

  const wse: QuanahDef[] = [];
  const princess = items.find((i) => i.slot === "secondary" && i.name.startsWith("Princess No's") && mine(i));
  if (princess) wse.push({ ...fromGear(princess, "secondary", 0), rule: "wse" });
  const emblem = classEmblemOf(job);
  if (emblem) {
    wse.push({
      key: "emblem",
      name: emblem.name,
      icon: String(emblem.id),
      letter: null,
      level: emblem.level,
      starMax: 0,
      di: { slot: "emblem", level: emblem.level, stats: emblem.stats, classStats: classStatsOf(branches ?? null), starMin: 0, starMax: 0, flames: null },
      potential: "emblem",
      rule: "wse",
        ring: false,
            attBox: false,
    });
  }

  const pitched = PITCHED_ITEMS.flatMap((p) => {
    const v = versionFor(p, job, branches);
    const g = v && byKey.get(v.gear);
    if (!g) return [];
    const def = fromGear(g, `pitched-${p.id}`);
    // Mitra's Rage is an emblem: its lines count as the weapon's do
    return [g.slot === "emblem" ? { ...def, rule: "wse" as const } : def];
  });
  const dawn = ["Dawn Guardian Angel Ring", "Twilight Mark", "Estella Earrings", "Daybreak Pendant"].flatMap((name) => {
    const g = items.find((i) => i.name === name);
    return g ? [fromGear(g, `dawn-${g.id}`)] : [];
  });
  // (its level is fixed since v6.2.2: one typed before is ignored)
  const mapae: QuanahDef = { key: MAPAE.key, name: MAPAE.name, icon: null, letter: MAPAE.letter, level: MAPAE.level, starMax: MAPAE.starMax, di: { slot: "badge", level: MAPAE.level, stats: {}, classStats: classStatsOf(branches ?? null), starMin: 0, starMax: MAPAE.starMax, flames: null }, potential: MAPAE.potentialAs, rule: "stat", ring: false, attBox: false };
  const rings = QUANAH_RINGS.map((r): QuanahDef => ({ key: r.key, name: r.name, icon: r.icon, letter: null, level: 110, starMax: 0, di: { slot: "ring", level: 110, stats: {}, classStats: [], starMin: 0, starMax: 0, flames: null }, potential: null, rule: "stat", ring: true, attBox: false }));

  const ARMOR = ["hat", "top", "bottom", "shoulder", "gloves", "cape", "shoes"];
  const setPiece = (set: string, slot: string) => items.find((i) => i.set === set && i.slot === slot && mine(i));
  const eternalSlots = show.arcane ? ["hat", "top", "bottom", "shoulder"] : ARMOR;
  const eternal = eternalSlots.flatMap((s) => {
    const g = setPiece("Eternal", s);
    return g ? [fromGear(g, `eternal-${s}`)] : [];
  });
  const arcane = show.arcane
    ? ["gloves", "cape", "shoes"].flatMap((s) => {
        const g = setPiece("Arcane Umbra", s);
        return g ? [fromGear(g, `arcane-${s}`)] : [];
      })
    : [];
  const arcaneWeapon = items.find((i) => i.set === "Arcane Umbra" && i.slot === "weapon" && mine(i));

  return [
    {
      key: "in",
      title: "In Quanah",
      groups: [
        { key: "libae", title: "Libae's Supercharged", items: libae },
        { key: "wse", title: "Secondary · Emblem", items: wse },
        { key: "pitched", title: "Pitched", items: pitched },
        ...(show.dawn ? [{ key: "dawn", title: "Dawn", items: dawn }] : []),
        { key: "mapae", title: "Inspector's Mapae", items: [mapae] },
        { key: "rings", title: "Rings", items: rings },
      ],
    },
    {
      key: "post",
      title: "Post Quanah",
      groups: [
        { key: "eternal", title: "Eternal", items: eternal },
        ...(show.arcane ? [{ key: "arcane", title: "Arcane Umbra", items: arcane }] : []),
        { key: "after", title: "Weapon after the leap", items: arcaneWeapon ? [{ ...fromGear(arcaneWeapon, "arcane-weapon"), rule: "wse" as const }] : [] },
      ],
    },
  ];
}

// Every item a class can have, whatever the buttons show (the Dawn and Arcane items, and the Eternal
// gloves, cape and shoes Arcane replaces): what an item's key is looked up in, so a button never loses
// what's typed.
export function allQuanahItems(job: string, typed: Record<string, Pick<QuanahItemInput, "att">> = {}): QuanahDef[] {
  const shown = quanahCatalog(job, { arcane: true, dawn: true }, typed).flatMap((s) => s.groups.flatMap((g) => g.items));
  const eternal = quanahCatalog(job, { arcane: false, dawn: false }, typed)[1]!.groups[0]!.items;
  return [...shown, ...eternal.filter((e) => !shown.some((d) => d.key === e.key))];
}

// ── what's counted ────────────────────────────────────────────────────────────────────────────

// A potential line as a stat and a value ("LUK +13%" → LUK, 13); null for any other line.
const PCT = /^(STR|DEX|INT|LUK|Max HP|All Stats|ATT|Magic ATT|Boss Damage|Critical Damage) \+(\d+)%$/;
const COOLDOWN = /^Skill Cooldown -\d+ sec$/;

export interface LineCount {
  lines: number; // lines that count toward 2L / 3L
  prime: number; // of them, at the Legendary value of their stat
}
// The lines that count on an item (the owner's rules, above), and only at the Legendary or Unique value
// (the owner: an Epic or Rare item's 6% or 3% lines don't count). `legendary` is what the Legendary
// rank's first line can roll (only Legendary-value lines can be the first line: prime); `top` what any of
// its lines can (the Legendary and Unique values).
export interface TopLines {
  legendary: ReadonlySet<string>;
  top: ReadonlySet<string>;
}
export function countLines(rule: LineRule, lines: (string | null)[], job: string, { legendary, top: topLines }: TopLines): LineCount {
  const stats = jobStats(job, branchesOf(job));
  const main = new Set<string>(stats?.hpMain ? ["Max HP"] : (stats?.main ?? []));
  let n = 0;
  let prime = 0;
  for (const line of lines) {
    if (!line || !topLines.has(line)) continue;
    const m = PCT.exec(line);
    const top = legendary.has(line);
    if (rule === "wse") {
      if (m?.[1] === (stats?.magic ? "Magic ATT" : "ATT") || isBoss(line)) {
        n += 1;
        if (top) prime += 1;
      }
      continue;
    }
    if (rule === "gloves" && m?.[1] === "Critical Damage") {
      // the gloves' prime line (it rolls only at the Legendary value)
      n += 1;
      prime += 1;
    } else if (m && main.has(m[1]!)) {
      n += 1;
      // (on gloves only Crit Damage is prime: v6.2.2, the owner)
      if (top && rule !== "gloves") prime += 1;
    } else if (m?.[1] === "All Stats" && top && !stats?.hpMain) n += 1;
    else if (rule === "hat" && COOLDOWN.test(line)) {
      // a hat's cooldown lines are prime, −1 s and −2 s alike (the owner: −1 s is usually not wanted, but
      // sometimes is: the player knows)
      n += 1;
      prime += 1;
    }
  }
  return { lines: n, prime };
}

// Double prime (v6.1.1, the owner): all three lines right, at least two of them prime. All stats % doesn't count here
// (with it, two primes and it are worth no more than one prime and two others), though it does toward 3L.
// On a weapon, secondary or emblem at most `bossMax` of the lines can be Boss Damage % (v6.2.0: 0, ATT % only, to start).
// Gloves' (v6.2.2, the owner): two Crit Damage lines, the third anything.
const ALL_STATS = /^All Stats /;
export const isBoss = (line: string): boolean => /^Boss Damage \+\d+%$/.test(line);
export const countsForDouble = (line: string): boolean => !ALL_STATS.test(line);
export function isDoublePrime(rule: LineRule, lines: (string | null)[], job: string, top: TopLines, bossMax = 0): boolean {
  if (rule === "gloves") return countLines(rule, lines, job, top).prime >= 2;
  const c = countLines(rule, lines.filter((l) => l !== null && countsForDouble(l)), job, top);
  return c.lines === 3 && c.prime >= 2 && lines.filter((l) => l !== null && isBoss(l)).length <= bossMax;
}

// ── the Quanah Gear tab's potential picker (v6.2.2, the owner): only the lines that matter ──
// For an item, the lines its picker offers on each line at Unique and Legendary (Epic and Rare aren't offered), from what
// the item can roll there: the class's main stat % (Xenon STR, DEX, LUK; Demon Avenger HP %) and all stats % (not Demon
// Avenger) on armor and accessories, a hat's cooldown lines too, the gloves' Crit Damage %; ATT % (Magic ATT % for mages),
// Boss Damage % and IED % on the weapon, secondary and emblem (IED never counts: it's there so the item can be typed as it
// is). Each stat's lines together, the higher value first, the stats in that order. Any other line is the empty one.
export const PICK_RANKS = QUANAH_PICK_RANKS;
export type PickRank = (typeof PICK_RANKS)[number];
export type Picks = Partial<Record<PickRank, string[][]>>;
const valueOf = (line: string) => Number(/(\d+)/.exec(line)?.[1] ?? 0);
export function quanahPicks(rule: LineRule, job: string, options: Partial<Record<string, { line: string }[][]>>): Picks {
  const stats = jobStats(job, branchesOf(job));
  const main = stats?.hpMain ? ["Max HP"] : (stats?.main ?? []);
  const kinds: RegExp[] =
    rule === "wse"
      ? [new RegExp(`^${stats?.magic ? "Magic ATT" : "ATT"} \\+\\d+%$`), /^Boss Damage \+\d+%$/, /^Ignore Enemy DEF \+\d+%$/]
      : [...main.map((stat) => new RegExp(`^${stat} \\+\\d+%$`)), ...(stats?.hpMain ? [] : [/^All Stats \+\d+%$/]), ...(rule === "hat" ? [COOLDOWN] : []), ...(rule === "gloves" ? [/^Critical Damage \+\d+%$/] : [])];
  const kindOf = (line: string) => kinds.findIndex((k) => k.test(line));
  const out: Picks = {};
  for (const rank of PICK_RANKS) {
    const lines = options[rank];
    if (!lines) continue;
    out[rank] = lines.map((line) =>
      [...new Set(line.map((o) => o.line))]
        .filter((l) => kindOf(l) >= 0)
        .sort((a, b) => kindOf(a) - kindOf(b) || valueOf(b) - valueOf(a)),
    );
  }
  return out;
}

// How an item is starred until its own picks are typed (the owner, v6.2.0): the Pitched items and the Eternal gloves,
// cape and shoes the safest way at every star (Safeguard on 15–17★, Mode 4 from 18★: they never boom), everything else
// with no Safeguard (Mode 1).
export const HARD_ETERNALS = ["eternal-gloves", "eternal-cape", "eternal-shoes"];
export const EASY_ETERNALS = ["eternal-hat", "eternal-top", "eternal-bottom", "eternal-shoulder"];
export const usualModes = (key: string): number[] => Array<number>(QUANAH_SF_STARS - QUANAH_MODE_FROM).fill(key.startsWith("pitched-") || HARD_ETERNALS.includes(key) ? QUANAH_SAFEST : 0);

// The items whose spare copies are typed on them (Libae's and the Mapae are never short; the Eternals' are boxes), and the
// one whose double prime can be set to take Boss Damage % lines (an emblem can't roll them).
export const hasSpares = (d: Pick<QuanahDef, "key" | "starMax">): boolean => d.starMax > 0 && /^(pitched|dawn|arcane)-/.test(d.key);
export const takesBossMax = (d: Pick<QuanahDef, "key">): boolean => d.key === "secondary";

// The build's 18 skill lines against the skill pieces' lines: for each line the build needs, how many
// are on the gear (each piece's lines counted; more than the build needs counts as what it needs).
export interface BuildCount {
  have: number; // of 18
  lines: { skill: HologramSkill; have: number; need: number }[];
}
export function buildCount(build: QuanahBuild, pieces: (string | null)[][]): BuildCount {
  const need = BUILDS[build];
  const on = new Map<string, number>();
  for (const line of pieces.flat()) if (line) on.set(line, (on.get(line) ?? 0) + 1);
  const lines = (Object.entries(need) as [HologramSkill, number][]).map(([skill, n]) => ({ skill, have: Math.min(n, on.get(skill) ?? 0), need: n }));
  return { have: lines.reduce((a, l) => a + l.have, 0), lines };
}
export { BUILD_LINES };
