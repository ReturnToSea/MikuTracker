// Each boss difficulty's drops in GMS (v5.1.0): what the Boss clear view's details list, as of v.272.
// GMS's own drops only (the owner: KMS's differ): MapleScouter's KMS lists (tempdata/v41/bossdata/
// rewards.json) are only compared against. Research: tempdata/v51/RESEARCH.md.
//
// Sources: Nexon's GMS patch notes (v.260 27513, v.262 29874, v.263 31006, v.264 32522, v.265 33938,
// v.269 41138, v.270 42415, v.271 44597, v.272 47132; https://www.nexon.com/maplestory/news/update/<id>)
// and the MapleStory Wiki's boss drop tables (maplestorywiki.net, "/<Boss>/Monster"); the notes win
// where they disagree. Left out on purpose (the owner): each boss's Soul Shard, Hard Cubes, Mayrin's
// meso pouch. Personal (each party member gets their own on Heroic): the crystal, Sol Erda Energy, the
// Eternal fragments, Grindstones (v.272), Nodestones, the AbsoLab and Arcane Umbra boxes (the wiki),
// and the ring boxes and Eternal armor boxes (the owner's call: the wiki says so for ring boxes;
// v.271's notes are ambiguous). Champion and Destiny modes give their base difficulty's drops (no GMS
// source says otherwise; MapleScouter's lists agree, the owner).
// Re-check after each GMS patch that changes these bosses.
export const BOSS_DROPS_PATCH = "v.272";

export interface Drop {
  name: string;
  pic: string; // its picture in the data folder's item-icons/drops/ (<pic>.png): MapleScouter's name, or wiki_… for the GMS wiki's
  count: number;
  personal: boolean;
  note?: string; // shown on hover: what isn't confirmed for GMS
  crystal?: true; // the boss's crystal (its meso comes from the Bosses page's prices)
  solo?: true; // a solo boss's (Mayrin): no party, so neither personal nor shared
}

const d = (name: string, pic: string, count = 1, personal = false, note?: string): Drop => ({ name, pic, count, personal, ...(note ? { note } : {}) });
const P = true; // personal
const crystal = (monthly = false): Drop => ({ name: `Intense Power Crystal${monthly ? " (Monthly)" : ""}`, pic: "weekly_crystal", count: 1, personal: P, crystal: true });
const see = (n: number, note?: string) => d("Sol Erda Energy", n >= 500 ? "sole_500" : n >= 200 ? "sole_200" : "sole_10", n, P, note);
const ring = (kind: "Life" | "White Jade" | "Black Jade" | "Red Jade" | "Green Jade") =>
  d(`${kind} Boss Ring Box`, { Life: "boss_ring_box_life", "White Jade": "boss_ring_box_white", "Black Jade": "boss_ring_box_black", "Red Jade": "boss_ring_box_red", "Green Jade": "wiki_green_jade_boss_ring_box" }[kind], 1, P);
const AU = [d("Arcane Umbra Weapon Box", "wiki_arcane_umbra_weapon_box", 1, P), d("Arcane Umbra Armor Box", "wiki_arcane_umbra_armor_box", 1, P)];
const ABSO = [d("AbsoLab Weapon Box", "wiki_absolab_weapon_box", 1, P), d("AbsoLab Armor Box", "wiki_absolab_armor_box", 1, P)];
const PWC = (n = 1) => d("Pitched Whisper Crystal", "wiki_pitched_whisper_crystal", n);
const DWC = d("Dawn Whisper Crystal", "wiki_dawn_whisper_crystal");
const erion = (n: number) => d("Vestige of Erion Coupon", "erion_piece", n);
const life = d("Grindstone of Life", "whetstone_life", 1, P);
const faith = d("Grindstone of Faith", "whetstone_faith", 1, P);
const MAYRIN = "Which Mayrin difficulty drops it isn't confirmed for GMS (Korea's split)";
// Mayrin is solo: its drops are the character's own (no party to share or split them with).
const solo = (name: string, pic: string): Drop => ({ name, pic, count: 1, personal: false, note: MAYRIN, solo: true });

