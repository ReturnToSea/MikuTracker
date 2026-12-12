// Input rules shared by the API (server/) and the app (client/), written with zod.
import { z } from "zod";
import { DIFFICULTIES } from "./bosses";
import { CLASSES } from "./classes";
import { LIMIT_SCOPES, TASK_CATEGORIES, TASK_RESETS } from "./checklist";
import { MAX_LEVEL } from "./levels";
import { byHandWorld, WORLDS } from "./worlds";

export * from "./bosses";
export * from "./classes";
export * from "./checklist";
export * from "./levels";
export * from "./worlds";

// The themes the app offers. Ren is the default (dark first).
export const THEMES = ["ren", "pochacco"] as const;
export type ThemeId = (typeof THEMES)[number];
export const themeId = z.enum(THEMES);



// A world MikuTracker tracks (45 Kronos, 70 Hyperion, 900 Challenger), from a form or an address.
export const worldId = z.coerce.number().refine((id) => WORLDS.some((w) => w.id === id), { message: "Unknown world" });
// One whose characters are in Nexon's rankings (not Challenger's, added by hand).
export const nexonWorldId = worldId.refine((id) => !byHandWorld(id), { message: "Challenger characters aren't in Nexon's rankings: they're added by hand" });

// A GMS character name: 1–12 letters and numbers (no spaces or symbols). Spaces around it are ignored.
export const characterName = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9]{1,12}$/, { message: "Names are 1–12 letters and numbers" });

// Looking a character up on a world: /api/search?world=45&name=…
export const searchQuery = z.strictObject({ world: nexonWorldId, name: characterName });
export type SearchQuery = z.infer<typeof searchQuery>;

// Saving settings: the theme, the world shown on Home, the price of a Black Flame (meso: at most
// 2,147,483,647, what the database column holds), the MVP tier (its Star Force discount), or several.
export const MVP_TIERS = ["none", "silver", "gold", "diamond"] as const;
export const settingsInput = z
  .strictObject({ theme: themeId.optional(), worldId: worldId.optional(), blackFlamePrice: z.number().int().min(0).max(2_147_483_647).optional(), mvp: z.enum(MVP_TIERS).optional() })
  .refine((s) => Object.keys(s).length > 0, { message: "Nothing to save" });
export type SettingsInput = z.infer<typeof settingsInput>;

// A level a character added by hand can have.
export const levelInput = z.number().int().min(1).max(MAX_LEVEL);

// Adding a character: on a Nexon world by its name (looked up again by the server, never taken from the
// page as is); on Challenger by hand, with its class and level too.
export const addCharacterInput = z
  .strictObject({ world: worldId, name: characterName, job: z.enum(CLASSES, { message: "Pick a class from the list" }).optional(), level: levelInput.optional() })
  .refine((a) => !byHandWorld(a.world) || (a.job !== undefined && a.level !== undefined), { message: "Challenger characters aren't in Nexon's rankings: add them with their class and level" })
  .refine((a) => byHandWorld(a.world) || (a.job === undefined && a.level === undefined), { message: "Only Challenger characters are added by hand" });
export type AddCharacterInput = z.infer<typeof addCharacterInput>;

// Changing a character added by hand: its name, its level, or both.
export const editCharacterInput = z
  .strictObject({ name: characterName.optional(), level: levelInput.optional() })
  .refine((e) => e.name !== undefined || e.level !== undefined, { message: "Nothing to change" });
export type EditCharacterInput = z.infer<typeof editCharacterInput>;

// The characters of a world: /api/characters?world=45
export const characterListQuery = z.strictObject({ world: worldId });

// The Bosses tab for a world: /api/bosses?world=45
export const bossBoardQuery = z.strictObject({ world: worldId });

// A character's boss plan: every boss it does, each once, with the difficulty and party size.
// Whether the boss, its difficulty and the party size exist in the game is checked by the server
// against its price list.
export const bossPlanInput = z.strictObject({
  plan: z
    .array(z.strictObject({ boss: z.string().min(1).max(40), difficulty: z.enum(DIFFICULTIES), partySize: z.number().int().min(1).max(6) }))
    .max(100)
    .refine((plan) => new Set(plan.map((p) => p.boss)).size === plan.length, { message: "Each boss can be planned once" }),
});
export type BossPlanInput = z.infer<typeof bossPlanInput>;

// Ticking a planned boss as cleared this week (this month for a monthly one), or unticking it.
export const bossClearInput = z.strictObject({ cleared: z.boolean() });

// The checklist of a world: /api/checklist?world=45
export const checklistQuery = z.strictObject({ world: worldId });

// A task id: a preset's ("cernium", "ursus") or a custom task's ("custom-12").
const taskId = z.string().regex(/^[a-z0-9-]{1,40}$/, { message: "Unknown task" });

// A character's checklist plan: the tasks it does, each once.
export const checklistPlanInput = z.strictObject({
  tasks: z
    .array(taskId)
    .max(200)
    .refine((tasks) => new Set(tasks).size === tasks.length, { message: "Each task can be planned once" }),
});

// Ticking a planned task as done this period, or unticking it.
export const checklistTickInput = z.strictObject({ done: z.boolean() });

// Your own task. A weekly one names its reset day (0 Sunday … 6 Saturday, at 00:00 UTC); a limit
// per world or account says how many characters may do it each period.
export const customTaskInput = z
  .strictObject({
    name: z.string().trim().min(1, { message: "Give the task a name" }).max(40),
    category: z.enum(TASK_CATEGORIES),
    reset: z.enum(TASK_RESETS),
    weekday: z.number().int().min(0).max(6).nullable(),
    // The worlds it shows on: at least one, each once.
    worlds: z
      .array(z.number().refine((id) => WORLDS.some((w) => w.id === id), { message: "Unknown world" }))
      .min(1, { message: "Pick at least one world" })
      .refine((ws) => new Set(ws).size === ws.length, { message: "Each world once" }),
    limitScope: z.enum(LIMIT_SCOPES),
    limitCount: z.number().int().min(1).max(50),
  })
  .refine((t) => (t.reset === "weekly") === (t.weekday !== null), { message: "A weekly task needs its reset day, and only a weekly one has one" });
export type CustomTaskInput = z.infer<typeof customTaskInput>;

// The symbol calculator of a world: /api/symbols?world=45
export const symbolsQuery = z.strictObject({ world: worldId });

// One symbol of a character, as typed: its level (0: not unlocked), symbols held toward the next
// level, the days a week its daily is done, and whether its weekly quest is done (0 or 1, Arcane only:
// once a week since GMS v.272). Whether the level
// and symbols held fit that symbol is checked by the server.
export const symbolInput = z.strictObject({
  level: z.number().int().min(0).max(20),
  held: z.number().int().min(0).max(100_000),
  days: z.number().int().min(0).max(7),
  weekly: z.number().int().min(0).max(1),
});
export type SymbolInput = z.infer<typeof symbolInput>;

// The gear tab of a world: /api/gear?world=45
export const gearQuery = z.strictObject({ world: worldId });

