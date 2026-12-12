# Game figures

Every number the app takes from the game lives in one folder, `server/src/gameFigures/`. Each figure is written down next to its source and the patch or date it was read, so after a GMS patch it's clear what to re-check. The calculations in `server/src/calc/` only read these files; they never hold game numbers of their own.

Most files are typed in by hand from patch notes and the MapleStory Wiki. The big lists (gear, potential, HEXA, Erda Link, familiars, Stats, boss clears, emblems) are JSON files written by scripts in `scripts/`, run by hand. The app and its tests only ever read those JSON files: no script is part of the app, and the app never fetches game data by itself.

The [Math](../math/index.md) tab explains where each calculator's figures come from and how they were checked. This page is about where they sit in the code and how they're kept up to date.

## What's in the folder

| File | What it holds | Source (brief) | How it's rebuilt |
|---|---|---|---|
| `shared/src/worlds.ts` (`worlds.ts` points there) | Kronos, Hyperion and Challenger, with the IDs Nexon's rankings use | Nexon's rankings | By hand |
| `expTable.ts` | EXP needed for every level, 1 to 300 | whackybeanz.com's table, checked against Nexon's v.271 notes | By hand, only when EXP to level changes |
| `bosses.ts` | Every weekly boss, plus Black Mage: crystal prices, party sizes | MapleStory Wiki, checked against masonym.dev | By hand, when bosses or crystals change |
| `checklist.ts` | Preset dailies and weeklies, their levels, limits and resets | Patch notes and the wiki | By hand |
| `symbols.ts` | Symbol costs, Force per level, symbols a day | Wiki cost tables and formulas, patch notes | By hand |
| `gear.ts` + `gear-items.json` | The gear list: over 600 items, jobs, branches, weapon types | MapleStory Wiki item pages | `node scripts/gear-data.mjs` |
| `starForce.ts` | What each star adds | Wiki stat tables, masonym.dev, NamuWiki | By hand |
| `starForceCosts.ts` | Star Force rates, costs, booms, modes, events | tadeucci, masonym.dev, MathBro, the wiki, patch notes | By hand |
| `flames.ts`, `jobStats.ts` | Flame values and tiers; what each job's flames are scored on | Wiki stat tables, Nexon Korea's flame page | By hand |
| `potential.ts` + `potential-lines.json`, `cubes.ts` | Potential lines and chances per cube, item and rank; cube prices and rank-ups | Nexon Korea's official tables; the wiki and a community sheet | `potential-fetch.mjs`, then `potential-data.mjs` |
| `hexa.ts` + `hexa-jobs.json` (+ `hexa-scouter-orders.json`) | HEXA nodes and costs; each job's damage per core level and node names | Nexon, the wiki, mapledoro's copy of MapleScouter's figures | `node scripts/hexa-data.mjs` |
| `erdaLink.ts` + `erda-link.json` | Erel Light's Erda Link: every stone, the tree's nodes and what each needs first, the cost tables, the SHINE Stones' chances | masonym.dev's datamine of the game's data (checked against the public Discord's Erel sheet) | `node scripts/erda-link-data.mjs` |
| `familiars.ts` + `familiar-badges.json` | Familiar lines by rank; the badges | The wiki's familiar pages | `node scripts/familiar-data.mjs` |
| `stats.ts` + `stats-jobs.json` | MapleScouter's damage formula constants and each job's figures | mapledoro's copies of MapleScouter's and the game's figures | `node scripts/stats-data.mjs` |
| `measured-classes.json` | The classes' own figures measured from MapleScouter's answers | Saved captures of MapleScouter's pages | `npx tsx scripts/class-data.mjs` |
| `score-curves.json` | The score curves (score to damage) | Saved captures of MapleScouter's pages, plus mapledoro's curves | `npx tsx scripts/curve-data.mjs` |
| `bossClear.ts` + `boss-clear.json` | Each boss difficulty's cut, rate, level, defense, Force, phase HP | mapledoro's boss table, saved captures of MapleScouter's pages | `npx tsx scripts/boss-clear-data.mjs` |
| `pitched.ts` | The 10 Pitched items, which boss drops each, crystal costs | GMS patch notes, the wiki | By hand, from patch notes |
| `bossDrops.ts` | Each boss difficulty's GMS drops | GMS patch notes, the wiki | By hand, from patch notes |
| `quanah.ts` + `class-emblems.json` | Event World Quanah: Libae's gear, skill lines, rates; each class's emblem | Nexon's event page, guides; the wiki's Emblem/Classes pages | By hand; emblems with `node scripts/emblem-data.mjs` |

The scripts are polite: one request at a time with a pause. If anything doesn't parse, most of them report it and don't write the file, so a half-read list never replaces a good one. `gear-data.mjs` is the exception: it leaves the failed items out, reports them, and still writes the list.