// By the Boss clear figures' key: <difficulty>_<MapleScouter's boss name> (gameFigures/boss-clear.json).
// Each list: the crystal, the equipment, boxes, materials, then Sol Erda Energy.
const LISTS: Record<string, Drop[]> = {
  normal_lotus: [crystal(), ring("Green Jade")],
  hard_lotus: [crystal(), d("Berserked", "dark_boss_face_acc"), d("Damaged Black Heart", "wiki_damaged_black_heart"), ring("Red Jade"), ...ABSO, PWC(), see(50)],
  extreme_lotus: [crystal(), d("Berserked", "dark_boss_face_acc"), d("Total Control", "dark_boss_complete_heart"), d("Damaged Black Heart", "wiki_damaged_black_heart"), ring("White Jade"), ...ABSO, PWC(), see(280)],
  normal_damien: [crystal(), d("Ruin Force Shield", "wiki_ruin_force_shield"), ring("Green Jade")],
  hard_damien: [crystal(), d("Magic Eyepatch", "dark_boss_eye_acc"), d("Ruin Force Shield", "wiki_ruin_force_shield"), ring("Red Jade"), ...ABSO, PWC(), see(50)],
  normal_slime: [crystal(), d("Guardian Angel Ring", "wiki_guardian_angel_ring"), ring("Green Jade"), DWC],
  chaos_slime: [crystal(), d("Guardian Angel Ring", "wiki_guardian_angel_ring"), ring("Black Jade"), DWC, see(70)],
  easy_lucid: [crystal(), ring("Green Jade")],
  normal_lucid: [crystal(), d("Twilight Mark", "dawn_boss_face_acc"), ring("Green Jade"), DWC],
  hard_lucid: [crystal(), d("Dreamy Belt", "dark_boss_belt"), d("Twilight Mark", "dawn_boss_face_acc"), ring("Red Jade"), ...AU, PWC(), DWC, see(50)],
  easy_will: [crystal(), ring("Green Jade")],
  normal_will: [crystal(), d("Twilight Mark", "dawn_boss_face_acc"), ring("Green Jade"), DWC],
  hard_will: [crystal(), d("Will's Cursed Spellbook Selection Box", "dark_boss_pocket"), d("Twilight Mark", "dawn_boss_face_acc"), ring("Red Jade"), ...AU, d("Mirror World Nodestone", "wiki_mirror_world_nodestone", 1, P), PWC(), DWC, see(50)],
  normal_gloom: [crystal(), d("Estella Earrings", "dawn_boss_earring"), ring("Green Jade"), DWC],
  chaos_gloom: [crystal(), d("Endless Terror", "dark_boss_ring"), d("Estella Earrings", "dawn_boss_earring"), ring("Black Jade"), ...AU, PWC(), DWC, see(100)],
  normal_verusHilla: [crystal(), d("Daybreak Pendant", "dawn_boss_pendant"), ring("Red Jade"), ...AU, DWC, see(70)],
  hard_verusHilla: [crystal(), d("Source of Suffering", "dark_boss_pendant"), d("Daybreak Pendant", "dawn_boss_pendant"), ring("Black Jade"), ...AU, PWC(), DWC, see(120)],
  normal_darknell: [crystal(), d("Estella Earrings", "dawn_boss_earring"), ring("Green Jade"), DWC],
  hard_darknell: [crystal(), d("Commanding Force Earring", "dark_boss_earring"), d("Estella Earrings", "dawn_boss_earring"), ring("Black Jade"), ...AU, PWC(), DWC, see(120)],
  normal_seren: [crystal(), d("Daybreak Pendant", "dawn_boss_pendant"), ring("Black Jade"), DWC, see(150)],
  hard_seren: [crystal(), d("Mitra's Rage Selection Box", "dark_boss_emblem"), d("Daybreak Pendant", "dawn_boss_pendant"), ring("White Jade"), d("Mitra's Nodestone", "wiki_mitras_nodestone", 1, P), PWC(), DWC, see(220)],
  extreme_seren: [crystal(), d("Mitra's Rage Selection Box", "dark_boss_emblem"), d("Daybreak Pendant", "dawn_boss_pendant"), d("Exceptional Hammer (Face)", "except_face_acc"), ring("White Jade"), d("Mitra's Nodestone", "wiki_mitras_nodestone", 1, P), erion(30), PWC(), DWC, see(560)],
  easy_kalos: [crystal(), ring("White Jade"), see(200)],
  normal_kalos: [crystal(), ring("White Jade"), life, d("Kalos's Residual Determination (Fragment)", "frag_eternel_kalos_half", 2, P), see(250)],
  chaos_kalos: [crystal(), d("Divine Eternal Armor Box", "box_eternel_kalos", 1, P), ring("Life"), life, d("Kalos's Residual Determination (Fragment)", "frag_eternel_kalos_half", 2, P), see(400)],
  extreme_kalos: [crystal(), d("Exceptional Hammer (Eye)", "except_eye_acc"), d("Divine Eternal Armor Box", "box_eternel_kalos", 1, P), ring("Life"), life, d("Kalos's Residual Determination (Fragment)", "frag_eternel_kalos_half", 3, P), erion(180), see(700)],
  easy_adversary: [crystal(), ring("White Jade"), see(200)],
  normal_adversary: [crystal(), ring("White Jade"), life, d("Whisper of Ancient Resolve", "frag_eternel_adversary_half", 2, P), see(280)],
  hard_adversary: [crystal(), d("Immortal Legacy", "bright_boss_merit"), d("Ancient Eternal Armor Box", "box_eternel_adversary", 1, P), ring("Life"), life, d("Echo of Ancient Resolve", "frag_eternel_adversary", 2, P), erion(30), see(450)],
  extreme_adversary: [crystal(), d("Immortal Legacy", "bright_boss_merit"), d("Exceptional Hammer (Medal)", "except_merit"), d("Ancient Eternal Armor Box", "box_eternel_adversary", 1, P), ring("Life"), life, d("Echo of Ancient Resolve", "frag_eternel_adversary", 3, P), erion(240), see(750)],
  easy_kaling: [crystal(), ring("White Jade"), d("Ferocious Entanglement Ring Fragment", "frag_eternel_kaling_half", 1, P), see(200)],
  normal_kaling: [crystal(), ring("White Jade"), life, d("Ferocious Entanglement Ring Fragment", "frag_eternel_kaling_half", 2, P), see(300)],
  hard_kaling: [crystal(), d("Ferocious Beast Eternal Armor Box", "box_eternel_kaling", 1, P), ring("Life"), faith, d("Ferocious Beast Entanglement Ring", "frag_eternel_kaling", 2, P), erion(60), see(500)],
  extreme_kaling: [crystal(), d("Exceptional Hammer (Earrings)", "except_earring"), d("Ferocious Beast Eternal Armor Box", "box_eternel_kaling", 1, P), ring("Life"), faith, d("Ferocious Beast Entanglement Ring", "frag_eternel_kaling", 3, P), erion(480), see(800)],
  normal_maleficStar: [crystal(), ring("White Jade"), life, d("Blissful Fantasy Fragment", "frag_eternel_maleficStar_half", 2, P), see(290, "The GMS wiki's 290 (Korea's: 380): not confirmed")],
  hard_maleficStar: [crystal(), d("Blissful Nightmare", "bright_boss_ring"), d("Eternal Armor of Radiance Box", "box_eternel_maleficStar", 1, P), ring("Life"), faith, d("Blissful Fantasy Shard", "frag_eternel_maleficStar", 2, P), erion(90), see(600, "The GMS wiki's 600 (Korea's: 550): not confirmed")],
  normal_limbo: [crystal(), ring("Life"), faith, d("Distorted Ambition", "frag_eternel_limbo", 1, P), see(400)],
  hard_limbo: [crystal(), d("Whisper of the Source", "bright_boss_ring2"), d("Eternal Armor of Desire Box", "box_eternel_limbo", 1, P), ring("Life"), faith, d("Distorted Ambition", "frag_eternel_limbo", 2, P), erion(60), see(600)],
  normal_bardrix: [crystal(), ring("Life"), faith, d("Trace of Eternal Loyalty", "frag_eternel_bardrix", 1, P), see(450)],
  hard_bardrix: [crystal(), d("Oath of Death", "bright_boss_pendant"), d("Eternal Armor of Oaths Box", "box_eternel_bardrix", 1, P), ring("Life"), faith, d("Trace of Eternal Loyalty", "frag_eternel_bardrix", 2, P), erion(120), see(650)],
  normal_jupiter: [crystal(), ring("Life"), faith, d("Lingering Twisted Desire", "frag_eternel_jupiter", 1, P), erion(45), see(450)],
  hard_jupiter: [crystal(), d("Original Sin of Pride", "bright_boss_face_acc"), d("Eternal Twisted Armor Box", "box_eternel_jupiter", 1, P), ring("Life"), faith, d("Lingering Twisted Desire", "frag_eternel_jupiter", 2, P), erion(360), see(750)],
  hard_blackMage: [crystal(true), d("Genesis Badge", "dark_boss_badge"), ring("White Jade"), ...AU, PWC(), see(300)],
  extreme_blackMage: [crystal(true), d("Genesis Badge", "dark_boss_badge"), d("Exceptional Hammer (Belt)", "except_belt"), ring("White Jade"), ...AU, PWC(3), see(600)],
  // Mayrin (Challenger World, solo: everything is the character's own); no crystal
  normal_maerin: [solo("Mayrin's Pitched Accessory Box", "maerin_dark_boss_box"), solo("Mayrin's Basic Sol Erda Fragment Box", "maerin_low_piece_box")],
  hard_maerin: [solo("Fated Eternal Armor Box", "maerin_eternel_box"), solo("Mayrin's Eternal Armor Box", "maerin_eternel_box2"), solo("Fragment of Altered Fate", "maerin_eternel_piece"), solo("Mayrin's Advanced Sol Erda Fragment Box", "maerin_high_piece_box")],
};