// What goes in one slot of the equipment window: a listed item (by its key), an unlisted one by
// name, or nothing. Whether the item fits the slot and the character is checked by the server.
export const gearInput = z
  .strictObject({
    item: z.string().regex(/^\d{7}(-\d)?$/, { message: "Unknown item" }).optional(),
    other: z.string().trim().min(1, { message: "Type the item's name" }).max(60).optional(),
    clear: z.literal(true).optional(),
  })
  .refine((v) => [v.item, v.other, v.clear].filter((x) => x !== undefined).length === 1, { message: "Choose an item, type one, or empty the slot" });
export type GearInput = z.infer<typeof gearInput>;

// v2.0.0: an item's stars, flames, potential and hammers (Save on the gear tab). Whether each value
// fits the item (its star limit, the flames and potential lines it can roll, its hammers) is checked
// by the server. A typed "Other item" also says what it is.
export const POTENTIAL_RANKS = ["rare", "epic", "unique", "legendary"] as const;
// The ranks the Quanah Gear tab's potential picker offers (v6.2.2, the owner: Epic and Rare aren't worth typing).
export const QUANAH_PICK_RANKS = ["unique", "legendary"] as const;
export const gearDetailsInput = z.strictObject({
  stars: z.number().int().min(0).max(30),
  // flame stat → tier, at most 4 different stats
  flames: z.record(z.string().max(20), z.number().int().min(1).max(7)).refine((f) => Object.keys(f).length <= 4, { message: "At most 4 flames" }),
  potential: z.strictObject({ rank: z.enum(POTENTIAL_RANKS), lines: z.array(z.string().max(80).nullable()).length(3) }).nullable(),
  hammers: z.number().int().min(0).max(3),
  // Star Force (v2.2.0): what a boom costs (replacing or restoring it, in meso; none: 0), and the fixed
  // modes for an item too rare to risk ("1144", "4444"; none: the cheapest per star)
  boomCost: z.number().int().min(0).max(1e15).optional(),
  safety: z.enum(["1144", "4444"]).optional(),
  // only for a typed "Other item"
  other: z
    .strictObject({
      kind: z.string().max(20),
      level: z.number().int().min(0).max(300),
      boss: z.boolean(),
      att: z.number().int().min(0).max(2000), // a weapon's base attack and magic attack (for its flames)
      matt: z.number().int().min(0).max(2000),
    })
    .optional(),
});
export type GearDetailsInput = z.infer<typeof gearDetailsInput>;

// What can be set on an item: a listed item by its key, or a typed one by what it is.
export const gearOptionsQuery = z.union([
  z.strictObject({ item: z.string().regex(/^\d{7}(-\d)?$/, { message: "Unknown item" }) }),
  z.strictObject({
    kind: z.string().max(20),
    level: z.coerce.number().int().min(0).max(300),
    boss: z.enum(["0", "1"]).transform((b) => b === "1"),
    att: z.coerce.number().int().min(0).max(2000),
    matt: z.coerce.number().int().min(0).max(2000),
  }),
]);

// One flame line's score in hundredths of a point (its value × what a point of it is worth), each line
// rounded on its own: the server and the page add scores up the same way.
export const flameLinePoints = (worth: number, value: number | null): number => Math.round(worth * (value ?? 0) * 100);

// An item's ignore defense lines combined as in game (v2.3.0): each line leaves 1 − its share of the enemy's
// defense, multiplied in the lines' order (`left`); the combined share is worth `worth` main stat a percent.
// In hundredths of a point, so the server and the page add a score up the same way.
export const iedLinePoints = (worth: number, left: number): number => Math.round(worth * (1 - left) * 100 * 100);

// The Star Force page: the events on (any of them, comma separated), the budget its stop stars are for,
// and for one item the star to plan to.
export const SF_EVENTS = ["thirtyOff", "fewerBooms", "fiveTenFifteen", "plusOne"] as const;
const sfEvents = z
  .string()
  .max(100)
  .default("")
  .transform((s) => (s ? s.split(",") : []))
  .pipe(z.array(z.enum(SF_EVENTS)));
export const starForceQuery = z.strictObject({ events: sfEvents, budget: z.coerce.number().min(0).max(1e15) });
export const starForceItemQuery = z.strictObject({ events: sfEvents, target: z.coerce.number().int().min(1).max(30) });

// The Flames page: the budget (meso per 1% final damage) its stop scores are for.
export const flamesQuery = z.strictObject({ budget: z.coerce.number().min(0).max(1e15) });
export type FlamesQuery = z.infer<typeof flamesQuery>;

// The Potential page (v2.3.0): the events on (Double Miracle Time, a cube sale), the budget its stop
// scores are for, and for one item's graph a score to see the cost of reaching.
export const CUBE_EVENTS = ["miracle", "sale"] as const;
const cubeEvents = z
  .string()
  .max(100)
  .default("")
  .transform((s) => (s ? s.split(",") : []))
  .pipe(z.array(z.enum(CUBE_EVENTS)));
export const potentialQuery = z.strictObject({ events: cubeEvents, budget: z.coerce.number().min(0).max(1e15) });
export const potentialItemQuery = z.strictObject({ events: cubeEvents, target: z.coerce.number().min(0).max(1e6).optional() });

// The Upgrades page (v2.4.0): the Star Force page's events and the Potential page's, each as on its page.
export const upgradesQuery = z.strictObject({ sf: sfEvents, cubes: cubeEvents });

