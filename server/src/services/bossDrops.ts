// Each boss's drops for the Stats page's Boss clear details (v5.1.0): the GMS lists with their pictures
// (the data folder's item-icons/drops/, by hand: scripts/maplescouter-icons.mjs, npx tsx scripts/drop-icons.ts),
// and the crystal's meso for one person on a Heroic world, the Bosses page's own price.
import { mesoPerPerson } from "../calc/bosses";
import { bossFigures } from "../gameFigures/bossClear";
import { findBoss } from "../gameFigures/bosses";
import { CRYSTAL_BOSS, type Drop, dropsOf, MODE_BASES } from "../gameFigures/bossDrops";

export interface DropView extends Omit<Drop, "pic"> {
  icon: string | null; // its picture's address, or null when it isn't downloaded
}
export interface BossDrops {
  drops: DropView[];
  crystal: number | null; // the crystal's meso, solo (null: no crystal, Mayrin)
  // A Champion or Destiny mode: the difficulty whose drops (and crystal) it's taken to give, "Hard Seren"
  // (assumed: no GMS source says; null for the others)
  dropsFrom: string | null;
}

// A Boss clear figures' boss, by its key "<difficulty>_<name>", as the details show its drops. A Champion
// or Destiny mode's are its base difficulty's, its crystal too.
export function bossDrops(key: string, files: Set<string>): BossDrops {
  const base = MODE_BASES[key] ?? key;
  const cut = base.indexOf("_");
  const [difficulty, name] = [base.slice(0, cut), base.slice(cut + 1)];
  const price = findBoss(CRYSTAL_BOSS[name] ?? "")?.difficulties.find((d) => d.difficulty.toLowerCase() === difficulty)?.price;
  const drops = dropsOf(key).map(({ pic, ...x }) => ({ ...x, icon: files.has(`${pic}.png`) ? `/item-icons/drops/${pic}.png` : null }));
  const from = MODE_BASES[key] ? bossFigures().find((b) => `${b.difficulty.toLowerCase()}_${b.name}` === base) : undefined;
  return { drops, crystal: drops.some((x) => x.crystal) && price !== undefined ? mesoPerPerson(price, 1) : null, dropsFrom: from ? `${from.difficulty} ${from.label}` : null };
}