// Champion and Destiny modes: the difficulty each is built on (its drops).
export const MODE_BASES: Readonly<Record<string, string>> = {
  champion_lotus: "hard_lotus",
  champion_verusHilla: "hard_verusHilla",
  champion_blackMage: "hard_blackMage",
  champion_seren: "hard_seren",
  champion_kalos: "normal_kalos",
  destiny_seren: "hard_seren",
  destiny_kalos: "chaos_kalos",
  destiny_kaling: "hard_kaling",
  destiny_adversary: "hard_adversary",
  destiny_limbo: "hard_limbo",
  destiny_bardrix: "hard_bardrix",
};

// A boss difficulty's drops (a mode's: its base's); none for one this file doesn't know.
export const dropsOf = (key: string): readonly Drop[] => LISTS[MODE_BASES[key] ?? key] ?? [];
export const DROP_KEYS: readonly string[] = Object.keys(LISTS);

// The Bosses page's boss for a Boss clear figures' name, for the crystal's price (Mayrin: none).
export const CRYSTAL_BOSS: Readonly<Record<string, string>> = {
  lotus: "lotus", damien: "damien", slime: "guardian_angel_slime", lucid: "lucid", will: "will", gloom: "gloom", verusHilla: "verus_hilla", darknell: "darknell",
  seren: "chosen_seren", kalos: "kalos_the_guardian", adversary: "first_adversary", kaling: "kaling", maleficStar: "malefic_star", limbo: "limbo", bardrix: "baldrix",
  jupiter: "jupiter", blackMage: "black_mage",
};