// What each stat is worth to a character, in main stat (typed in on the gear tab), one set shared by
// every page. The first five from v2.1.0 (all stat % was 10 until v2.3.0: below a main stat % line,
// which it includes); the potential lines' from v2.3.0, from the owner's MapleScouter sheet. 1% of each
// stat (STR, DEX, INT, LUK, and HP for a Demon Avenger) is its own value, empty until typed: then the
// job's default (STAT_PCT_DEFAULTS). Ignore defense is worth more against tougher bosses: one value for
// 300% defense, one for 380%, and which applies. Skill cooldown isn't worth the same each second (it
// depends on the class's skills): the final damage at 2 to 6 s in all (v2.4.1), each empty until typed;
// and the seconds a hat must keep (0: none). 1 main stat that % doesn't multiply (v3.1.0: HEXA Stat's
// main stat lines; MapleScouter's "Not Affected by % STR", the owner's sheet: 0.29).
export const COOLDOWN_SECONDS = [2, 3, 4, 5, 6] as const;
const statValue = z.number().min(0).max(10000);
// From v4.1.0 each value is worked out from the character's Stats page, when it has one; what's typed
// overrides it (null: not typed, so the worked-out value, else the default). Which bosses' defense counts
// and the seconds a hat must keep are settings, always saved.
export const statValuesInput = z.strictObject({
  att: statValue.nullable(),
  allStat: statValue.nullable(),
  secRatio: statValue.nullable(),
  bossDmg: statValue.nullable(),
  fdPer100: statValue.nullable(),
  strPct: statValue.nullable(),
  dexPct: statValue.nullable(),
  intPct: statValue.nullable(),
  lukPct: statValue.nullable(),
  hpPct: statValue.nullable(),
  attPct: statValue.nullable(),
  mainFlat: statValue.nullable(),
  critDmg: statValue.nullable(),
  ied300: statValue.nullable(),
  ied380: statValue.nullable(),
  bossDef: z.union([z.literal(300), z.literal(380)]),
  cd2: statValue.nullable(),
  cd3: statValue.nullable(),
  cd4: statValue.nullable(),
  cd5: statValue.nullable(),
  cd6: statValue.nullable(),
  cdMin: z.union([z.literal(0), z.literal(2), z.literal(3), z.literal(4), z.literal(5), z.literal(6)]),
});
// What's typed (and saved).
export type StatValuesTyped = z.infer<typeof statValuesInput>;
// The values the pages count: typed, else worked out, else the default. 1% of a stat and the cooldown
// seconds can still be empty (the job's default; the nearest one below).
export const STAT_VALUE_NUMBERS = ["att", "allStat", "secRatio", "bossDmg", "fdPer100", "attPct", "mainFlat", "critDmg", "ied300", "ied380"] as const;
export type StatValuesInput = Omit<StatValuesTyped, (typeof STAT_VALUE_NUMBERS)[number]> & Record<(typeof STAT_VALUE_NUMBERS)[number], number>;
// 1% of a stat until typed: a main stat 12.97, a secondary stat 1.68 (the owner's sheet); Xenon's three
// main stats a third of a main stat each.
export const STAT_PCT_DEFAULTS = { main: 12.97, secondary: 1.68 } as const;
// Each value's default, when nothing's typed or worked out (a character without a Stats page).
export const STAT_VALUE_DEFAULTS: Readonly<StatValuesInput> = { att: 4, allStat: 14.65, secRatio: 0.125, bossDmg: 12, fdPer100: 0.785, strPct: null, dexPct: null, intPct: null, lukPct: null, hpPct: null, attPct: 53.82, mainFlat: 0.29, critDmg: 42.38, ied300: 15.6, ied380: 20.52, bossDef: 380, cd2: null, cd3: null, cd4: null, cd5: null, cd6: null, cdMin: 0 };
// Nothing typed: every value worked out ("Use worked out"), the settings as they start.
export const STAT_VALUES_UNTYPED: Readonly<StatValuesTyped> = { att: null, allStat: null, secRatio: null, bossDmg: null, fdPer100: null, strPct: null, dexPct: null, intPct: null, lukPct: null, hpPct: null, attPct: null, mainFlat: null, critDmg: null, ied300: null, ied380: null, bossDef: 380, cd2: null, cd3: null, cd4: null, cd5: null, cd6: null, cdMin: 0 };

// What counts: typed, else worked out, else the default (1% of a stat and the cooldowns can stay empty:
// the job's default, the nearest second below). (v4.1.0)
export type StatValuesWorked = Omit<StatValuesTyped, "bossDef" | "cdMin">;
export function countedValues(typed: StatValuesTyped, worked: StatValuesWorked | null): StatValuesInput {
  const out: Record<string, unknown> = { ...typed };
  for (const k of Object.keys(worked ?? {}) as (keyof StatValuesWorked)[]) out[k] = typed[k] ?? worked![k];
  for (const k of STAT_VALUE_NUMBERS) out[k] ??= STAT_VALUE_DEFAULTS[k];
  return out as StatValuesInput;
}

// A new order for a world's character tabs: every one of its characters, once, first to last.
export const reorderInput = z.strictObject({
  world: worldId,
  ids: z.array(z.number().int().positive()).max(500),
});
export type ReorderInput = z.infer<typeof reorderInput>;

// ── v3.0.0: HEXA (6th job) ─────────────────────────────────────────────────────────────────────

// The HEXA page of a world: /api/hexa?world=45
export const hexaQuery = z.strictObject({ world: worldId });

// A job's HEXA nodes in GMS (Oct 2026): Origin and Ascent (skill nodes), four Mastery, four Boost
// (Enhancement), and three Common: Sol Janus, Sol Hecate and the job's 5th job common boost.
export const HEXA_NODES = ["origin", "ascent", "mastery1", "mastery2", "mastery3", "mastery4", "boost1", "boost2", "boost3", "boost4", "janus", "hecate", "common3"] as const;
export type HexaNode = (typeof HEXA_NODES)[number];
// The Epic Dungeon a character does each week for Sol Erda Fragments (none: no dungeon).
export const EPIC_DUNGEONS = ["none", "highMountain", "anglerCompany", "nightmareParadise"] as const;

// The input's limits (the game's): a node's level, a HEXA Stat line's level, a HEXA Stat node's rank.
export const HEXA_LEVEL_MAX = 30;
export const HEXA_LINE_MAX = 10;
export const HEXA_RANK_MAX = 20;
const hexaLevel = z.number().int().min(0).max(HEXA_LEVEL_MAX);
const hexaLevels = z.strictObject(Object.fromEntries(HEXA_NODES.map((n) => [n, hexaLevel])) as Record<HexaNode, typeof hexaLevel>);
// The stats a HEXA Stat line can be (main stat: flat, % doesn't multiply it).
export const HEXA_STATS = ["mainStat", "att", "bossDmg", "ied", "dmg", "critDmg"] as const;
export type HexaStat = (typeof HEXA_STATS)[number];
// One HEXA Stat line as typed: its stat (null: not picked yet) and its level (0–10).
const hexaStatLine = z.strictObject({ stat: z.enum(HEXA_STATS).nullable(), level: z.number().int().min(0).max(HEXA_LINE_MAX) });
// One HEXA Stat node as typed: its main line and its two additional lines (20 levels in all at most,
// three different stats), and whether it's unlocked (a node with any level is).
const hexaStat = z
  .strictObject({ lines: z.tuple([hexaStatLine, hexaStatLine, hexaStatLine]), unlocked: z.boolean() })
  .refine((s) => s.lines[0].level + s.lines[1].level + s.lines[2].level <= HEXA_RANK_MAX, { message: "A HEXA Stat node's three lines are 20 levels at most" })
  .refine((s) => new Set(s.lines.map((l) => l.stat).filter((x) => x !== null)).size === s.lines.filter((l) => l.stat !== null).length, { message: "A HEXA Stat node's three lines are three different stats" });
// A character's HEXA page, as typed (v3.0.0): each node's level now and the level wanted (Origin is at
// least 1: the 6th job gives it), the three HEXA Stat nodes (a stat is the main line of one node at
// most), whether Sol Janus counts in the totals, and the fragment calculator: fragments owned, fragments
// a day from farming, Erda's Request, the Epic Dungeon.
export const hexaInput = z
  .strictObject({
    current: hexaLevels,
    desired: hexaLevels,
    stats: z.tuple([hexaStat, hexaStat, hexaStat]),
    janus: z.boolean(),
    owned: z.number().int().min(0).max(10_000_000),
    perDay: z.number().min(0).max(100_000),
    erdaRequest: z.boolean(),
    dungeon: z.enum(EPIC_DUNGEONS),
  })
  .refine((h) => h.current.origin >= 1, { message: "Origin is at least level 1 (the 6th job gives it)" })
  .refine((h) => { const mains = h.stats.map((s) => s.lines[0].stat).filter((x) => x !== null); return new Set(mains).size === mains.length; }, { message: "A stat is the main line of one HEXA Stat node at most" });