## After a GMS patch

The routine is the same every time:

1. **Read the patch notes first.**
2. **Change only what they touch.** Everything else stays as it is.
    - The **EXP table** only when the notes change the EXP needed to level. A change to the EXP content gives doesn't count.
    - **Boss prices** only when the notes change bosses or crystals.
    - **Pitched items and boss drops** (`pitched.ts`, `bossDrops.ts`) by hand, when the notes change those bosses.
3. **Rebuild the lists the patch affects:**

| What | Command |
|---|---|
| Gear list | `node scripts/gear-data.mjs`, then `node scripts/gear-icons.mjs` |
| Potential | `node scripts/potential-fetch.mjs`, then `node scripts/potential-data.mjs` |
| HEXA | `node scripts/hexa-data.mjs` |
| Erda Link | `node scripts/erda-link-data.mjs` |
| Familiar badges | `node scripts/familiar-data.mjs` |
| Stats | `node scripts/stats-data.mjs`, then `npx tsx scripts/class-data.mjs …`, then `npx tsx scripts/curve-data.mjs …` |
| Boss clears | `npx tsx scripts/boss-clear-data.mjs --patch v.<n> …`, after the curves |
| Class emblems | `node scripts/emblem-data.mjs`, when a class or an emblem is added |

### Why the order matters

Some lists are built from others, so they run in a fixed order:

- **`class-data.mjs` and `curve-data.mjs` come after `stats-data.mjs`.** They compare MapleScouter's answers with what our formula gives from each job's Stats figures, so those figures must be current first.
- **`boss-clear-data.mjs` comes after the curves.** A boss's cut is a score, and it goes through the score curve to become damage. Each boss's difficulty rate is then corrected so that our calculation matches MapleScouter's own answers. Built on old curves, those corrections would be wrong.
- **`hexa-data.mjs` reads the gear list's jobs**, and `stats-data.mjs` reads the HEXA list's jobs, so a new class goes through gear, then HEXA, then Stats.

`class-data.mjs`, `curve-data.mjs` and `boss-clear-data.mjs` read **saved captures of MapleScouter's pages** (and saved answers), given on the command line. For `class-data.mjs` and `curve-data.mjs`, `--since` keeps only answers from after MapleScouter's current figures started, since its figures change with its updates; `boss-clear-data.mjs` takes `--patch` instead. `class-data.mjs` and `curve-data.mjs` read only the captures. `boss-clear-data.mjs` also downloads mapledoro's boss table.

## Pictures

Item icons, boss banners, theme pictures and MapleScouter's pictures are other people's art (mostly Nexon's). So they **never go in git**. They live in the data folder, `~/Library/Application Support/MikuTracker/`, shared by the real app and the dev copy, and copied into the QA copy:

| Folder | What | How it gets there |
|---|---|---|
| `theme-art/` | Theme pictures (`ren.png`, `pochacco.png`; `.jpg` and `.webp` work too) | Put there by hand |
| `boss-art/` | The bosses' banners (`<boss id>.png`) | Put there by hand, from masonym.dev's repo |
| `item-icons/` | Gear icons and the Quanah class emblems (`<item id>.png`) | `gear-icons.mjs`, `emblem-data.mjs` |
| `item-icons/hexa/` | HEXA skill, Sol Erda and fragment pictures | `hexa-icons.mjs` |
| `item-icons/erda/` | Erda Link stones, its background, the SHINE runestones | `erda-link-icons.mjs` |
| `item-icons/familiars/` | Familiar badges | `familiar-data.mjs` |
| `item-icons/stats/` | Buff, guild skill, link and ring pictures | `stats-icons.mjs`, then `maplescouter-icons.mjs` |
| `item-icons/bosses/` | Boss clear pictures | `maplescouter-icons.mjs` |
| `item-icons/drops/` | Each boss's drops | `maplescouter-icons.mjs`, then `npx tsx scripts/drop-icons.ts` for the GMS-only ones |

`maplescouter-icons.mjs` copies pictures out of saved captures of MapleScouter's pages; it sends nothing anywhere. The other icon scripts download from the wiki and similar sites, skip pictures already there, and take `MIKU_DATA_DIR` to fill another data folder.

The app itself never fetches a picture from those sites. It only serves what's in the folder. **A missing picture shows a letter** (the item's first letter in a dashed tile), and a boss without a banner shows its name, so nothing breaks on a Mac without the art.

---

*Math → [Gear figures](../math/gear/figures.md) · [How the figures were measured](../math/stats/measured.md) · [Boss clears](../math/stats/boss-clears.md)*

*How it's built → [Running it](running.md) · [Rules and boundaries](rules.md)*