// The pictures from the GMS wiki (by hand: npx tsx scripts/drop-icons.ts), its file names to try.
export const WIKI_PICS: Readonly<Record<string, string[]>> = {
  wiki_green_jade_boss_ring_box: ["Use Green Jade Boss Ring Box.png"],
  wiki_arcane_umbra_weapon_box: ["Use Arcane Umbra Weapon Box.png"],
  wiki_arcane_umbra_armor_box: ["Use Arcane Umbra Armor Box.png"],
  wiki_absolab_weapon_box: ["Use AbsoLab Weapon Box.png"],
  wiki_absolab_armor_box: ["Use AbsoLab Armor Box.png"],
  wiki_pitched_whisper_crystal: ["Etc Pitched Whisper Crystal.png", "Use Pitched Whisper Crystal.png"],
  wiki_dawn_whisper_crystal: ["Etc Dawn Whisper Crystal.png", "Use Dawn Whisper Crystal.png"],
  wiki_damaged_black_heart: ["Etc Damaged Black Heart.png", "Use Damaged Black Heart.png"],
  wiki_ruin_force_shield: ["Eqp Ruin Force Shield.png"],
  wiki_guardian_angel_ring: ["Eqp Guardian Angel Ring.png"],
  wiki_mitras_nodestone: ["Use Mitra's Nodestone.png", "Etc Mitra's Nodestone.png"],
  wiki_mirror_world_nodestone: ["Use Mirror World Nodestone.png", "Etc Mirror World Nodestone.png"],
};