export type HexaInput = z.infer<typeof hexaInput>;
// A new character's: Origin 1, everything else 0, every node wanted at 30, no HEXA Stat.
export const HEXA_DEFAULTS: HexaInput = {
  current: Object.fromEntries(HEXA_NODES.map((n) => [n, n === "origin" ? 1 : 0])) as Record<HexaNode, number>,
  desired: Object.fromEntries(HEXA_NODES.map((n) => [n, HEXA_LEVEL_MAX])) as Record<HexaNode, number>,
  stats: [0, 1, 2].map(() => ({ lines: [0, 1, 2].map(() => ({ stat: null, level: 0 })), unlocked: false })) as HexaInput["stats"],
  janus: false,
  owned: 0,
  perDay: 0,
  erdaRequest: false,
  dungeon: "none",
};

// ── v3.2.0: Familiars ──────────────────────────────────────────────────────────────────────────
// A familiar's ranks, lowest first, and the stats its lines and badges can add up to, in the order the
// totals list them (the owner, 2026-11-01: Boss, ATT, IED, Crit DMG, then the rest). "…Pct": a %; the
// rest flat. Which lines each rank has: the server's game figures (gameFigures/familiars.ts).
export const FAMILIAR_RANKS = ["common", "rare", "epic", "unique", "legendary"] as const;
export type FamiliarRank = (typeof FAMILIAR_RANKS)[number];
export const FAMILIAR_STATS = ["bossDmg", "attPct", "ied", "critDmg", "dmg", "critRate", "mattPct", "strPct", "dexPct", "intPct", "lukPct", "allStatPct", "att", "matt", "str", "dex", "int", "luk", "allStat"] as const;
export type FamiliarStat = (typeof FAMILIAR_STATS)[number];
// The badges equipped at once, at most (3 familiars are summoned at most: the input's three).
export const BADGE_SLOTS = 8;
// One line as typed: a stat and its value, "other" for a line that isn't a damage stat (HP, drops…), or
// null: not entered yet.
const familiarLine = z.strictObject({ stat: z.enum([...FAMILIAR_STATS, "other"]), value: z.number().int().min(0).max(100) }).nullable();
const familiar = z.strictObject({ rank: z.enum(FAMILIAR_RANKS), lines: z.tuple([familiarLine, familiarLine]) });
// A character's Familiars page, as typed (v3.2.0): each summoned familiar's rank and two lines (whether a
// line is one its rank can have: the server checks), and the badges equipped, by id.
export const familiarInput = z
  .strictObject({
    familiars: z.tuple([familiar, familiar, familiar]),
    badges: z.array(z.string().min(1).max(40)).max(BADGE_SLOTS),
  })
  .refine((f) => new Set(f.badges).size === f.badges.length, { message: "Each badge is equipped once at most" });
export type FamiliarInput = z.infer<typeof familiarInput>;
// A line a familiar can have, and the lines a familiar of a rank can have (from the server's figures): its
// 1st from its own rank's; its 2nd usually from the rank below's (none below Common), rarely from its own.
export interface FamiliarLine {
  stat: FamiliarStat;
  value: number;
}
export interface FamiliarChoices {
  first: readonly FamiliarLine[];
  usual: readonly FamiliarLine[] | null;
  rare: readonly FamiliarLine[];
}
export function familiarChoices(rank: FamiliarRank, lines: Readonly<Record<FamiliarRank, readonly FamiliarLine[]>>): FamiliarChoices {
  const below = FAMILIAR_RANKS[FAMILIAR_RANKS.indexOf(rank) - 1];
  return { first: lines[rank], usual: below ? lines[below] : null, rare: lines[rank] };
}
// Whether a line as typed is one a familiar's line (0: the 1st, 1: the 2nd) can be: not entered, or
// "other" (a line that isn't a damage stat, worth 0), always.
export function familiarLineFits(typed: FamiliarInput["familiars"][number]["lines"][number], slot: 0 | 1, choices: FamiliarChoices): boolean {
  if (typed === null) return true;
  if (typed.stat === "other") return typed.value === 0;
  const pools = slot === 0 ? [choices.first] : [choices.usual, choices.rare];
  return pools.some((pool) => pool?.some((l) => l.stat === typed.stat && l.value === typed.value));
}
// A new character's: three Common familiars with no lines entered, no badges.
export const FAMILIAR_DEFAULTS: FamiliarInput = {
  familiars: [0, 1, 2].map(() => ({ rank: "common", lines: [null, null] })) as FamiliarInput["familiars"],
  badges: [],
};

// ── v4.0.0: Stats ──────────────────────────────────────────────────────────────────────────────
// The buffs, GMS's (chablades/mapledoro's GMS list and names; decided 2026-11-03: GMS's only, not
// MapleScouter's KMS ones): those ticked on their own; two groups where only one counts at a time (the game's
// potions that don't stack: A, and B, foods and potions, some only for ATT or only for Magic ATT jobs); the
// daily event buffs, under the event stats' switch. Each list in MapleScouter's order (v4.1.0, its page
// script for GMS), the ones it doesn't have after.
export const STAT_BUFFS = ["sayramElixir", "collectorElixir", "honorableElixir", "heroEcho", "legionMight", "masarayuGift", "extremePotion", "mvpSuperpower", "brightMoonlight", "vipBuff", "candiedApple", "caretakerSupport", "sparklingRedStar", "genepass", "enlightenedOne"] as const;
export type StatBuff = (typeof STAT_BUFFS)[number];
export const STAT_BUFFS_A = ["greatHeroBoost", "legendaryHero", "advWeaponTempering", "sparklingBlueStar"] as const;
// (Arctic Friends and Baby Dragon Food: MapleScouter's GMS tiles, v4.1.0; what they give isn't known yet, so
// they count nothing)
export const STAT_BUFFS_B = ["fishBuff", "arcticFriends", "babyDragonFood", "onyxApple", "tengusJudgement", "attackPotionV", "magicPotionV", "energizerDrink", "energizerDrinkMagic", "witchStew", "ssiwsCheese"] as const;
// (the group B ones only for jobs that use Magic ATT, and only for those that don't)
export const STAT_BUFFS_MAGIC: readonly string[] = ["magicPotionV", "energizerDrinkMagic", "ssiwsCheese"];
export const STAT_BUFFS_PHYSICAL: readonly string[] = ["attackPotionV", "energizerDrink"];
export const STAT_EVENT_BUFFS = ["believeInYourself", "gourmandPower", "peerlessMarble"] as const;
export type StatEventBuff = (typeof STAT_EVENT_BUFFS)[number];
// The link skills the formula counts (MapleScouter's ten: its page takes no Mihile, Kaiser or Hayato link),
// by MapleScouter's names, each to its highest level (the game's), in MapleScouter's order (v4.1.0).
export const STAT_LINKS = { kadena: 3, illium: 3, ark: 3, kain: 3, magician: 9, thief: 9, angel: 3, kanna: 3, mukhyun: 3, hoyoung: 3 } as const;
export type StatLink = keyof typeof STAT_LINKS;
export const COMBAT_ORDERS = ["none", "decent", "real"] as const;
export const INNER_ABILITY = ["none", "passive", "target"] as const;

