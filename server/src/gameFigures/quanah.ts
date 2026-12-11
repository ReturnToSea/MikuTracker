import { readFileSync } from "node:fs";
import path from "node:path";
import { QUANAH_BOSSES, type QuanahBoss } from "@miku/shared";
import { PITCHED_ITEMS } from "./pitched";

// Event World: Quanah (GMS, 2026-11-11 to 2027-03-09 23:59 UTC; v6.0.0). Sources: Nexon's event page
// (news 47304: Libae's Supercharged Equipment, its Equipment Skills, Star Force to 30, gear that can
// leave to 22★, the Inspector's Mapae to 22★), Shapaz and Dormi's "Meta Progression" guide (the three
// builds of 18 skill lines; the 8 Libae pieces, weapon and shoulder without skills or jewels) and The
// Quanah Files (skill lines stack to Lv. 3 from gear). Research and the owner's decisions:
// tempdata/v60/RESEARCH.md.
export const QUANAH_ENDS = "2027-03-09T23:59:00Z";

// Libae's Supercharged Equipment: 8 pieces (the set's 8-piece effect), Lv. 160, up to 30★, boss
// flames. The six armor pieces carry 3 hologram skill lines and 3 jewel sockets each (18 lines, a
// build's); the shoulder and weapon carry neither (the guide). No pictures: letters (the owner).
export interface LibaePiece {
  key: string;
  slot: string; // the gear window's kind of item (its flames and potential lines)
  name: string;
  letter: string;
  skills: boolean; // its 3 skill lines and 3 jewel sockets
}
export const LIBAE_LEVEL = 160;
export const LIBAE_STAR_MAX = 30;
export const LIBAE_PIECES: readonly LibaePiece[] = [
  { key: "libae-hat", slot: "hat", name: "Hat", letter: "H", skills: true },
  { key: "libae-top", slot: "top", name: "Top", letter: "T", skills: true },
  { key: "libae-bottom", slot: "bottom", name: "Bottom", letter: "B", skills: true },
  { key: "libae-shoes", slot: "shoes", name: "Shoes", letter: "SH", skills: true },
  { key: "libae-gloves", slot: "gloves", name: "Gloves", letter: "G", skills: true },
  { key: "libae-cape", slot: "cape", name: "Cape", letter: "C", skills: true },
  { key: "libae-shoulder", slot: "shoulder", name: "Shoulder", letter: "S", skills: false },
  { key: "libae-weapon", slot: "weapon", name: "Weapon", letter: "W", skills: false },
];

// The Equipment Skills a Libae piece can carry (Nexon's list, as the game names them on the item), in
// the order the editor offers them: the shared lines, then each branch's attack skill.
export const HOLOGRAM_SKILLS = [
  "Registry", "White Hole", "Black Hole", "Dimensional Leap",
  "Attack Power & Magic ATT Enhancement", "Critical Damage Enhancement", "Damage Enhancement", "Boss Damage Enhancement", "Ignore Defense Enhancement",
  "Warrior Attack Skill", "Magician Attack Skill", "Bowman Attack Skill", "Thief Attack Skill", "Pirate Attack Skill",
] as const;
export type HologramSkill = (typeof HOLOGRAM_SKILLS)[number];

// The three builds, 18 lines each (Shapaz and Dormi's guide, pt 1): each line and how many of it. (Since v6.2.0 only
// for what was typed before: 18 / 18 is one typed number, and the lines saved on the gear give its start.)
//   NA: 3 Registry / White Hole / Dim Leap / ATT + 1 of each class hologram / Crit DMG (better early)
//   CN: 3 Registry / White Hole / Dim Leap / ATT / Crit DMG + 1 Warrior / Archer / Thief hologram
//   EU: 3 Registry / White Hole / Dim Leap / ATT / Crit DMG / DMG (better late; Shapaz's pick)
const core = { Registry: 3, "White Hole": 3, "Dimensional Leap": 3, "Attack Power & Magic ATT Enhancement": 3 } as const;
export type QuanahBuild = "NA" | "CN" | "EU";
export const BUILDS: Record<QuanahBuild, Partial<Record<HologramSkill, number>>> = {
  NA: { ...core, "Warrior Attack Skill": 1, "Magician Attack Skill": 1, "Bowman Attack Skill": 1, "Thief Attack Skill": 1, "Pirate Attack Skill": 1, "Critical Damage Enhancement": 1 },
  CN: { ...core, "Critical Damage Enhancement": 3, "Warrior Attack Skill": 1, "Bowman Attack Skill": 1, "Thief Attack Skill": 1 },
  EU: { ...core, "Critical Damage Enhancement": 3, "Damage Enhancement": 3 },
};
export const BUILD_LINES = 18;

// Gear that can leave Quanah goes to 22★ there (Nexon); the weapon, secondary and emblem take no stars
// in Quanah (the owner; the guide's Princess No secondary: "Star Force, Scroll, Bonus Stats Can't Enhance").
export const LEAVING_STAR_MAX = 22;

// The Inspector's Mapae: a permanent badge from Hard or Extreme Black Mage in Quanah, to 22★ (Nexon),
// upgraded with Mapae Fragments. Its potential has no table of its own in Nexon's (badges have none):
// a normal accessory's lines at its level (the owner: like other non-weapon gear, by its item level).
// Its level: the owner's recollection, Lv. 140, unconfirmed until checked in game (a box on the item).
export const MAPAE = { key: "mapae", name: "Inspector's Mapae", letter: "Ma", level: 140, levelConfirmed: false, starMax: 22, potentialAs: "pendant" } as const;

