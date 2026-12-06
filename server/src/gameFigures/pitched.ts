import type { Difficulty } from "@miku/shared";
import type { MainStatName } from "./jobStats";

// The Pitched Boss Set (v5.0.0's Pitched page): the 10 items it tracks, which boss and difficulties
// drop each one in GMS, and what each costs in Pitched Whisper Crystals. As of GMS v.272.
//
// Sources:
// - Drops: GMS v.260's and v.264's patch notes ("special distribution" table: the boss each pitched
//   item drops from; https://www.nexon.com/maplestory/news/update/27513 and /32522), agreeing with
//   the MapleStory Wiki's item pages (Berserked, Magic_Eyepatch, Total_Control, Genesis_Badge,
//   Mitra's_Rage_Selection_Box, Will's_Cursed_Spellbook_Selection_Box, …). Several differ from what
//   is often assumed: Total Control from Extreme Lotus only, Magic Eyepatch from Hard Damien,
//   Commanding Force Earring from Hard Darknell, Endless Terror from Chaos Gloom, Genesis Badge
//   from Black Mage, Mitra's Rage from Chosen Seren. Cursed Spellbook and Mitra's Rage drop as
//   selection boxes (the class version is picked).
// - Costs: GMS v.264 (Pitched Whisper Crystals, crafted at Fabian: 130 for a piece, 260 for a
//   Mitra's Rage Selection Box, 390 for a Genesis Badge) and v.272 (Total Control, 480).
// - Left out on purpose (the owner, 2026-12-05): Black Heart, the set's 11th piece, which shares the
//   heart slot with Total Control.
// Research: tempdata/v50/RESEARCH.md. Re-check after each GMS patch that changes these bosses.
export const PITCHED_PATCH = "v.272";

export interface PitchedVersion {
  gear: string; // its gear-list key (gear-items.json), so the Equipment page's icons are reused
  name: string;
}

export interface PitchedItem {
  id: string;
  name: string;
  boss: string; // its BOSSES id (gameFigures/bosses.ts)
  difficulties: Difficulty[]; // the difficulties that drop it, easiest first
  cost: number; // Pitched Whisper Crystals
  // One version for most; Cursed Spellbook by main stat, Mitra's Rage by branch (see versionFor).
  versions: PitchedVersion[];
  by?: "stat" | "branch";
}

const one = (gear: string, name: string): PitchedVersion[] => [{ gear, name }];

// In the grid's column order: by boss, in game order (the owner).
export const PITCHED_ITEMS: readonly PitchedItem[] = [
  { id: "berserked", name: "Berserked", boss: "lotus", difficulties: ["Hard", "Extreme"], cost: 130, versions: one("1012632", "Berserked") },
  { id: "total_control", name: "Total Control", boss: "lotus", difficulties: ["Extreme"], cost: 480, versions: one("1672095", "Total Control") },
  { id: "magic_eyepatch", name: "Magic Eyepatch", boss: "damien", difficulties: ["Hard"], cost: 130, versions: one("1022278", "Magic Eyepatch") },
  { id: "dreamy_belt", name: "Dreamy Belt", boss: "lucid", difficulties: ["Hard"], cost: 130, versions: one("1132308", "Dreamy Belt") },
  {
    id: "cursed_spellbook",
    name: "Cursed Spellbook",
    boss: "will",
    difficulties: ["Hard"],
    cost: 130,
    by: "stat",
    // in the order of SPELLBOOK_STATS
    versions: [
      { gear: "1162080", name: "Cursed Red Spellbook" },
      { gear: "1162081", name: "Cursed Blue Spellbook" },
      { gear: "1162082", name: "Cursed Green Spellbook" },
      { gear: "1162083", name: "Cursed Yellow Spellbook" },
    ],
  },
  { id: "endless_terror", name: "Endless Terror", boss: "gloom", difficulties: ["Chaos"], cost: 130, versions: one("1113306", "Endless Terror") },
  { id: "source_of_suffering", name: "Source of Suffering", boss: "verus_hilla", difficulties: ["Hard"], cost: 130, versions: one("1122430", "Source of Suffering") },
  { id: "commanding_force_earring", name: "Commanding Force Earring", boss: "darknell", difficulties: ["Hard"], cost: 130, versions: one("1032316", "Commanding Force Earring") },
  {
    id: "mitras_rage",
    name: "Mitra's Rage",
    boss: "chosen_seren",
    difficulties: ["Hard", "Extreme"],
    cost: 260,
    by: "branch",
    // in the order of MITRA_BRANCHES
    versions: [
      { gear: "1190555", name: "Mitra's Rage: Warrior" },
      { gear: "1190556", name: "Mitra's Rage: Bowman" },
      { gear: "1190557", name: "Mitra's Rage: Magician" },
      { gear: "1190558", name: "Mitra's Rage: Thief" },
      { gear: "1190559", name: "Mitra's Rage: Pirate" },
    ],
  },
  { id: "genesis_badge", name: "Genesis Badge", boss: "black_mage", difficulties: ["Hard", "Extreme"], cost: 390, versions: one("1182285", "Genesis Badge") },
];

export const SPELLBOOK_STATS: readonly MainStatName[] = ["STR", "INT", "DEX", "LUK"]; // Red, Blue, Green, Yellow
export const MITRA_BRANCHES = ["Warrior", "Bowman", "Magician", "Thief", "Pirate"] as const;

// The jobs whose version the stat or branch rule can't decide (the owner, 2026-12-05): Xenon (STR,
// DEX and LUK; Thief and Pirate) has the Yellow (LUK) and Thief ones, Demon Avenger (HP) the Red
// (STR) and Warrior ones.
export const VERSION_EXCEPTIONS: Readonly<Record<string, { stat: MainStatName; branch: (typeof MITRA_BRANCHES)[number] }>> = {
  Xenon: { stat: "LUK", branch: "Thief" },
  "Demon Avenger": { stat: "STR", branch: "Warrior" },
};

export const findPitched = (id: string): PitchedItem | undefined => PITCHED_ITEMS.find((i) => i.id === id);