const amount = (max: number) => z.number().min(0).max(max);
const whole = (max: number) => z.number().int().min(0).max(max);
// A stat as the game's Stats window shows it: base, %, and not affected by %.
const statTriple = z.strictObject({ base: amount(10_000_000), per: amount(100_000), abs: amount(10_000_000) });
const flags = <K extends string>(keys: readonly K[]) => z.strictObject(Object.fromEntries(keys.map((k) => [k, z.boolean()])) as Record<K, z.ZodBoolean>);
// A character's Stats page, as typed (v4.0.0): its Stats window (main, secondary and a third stat, ATT or
// Magic ATT, each as base / % / not affected; the rest as shown), the familiars' stat % lines (the window
// leaves them out), the settings, the buffs, the event stats (switched on or off as one), the links, the
// Legion's Wild Hunter card, the Artifact, the Inner Ability line and the Oz Rings. Level, job, world and
// HEXA levels aren't typed: they come from elsewhere (but in test mode). The event Arcane and Sacred Power
// (v4.1.0) count only for the boss clears.
export const statsInput = z.strictObject({
  stats: z.strictObject({
    main: statTriple,
    sub: statTriple,
    third: statTriple,
    atk: statTriple,
    dmg: amount(100_000),
    boss: amount(100_000),
    ied: amount(100),
    critRate: amount(1_000),
    critDmg: amount(10_000),
    cdSec: amount(100),
    cdPct: amount(100),
    cdSkip: amount(27.5), // Cooldown Not Applied (the game's name; MapleScouter's most: 27.5)
    buffDuration: amount(10_000),
    statusDmg: amount(10_000),
    elemResist: amount(100),
    summon: amount(10_000),
    arcane: whole(100_000),
    sacred: whole(100_000),
  }),
  famPct: z.strictObject({ main: amount(1_000), sub: amount(1_000), third: amount(1_000) }),
  liberation: z.boolean(),
  combatOrders: z.enum(COMBAT_ORDERS),
  ruinShield: z.boolean(),
  oneHanded: z.boolean(),
  buffs: flags(STAT_BUFFS),
  buffA: z.enum(STAT_BUFFS_A).nullable(),
  buffB: z.enum(STAT_BUFFS_B).nullable(),
  statPotion: z.boolean(), // the Advanced Stat Potion X (MapleScouter's box: its other tiers weren't measured)
  // the guild skills' levels (Boss Slayers, For the Guild!, Hard Hitter, Undeterred) and Champion's Renown's
  guild: z.strictObject({ bossSlayers: whole(15), forTheGuild: whole(15), hardHitter: whole(15), undeterred: whole(15) }),
  renown: z.strictObject({ allStat: whole(5), atk: whole(5), boss: whole(5), ied: whole(5), critDmg: whole(5) }),
  eventOn: z.boolean(),
  events: flags(STAT_EVENT_BUFFS),
  eventStats: z.strictObject({ att: amount(100_000), dmg: amount(10_000), boss: amount(10_000), ied: amount(100), critDmg: amount(10_000), allStat: amount(100_000), arcane: whole(100_000), sacred: whole(100_000) }),
  links: z
    .strictObject(Object.fromEntries(Object.keys(STAT_LINKS).map((k) => [k, whole(9)])) as Record<StatLink, ReturnType<typeof whole>>)
    .refine((l) => (Object.keys(STAT_LINKS) as StatLink[]).every((k) => l[k] <= STAT_LINKS[k]), { message: "A link skill is past its highest level" }),
  wildHunter: whole(1_000),
  artifact: z.strictObject({ extraTarget: z.boolean(), finalAttack: amount(1_000) }),
  innerAbility: z.enum(INNER_ABILITY),
  rings: z.strictObject({ restraint: whole(6), continuous: whole(6), weapon: whole(6) }),
});
export type StatsInput = z.infer<typeof statsInput>;
const noTriple = () => ({ base: 0, per: 0, abs: 0 });
// A new character's: nothing typed, Decent Combat Orders (every job's buff guides use it), the event stats on.
export const STATS_DEFAULTS: StatsInput = {
  stats: { main: noTriple(), sub: noTriple(), third: noTriple(), atk: noTriple(), dmg: 0, boss: 0, ied: 0, critRate: 0, critDmg: 0, cdSec: 0, cdPct: 0, cdSkip: 0, buffDuration: 0, statusDmg: 0, elemResist: 0, summon: 0, arcane: 0, sacred: 0 },
  famPct: { main: 0, sub: 0, third: 0 },
  liberation: false,
  combatOrders: "decent",
  ruinShield: false,
  oneHanded: false,
  buffs: Object.fromEntries(STAT_BUFFS.map((k) => [k, false])) as Record<StatBuff, boolean>,
  buffA: null,
  buffB: null,
  statPotion: false,
  guild: { bossSlayers: 0, forTheGuild: 0, hardHitter: 0, undeterred: 0 },
  renown: { allStat: 0, atk: 0, boss: 0, ied: 0, critDmg: 0 },
  eventOn: true,
  events: Object.fromEntries(STAT_EVENT_BUFFS.map((k) => [k, false])) as Record<StatEventBuff, boolean>,
  eventStats: { att: 0, dmg: 0, boss: 0, ied: 0, critDmg: 0, allStat: 0, arcane: 0, sacred: 0 },
  links: Object.fromEntries(Object.keys(STAT_LINKS).map((k) => [k, 0])) as Record<StatLink, number>,
  wildHunter: 0,
  artifact: { extraTarget: false, finalAttack: 0 },
  innerAbility: "none",
  rings: { restraint: 0, continuous: 0, weapon: 0 },
};

// ── v4.1.0: test mode ──────────────────────────────────────────────────────────────────────────
// The Stats page worked out for a sheet that isn't saved: the sheet as changed, and the level and HEXA
// levels typed (they normally come from the refresh and the HEXA page). Nothing is saved.
export const LEVEL_MAX = 300;
export const statsTryInput = z.strictObject({
  input: statsInput,
  level: z.number().int().min(1).max(LEVEL_MAX),
  hexa: z.strictObject(Object.fromEntries(HEXA_NODES.map((n) => [n, z.number().int().min(0).max(HEXA_LEVEL_MAX)])) as Record<HexaNode, z.ZodNumber>),
});
export type StatsTryInput = z.infer<typeof statsTryInput>;

// ── v5.0.0: the Pitched page ───────────────────────────────────────────────────────────────────
// Which items, bosses and difficulties go together is the server's to check (gameFigures/pitched.ts).

// The grid of a world: /api/pitched?world=45
export const pitchedQuery = z.strictObject({ world: worldId });

