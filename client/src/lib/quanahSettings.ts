import type { QuanahActivity, QuanahBoss } from "@miku/shared";

// Quanah's Settings page (v6.1.0): its labels, and a run's time typed as m:ss.

export const RATE_ROWS: readonly [QuanahActivity, string][] = [
  ["proving", "Proving Fields 1-1 / 1-2"],
  ["levelSim", "Levelling Battlesim"],
  ["fragSim", "Fragment-focused Battlesim"],
  ["advanced", "Advanced Fields 3-2 / 3-3"],
];
export const RESOURCE_LABELS: readonly [string, string][] = [
  ["exp", "EXP"],
  ["crystals", "Crystals"],
  ["gold", "Gold tickets"],
  ["silver", "Silver tickets"],
  ["grindstones", "Grindstones"],
  ["mapae", "Mapae Fragments"],
  ["hexa", "HEXA fragments"],
];
export const BOSS_LABELS: Record<QuanahBoss, [name: string, drop: string]> = {
  normalStar: ["Normal Malefic Star", "a Pitched box"],
  hardLotus: ["Hard Lotus", "Berserked"],
  hardDamien: ["Hard Damien", "Magic Eyepatch"],
  hardLucid: ["Hard Lucid", "Dreamy Belt"],
  hardWill: ["Hard Will", "Cursed Spellbook"],
  chaosGloom: ["Chaos Gloom", "Endless Terror"],
  hardVerus: ["Hard Verus Hilla", "Source of Suffering"],
  hardDarknell: ["Hard Darknell", "Commanding Force Earring"],
  extremeKalos: ["Extreme Kalos", "an Eternal box"],
  extremeLotus: ["Extreme Lotus", "Total Control"],
  extremeBlackMage: ["Extreme Black Mage", "the Genesis Badge"],
  chosenSeren: ["Chosen Seren", "Mitra's Rage"],
};

// "2:40" ↔ 160 seconds; a bare number is seconds; anything else isn't a time (null).
export function parseMinutes(t: string): number | null {
  const m = /^(\d+):([0-5]?\d)$/.exec(t.trim());
  if (m) return Number(m[1]) * 60 + Number(m[2]);
  return /^\d+$/.test(t.trim()) ? Number(t) : NaN;
}
export function minutesText(seconds: number): string {
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