// The rings the Lv. 4 and Lv. 5 parts count (the owner): Restraint and Continuous, by level only.
export const QUANAH_RINGS = [
  { key: "ring-restraint", name: "Ring of Restraint", icon: "1113098" },
  { key: "ring-continuous", name: "Continuous Ring", icon: "1113329" },
] as const;

// The bosses the Progress page's planner uses (v6.1.1: kept once, here; the owner's, tempdata/v61/PLANNING.md): each
// one's name, the tickets it takes (how many: Settings) and what it's run for: a Pitched item (its PITCHED_ITEMS id),
// or a box. Normal Malefic Star's box gives one at random of the 7 items that have a Silver boss of their own.
export interface QuanahBossFigure {
  name: string;
  ticket: "Gold" | "Silver";
  pitched: string | null;
  drop: string; // as shown
  own: "pitched" | "dawn" | "eternal"; // what that is: Settings' "runs per drop" is its rate (another kind it drops has its own box)
  dawn: string | null; // the Dawn piece it drops too (v6.2.0: gameFigures/bossDrops.ts, the owner for the ring)
  eternal: string | null; // the Eternal box it drops
}
const pitchedName = (id: string) => PITCHED_ITEMS.find((i) => i.id === id)!.name;
const pitchedBoss = (name: string, ticket: "Gold" | "Silver", id: string, dawn: string | null = null): QuanahBossFigure => ({ name, ticket, pitched: id, drop: pitchedName(id), own: "pitched", dawn, eternal: null });
export const QUANAH_BOSS_FIGURES: Record<QuanahBoss, QuanahBossFigure> = {
  normalStar: { name: "Normal Malefic Star", ticket: "Gold", pitched: null, drop: "a Pitched box", own: "pitched", dawn: null, eternal: "Eternal box" },
  hardLotus: pitchedBoss("Hard Lotus", "Silver", "berserked"),
  hardDamien: pitchedBoss("Hard Damien", "Silver", "magic_eyepatch"),
  chaosSlime: { name: "Chaos Guardian Angel Slime", ticket: "Silver", pitched: null, drop: "Dawn Guardian Angel Ring", own: "dawn", dawn: "Dawn Guardian Angel Ring", eternal: null },
  hardLucid: pitchedBoss("Hard Lucid", "Silver", "dreamy_belt", "Twilight Mark"),
  hardWill: pitchedBoss("Hard Will", "Silver", "cursed_spellbook", "Twilight Mark"),
  chaosGloom: pitchedBoss("Chaos Gloom", "Silver", "endless_terror", "Estella Earrings"),
  hardVerus: pitchedBoss("Hard Verus Hilla", "Silver", "source_of_suffering", "Daybreak Pendant"),
  hardDarknell: pitchedBoss("Hard Darknell", "Silver", "commanding_force_earring", "Estella Earrings"),
  extremeKalos: { name: "Extreme Kalos", ticket: "Gold", pitched: null, drop: "an Eternal box (gloves, cape, shoes)", own: "eternal", dawn: null, eternal: "Eternal box (gloves, cape, shoes)" },
  extremeLotus: pitchedBoss("Extreme Lotus", "Gold", "total_control"),
  extremeBlackMage: pitchedBoss("Extreme Black Mage", "Gold", "genesis_badge"),
  chosenSeren: pitchedBoss("Chosen Seren", "Gold", "mitras_rage", "Daybreak Pendant"),
};
// As the Settings page lists them (GET /api/quanah/bosses).
export type QuanahBossView = { key: QuanahBoss } & Pick<QuanahBossFigure, "name" | "ticket" | "drop" | "own" | "pitched" | "dawn" | "eternal">;
export const quanahBosses = (): QuanahBossView[] => QUANAH_BOSSES.map((key) => ({ key, ...QUANAH_BOSS_FIGURES[key] }));
// A Pitched item's key on the Quanah Gear tab.
export const pitchedKey = (id: string) => `pitched-${id}`;
// Normal Malefic Star's box: its 7 items (Gear tab keys), each with its own boss.
export const BOX_ITEMS: readonly [key: string, boss: QuanahBoss][] = QUANAH_BOSSES.filter((b) => QUANAH_BOSS_FIGURES[b].ticket === "Silver" && QUANAH_BOSS_FIGURES[b].pitched !== null).map((b) => [pitchedKey(QUANAH_BOSS_FIGURES[b].pitched!), b]);

// Each class's own emblem, its top one (scripts/emblem-data.mjs, from the wiki's Emblem/Classes pages).
export interface ClassEmblem {
  id: number;
  name: string;
  level: number;
  jobs: string[];
  stats: Partial<Record<"str" | "dex" | "int" | "luk" | "hp" | "mp" | "att" | "matt" | "def", number>>;
}
let emblems: ClassEmblem[] | undefined;
export function classEmblems(): ClassEmblem[] {
  emblems ??= (JSON.parse(readFileSync(path.join(import.meta.dirname, "class-emblems.json"), "utf8")) as { emblems: ClassEmblem[] }).emblems;
  return emblems;
}
export const classEmblemOf = (job: string): ClassEmblem | null => classEmblems().find((e) => e.jobs.includes(job)) ?? null;