// A UTC day, "2026-12-05" (whether it's a real calendar day is checked where it's used).
const isoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { message: "A day is written YYYY-MM-DD" });
// A boss week, named by its first day (a Thursday): "2026-12-03".
const bossWeekName = isoDay;
const pitchedBoss = z.string().regex(/^[a-z_]{1,40}$/, { message: "Unknown boss" });
const pitchedItemId = z.string().regex(/^[a-z_]{1,40}$/, { message: "Unknown item" });

// How a character got a pitched item (none: not said): a boss drop, crafted with Pitched Whisper
// Crystals, from Mystic Frontier's Chaos Pitched Accessory Box, or from a Challenger World box.
export const PITCHED_HOWS = ["drop", "crafted", "mysticFrontier", "challengerBox"] as const;
export type PitchedHow = (typeof PITCHED_HOWS)[number];

// Ticking an item in the grid ({}: today, no details) or saving its details: the day it was got,
// how, and for a drop which boss and difficulty (both, and only for a drop).
export const pitchedItemInput = z
  .strictObject({
    day: isoDay.optional(),
    how: z.enum(PITCHED_HOWS).nullable().optional(),
    boss: pitchedBoss.optional(),
    difficulty: z.enum(DIFFICULTIES).optional(),
  })
  .refine((i) => (i.boss === undefined) === (i.difficulty === undefined), { message: "A boss needs its difficulty, and a difficulty its boss" })
  .refine((i) => i.boss === undefined || i.how === "drop", { message: "Only a boss drop has a boss" });
export type PitchedItemInput = z.infer<typeof pitchedItemInput>;

// A character's Pitched Whisper Crystals, as typed: up to what the database column holds.
export const PITCHED_CRYSTALS_MAX = 2_147_483_647;
export const pitchedCrystalsInput = z.strictObject({ count: z.number().int().min(0).max(PITCHED_CRYSTALS_MAX) });

// Logging a drop on a week's clear of a boss, and whether to tick the item in the grid too.
export const pitchedDropInput = z.strictObject({ week: bossWeekName, boss: pitchedBoss, item: pitchedItemId, tick: z.boolean() });
export type PitchedDropInput = z.infer<typeof pitchedDropInput>;

// Adding a clear in the log (one not ticked on the Bosses page): its week, boss and difficulty, and
// the day if it's known.
export const pitchedClearInput = z.strictObject({ week: bossWeekName, boss: pitchedBoss, difficulty: z.enum(DIFFICULTIES), day: isoDay.nullable() });
export type PitchedClearInput = z.infer<typeof pitchedClearInput>;

// The item levels Star Force costs are typed for (the Quanah items that take stars: Dawn 140, Libae, Pitched
// and Dawn 160, Pitched and Arcane 200, Eternal 250) and the Mapae's own (Mapae Fragments), and the stars (0→1 … 21→22).
export const QUANAH_SF_LEVELS = ["140", "160", "200", "250"] as const;
export const QUANAH_SF_COLUMNS = [...QUANAH_SF_LEVELS, "mapae"] as const;
export type QuanahSfColumn = (typeof QUANAH_SF_COLUMNS)[number];
export const QUANAH_SF_STARS = 22;
// The ways to tap at a star (v6.2.0: each with its own typed cost), in the game's order: one below 15★, Modes 1 to 3
// and Safeguard on 15–17★, Modes 1 to 4 from 18★. An item's picks (QuanahItemInput.modes) are places in this list.
export const QUANAH_MODE_FROM = 15;
export const quanahModes = (star: number): readonly string[] => (star < QUANAH_MODE_FROM ? ["Normal"] : star < 18 ? ["Mode 1", "Mode 2", "Mode 3", "Safeguard"] : ["Mode 1", "Mode 2", "Mode 3", "Mode 4"]);
export const QUANAH_SAFEST = 3; // the last way at every star from 15★: it never booms

// v6.0.0: Event World Quanah (event mode). One character per owner, typed by hand (never in Nexon's
// rankings), and its gear: each item the Quanah Gear tab lists, saved as typed.
export const QUANAH_LEVEL_MIN = 260; // a character leaps into Quanah at Lv. 260 with its 6th job
export const quanahCharacterInput = z.strictObject({
  name: characterName,
  job: z.enum(CLASSES, { message: "Pick a class from the list" }),
  level: z.number().int().min(QUANAH_LEVEL_MIN, { message: `Quanah starts at Lv. ${QUANAH_LEVEL_MIN}` }).max(MAX_LEVEL),
  arcane: z.boolean(), // Post Quanah: Eternal hat, top, bottom, shoulder and Arcane gloves, cape, shoes
  dawn: z.boolean(), // In Quanah: the Dawn set too
});
export type QuanahCharacterInput = z.infer<typeof quanahCharacterInput>;
// One item as typed. What fits the item (its stars, flames, lines, a ring's level) is checked by the server against
// the item.
export const quanahItemInput = z.strictObject({
  have: z.boolean(),
  stars: z.number().int().min(0).max(30),
  flames: gearDetailsInput.shape.flames,
  potential: gearDetailsInput.shape.potential,
  // (until v6.2.0, a Libae skill piece's 3 hologram lines and its max-level jewels: 18 / 18 and the jewels are one box
  // each on Progress now, starting from what was typed here)
  skills: z.array(z.string().max(60).nullable()).length(3).optional(),
  jewels: z.number().int().min(0).max(3).optional(),
  // v6.2.0: how it's starred (a place in quanahModes for each star from 15★ to 21★; none: its kind's usual way), its
  // spare copies on hand, and on a secondary the most Boss Damage % lines its double prime can have (0: ATT % only)
  modes: z.array(z.number().int().min(0).max(QUANAH_SAFEST)).length(QUANAH_SF_STARS - QUANAH_MODE_FROM).optional(),
  copies: z.number().int().min(0).max(10_000).optional(),
  bossMax: z.number().int().min(0).max(3).optional(),
  ring: z.union([z.literal(0), z.literal(4), z.literal(5)]).optional(), // a ring's level (0: not yet)
  level: z.number().int().min(1).max(MAX_LEVEL).optional(), // the Inspector's Mapae's item level, typed until v6.2.2 (kept so what was saved reads; the server refuses it now)
  att: z.number().int().min(0).max(2000).optional(), // the Libae weapon's own attack (its attack flames are a share of it)
});
export type QuanahItemInput = z.infer<typeof quanahItemInput>;
// What can be set on a Quanah item: its options with the Libae weapon's attack being typed (before it's saved).
export const quanahOptionsQuery = z.strictObject({
  att: z.coerce.number().int().min(0).max(2000).optional(),
});

// How an item is starred, being picked (before it's saved): its star, and a way to tap at each from 15★ ("3,3,3,0,0,0,0").
export const quanahStarQuery = z.strictObject({
  stars: z.coerce.number().int().min(0).max(30),
  modes: z
    .string()
    .regex(/^[0-3](,[0-3]){6}$/)
    .transform((t) => t.split(",").map(Number)),
});

// v6.3.0: the classes whose 6th job is Erda Link in the app (Erel Light's tree only: Sia Astelle's with v6.5.0).
export const ERDA_LINK_JOBS: readonly string[] = ["Erel Light"];
export const hasErdaLink = (job: string): boolean => ERDA_LINK_JOBS.includes(job);
// v6.3.0: an Erel Light's Erda Link on the Quanah HEXA tab, as saved: each stone's level now and wanted (by its node in the
// tree; what isn't there: its minimum, and wanted everything to start), and the fragments owned. What fits the tree (a
// stone's range, what it needs first) is checked by the server.
const erdaLevels = z.record(z.string().regex(/^\d{1,4}$/), z.number().int().min(0).max(30));
export const erdaLinkInput = z.strictObject({
  now: erdaLevels,
  want: erdaLevels,
  owned: z.number().int().min(0).max(10_000_000),
});
export type ErdaLinkInput = z.infer<typeof erdaLinkInput>;
// A stone's level changed, now or wanted (`confirm`: lower the stones that need it too, once asked).
export const erdaLevelChange = z.strictObject({
  node: z.number().int().min(0).max(9999),
  field: z.enum(["now", "want"]),
  level: z.number().int().min(0).max(30),
  confirm: z.boolean().optional(),
});
export type ErdaLevelChange = z.infer<typeof erdaLevelChange>;
// "Want everything" (SHINE Stones to 16) or "Want as now"; the fragments owned.
export const erdaWantAll = z.strictObject({ want: z.enum(["everything", "now"]) });
export const erdaOwned = z.strictObject({ owned: z.number().int().min(0).max(10_000_000) });

// v6.1.0: Quanah's Settings (one set per owner, kept when the character is deleted) and what's typed on its
// Progress page. Every figure the owner's to set; a rate or cost not known yet is null (its hours show "—").
// Proving Fields 1-1 / 1-2, levelling and fragment-focused Battlesim, Advanced Fields 3-2 (solo) and 3-3 (a party;
// apart since v6.2.0: Progress counts the one picked there).
export const QUANAH_ACTIVITIES = ["proving", "levelSim", "fragSim", "a32", "a33"] as const;
export type QuanahActivity = (typeof QUANAH_ACTIVITIES)[number];
export const QUANAH_FIELDS = ["a32", "a33"] as const;
export type QuanahField = (typeof QUANAH_FIELDS)[number];
export const QUANAH_RESOURCES = ["exp", "crystals", "gold", "silver", "grindstones", "mapae", "hexa"] as const; // an hour's EXP, Quanah Crystals, Gold and Silver tickets, Grindstones, Mapae Fragments, HEXA (Sol Erda) Fragments
export type QuanahResource = (typeof QUANAH_RESOURCES)[number];
// The bosses the planner uses: Normal Malefic Star (a random Pitched box of 7; Eternal boxes; Mapae Fragments), each
// box item's own boss (Silver), Chaos Guardian Angel Slime (the Dawn ring, v6.2.0), Extreme Kalos (an Eternal box,
// picked), Extreme Lotus (Total Control), Extreme Black Mage (the Genesis Badge), Chosen Seren (Mitra's Rage).
export const QUANAH_BOSSES = ["normalStar", "hardLotus", "hardDamien", "chaosSlime", "hardLucid", "hardWill", "chaosGloom", "hardVerus", "hardDarknell", "extremeKalos", "extremeLotus", "extremeBlackMage", "chosenSeren"] as const;
export type QuanahBoss = (typeof QUANAH_BOSSES)[number];
const qAmount = z.number().min(0).max(1e15).nullable();
const rateRow = z.strictObject({ exp: qAmount, crystals: qAmount, gold: qAmount, silver: qAmount, grindstones: qAmount, mapae: qAmount, hexa: qAmount });
const perRun = z.number().min(0).max(1e6).nullable();
const runsFor = z.number().min(1).max(1e6).nullable();
const bossRow = z.strictObject({
  tickets: z.number().int().min(0).max(10),
  runsPerDrop: z.number().min(1).max(1e6),
  seconds: z.number().int().min(1).max(36_000).nullable(),
  crystals: perRun, // Quanah Crystals a run (v6.2.0; null: not known, counted as none)
  mapae: perRun, // Mapae Fragments a run
  dawnRuns: runsFor, // runs per Dawn piece, for a boss that drops one
  eternalRuns: runsFor, // runs per normal Eternal box (Normal Malefic Star; null: they come along)
});
const sfRow = z
  .array(z.array(z.number().min(0).max(1e9).nullable()).min(1).max(4))
  .length(QUANAH_SF_STARS)
  .refine((rows) => rows.every((r, star) => r.length === quanahModes(star).length), { message: "One cost for each way to tap" });
const seconds = z.number().min(0).max(600);
const flamesGoal = z.number().int().min(1).max(100_000);
export const QUANAH_FLAME_GOALS = ["libae", "libaeWeapon", "stage3", "stage4", "arcaneWeapon", "arcaneArmor"] as const;
export type QuanahFlameGoal = (typeof QUANAH_FLAME_GOALS)[number];
export const quanahSettingsInput = z.strictObject({
  rates: z.strictObject(Object.fromEntries(QUANAH_ACTIVITIES.map((a) => [a, rateRow])) as Record<QuanahActivity, typeof rateRow>),
  bosses: z.strictObject(Object.fromEntries(QUANAH_BOSSES.map((b) => [b, bossRow])) as Record<QuanahBoss, typeof bossRow>),
  levelHours: z.number().min(0).max(1000), // v6.2.0: hours a level in levelling Battlesim, the same for each from 260 to 281 (the owner: ~2)
  grindstonesPerRing: z.number().int().min(0).max(1000), // to take a ring from Lv. 4 to Lv. 5
  sf: z.strictObject(Object.fromEntries(QUANAH_SF_COLUMNS.map((c) => [c, sfRow])) as Record<QuanahSfColumn, typeof sfRow>), // a tap at each star, each way (Crystals; the Mapae: Mapae Fragments)
  cube: z.number().min(0).max(1e9), // Crystals a potential roll (like a Bright Cube)
  flame: z.number().min(0).max(1e9), // Crystals a flame
  mapaeRoll: z.number().min(0).max(1e9), // Mapae Fragments a Mapae potential roll
  // v6.2.0: the seconds a tap, a potential roll and a flame take, and the flame goals: an item is done at the score a
  // flame reaches once in this many
  secs: z.strictObject({ tap: seconds, roll: seconds, flame: seconds }),
  flameGoals: z.strictObject(Object.fromEntries(QUANAH_FLAME_GOALS.map((g) => [g, flamesGoal])) as Record<QuanahFlameGoal, typeof flamesGoal>),
});
export type QuanahSettingsInput = z.infer<typeof quanahSettingsInput>;
const rate = (exp: number | null, crystals: number, gold: number, silver: number, grindstones: number, mapae: number, hexa: number) => ({ exp, crystals, gold, silver, grindstones, mapae, hexa });
const silverBoss = (seconds: number, dawnRuns: number | null = null) => ({ tickets: 2, runsPerDrop: 200, seconds, crystals: 100, mapae: 0, dawnRuns, eternalRuns: null });
const goldBoss = (tickets: number, runsPerDrop: number, seconds: number, mapae: number, more: { dawnRuns?: number; eternalRuns?: number } = {}) => ({ tickets, runsPerDrop, seconds, crystals: 500, mapae, dawnRuns: null, eternalRuns: null, ...more });
// A tap's starting costs (v6.2.0; the owner: a base to correct from the game, not exact at every star): masonym.dev's
// formula by star and item level (read 2026-12-11, tempdata/v62/RESEARCH.md), each mode the game's multiple of it (as
// Star Force's with meso), in whole numbers as the game. The Mapae (Lv. 160 there): a tenth of it, in Mapae Fragments.
const MODE_TIMES = { low: [1, 1.5, 2.5, 3], high: [1, 2, 3.5, 6.5] } as const; // 15–17★ (Safeguard last), 18–21★
export function quanahTapCosts(level: number, mapae = false): number[][] {
  return Array.from({ length: QUANAH_SF_STARS }, (_, star) => {
    const share = mapae ? 10 : 1;
    if (star < QUANAH_MODE_FROM) return [(10 * (Math.floor(star / 5) + 1)) / share];
    const base = Math.round((level ** 3 * (star + 1) ** 2.7) / 2e8 / share);
    return (star < 18 ? MODE_TIMES.low : MODE_TIMES.high).map((times) => Math.round(base * times));
  });
}
// The starting figures: the owner's (typed on a test copy and checked 2026-12-11, tempdata/v62/owner-settings.json and
// RESEARCH.md: what's published, and how much each matters). Guesses to correct from the game: the bosses' Crystals a
// run, and Extreme Kalos's, Lotus's and Black Mage's Mapae Fragments (1, as Chosen Seren).
export const QUANAH_SETTINGS_DEFAULTS: QuanahSettingsInput = {
  rates: {
    proving: rate(null, 1400, 1, 2, 0, 0, 20),
    levelSim: rate(null, 3500, 4, 5, 0, 7, 500),
    fragSim: rate(null, 3000, 1, 2, 0, 3, 900),
    a32: rate(4e12, 6400, 8, 16, 0.1, 3, 80),
    a33: rate(2e12, 8000, 10, 20, 0.3, 4, 100),
  },
  bosses: {
    normalStar: goldBoss(1, 100, 180, 3, { eternalRuns: 15 }),
    hardLotus: silverBoss(120),
    hardDamien: silverBoss(105),
    chaosSlime: silverBoss(45),
    hardLucid: silverBoss(120, 25),
    hardWill: silverBoss(390, 25),
    chaosGloom: silverBoss(50, 25),
    hardVerus: silverBoss(45, 25),
    hardDarknell: silverBoss(45, 25),
    extremeKalos: goldBoss(1, 15, 510, 1),
    extremeLotus: goldBoss(1, 100, 360, 1),
    extremeBlackMage: goldBoss(2, 50, 270, 1),
    chosenSeren: goldBoss(1, 100, 150, 1, { dawnRuns: 25 }),
  },
  levelHours: 2,
  grindstonesPerRing: 10,
  sf: { "140": quanahTapCosts(140), "160": quanahTapCosts(160), "200": quanahTapCosts(200), "250": quanahTapCosts(250), mapae: quanahTapCosts(160, true) },
  cube: 20,
  flame: 10,
  mapaeRoll: 2,
  secs: { tap: 3, roll: 2, flame: 2 },
  flameGoals: { libae: 50, libaeWeapon: 150, stage3: 125, stage4: 1000, arcaneWeapon: 400, arcaneArmor: 125 },
};
// The Progress page's typed figures: what's on hand, the % into the level, 18/18 (its lines found, its hours ~14), the
// max-level jewels, the orbs, the Fragments used on the Mapae's double prime, the field farmed, the hours played a day,
// the Eternal boxes on hand (the normal one: any of the hat, top, bottom, shoulder; the rarer one: gloves, cape, shoes)
// and the Dimensional Skills (a side goal: ATT%, Crit DMG%, Drop Rate%, and two more by name, each Lv. 0–10).
export const QUANAH_ORBS = 6;
export const QUANAH_LINES = 18; // the build's skill lines, and the jewels
const held = z.number().int().min(0).max(1e9);
export const quanahProgressInput = z.strictObject({
  gold: held,
  silver: held,
  crystals: held,
  grindstones: held,
  mapae: held,
  mapaeUsed: held,
  pct: z.number().min(0).max(99.999),
  skills: z.number().int().min(0).max(QUANAH_LINES),
  skillHours: z.number().min(0).max(10_000),
  jewels: z.number().int().min(0).max(QUANAH_LINES),
  orbs: z.number().int().min(0).max(QUANAH_ORBS),
  field: z.enum(QUANAH_FIELDS),
  hoursADay: z.number().min(0).max(24),
  boxes: z.number().int().min(0).max(10_000),
  rareBoxes: z.number().int().min(0).max(10_000),
  dims: z.array(z.strictObject({ name: z.string().trim().max(40), level: z.number().int().min(0).max(10) })).length(5),
});
export type QuanahProgressInput = z.infer<typeof quanahProgressInput>;
export const QUANAH_PROGRESS_DEFAULTS: QuanahProgressInput = {
  gold: 0,
  silver: 0,
  crystals: 0,
  grindstones: 0,
  mapae: 0,
  mapaeUsed: 0,
  pct: 0,
  skills: 0,
  skillHours: 14,
  jewels: 0,
  orbs: 0,
  field: "a33",
  hoursADay: 0,
  boxes: 0,
  rareBoxes: 0,
  dims: [{ name: "ATT%", level: 0 }, { name: "Crit DMG%", level: 0 }, { name: "Drop Rate%", level: 0 }, { name: "", level: 0 }, { name: "", level: 0 }],
};
// v6.2.0: the Rates page's logs: a session at a place, how long it took and what it gave. A place's rates come from
// all of its counted logs together. What a log of a place can have is checked by the server.
export const QUANAH_PLACES = ["a32", "a33", "fragSim", "levelSim", ...QUANAH_BOSSES] as const;
export type QuanahPlace = (typeof QUANAH_PLACES)[number];
export const QUANAH_GOT = [...QUANAH_RESOURCES, "runs", "pitched", "dawn", "eternal"] as const;
export type QuanahGot = (typeof QUANAH_GOT)[number];
const gotAmount = z.number().min(0).max(1e15).optional();
export const quanahLogInput = z.strictObject({
  place: z.enum(QUANAH_PLACES),
  minutes: z.number().int().min(1, { message: "A log needs its time" }).max(100_000),
  counted: z.boolean(),
  got: z.strictObject(Object.fromEntries(QUANAH_GOT.map((g) => [g, gotAmount])) as Record<QuanahGot, typeof gotAmount>),
});
export type QuanahLogInput = z.infer<typeof quanahLogInput>;
