# Changelog

Every version gets an entry here, the same `version` in every `package.json`, and an annotated tag `vX.Y.Z`.

## v6.3.0: an Erel Light's Erda Link on the Quanah HEXA tab (2026-12-12)

Planned with the owner (the picker, a round at a time), after research into Erel Light's Erda Link: the owner's public Discord sheet (the community guide mapledoro's order comes from), masonym.dev's datamine of the game's data, mapledoro and hascone (`tempdata/v63/RESEARCH.md`, every decision `tempdata/v63/NOTES.md`), then mockups on the owner's data (`tempdata/v63/mockups/v63.html`: **A**). The owner split the work: the tab here, **the recommended order in v6.4.0**, **the normal HEXA page in v6.5.0**.
- **An Erel Light's Quanah HEXA tab is its Erda Link, the tree as in game:** the 80 slots where the game has them, on its background, each stone's picture and level, **stones not leveled greyed**, a thin gold ring where more is wanted; only the tree's own links (brackets as right angles); the SHINE Stones in a row under it (the game's runestone art by tier), **5 and 6 drawn but not selectable** (not in the game yet). Every other class keeps its HEXA tab.
- **A stone's panel beside the tree:** its level now and wanted (− / + and a box; Have it / Want it for a one-level stone), what it gives (the game's text; a SHINE Stone's stats), what's left to wanted (fragments, Sol Erda, a SHINE Stone's meso, on average) and what it needs.
- **Leveling a stone brings in its path** to the minimum, the way with the fewest fragments (four stones need all of their linked stones, the rest any one; SHINE Stones their conditions; the two Ultimates unlock by the game's light system: not modelled, leveled freely, the owner); **lowering one others need asks in the panel, then lowers those too.**
- **The summary and calculator:** % complete, spent and left (fragments, Sol Erda, the SHINE Stones' meso: on this tab only, never on Progress), **Want everything** (SHINE Stones to 16) / **Want as now**, the fragments owned and the hours of what's still needed at each activity's rate. **The multi-level stones listed** beside it (a split skill's two halves added).
- **Costs, from the game's data** (masonym.dev's datamine, every table agreeing with the sheet): five stones use HEXA's own tables (Ascent, Eternal Light, Sol Janus, Sol Hecate, Tree of Stars); Erda Link's own for Origin, the Ultimates, the half stones, the one-level and boost stones. **SHINE Stones on average**, worked out from their chances (they fail, and drop a level from 11): the sheet's own averages to the hundredth (~1,798 fragments and ~22.8B meso to 16).
- **Progress counts an Erel Light's HEXA** (it was 0 h): Sol Janus and Sol Hecate to 20 in stages 2 and 3, **both wanted at 30 in the end**, the rest of what's wanted in stage 4, the owned to Janus first; each simulated player draws its SHINE Stones for the 90%.
- **New scripts, by hand:** `scripts/erda-link-data.mjs` (the figures, `gameFigures/erda-link.json`) and `scripts/erda-link-icons.mjs` (the pictures into the data folder's `item-icons/erda/`, never in git: masonym.dev's stones and background, haku.network's runestones).
- **From the review pass** (10 findings: 7 fixed, 3 closed; those that change what's shown or sent with a test that failed before the fix): an Erel Light never gets a HEXA board loaded before in the same visit (another class's); picking another stone drops a pending "lower them too?" (it would have lowered the first one); a class with no figures at all (Sia Astelle) no longer borrows HEXA's Janus and Hecate costs; asking a HEXA class for Erda Link is a 400, not the 409 the page reads as "lowers others too"; the from-start plan takes Janus and Hecate from Erda Link's own tables too; the rest worked out once for every simulated player; the figures script refuses a SHINE level no attempt can reach. **Closed:** the from-start plan has no SHINE luck (it's averages only, by design); the owned box already follows the saved value; a no-op copy removed.
- **From the owner trying it** (the QA copy) **and a second review pass** (9 findings: 7 fixed, 2 closed): **a stone counts only when it links back to the core** (lowering the DEX stone left a ring of stones past Sentinel Rise lit: each needed only its neighbour in the ring; the review found 36 such pairs); **no lines of the app's own** on the tree (the owner: the background art has the game's; ours were doubled into rectangles for two-way links, and the "all of" links were missing, so a lit path looked broken); a "lower them too?" that comes back after another click still shows, with its stone; a one-level stone already had can't be un-wanted (its toggle did nothing); Progress no longer works out an unused HEXA board for an Erel Light; the hours' activities named as on the HEXA tab; the HEXA board refused for an Erel Light; short text ("locked", "Also lowers: …", "Needs …"). **Closed:** Erda Link shares the HEXA row (by design, now guarded where it's read); a style line that did nothing removed. (Whether a stone where two sides meet needs both: yes, below.)
- **A third review pass** (10 findings, all handled; those that change what's shown, sent or counted with a test that failed before the fix): a SHINE Stone needing Lv. 270 reads back at 0 when the character's level goes back under it (it was read as if every level were met); a simulated SHINE Stone is drawn up to Lv. 16, the average past it (17 and up take thousands of attempts each: seconds of a Progress load); "a SHINE Stone at Lv. 10" tries each other SHINE Stone, not only the first; a wanted level under the level now can't be typed; a refused change puts the box back to what's saved; one more / one less are off while a change saves (quick clicks sent the same level twice); a level's error goes when another stone is picked; one shared rule for which classes have Erda Link; the links back to the core worked out once a load; Progress reads Erda Link with everything else, not after.
- **From the owner trying it again:** **a stone needs every stone linked to it on the core's side**, where the datamine says "one of" (Sentinel Rise (2) lit Damage Percentile (3) without All Stats (3); Destruction of Roan (2) left out Buff Duration (5); Boss Damage (2) came without Critical Damage (4)): four stones where two paths meet now need both (Abnormal Status Damage Boost (2), Damage Percentile (3), Boss Damage (2), Normal Enemy Damage (4)).
- **Tests:** the costs against the sheet's tabs and HEXA's tables, the SHINE Stones' averages against the sheet and a step worked by hand (and 20,000 simulated tries), the unlocking rules and the cheapest path on made-up trees, the API (paths, the question before lowering, wanted, owned, Progress), the page; `qa:check` gets an Erel Light. **No mutation run** (the owner: one full run after v6.5.0).

## v6.2.2: Quanah's short potential picker, the gloves, the Mapae at Lv. 160, on hand on Progress, and Normal Malefic Star first (2026-12-12)

Fixes from the owner using v6.2.0, planned with the owner (the picker, then talked through; the notes and every answer: `tempdata/next-fixes/NOTES.md`), then mockups of Progress and the Gear editor on the owner's data (`tempdata/next-fixes/mockups/v622.html`).
- **The Quanah Gear tab's potential picker: only the lines that matter** (the owner: it listed every line the item can roll, most of them useless). Ranks None, Unique and Legendary (Epic and Rare aren't worth typing: None counts its rank-ups from Rare); each line the item's useful lines at the values it can roll there (Nexon's tables): the class's main stat % and all stats % (Xenon's three stats; Demon Avenger's HP %, no all stats), a hat's cooldowns, the gloves' Crit Damage %; ATT % (Magic ATT % for mages), Boss Damage % and IED % on the weapon and secondary, ATT % and IED % on the emblems (they can't roll Boss). Each stat's lines together, the higher value first. "—" is any other line. A saved line the picker doesn't offer (or an Epic or Rare potential) reads as empty and is cleared on the next Save. The normal Gear pages are unchanged.
- **The gloves** (the owner): **Crit Damage % counts, and is their only prime line** (8% is worth about 30% of the main stat). Their goals: stage 2 a Crit Damage line, stage 3 one and another line that counts (Libae's "x / 8 at 22★ 3L" counts them there), the Eternal gloves' double prime **2 Crit Damage lines**, the Arcane gloves like stage 3. IED % is in the picker but never counts.
- **The Inspector's Mapae is Lv. 160** (checked in game by the owner): its item level box is gone, and it's no longer marked unconfirmed. Its double prime odds don't change (1 roll in 3,193, ~6,385 Fragments, at Lv. 140 and 160 alike: only the line values go up a point).
- **Progress: on hand / everything needed up to the end of the stage** (the owner: the "have" in stages 3 and 4 looked like Crystals on hand but was what earlier stages and boss runs were expected to give). Each resource's line: what's typed on hand, the same on every stage, over what the stages so far still need from the gear as it is now; **"from bosses ~X"** after it, what the stage's own boss runs drop (taken off its hours); **✓ only when nothing's left to need**. **Nothing farmed in an earlier stage is counted ahead** until it's typed as on hand, so the later stages read high until played (the owner agreed: on a fresh copy ~23 h of HEXA and ~50 h of Crystals in stage 4). HEXA fragments owned go to Sol Janus, then Sol Hecate, then the rest; their lines say the level and the fragments ("Lv. 12 / 20 · 3,000 / 1,800 frags").
- **The Pitched items: Normal Malefic Star first** (the owner): every Star run gives Mapae Fragments the double prime needs anyway, so an item goes to its own boss only when that boss is faster than Star for that one item (run time only, checked per boss) and the Silver on hand covers the average runs of every such item still missing (none the stage will farm is counted; what the Dawn runs take comes first). Until then Star; the bosses that take over once the box has given enough are on its line ("Normal Malefic Star · … · ~350 runs, then own bosses ~200 runs": "Their own bosses, later" is gone); a boss the Silver on hand covers now is named. Once the Mapae's double prime is done, each item goes the faster way, as before.
- **Every place naming the current version agrees, checked by a test** (the four `package.json` files, this file's latest entry, the handbook's "Now:", DESIGN.md's "as of"): the handbook said v6.2.0 and DESIGN.md v6.1.1. CLAUDE.md's "every version gets" list has the last two.
- **The handbook** updated for all of it (Features → Quanah Gear and Progress; Math → time remaining, upgrading, drops, simulation; the Roadmap). **PLAN.md:** the themed dropdowns noted as v11.5.0; v7.0.0's list of out-of-date notes brought up to date.
- **Not changed (the owner):** no note on Progress that an Erel Light's HEXA counts 0 h (v6.3.0 gives it its own tab).
- **From the owner trying it** (the QA copy): at 3-2 Normal Malefic Star dropped out with 5 Silver on hand, because the Silver the stage would farm (160 h for its Grindstones) was counted: only the Silver on hand counts now, as everything else in this version.
- **From the review pass** (10 findings: 8 fixed, 2 left; the two that change numbers or text with a test that failed before the fix): an own boss whose run time isn't typed no longer counts as taking no time (it beat Star, and the stage's hours became "—"); with no Star runs at all, the own bosses' line no longer calls them "the last" Pitched; the Dawn pieces' boss is chosen once a load; the picker's ranks are one list shared by the server and the page; a saved line is read once, not twice; out-of-date comments and an unused level parameter. **Left:** the server still saves any line the item can roll (the owner's choice: the page filters). (A third, the Silver estimate's rounds ending near a threshold, went with the estimate: only the Silver on hand counts now.)
- **Tests:** the plan's on hand, needs, boss drops, ✓ and HEXA order, the Star-first box planner and the stage's Pitched lines worked out by hand; the gloves' odds against every outcome of a roll; the picker's lists by item and class; the app's picker, lines and helpers; the version check. **No mutation run** (the owner; the full run after v6.3.0 stands).

## v6.2.1: the handbook's pages, written (2026-12-11)

Documentation only: no app code changes. Planned with the owner (the picker, a tab at a time), modelled on the owner's touhouAI site (MkDocs + Material).
- **The handbook** (`handbook/`, for a GitHub Pages site): 60 Markdown pages in five tabs. **Home**; **Features** (what every page shows and counts, Quanah its own folder with **About the event**); **Math** (how every number is worked out, with formulas, worked examples computed with the app's own functions, sources and checks); **How it's built** (the code, the API, Nexon's data, game figures, database, running it, testing, the rules); **Versions** (a hand-written **Roadmap**, and the Changelog and full design notes pulled in from `CHANGELOG.md` and `DESIGN.md`). `docs/` keeps the mockups, unpublished.
- **Checked:** every tab reviewed against the code (Math twice), every fix confirmed against the code; every link and heading link resolves.
- **No config yet** (the owner: Markdown only this time): `mkdocs.yml`, the look, the deploy workflow and pictures are the new **v7.0.0** (PLAN.md), so the pages aren't published yet.
- **PLAN.md:** v7.0.0 is the handbook going live; everything after it moved down one (the delayed changes v8, automatic stats v9, standalone calculators v10, extras v11, the server move v12), with what the config needs and the out-of-date notes the review found.
- **DESIGN.md and CHANGELOG.md** (now shown on the site): real character names taken out; Normal Star's runs per Eternal box start at 15 (DESIGN.md said empty); automatic stats is v9.

## v6.2.0: Quanah's Rates tab, every stage's goals, how each item is starred, and the time upgrading (2026-12-11)

Planned with the owner (the picker, then three rounds of mockups: `tempdata/v62/`), with research into the Star Force costs and the flames worth doing. What were v6.2.0 and v6.3.0 merged into one; Erel Light's own HEXA tab is the next one.
- **The Rates tab:** sessions logged (time, everything obtained) and what each place gives by all of its counted logs together: 3-2, 3-3, Battlesim for fragments and for EXP, and the 13 bosses (a run's time, what it gives, the runs each drop takes). Log, and All rates as cards. It never changes Settings.
- **Progress:** the level and %, and what's on hand (Crystals, tickets, Grindstones, Mapae Fragments) typed at the top; the days left in the event and the hours a day it takes, your own hours a day with the day it's done; 3-2 or 3-3 picked; 18/18 and the jewels as one box each (18/18's hours don't go down until it's done); short text everywhere.
- **Every stage's gear goals** (the owner), with **flame scores to reach**, and **the time upgrading**: Star Force, potential and flames each open to say what to do item by item, with taps, rolls or flames, Crystals and time.
- **What a section has over its needs goes on to the next** (Crystals, tickets, HEXA and Mapae Fragments; what the boss runs drop too). Stage 2's Crystals come from levelling Battlesim; Lv. 285 is section 3's.
- **How each item is starred** is picked on the Gear tab (a way to tap at each star, Safest, No Safeguard); **the copies its booms use up** are farmed, less those on hand; the Dawn pieces are farmed too (the Dawn ring from Chaos Guardian Angel Slime, new), from the boss that's fastest for the whole plan. The Gear tab's Crystals and time by item are filled in.
- **The weapon's and secondary's 3 lines take ATT and Boss %, mixed**; the secondary's double prime ATT only, or with at most so many Boss lines (a switch). The "Boss % counts" button, the build (NA / CN / EU), the skill lines and the jewels per piece are gone.
- **The Mapae's double prime by percentile:** the Fragments used typed, its hours to the next target (the average, then 70%, 75%, 80%… of players). Its 3 lines happen on the way (they were added on top).
- **The HEXA tab:** the hours of what's left at each activity's rate, and the fragments each step still needs, in place of its own "per hour" box.
- **Settings:** 3-2 and 3-3 apart (3-2 20% less to start); each boss's Crystals and Mapae Fragments a run, runs per Dawn piece and per Eternal box; a box for each way to tap, starting from masonym.dev's formula; the seconds a tap, roll and flame take; the flame goals with their scores; **each box back to its starting value** with one click. Settings saved before are read in the new shape.
- **The owner's own starting figures** (typed on a test copy and checked against what's published and how much each one changes): every boss's time a run and what it gives, every farm rate; Progress shows hours from the start. **Levelling from 260 to 281 is 2 h a level** (the owner), in place of one EXP rate for levels whose EXP differs 20 times over; EXP boxes take "2T" and show it.
- **From the review pass** (10 findings: 9 fixed, those that change numbers with a test that failed before the fix): the boss a Dawn piece is farmed from follows what's typed even with something else in the plan not typed or at 0 (it fell back to the first one listed); with a tap's cost not typed, its taps, booms and copies still count (only the cost is "—"); small rates on the Rates tab aren't rounded to 0 (0.033 a run); lines alike but for their cost no longer clash; Copies can be saved as soon as it's typed; the HEXA tab says when Settings can't load; the Gear board is worked out once a Progress load, not twice; two rules kept in one place each. **Left:** the old "Safeguard the easy Eternals" tick isn't carried over (never saved by the owner): each item is set on the Gear tab.
- **Tests:** the plan, goals, copies, percentiles and rates against figures worked out by hand; over 60 bugs planted in the new server code, each caught (the ones that got through at first got a test). **No mutation run** (the one-time exception: one full run at the end of v6.x.x, PLAN.md).

## v6.1.1: Quanah's goals, rates and Settings corrected (2026-12-11)

v6.1.0's code review (it ran after that version was committed) and what came up planning its fixes with the owner (the picker). All 10 findings were checked and real; 9 fixed, 1 closed.
- **Double prime means all three lines are right** (the owner): the Mapae needs 2 prime main stat lines and the third main stat too, no all stats % (which still counts toward 3L). Any third line counted until now: ~740 Mapae Fragments on average where it's ~6,400 (1 roll in 3,193). **Done or not**, on the Gear tab and Progress, with no count of its lines (a potential is a full new roll each time).
- **Sol Janus and Sol Hecate by level** ("12 / 20"), with the hours of the levels left: Janus at levelling Battlesim's rate (as before); **Hecate at 3-2 / 3-3's, one of section 3's overlapping farming needs** (was fragment-focused Battlesim, added on top). **Fragments owned come off the rest of the HEXA only**, whose figure was too small: it took off all of Janus's and Hecate's levels to 20 even when they weren't in it, and its start was smaller the more you owned.
- **Rank-ups counted once, and never skipped:** the Mapae's double prime counted section 3's again; a piece with its 2 lines at Unique was taken as Legendary in section 3 (~400 Crystals a Libae piece).
- **3-2 / 3-3's starting rates** (the owner): 8,000 Crystals, 20 Silver tickets and 4 Mapae Fragments an hour (3,568, 29 and 59 were from a test before a patch). **A migration** changes saved Settings too, only where a number is still exactly the old one.
- **"never"** where nothing typed in Settings can give what's needed (a rate of 0), "—" only where something isn't typed yet; 0 Mapae Fragments a Normal Star run is just longer farming.
- **Settings:** an emptied rate stays empty (it went back to its starting figure); a box that must have a number goes back to the saved one when emptied or out of range (it kept showing what wasn't saved). **Quick edits on Settings and Progress all count** (one could be lost).
- **The boss lines' tickets follow Settings**, and the bosses' names are kept once (`gameFigures/quanah.ts`, `GET /api/quanah/bosses`). A section shows only the activities it has. **The HEXA page keeps Full order** when switching characters. The simulated players are worked out once a load, not twice, and not again when the window comes back.
- **Found while building, fixed too:** the Mapae's extra Normal Star runs ignored spare Gold tickets on hand and the fragments from farming the bosses' Gold; with the Mapae's star costs not typed, section 3 showed hours without them instead of "—".
- **From the review pass** (9 findings: 7 fixed, 1 in part, 1 for v6.2.0; those that change numbers or saving with a test that failed before the fix): the 90% is "never" only when over 1 in 10 simulated players never get there (one was enough); a Mapae not obtained counts from nothing, whatever lines are still typed on it; with the Mapae Fragments rate emptied, hours that need it are "—" (it counted as 0); the % is "—", not "never", when only the whole from the start can't be reached; a section's whole is never less than what's left; Settings loads again when the window comes back (another tab may have changed it; Progress doesn't, so as not to be worked out each time); the activity boxes fill their row; unused code removed. **For v6.2.0:** section 3's spare Mapae Fragments carried into post-endgame (it needs what's on hand typed).
- **Closed, no change:** Star Force costs are rounded to whole numbers, as the game does (the owner).
- **Planned:** v6.2.0: the rates calculator, how long the gear takes to upgrade, 18/18 typed as one box, what's on hand, what farming gives carried over between sections, Lv. 285 in section 3, and the ideal endgame targets (PLAN.md).
- **Tests:** every fix's tests fail on the old code (seen before the fix, or with the old bug put back); double prime's chance checked against every outcome of a roll; `qa:check` gets each change. **No mutation run** (the one-time exception: one full run at the end of v6.x.x, PLAN.md).

## v6.1.0: Quanah's Progress, HEXA and Settings tabs, and the planner (2026-12-09)

- **Planned with the owner** (the picker, then mockups: D2, stacked blocks; `tempdata/v61/PLANNING.md`). What were v6.1.0–v6.3.0 merged into one (the owner: Progress needs HEXA and the hours from the start). Event mode's rail: **Progress, Gear, HEXA, Settings**; the Event tab opens Progress.
- **The Progress tab:** % complete and the hours left by hours, the 90% (9 in 10 players done by), the level and the tickets on hand typed at the top; a bar with a stretch and tick per section; the four sections (18/18, Lv. 281, 3-2 / 3-3 farming, post-endgame) on the left, the picked one on the right as Farming / Bossing / Battlesim blocks, a line per need ("name · have / need · hours"), each linking to where it's counted; the orbs and 18/18's hours typed; Dimensional Skills (a side goal) under the sections.
- **The planner** (`calc/quanahPlan.ts`): Star Force with Quanah's typed costs and each kind's way (Pitched and the Eternal gloves, cape and shoes Safeguarded 4-4-4-4; the easy Eternals too when ticked); potential like a Bright Cube; **the Pitched items by the faster way for each set still missing** (Normal Malefic Star's random box of 7 or each item's own boss with Silver, worked out exactly over every set), Extreme Kalos, Extreme Lotus, Extreme Black Mage and Chosen Seren; the Mapae's Fragments with extra Star runs when farming isn't enough; the levels from the EXP table. The average from the means, the 90% from 600 simulated players.
- **The HEXA tab:** the whole HEXA page for the Quanah character, saved apart from the roster's, its fragments owned and an hour of farming (so "how long" is in hours).
- **The Settings tab** (two tabs, numbers only, one set kept when the character is deleted): the farm rates by activity (EXP included), a row per boss (tickets, runs per drop, its time a run as m:ss), Normal Star's Mapae Fragments, the easy Eternals' Safeguard, Grindstones a ring; the costs: Star Force a tap per star for Lv. 140, 160, 200 and 250 and the Mapae, a cube 20, a flame 10, a Mapae roll 2 (typed from the game: the owner).
- **Event mode's boxes are solid** (the owner: the art behind made them hard to read; the normal pages unchanged).
- **Found while building, fixed, each with a test that failed on the old code:** section 3 counted Libae's Star Force from 0★ again and the rank-ups to Legendary twice (it now starts where section 2 leaves the item); the Settings boxes reset on each key pressed, and the Progress boxes sent a value twice; 9.96 h showed as "10.0 h" (also on the HEXA page), 59.6 s as "0:60".
- **Planned:** v6.2.0, the ideal endgame targets (the owner: the Pitched items, the Eternals, weapon, secondary and emblem at 22★ where they can be, and double prime), and there the Gear tab's hours by item (still "—").
- **The code review** ran after this version was committed (the owner, for once): its findings go to v6.1.1.
- **A migration:** the `QuanahSettings`, `QuanahProgress` and `QuanahHexa` tables.
- **Tests:** server (the planner worked out by hand: the box planner's choices and runs, each section's hours, the Mapae's extra runs, the 90% against 100 × ln 10; every API rule), the app's (the display functions, the three tabs, the rail), both time zones; `qa:check` gets the three tabs, the solid boxes and the narrow window. **No mutation run** (the one-time exception: one full run at the end of v6.x.x, PLAN.md).

## v6.0.0: Event World Quanah: event mode and the Quanah Gear tab (2026-12-09)

- **Event mode** (planned with the owner: the picker, then mockups A–E: B, tables): an **Event** tab above the EXP table swaps the rail to the event's own (**Quanah**, its pages as they're built: **Gear** for now; **Themes**; **Back** to the normal app). Quanah is the next versions' work (v6.0.0–v6.3.0); the delayed work from v4.x and v5.x moved to v7.x.x, the old v6–v9 to v8–v11 (PLAN.md, 2026-12-09).
- **The Quanah character:** one, typed by hand (name, class, level 260–300, build NA / CN / EU), never sent to Nexon and never on the normal pages; Delete asks first, in the page.
- **The Gear tab:** every item the character's progress needs, in a table per section: **In Quanah** (Libae's Supercharged 8, the class's Princess No secondary and Gold class emblem, the 10 Pitched in its versions, the Dawn set with its button, the Inspector's Mapae, Restraint and Continuous by level) and **Post Quanah** (the Eternal pieces, or Eternal and Arcane Umbra with the Arcane button; an Arcane weapon for after the leap). A row per item (stars, the potential lines that count as dots, the flame score, Libae's skill lines against the build and its max-level jewels, hours left), each opening its editor under it (Save / Cancel). Hours, Quanah Crystals and Mapae Fragments show "—" until v6.3.0 works them out (each section's at its top right, the total above).
- **Which lines count** (the owner): the class's main stat % (prime at the Legendary value) and Legendary all stats % on armor and accessories, a hat's cooldown lines too, as prime (−1 s and −2 s alike); ATT % (Magic ATT %) on the weapon, secondary and emblem, Boss Damage % too with its button. Libae's gear to 30★, everything that can leave Quanah to 22★ (Nexon). The Mapae's lines follow its item level (Lv. 140 assumed, unconfirmed: a box on it).
- **Research** (`tempdata/v60/RESEARCH.md`): Nexon's event page and Maple Memo (no costs published; enhancing "follows Heroic World specifications"), Shapaz and Dormi's guide and The Quanah Files (trusted by the owner); the cost leads for v6.3.0.
- **The class emblems:** `scripts/emblem-data.mjs` (new, by hand) reads the wiki's Emblem/Classes pages into `gameFigures/class-emblems.json` (each class's top emblem, all 54 classes) and downloads their pictures; the normal Equipment page's list is unchanged.
- **From the review pass** (10 findings, all handled; each fix with a test that failed on the old code): two of the buttons clicked quickly no longer undo each other; the character form and an open item editor keep what's typed when the board reloads; a changed Mapae level fits the picked lines to its new level (and the editor no longer flashes "Loading…" each keystroke); the item options keep a saved Mapae level or weapon attack when none is sent; on a narrow window event mode's pages pop up from the bar; each item is looked up from one list; a shared helper for a job's branches. **Two of the owner's calls:** only Legendary- or Unique-value lines count (an Epic item's 6% lines don't); **the class can't change** once the character is made (delete it and make it again).
- **From the owner trying it:** the rail scrolls when it's taller than the window (the Event tab made it longer, so a short window couldn't reach Themes); **a picked flame keeps its colour under the pointer** (the hover style won over it, on the Equipment page's flame grid too).
- **A migration:** the `QuanahCharacter` and `QuanahItem` tables.
- **Tests:** server (the item lists, the line rules and the build's lines by hand, every API rule, the flame score worked out by hand), the app's (the wording, the rail, the page), both time zones; `qa:check` gets event mode and the Gear tab (452 checks). **No mutation run** (the one-time exception: one full run at the end of v6.x.x, PLAN.md).

## v5.1.0: each boss's drops on the Stats page (2026-12-05)

- **The Boss clear details end with the boss's drops** (planned with the owner; mockups A–E: A, one row of tiles, with corner badges): a picture each in one row (the crystal, the equipment, boxes, materials, Sol Erda Energy), the count in a tile's corner and a dot for personal, the name and the rest on hover; **the crystal's meso solo under the rate** ("Crystal 1.30B solo", the Bosses page's price × 5). Champion and Destiny modes show their base difficulty's drops.
- **GMS's drops, not Korea's** (the owner): every list from Nexon's GMS patch notes and the GMS wiki (`gameFigures/bossDrops.ts`, as of v.272). They differ a lot from MapleScouter's KMS lists: no Soul Ether, the Vestige of Erion Coupon, GMS's names for the Eternal boxes and fragments (and fewer fragments on Heroic), no Chaos Pitched box as a drop, GMS-only drops (AbsoLab and Arcane Umbra boxes, the Green Jade ring box, the Whisper Crystals, Damaged Black Heart). Left out (the owner): Soul Shards, Hard Cubes, Mayrin's meso pouch. Marked unconfirmed on hover: Malefic Star's Sol Erda Energy, Mayrin's split by difficulty.
- **The pictures:** MapleScouter's reward pictures from the owner's captures (`scripts/maplescouter-icons.mjs` now copies them too), and the GMS-only items' from the GMS wiki (`npx tsx scripts/drop-icons.ts`, new), by hand, never in git.
- **Tests:** the lists against the Boss clear figures, the Bosses page's prices and v5.0.0's pitched items; the Stats API's drops, crystal and pictures; the page's tiles, corners and hover; `qa:check` gets the drops (431 checks). Mutation testing: still the full run before v6 (PLAN.md).
- **From trying it** (the owner, on the QA copy): hovering a drop seemed to do nothing (the browser's own tooltip waits a still second): it now shows **the app's own tooltip at once**, a fact a line, on hover or keyboard focus. The other hover texts (the Pitched grid's boxes, the boss tiles) stay the browser's (the owner).
- **From the review pass** (10 findings, 6 fixed, each with a test failing on the old code): Champion and Destiny modes name the difficulty whose drops and crystal they're taken to give ("Hard Seren's"), marked as assumed (no GMS source says); Mayrin's drops say "solo boss" (not "each party member"); the pictures are shown at their own size, a bigger one (Sol Erda Energy's) shrunk smoothly instead of pixelated; the tiles can be reached with the keyboard; the server reads a boss's name from its key and the pictures folder only when there are bosses; two comments named the wrong script. Not changed: the details on hover only (the owner's choice: no text beside the pictures), the drops sent with every Stats answer (~35 KB on this Mac), the Guardian Angel Ring's picture (MapleScouter's ring is the Dawn one, another item), and mutation testing (the owner postponed it to one full run before v6).
- **Planned:** boss and checklist history moves to v5.2.0 (the owner).

## v5.0.0: Pitched items and the weekly drop log (2026-12-05)

- **A new Pitched tab** (after Bosses), planned with the owner (questions with the picker, mockups A–G: C's grid, G's log):
  - **The grid:** each character's Pitched Boss items (10: the set without Black Heart), under their bosses in game order, each with its difficulties and its cost in Pitched Whisper Crystals; Cursed Spellbook and Mitra's Rage in the character's own version (Xenon and Demon Avenger: the owner's picks). A box ticks at once (orange ~), and goes green ✓ once how and when it was got is set (its details: the day, Boss drop / Crafted / Mystic Frontier box / Challenger box, which boss). Counts per character and item, and a typed Crystals box per character.
  - **The drop log:** one character at a time, a line per week (newest first): the pitched items that dropped, by name, the week's clears (the Bosses page's ticks of the pitched bosses, read only, made since v5.0.0; and clears added here), + Drop, Add a clear…, and the totals per boss. Logging an item the character doesn't have asks whether to tick it in the grid; a boss drop saved in the grid is logged too, and follows it.
  - **GMS's drops and costs, from Nexon's patch notes** (v.260, v.264, v.272): several differ from what's often said (Total Control from Extreme Lotus only, Magic Eyepatch from Hard Damien, the Earring from Hard Darknell, Endless Terror from Chaos Gloom, Genesis Badge from Black Mage, Mitra's Rage from Seren).
- **Two migrations:** the Pitched tables, the log starting for the owners already there when it runs (Bosses ticks made earlier don't count, the owner); then which drops and clears the grid made.
- **The page asks in its own dialogs**, never the browser's pop-up (the owner).
- **From trying it** (the owner, on the QA copy): the boxes' colours, the page's own questions, grid drops logged too, the question darkening the whole page. **From the click-through:** the details box and the week's menus were clipped by their scrolling lists, and saving a drop or a clear showed an error though it saved (an empty 201: now 204 like the other saves).
- **From the review pass** (10 findings, 8 fixed, each with a test failing on the old code): one rule for a week's clear of a boss (a Normal Lotus tick could block a Hard Lotus drop saved in the grid); Black Mage ticked twice in a boss week (two months) counts once, the earlier (the owner); removing a grid-logged drop in the log takes its added clear too; an item whose drop was logged in the log isn't logged twice when its day changes in the grid (the owner); details sent without a day keep the saved day; a fresh install's log starts with its first character (the owner); the Crystals box goes back to the saved count when a number can't be saved. Not changed: each log edit reads the character's whole log (a few rows a week; one rule for every check).
- **From a second review pass** (the owner asked for one; 10 findings, 9 fixed, each with a test failing on the old code): the grid touches the log only when an item's drop changes (its boss, difficulty or week), so **a drop removed in the log stays removed** when the same details are saved again (the owner), and only the item's own earlier drop in the log stops a second copy (an unrelated one blocked it); **a Bosses tick of any difficulty takes that week** (Normal Lotus refuses a Hard Lotus clear or grid drop: one difficulty a week); **Black Mage clears once a month** in the log too; the details box and the week's menus are drawn at the page's top level (a blurred section can shift fixed boxes in some browsers), **one menu open at a time** (a click outside closes it; listeners only while open), the page scrolling under the "Remove …?" question no longer closes it, and menus are placed without the scrollbar's width; the grid's clean-up rule is written once. Not changed: the review's reading that the details box was misplaced in Chrome (it wasn't, in the screenshots; made safe anyway).
- **Tests:** server (the figures against the gear list and boss list, the maths by hand, every API rule, the migration), the app's (the wording, the page), both time zones; `qa:check` gets the Pitched page (426 checks). **Mutation testing was postponed by the owner**: a full run before any version after v5.x.x (PLAN.md).
- **Planned for later** (PLAN.md): whether a character can clear the boss for an item it's missing; the newer bosses' drops (Grindstones, the Brilliant set, hammers); each boss's drops on the Stats page (moved out of v5.0.0).

## v4.6.2: the boss clear rates, as MapleScouter's (2026-11-19)

- **Our boss clear rates were ~1% too high** (Ren +1.1–1.2%, Lethe +1.07% median against MapleScouter's): the boss figures were fitted from MapleScouter's raw damage, but the app adds our cooldown bonus before turning damage into a score (+0.70% at 1 s), so every rate came out high by it. Three calculations confirmed MapleScouter's rates count cooldown too (Ren's base at 0 / 1 / 2 s: the same damage, the score and every rate with it). Now the fitting adds the bonus as the app does, and the boss figures are rebuilt from the same answers (every boss's ×0.990): **Ren within ~0.25%, Lethe ~0.1%, end-game sheets ~0.4%.** A test holds the app's own rates for a captured sheet to MapleScouter's (it was 1.07% off).
- **Night Walker is still +0.8%:** its 300% curve and Ascent share aren't measured yet (its 300% bosses are all +0.79%; the Ascent-affected 380% ones −2 to −6%). For its class measurements (PLAN.md).

## v4.6.1: the boss list in MapleScouter's order (2026-11-19)

- **The boss clears are in MapleScouter's own order again** (the owner noticed Normal Mayrin after Normal Will): the order came from mapledoro's copy of MapleScouter's boss table, which had Mayrin added at its end (now Hard Mayrin after Normal Adversary, Normal Mayrin after Champion Black Mage, as MapleScouter) and a few bosses a place or two off (Normal Bardrix before Hard Kaling, and so on). The boss script now takes the order from MapleScouter's newest answer (every answer lists every boss) and reports a boss its list doesn't have. Only the order changed: every boss's figures, the corrections and the HP are as before. A test holds the list to MapleScouter's (its answer of 2026-11-18).
- **Planned for later:** a Curve view on the Stats page, after every class is measured (the owner).

## v4.6.0: our damage, recalibrated against MapleScouter (2026-11-19)

- **Our damage is MapleScouter's again for Ren, Lethe and Night Walker:** every saved answer within 0.1% (101 of them, held-out check sheets included), but three within 0.2% (Lethe's two mixed-HEXA check sheets, Ren's weakest v4.5.0 curve sheet). Their scores followed: Ren's was ~0.5% off, Lethe's ~0.5% too; now within ~0.15%. Our formula was mapledoro's copy of MapleScouter's (October); MapleScouter changed since (v.272, and again in November) and no longer sends its figures, so they were measured from its answers: six sessions in the owner's Chrome (the owner watching, about one a minute, 61 calculations on made-up sheets; two "are you human" checks the owner cleared), each changing one thing, each answer's efficiencies giving MapleScouter's total for every group.
- **For every class:**
  - **The Advanced Stat Potion is +30 main and secondary stat, no damage** (we gave it +3% damage, and counted its stat even with it off: mapledoro's figures had it inside each class's hidden stat).
  - **Illium's link is counted by class** (it stacks as you move): Ren and Lethe 7 / 10 / 13 by level (double ours), Night Walker 3.5 / 5 / 6.5; the classes not measured keep mapledoro's 3.5 / 5 / 6.5 until they are.
  - **Angelic Buster's link is the class's own** (Ren 24.45, Lethe 25.26, Night Walker 26.66 at level 2), and **the only thing buff duration changes**; a class not measured gets the measured classes' average.
  - **The Artifact's Final Attack is damage %** (1.416 per 30), not final damage.
  - MapleScouter's 380% boss keeps ~0.2% more of its defense than mapledoro's figures said.
  - Checked and the same as ours: the guild skills, Sayram, Sparkling Red Star, Guild Blessing, Urus, MVP, Great Hero, Champion's Renown, the Ark, Kain, Cadena, Thief and Magician links at every level, HEXA at 0, level, Liberation, elemental resistance, cooldown %, Combat Orders, the Weapon Jump Ring and the extra target (still nothing).
- **Each measured class's own figures** (`npx tsx scripts/class-data.mjs` fits them from the answers into `measured-classes.json`, laid over mapledoro's): Ren's own damage % is ~20.4% (mapledoro's 3.6%; the wiki's always-on passives give 20–21%), Lethe's 64.6% (50.7%), Night Walker's 56.5% (43.4%); Lethe's Ring of Restraint at level 5 (Ren's borrowed was 0.8 ATT % too much); each class's scale.
- **Lethe's HEXA follows MapleScouter's own calculation:** her figures came from its HEXA order, which turned out 0.15–1.2% off its calculation at levels 1–25 (and gave nothing to the levels inside its jumps: 2.2% under at level 10). Now each level is scaled to the calculation (measured with every core at 1, 5, 10, 15, 20, 25); two held-out mixed sheets within 0.16%. **Her HEXA page's order is MapleScouter's own**, its gains worked out from her figures. mapledoro's Lethe figures, checked too, were 2–7% off.
- **At the bottom of the Stats page,** a line for the class's figures: measured against MapleScouter, or mapledoro's, as of their day.
- **A drift check:** every MapleScouter session starts by re-sending a saved sheet (all six matched the first to every digit; 60 answers saved, one lost when the page stopped answering).
- **From the review pass** (10 findings, 7 fixed): a kept HEXA order that doesn't start from the free levels is built instead of dropping its nodes (and the HEXA script refuses one); the HEXA script refuses figures where the per-level scaling would make a level lose damage; the potion's check allows mapledoro's float noise; a class with no per-buff-duration figure can't turn the shared Angelic Buster share into NaN; stale comments; the Illium tables aren't copied on every calculation. Decided with the owner: **Illium's doubled link only for the classes measured** (the rest keep mapledoro's until measured). Not changed: the mapledoro reference test now covers only the rules still mapledoro's (the changed ones have their own tests, on an unmeasured class too), and buff duration only through Angelic Buster's link (measured on all three classes).
- **Mutation testing: 100%** on the six changed files (the Stats and HEXA maths, figures and services). Its 8 survivors: three tests added (a HEXA step that goes nowhere, the potion check at its edge), a dead line removed (the potion's old damage), three marked (two lines that only cache, an old one about levels past 30). With two workers a test worker crashed (a segfault, only under Stryker, never in a plain run: three clean ones); one worker worked, once after a retry (PLAN.md).
- **Still to do** (PLAN.md): the other classes (3 calculations each, with their curve sessions); Lethe's HEXA core by core; Ren's one +0.12% sheet; one Lethe sheet MapleScouter contradicts itself on (Mastery 2 at 2).
- **Planned:** the Star Force steps and 1 s of cooldown move to v4.7.0.

## v4.5.0: the score curves, measured from MapleScouter (2026-11-18)

- **Weak characters' scores are right now:** below ~25,000 our scores were up to ~19% too high (mapledoro's curves only guess under their first point, 24,704). Now within ~1% of MapleScouter on every class we have its answers for, where our damage matches.
  - **Ren and Lethe's curves are measured from MapleScouter's own answers**, from ~1,500 to ~180,000 (end-game scores reach 140,000–160,000; mapledoro's curves stopped at 155,498): within 0.1% of MapleScouter from 60,000 to 160,000, 0.5% below.
  - **Every other class: mapledoro's curve from 33,228 up, and below it a shape every class shares** (found on 18 classes), **fitted to the class's own MapleScouter answers where we have them** (18 classes: mapledoro's value at 33,228 was 1–4% off for most). The rest: the shape on mapledoro's value.
  - Every MapleScouter answer turned out to carry points on its class's curve (its "growth graph": the damage at ± 5,000 / 10,000 / 20,000), in the owner's captures too. Its damage figures leave out the skill-cooldown bonus its score counts: with ours added, mapledoro's curves for Ren, Lethe and Zero already matched MapleScouter within 0.05% from 60,000 up (not the 0.5–0.9% gap they first seemed to have).
  - `npx tsx scripts/curve-data.mjs` rebuilds them (`score-curves.json`, laid over mapledoro's figures, so rebuilding those keeps them).
- **The boss figures are rebuilt on the new curves** (a boss's cut is a score, turned into damage through the curve): from Ren and Lethe's Ascent-free answers, the rates moved a median 0.15% (at most 1.0%). A new boss round on Lethe, Demon Avenger, Xenon, Zero and Mechanic: Lethe within 0.1%, Zero 0.5%; Xenon and Mechanic ~4% off from their curves (not measured yet), so left out of the rebuild, with Demon Avenger and Zero (just past the 3% the rebuild allows: Lotus Normal, Hard Mayrin). The rebuild script takes saved answers and `--leave-out`.
- **At the very bottom of the Stats page,** under every view, where the score curve comes from (measured, fitted, or mapledoro's with the shared shape) and the boss figures (GMS v.272), each with the day rebuilt. The boss line was under the tiles.
- **MapleScouter, checked by Claude in the owner's Chrome** (the owner watching): a walkthrough of the site (19 calculations) and a session (13), about one a minute, no rate limit. Each sheet was aimed with our own engine (within 0.15–0.46% of its target for Ren, Lethe and Zero). From now on only with the owner's OK each session, through its page (CLAUDE.md).
- **From the review pass** (10 findings, 6 fixed): the curve script would have crashed for a class measured to between 170,000 and 180,000 (its points now stop at the last measured one, and the curve goes on straight); it reads the cooldown table at the score before the bonus, as the app does (no change at 1 s); the boss script refuses a `--leave-out` with no class or a misspelled one, and a saved answer that doesn't say what it had on, and dates its source with the saved answers too; a fitted class's 300% low end is now tested (Night Walker); the page test checks the sources block is the last thing on the page. Not changed: a bend above 33,228 for fitted classes (checked: the slopes rise smoothly; the 1.0–1.4% between 39,000 and 47,000 for a few is mapledoro's curve there, as before the fit), the boss line for a job the page doesn't work out (the whole block is hidden with the rest of the page already), and the curves file copying mapledoro's points past 33,228 (rebuild it after `stats-data.mjs`, as CLAUDE.md says; a test fails if they differ).
- **Mutation testing: 100%** on both changed files (the Stats figures' loader and the Stats service): its one survivor, an old line (the Stats figures' day in the board's source), now has a test. Two boss tests needed the new figures: the reference fixture rebuilt, and the "exactly at the solo cut" test tries a few sheets (with these figures no damage lands its first sheet exactly on the cut); it still fails when the cut check is broken. One Symbols tab test (untouched) failed once in a full run and passed on every rerun.
- **The full check** (our score, damage, boss rates and stat efficiencies against MapleScouter's, on 52 answers) found gaps for a later version: our damage (Ren about −1%, Lethe +1–1.6%; a few classes more), Night Walker's boss rates +2%, the boss-damage efficiency +1–2%, Xenon and Mechanic on end-game sheets (PLAN.md).

## v4.4.0: the boss clears for v.272, Mayrin, and Cooldown Not Applied (2026-11-17)

- **The boss clears are GMS v.272's:**
  - **From mapledoro's v.272 table** (15–16 Nov): no boss's cut changed; their difficulty rates did (most a little easier; **Hard Black Mage about 2.2× easier**, from v.272's ~64.9% HP cut, checked against the patch notes).
  - **Then corrected from MapleScouter's own answers**: mapledoro's table read most current bosses 5–20% harder than MapleScouter's live rates for the owner's two captured sheets (Lethe and Ren). For each boss, the rebuild works out what its rate needs for our calculation, given MapleScouter's own damage figures, to land on MapleScouter's rate; the two classes agree to a median 0.2% (at most 1.4%), and the rebuild refuses anything under two classes or past 3% apart. MapleScouter's rates are now matched within 1.5% on every boss for the kept Lethe sheet.
  - **Champion Black Mage** comes straight from the figures (Hard × 0.75 in MapleScouter's own numbers since v.272); our own correction is gone.
  - **Mayrin's figures are in the table like every boss's** (mapledoro's, from a second class, then corrected like the rest), where MapleScouter's list places it; still on Challenger characters only (the owner). Hard lets you in from level 280. Normal Kai is left out.
  - **A line under the tiles** says which figures they are: "Boss figures: GMS v.272, as of" the day we rebuilt them.
  - The bosses' HP per phase came from the owner's capture of MapleScouter's results page (no Boss Info capture needed): unchanged by v.272.
- **Cooldown Skip is "Cooldown Not Applied"**, the game's name, and **at most 27.5%** (MapleScouter's). Any box typed past its limit now says "At most …" under it until it's typed in again.
- **Power of the Adversary's picture** (MapleScouter's), from the owner's captures.
- Ursus's source note says 1 entry a day (v.272; it was already counted once).
- **From the review pass** (10 findings, 9 fixed): a sheet saved with Cooldown Not Applied over 27.5 would have read as the defaults (and the next save kept them); it now reads with 27.5 and the rest kept. The rebuild now needs two classes' rates for every boss (not just overall), counts a calculation recorded twice once, refuses a rate that isn't a positive number, skips Challenger-mode sheets, takes the patch it's for (`--patch`, shown on the page) and leaves out only Normal Kai. The "At most" note goes with the value it was about (Reset to saved clears it) and shows only in the sheet's fields. Tidying: an unused parameter, the plan's finished section and an old command. Not changed: the test against MapleScouter's rates uses a sheet the corrections came from (there's no third sheet without an Ascent core; the rebuild's two-class agreement is the real check).
- **Mutation testing: 100%** on every changed file (the boss clears' maths and figures, the Stats service, the shared rules); its two survivors: a test now checks every Champion's HP, and one marked (an exact tie between the two scales, where either is as small a change). The new tests were each seen to fail with their fix taken out.
- **The after-patch routine** (CLAUDE.md): read the patch notes first and change only what they touch; the EXP table only when the EXP needed to level changes.
- **Planned:** v4.5.0 for every class's score curve below ~33,000 (our scores up to ~19% too high under ~25,000, found from the owner's captures) and checking our scores against MapleScouter's; the Star Force steps move to v4.6.0.

## v4.3.0: Lethe's Stats and HEXA, and v.272's weekly changes (2026-11-17)

- **Lethe is worked out like every class:**
  - **Her HEXA page:** the order built from her figures, with final damage on every step, the priority and the totals; her nodes by the wiki's names (the Masteries by their first skill, as for every job; the 3rd Common node "Demonic Wroth", the game's spelling). The Discord's written order is gone.
  - **Her HEXA figures are MapleScouter's own**, from its HEXA order for her in the owner's capture of its HEXA page: each step's damage gives her nodes' figures at every level it stops at (mapledoro, from its v.272 update of 2026-11-16, had only her level 0, its own estimate; with Ren's shape for the rest, her order came out 0.44 of a level a node from MapleScouter's on average and, as the owner noticed, far from the Discord's). Now MapleScouter's figure after each of its 186 steps exactly, and her order 0.115 of a level a node from its (Majeure, Dread Knight, Assize, Sol Hecate first, as MapleScouter). `node scripts/hexa-data.mjs [captures…]` reads such captures; what they give is kept in `hexa-scouter-orders.json`.
  - **Her Stats page:** the score, boss clears and stat efficiency (it said she wasn't supported), from mapledoro's v.272 figures for her, checked against its engine on 6 random sheets like the other classes.
  - The HEXA and Stats rebuilds changed no other class's figures.
- **GMS v.272's weekly changes:**
  - **Bosses:** Hard Hilla, Chaos Pink Bean and Normal Cygnus are daily bosses now and Easy Cygnus is gone, so they've left the weekly crystal list (25 weekly bosses and Black Mage). Their plans were removed; past clears are kept.
  - **HEXA:** the Epic Dungeons give **50 / 65 / 80** fragments a week (High Mountain, Angler Company, Nightmare Paradise; 40 / 55 / 70 before).
  - **Symbols:** the Arcane River weekly quest is **once a week for 240 symbols**: a **Weekly tick box** on each Arcane card (it was a 0–3 dropdown of 80-symbol clears). Saved clears became ticked.
  - **Checklist:** **Extreme Monster Parker** (Lv. 260+, Monster Park 5 times, 2 characters per world) replaces Monster Park Extreme. Characters planned for Monster Park Extreme plan the quest now, and their ticks from v.272's first week on count for it (so the 2-per-world limit is right); earlier weeks' stay as history.
- **The HEXA rebuild script** reads the wiki's renamed sections ("6th Job Skills", formerly "HEXA Skills"); it couldn't read any job's node names.
- **From the review pass** (8 findings, 5 fixed): this week's Monster Park Extreme ticks would have stayed under the old task, leaving the new quest's world limit unused; a test that Lethe's Stats page works; an old plan line, a comment and a source label brought up to date. Not changed: two leftovers from v4.1.0 (a source text the page doesn't show, a step type the tests use). (It also noted Lethe's in-between HEXA levels following Ren's shape; the owner's capture of MapleScouter's order replaced them, above.)
- **From a second review pass** (after Lethe's MapleScouter figures; 9 findings, 7 fixed): the HEXA script refuses a capture it can't read safely (a class whose cores pair or multiply, like Hoyoung's; an order without MapleScouter's calculation at its starting levels, which would have lost the first step's figure) instead of writing figures that don't match MapleScouter's, and reads answers a browser saved base64-encoded; `weeklyPerClear` renamed `weeklyQuest` (one quest a week now); stale lines in the changelog, the plan and the design notes. Not changed: this week's ticks of the bosses that became daily stay (real clears; the list ignores bosses it doesn't have), and the HEXA page's source text (not shown).
- **Mutation testing: 100%** on every changed file (server, shared and the app's symbols maths), nothing left uncaught, and again (forced) on the three files the second review's rename touched; the migration's three parts and the new page checks were each broken by hand to see their tests fail.

## v4.2.0: Challenger World, Lethe and Mayrin (2026-11-10)

- **Challenger World, a third world** next to Kronos and Hyperion (layout A of five mockups), on every page with a world switch. Heroic like them (final damage, 5× crystals, the same weekly limits). **Its characters aren't in Nexon's rankings, so they're added and kept up to date by hand and never sent to Nexon** (no search, and the 4-hour refresh skips them).
  - **Adding:** name, class and level. The class box is a list you can type into: typing filters and sorts it, ▾ shows every class, the arrow keys and Enter (or a click, or typing a class's whole name) pick one. A name already there is refused before sending.
  - **The card:** a blank picture, the class and world, the level; no EXP bar, ranks or Legion. **Change level** (a lower level asks first: "Save anyway"; the same level saves nothing) and **Rename…**. The class can't change.
  - **Below it, instead of the EXP chart and Time to level:** a note, and **the levels as typed**, a step line with a dot on each day one was typed, with the 7 / 14 / 30 / 90 days buttons.
- **The Checklist's own tasks pick any of the three worlds**, several at once (a new task starts with the world being looked at). Tasks that were on "Both" became Kronos and Hyperion. Per-account limits count Challenger characters too.
- **Lethe** (v.272's new Magician): in the class list; **its HEXA page with its own nodes and pictures, following the Lethe Discord's order** (the owner's; two slips in its text fixed from the picture; Void Origin, GMS's 3rd Skill node on Dec 16, left out), with no final damage shown until mapledoro has Lethe's figures; **its gear** (Fafnir, AbsoLab, Arcane Umbra, Genesis and Destiny Dominiums; the Nox, Frozen Intempestus and Princess No Quills; Astra Quill once the wiki has its page). Its Stats page says it isn't supported yet.
- **Mayrin** (Challenger Season 4's boss, Normal and Hard) in Challenger characters' boss clears, its score needed worked back from MapleScouter's results for the owner's Ren (the owner's captures). Everyone else's scores are as before (MapleScouter's Challenger mode wasn't used: it couldn't be worked out exactly).
- **The gear list rebuilt from the wiki:** the wiki renamed its boss-drop tag ("FlameAdvantaged"), which would have turned every boss item's flames to normal; the script reads both names. **Sanguinary Spirit** (a Brilliant Boss eye accessory, GMS from v.272) joins the list.
- **A missing picture is a blank box** everywhere (it was a grey figure).
- **Found by the click-through:** picking a class crashed the page in Chrome, not in the tests: Chrome's `scrollIntoView` now returns a promise, which React took as a clean-up to call. Fixed, and the app tests' stand-in now answers as Chrome does, so they catch this.
- **Three review passes** (the owner asked for three):
  - **First** (11 findings, 10 fixed): typing a class's whole name wasn't accepted; the arrow keys could jump to another class after a pick; saving an unchanged level marked the day as typed; a rebuilt boss list missing Mayrin's neighbour would have put it first (it now says so); a duplicate name checked on the page; small tidying (one Stats calculation done once, the graph's ranges from the server, shared scale code, "Heroic" a flag on the world list). Not changed: "Both" tasks becoming Kronos and Hyperion only (the owner's decision).
  - **Second** (9 findings, 5 fixed): **with Rename… open on one Challenger character, switching tabs kept the form, and Save renamed the other one** (the card and chart shared one key, so the old card stayed); ▾ and ↓ highlighted an unexpected class; Mayrin's place keyed off "added by hand" rather than Challenger; the HEXA types now say which jobs have figures; a tidier refresh.
  - **Third** (10 findings, 6 fixed): the server also ignores an unchanged level; the lower-level warning's words; a check that Lethe's written order always goes up; Mayrin's extra calculation only for Challenger characters; a comment moved back; a leftover key.
- **Mutation testing: 100%** (the server's changed files; the app's in full, as its test setup changed; forced rechecks after each review): the survivors were tests to add (two adds at the same moment, a rename not changing when the level last changed, the latest level typed before the range carried in, Lethe having no worked-out order), two simplifications (the add rule; an unreachable check), and one marked: a broken cost table crashes the file as it loads, which the HEXA tests fail on (checked by hand) but Stryker reports as surviving.

## v4.1.0: Boss clears, stat efficiency and test mode (2026-11-05)

- **Which bosses each character can clear:** the Stats page's new **Boss clear** view. MapleScouter's 55 boss difficulties (Champion and Destiny too), each a tile with MapleScouter's picture, its tag (Easy, Possible, Solo Min, Party-able, Party Min, Impossible, Can't Enter; "Np Min Cut" for party-only bosses), the clear %, and the score it sees against the score that clears it. MapleScouter's method as mapledoro ported it, in our own code: **the same as mapledoro's code on 106 random sheets across every job and boss** (to 0.035%). Possible from 110% (MapleScouter's), each boss's own Sacred symbol, the Genesis Pass's buff, Kaling's own figure, and Champion Black Mage as Hard × 0.75.
  - **"Lvl" and "F" badges** when short of the level or Force for full damage (each gap's best: level + 5, 150% Arcane (Black Mage 110%), Sacred + 50), saying what's missing; hovering a tile gives the damage lost.
  - **MapleScouter's filter** (15% to 1,000%), with Show all; Champion tiles gold, Destiny teal; 8 a row.
  - **Clicking a tile opens its details:** the HP of each phase (MapleScouter's KMS figures, each HP bar shown; a Champion has the HP of the difficulty it's built on) and the damage lost per gap.
  - `node scripts/boss-clear-data.mjs <capture>` rebuilds the boss figures by hand (mapledoro's boss cuts, and the phase HP from a capture of MapleScouter's Boss Info page); `node scripts/maplescouter-icons.mjs <captures>` copies MapleScouter's pictures (never in git).
- **Stat efficiency:** the **Efficiency** view, MapleScouter's "Detail Eff.": each stat in the main stat, with an amount to work out, final damage per 100 main stat, and what 2–6 s more skill cooldown is worth.
- **The gear pages' stat values are worked out now** (from the Stats page; within 0.1% of MapleScouter's own table for the owner's Ren): greyed in each box, a typed one overriding it on every page, "Use worked out" to clear the overrides. **Each page shows only the boxes it uses** (Flames 5, Star Force 3, Potential its own; Equipment and Upgrades all). **Updating empties the typed values of characters that have a Stats page**, so the worked-out ones count; the others keep theirs.
- **Test mode:** a **Testing** tick on the score: change anything, the level and HEXA levels too, nothing saved; the score shows the change from the saved one, changed boxes are outlined, "Reset to saved"; kept per character in this browser until unticked.
- **The Stats page in MapleScouter's order** (its buffs, the guild skills, links, HEXA and Oz rings), with **MapleScouter's pictures**, so a sheet types across 1 to 1. **This fixes the guild skills' order**: Undeterred was last, so typing them across swapped IED and damage. Its view switch: Stats sheet / Boss clear / Efficiency; the score with **every HEXA core at 30** beside it.
- **New boxes:** Event Arcane Power and Event Sacred Power (for the boss clears); **Arctic Friends and Baby Dragon Food** (MapleScouter's GMS tiles), shown but counting nothing until their effect is known.
- **From the review pass** (10 findings, all handled): the update empties only what was really typed: a value still exactly its old default counts as never typed for every character (it would have beaten the worked-out values once a Stats page was added), and a SHINE class keeps its typed values (its Stats page works nothing out); the worked-out cooldown values measure a hat's seconds from the sheet's cooldown without the equipped hat's (they were counted on top of it); maxing a Sacred symbol reloads the gear pages; the worked-out "final damage per 100 score" is rounded in the pages' lines; "score needed" searches a million times either way (it stopped at a thousand: wrong for bosses far too easy or hard) and works out only the rate while searching (about 50× less work); the gear pages work out only stat efficiency, reading the sheet once; a test sheet kept from an older version is filled in from the defaults and checked (it could break the page); the Efficiency amounts are each character's own.
- **From a second review pass** (the owner asked, after the mutation testing; 10 findings, 6 fixed): the update no longer empties anything typed: a character with a Stats page has what was typed marked, and it gives way only where the page works values out (a sheet with no IED, which a new one has, would have lost its typed values for nothing; and no list of job names); saving gear (a hat's cooldown lines) or a symbol reloads the Stats page and a test of it; a kept test missing a pick (like the second buff) is filled in instead of ended; one list of the pages to reload, and Heroic worked out in one place. Not changed: the gear pages reading the same rows again (14 ms for 15 characters), MapleScouter's party filter (its own rule, which shows some Impossible bosses), and the zero-damage divisions (caught before them since the mutation testing).
- **Mutation testing: 100%** (a full run: the test setup changed): 48 planted bugs not caught at first in the server's new code and 4 in the app's, none a bug in what the pages show: tests added (a party boss you could solo, a Demon Avenger's and a Shadower's stats, a sheet with no damage, the Lv. 260 cut, the Ascent core at 0, other slots' cooldown lines), mapledoro's guard for a boss cut below 0 dropped (a test checks every cut is above 0), and two marked with why they can't change anything. **Found on the way:** the new migration test crashed mutation testing's worker threads (it wrote the test database behind Prisma's back); it now uses a database of its own.

## v4.0.0: Stats, and MapleScouter's score (2026-11-04)

- **A new Stats page** (its own tab, after Familiars), laid out like MapleScouter's Enter Directly page (layout A of five mockups): each character's **Stats window, typed** (each stat as Base / % / % Not Applied, Damage, Boss, IED, crit, cooldown and the rest), and its **score at 380% and 300% boss defense**: MapleScouter's, as chablades/mapledoro rebuilt its formula, in our own code. **The same as mapledoro's engine on 318 random sheets across all 53 jobs.**
- **Worked out, not typed:** the level, the world, the **HEXA levels (from the HEXA page)**, the **Final Damage** (the class's own, Combat Orders, Liberation, the Ruin Force Shield and the Heroic bonus by level), the **General Range** (the top of the game's damage range: if it matches yours, the stats were typed right) and the ATT total. Both match the owner's MapleScouter screenshot exactly (139.35%, 272,801,300).
- **Buffs, GMS's:** mapledoro's GMS list with the wiki's pictures (`node scripts/stats-icons.mjs`, by hand, never in git), the two "one of these" potion groups, the guild skills, Champion's Renown, the Advanced Stat Potion; **the sacred symbol buff on by itself once every Sacred symbol is maxed** on the Symbols page. **Event stats** with their own On tick (the daily event buffs and typed values).
- **Links** (MapleScouter's ten), the Wild Hunter Legion card, the Legion Artifact, the Special Inner Ability line, the Oz Rings (with their pictures).
- **`node scripts/stats-data.mjs`** rebuilds every job's figures from mapledoro's data by hand.
- Stat efficiency (filling the stat value boxes) is v4.1.0; working the stats out from what's entered instead of typing them is v6.
- **From the review pass** (10 findings, all handled): a saved sheet keeps what still fits when the input changes later (it would have been wiped); the 300% score worked out without a division, and no score ("—") where too little IED leaves no damage (it showed 0 or could fail); the server ignores what a job can't have (a Ruin Force Shield on a Mercedes, an ATT-only food on a magician); the Advanced Stat Potion is one tick (only tier X was ever counted); the boxes MapleScouter's damage ignores say so on hover; one helper reads every page's saved input; three ring pictures checked directly, not by listing the icon folder; the test runs' clean-up refuses anything but a throwaway test folder.
- **The Stats and HEXA pages notice the 4-hour Nexon check** (found by mutation testing): with either open, a level-up now updates the score and HEXA Stat's "Needs Lv." (it waited until the page was opened again).
- **Mutation testing: 100%** (a full run: a major version, and the test setup changed): about 100 planted bugs not caught at first, all in the new Stats code, each answered by a test worked out by hand (the score's curve, the cooldown tables, each job's range, saves reloading the Stats page, every name) or marked where it can't change the result.
- **Test runs start clean:** each empties its own temporary folder first (the folder's number is reused by the system, and an interrupted run's leftovers made a database test fail once).

## v3.2.0: Familiars, and a node's flat ATT (2026-11-02)

- **A new Familiars page** (its own tab, after HEXA): each character's **3 summoned familiars** and **equipped badges**, and what their damage stats add up to, for the stat sheet later (v4). Layout A of five mockups, the familiars in one box.
  - **Familiars:** pick a rank, then line 1 from its rank's lines and line 2 from the rank below's (usual) or its own (rare), the wiki's rule. Every damage line (Boss, IED, ATT, Damage, main stat, All Stats, Crit Rate, Crit DMG, and the flat lines), from the MapleStory Wiki's tables after v.264 (Unique Boss DMG is 40% only); anything else is "Other line". A new rank keeps the lines it still allows.
  - **Badges:** the wiki's 48, each with its picture and effects, ticked when equipped (8 at most); "Damage badges only"; "Untick all". `node scripts/familiar-data.mjs` rebuilds the list and downloads the pictures by hand (never in git).
  - **Totals:** Boss %, ATT %, IED %, Crit DMG %, then the rest; familiar Boss DMG counts up to 120% ("130% → 120%"); IED combines instead of adding. No upgrade calculator (line odds aren't published since v.264) and no final damage yet (crit rate needs v4).
- **HEXA: the flat ATT some nodes give** (19 jobs' 3rd Common node, a buff; Zero's 4th Mastery node), which MapleScouter measured apart from the core figures (mapledoro's table, read by the figures script), now counts: from the character's 1 ATT value, so those jobs' order moves with it; the node is named under the priority and its damage marked ≈.
- **HEXA: estimates come from the server** (each row's and step's cost and damage), instead of the page guessing from the node.
- **HEXA: each core's gaps filled once**, not once per level (faster first load of a job). Building every order ahead in the figures script was dropped: an ATT job's order depends on the character.
- **Caught by the click-through:** the new badge styles reused the Checklist's `badges` class name and widened its columns at 900 px; renamed.
- **From the review pass** (10 findings, all handled): after a patch, a saved familiar line or badge the figures no longer have is dropped on its own instead of the whole setup (which the next click would have saved over); a changed flat-ATT table can't crash the HEXA page (the maths copes, the figures loader skips an unknown core, the script refuses an odd table and reads quoted names); the ATT jobs' kept orders are keyed to 4 decimals, not every stat value ever typed; the line rule lives once (shared) for the server and the page; one save hook for HEXA and Familiars; the Familiars tabs are the character list's (no separate request); the familiar lines are built on first use; the badges script refuses ids over 40 characters; the rank names use the existing helper.
- **Mutation testing: 100%** (the changed files, forced; 20 survivors of ~9,200: tests added for each stat's wording, the Familiars board's loading rules, the cap being Boss DMG's only and level 30 always counting in full; four that can't change behaviour simplified away or marked). Rechecks after fixing survivors are now forced too (the incremental mode kept missing new tests, so its rechecks had to be redone).

## v3.1.0: HEXA for every job, and HEXA Stat's damage (2026-11-01)

- **Every job's HEXA** (all but the SHINE classes, Erel Light and Sia Astelle, which have Erda Link: the page says so): each job's nodes with the MapleStory Wiki's names and MapleScouter's icons, and its damage per core level, **MapleScouter's figures through mapledoro's copy** (53 classes, collected before MapleScouter blocked scripts), put together with mapledoro's method in our own code.
- **The order is built from those figures** (each time the jump with the most damage per fragment), for every job, Ren included. Checked against MapleScouter's own orders for Ren and Hoyoung (the two published): within a tenth of a level a node on average; the step gains within 5% for 187 of Ren's 188 steps and 171 of Hoyoung's 183.
- **HEXA Stat's damage**, worked out from the character's stat values: each line's amount per level (MapleScouter's and the wiki's tables agree) × what 1 of its stat is worth, on average over the random rank-ups. A line without a stat counts as the best for the character (the stat worth most on the main line), shown as "best stats assumed". HEXA Stat rows now have a final damage and their own place in the order.
- **A new stat value: 1 main stat that % doesn't multiply** (HEXA Stat's main stat is flat; MapleScouter's "Not Affected by % STR"; 0.29 to start, from the owner's sheet), on the gear pages' stat values.
- **`node scripts/hexa-data.mjs`** rebuilds every job's figures (the wiki's names, mapledoro's figures) by hand after a patch.
- **Long wiki names shown short** where room is tight (the part after the colon: "Divided Heavens"), the full name on hover.
- **From the review pass** (10 findings, all handled): Lynn's and Mo Xuan's 3rd Common node, which the figures put above its level 30 at level 0, counts as worth nothing (it showed a −0.41% step), and a step never shows a loss; saving stat values reloads the HEXA page too; a HEXA Stat node's damage says "working out…" while a change is being saved; a gap-filling case that would have crashed on a future figures file; the job figures built on first use; repeated work trimmed; the tests use the page's own order; DESIGN.md and PLAN.md corrected.
- **From a second review pass** (10 findings: 7 fixed, 3 left for v3.2.0, noted in PLAN.md): three click-through checks of the stat values were refused for the missing new value, not for what they test (fixed); every HEXA Stat node says "working out…" while any node's change is being saved (their assumed stats depend on each other); a figures refresh can't make a multiplier core divide by zero; Mo Xuan's nodes never take a stray picture; the saved input and the stat values read together; the figures script says which page the wiki failed on; two comments corrected.
- **Mutation testing: 100%.** The HEXA tests clear the kept job figures and orders before each run (kept, mutation testing's planted bugs never ran); the gap-filling paths no job's figures use are tested on made-up figures; a core without even level 1 measured follows Ren's curve (mapledoro's bend to levels 5, 15 and 25 left out: no job needs it).

## v3.0.0: HEXA, for Ren (2026-10-29)

- **A new HEXA page** (its own tab, after Symbols), Ren only for now: the 6th job's matrix as typed, per character. **Laid out after the owner's review** (layout A of five mockups, like hexa-matrix-tracker: small, little text, the skills' pictures), with two views:
  - **Tracker:** on the left, the **summary** (a progress bar, then Invested and Left to complete as Sol Erda and fragments with their pictures, Complete %, a Count Sol Janus tick), **Current progress** (each node now → wanted, by group, with its picture and tag, and the three HEXA Stat nodes) and the **fragment calculator** in one row (owned, a day, Erda's Request, the Epic Dungeon; coming in a week, how long to everything wanted). On the right, held in view: the **upgrade priority**, the next upgrade on top, then each row's level, Sol Erda, fragments, final damage and the day it's ready.
  - **Full order:** every step of MapleScouter's order as pictures with the level each goes to (the same skill several in a row joined), done ones faded, the next ringed, affordable ones green; hover a step for its details.
  - **HEXA Stat:** what you got, no target: each line's **stat** (main stat, ATT, Boss DMG, IED, Damage, Crit DMG; three different a node, a main line's stat in one node at most) and level. **Counted in the totals:** its unlock and rank-ups (the main line's exactly; the additional lines' cost depends on when they came, so their expected cost, ≈), and what's left to rank 20 on average.
  - **Upgrade priority:** MapleScouter's order for GMS Heroic worlds, without what's done or past what's wanted, a node's steps in a row as one row.
- **Pictures:** `node scripts/hexa-icons.mjs` downloads the skills' icons (hexa-matrix-tracker's copies of MapleScouter's, every job's), Sol Erda's, the fragments' and HEXA Stat's into the data folder's `item-icons/hexa/`, by hand; never in git.
- **Checked:** the costs per level match between the wiki and MapleScouter at every level (and InvenGlobal's total for the 3rd common node, and the 188 costs MapleScouter's order records); GMS's nodes from Nexon's own page and patch notes (KMS's third skill node isn't in GMS); HEXA Stat's rank-up cost by the main line's level from the wiki and two guides (the owner checked it in game; Nexon's launch page said a flat 10); HEXA Stat's expected costs against simulations; HEXA Stat's per-level amounts (for later) the same in MapleScouter's page and the wiki. Research in `tempdata/hexa/RESEARCH.md`.
- **The development build** now shows item icons and boss art (it didn't pass them on to the server).
- **From the review pass** (10 findings, all handled): a change made while another character's save was still going could be made to (and saved over) the wrong character, now each save carries its own; a HEXA Stat level box could show a level that wasn't saved; HEXA Stat's picks, the Unlocked tick, the "maxed" colour and "Coming in" now show at once; coming back to the window no longer reloads the board mid-save; the full order's dates leave out HEXA Stat nodes the character can't take yet, as the rest does; a level wanted below the level now shows as the level now; the Epic Dungeons' fragments come from the server; one icon-folder reader for Gear and HEXA. Mutation testing: 100% (a full run, then rechecks). The click-through's Delete check waits for the tab to be picked (it failed once on timing).
- **Backups:** each before-update copy is named by its time, so a second update on the same day no longer replaces the first's copy.

## v2.4.1: skill cooldown as a table, a minimum for hats (2026-10-29)

- **Skill cooldown isn't worth the same each second** (the Ren Discord's figures: 2 s 1.37% final damage, 3 s 2.76%, 4 s 3.34%, 5 s 4.26%). The one "1 s skill cooldown" box is now **five boxes, 2 to 6 s in all**; **an empty box counts as the nearest filled one below** (shown greyed in it); 1 s counts as nothing. A hat's cooldown lines' seconds add up first, then count once (2 + 2 s is 4 s's value). The old per-second value converts (x → 2x … 6x).
- **"Hat must keep at least" none / 2–6 s:** on the Potential and Upgrades pages a hat roll only counts as better if it keeps that much cooldown. A hat under it takes any roll that does; if that roll adds nothing over its lines, its cube is **"needed"** (cost and chance, no meso per 1%, listed last, not on the chart). The graph leaves out the rolls that don't keep it. The odds match brendonmay's engine in 100 cases ("at least 2–6 s", alone and with stat).
- **Fixed on the way:** an item with no meso per 1% but a cube (that "needed" hat) would have sorted first on the Potential page.
- **Fewer repeated reads** (moved here from v3.0.0): the Upgrades page reads the character, its stat values, the settings and its gear once, not once per page (three settings writes became one). Timed on a copy of the real data: ~2 ms of ~70 ms; the rest is the maths (noted in PLAN.md).
- A gain below the lines now reads −5 / −0.10%, not +-5.
- **No more phone-width checks** (the owner, 2026-10-29): `qa:check` had been testing the Gear pages at phone width since v2.1.0, against the plan's "not for phones for now". They're gone; the 900 px narrow-window checks stay. The phone fixes already made stay too.
- Targets: a hat under its minimum cooldown is never "reached".
- The graphs' chance scale keeps two significant figures below 1% (0.063%, not 0.0%), which the hat's small chances needed.
- From the review pass: the "needed" note only on a hat that's under its minimum; a "needed" cube is never marked cheapest; a cooldown line in the editor shows its seconds ("1 s, adds up"), not +0.

## v2.4.0 (2026-10-29): Upgrades

- **The Upgrades page**, the Gear group's fifth page: each item's next step in each system (a Black Flame, Star Force's best jump, the cheaper cube), exactly as the Flames, Star Force and Potential pages work it out, in one list cheapest per 1% final damage first. No new maths.
- **Each row's cost is the whole step** (the owner): the meso to any better flame or roll, or the jump with its booms, not the price of one try; with what it adds and the chance, as a player says it.
- **List | Chart:** the ranked table (a row opens that system's page with the item picked; those pages now open on a linked item), or every step as a dot of cost against gain with lines of the same meso per 1%; clicking a dot shows that step and the item's other steps.
- Every page's events as checkboxes (Star Force's and the cubes'); the MVP tier and Black Flame price as on their pages.
- DESIGN.md now writes down the Gear pages' shared look and layout (and that a boom keeps flames and potential), so every new Gear page matches.
- **From the review pass** (10 findings, 9 fixed): a row now opens its page **with that page's events from here**, so it shows the figures the row did (before, ticking "30% off" here and clicking a Star Force row showed the unticked figures there); the Flames, Star Force and Potential pages keep the item and events in the address (a reload keeps them); the chart keeps the picked step when the order changes, draws a free step (a Black Flame price of 0) instead of losing it, and scrolls on a phone rather than shrinking to unreadable text; tiny gains read "+0.0000003%", not "3e-7"; the Flames and Potential calculations report a better roll's final damage themselves (the Upgrades list took no figure of its own, and reads the character once instead of four times); DESIGN.md's address list. **Moved to v3.0.0:** the speed (each board reads the character and its gear again; the owner: fix it rather than leave it, in the next version so its checks are shared).
- **The plan's order changed** (the owner, 2026-10-29): v3 HEXA (Ren first, then every job; each job levels its cores in its own order), then Familiars; v4 Stats; v5 Bosses, with pitched items and drops (moved from v2.5.0) and boss and checklist history; v6 the standalone calculators; v7 low-priority extras (targets by lines, potential extras, star transfer, totems, avatar history); v8 the server move, with export. The speed fix goes into v3.0.0.
- **The checking order changed** (the owner, 2026-10-29): mutation testing now runs once after the review's fixes, with incremental rechecks, instead of before the review and again after (CLAUDE.md).

## v2.3.0 (2026-10-28): Potential

- **The Potential page**, the Gear group's fourth page (layout A of 5 mockups): each item that can have potential, cheapest per 1% final damage first, with **both cubes the Heroic Cube Shop sells**, **Glowing** (12m) and **Bright** (22m), worked out and the cheaper one marked. Below each icon, which cube and **"1/X"**: 1 in how many cubes beats the current lines.
- **For the picked item:** its rank and lines, saved from here too (the same potential as Equipment, with Save / Cancel); each cube's meso per 1% final damage, mesos to any better roll, average gain, the **chance per cube as "1 in X cubes"** (the owner's idea) with the exact percent, the rank-up chance, and the cubes for a 25/50/70/99% chance; the graph per cube (distribution, cost curve, average gain), where **clicking a score shows what reaching it costs** with each cube.
- **Rank-ups included:** an Epic item's figures count the chance of ranking up on the way (community rates, Glowing 14/6/2.5% and Bright 17/11/5%, marked as estimates: Nexon publishes none for GMS). **Double Miracle Time** and a **cube sale** (25% off) as checkboxes. An item with no potential saved counts as Rare with no lines.
- **Targets:** the score to stop cubing at for a budget, with the cheaper cube's way there.
- **Every damage line counts:** each stat %, all stats %, ATT % and flat ATT, boss and damage %, ignore defense (an item's IED lines multiply, as in game), critical damage and skill cooldown, through **new stat values** in the box every Gear page shares (defaults from the owner's MapleScouter sheet): 1% of each stat the character uses (the job's default until typed), 1% ATT and critical damage, ignore defense against 300% and 380% boss defense with a switch for which applies, and **skill cooldown in % final damage a second** (empty until typed: it depends on the class).
- **1% All Stat now defaults to 14.65** (was 10, which counted an All Stats line below the main stat % line it includes). Characters whose values were saved keep them; flame scores with all stat % flames rise for the others.
- **Corrected: potential values on Lv. 151+ items.** v2.0.0 used Korea's Lv. 201+ tables, which aren't GMS's: a Genesis weapon cubed on video rolled crit rate 12% and boss and IED at most 40%. From Lv. 151, GMS adds 1% to main stat, all stats, ATT, Magic ATT and damage % lines only. **Saved lines that no longer exist read as the nearest real one** (for example Boss +45% → +40%, Ignore Enemy DEF +45% → +40%, Critical Rate +13% → +12%, Max HP / MP +13% → +12%, DEF +7% → +6%, MP Cost −35% / −17% → −30% / −15%) on every page, and save that way next time.
- **Checked against brendonmay's cubing calculator:** Korea's red and black tables match its data exactly, and its own engine run beside ours gives the same chances (to a millionth of a percent) on 152 cases; the cubing maths also matches a simulation. Korea's red cube tables (for Glowing) were downloaded for every level.
- The download script takes the cube (`node scripts/potential-fetch.mjs black|red`); the Flames graph also serves Potential (per cube, with a target).
- **Mutation testing** found test gaps (whole lines only, two kinds of limited line on one item, rank-ups while the lower rank can also win, the page's loading rules, items that can't have potential, which cube is cheaper and how the stop score is reached) and some code that couldn't change anything (simplified away; a few ties and safety bounds marked with why). The graph's click, which only worked on one of its points, now picks any score.
- **From the review pass** (9 findings, 6 acted on, the owner deciding 3):
  - **Ignore defense now works as in game:** an item's IED lines multiply (40/40/30% is 74.8%, not 110%). Two-IED rolls scored too high before, which made Glowing look cheaper for the Genesis weapon in the tests; Bright is.
  - **Characters still at the old 1% All Stat (10)** move to 14.65; a typed value stays.
  - **Each character sees only the stat value boxes it needs, in its own stats' names** (the owner's idea): 1% STR, DEX, INT, LUK each its own value (Xenon's three separately), Magic ATT for mages, 1% HP for Demon Avenger, no secondary stat or all stats where a job has none. Xenon's All Stats % potential lines use the 1% All Stat box, as on Flames.
  - With final damage per 100 score at 0, every item read "best"; it now says "—".
  - Tidying: each saved item's details are read once per request; one rule for which typed items have potential.
  - **Not changed:** a target or a new budget recomputes the whole graph or board (well under a second for one person); the new defaults are in both the database and the code (the database needs them to fill saved rows).
- **From a second review** of those fixes (the owner's call; 9 findings, 7 fixed):
  - A typed 1% STR (or DEX, INT, LUK, HP) couldn't go back to the job's default without resetting every value; emptying the box now does it, and the default shows greyed in the box (Xenon's rounded: 4.32, not 4.3233333).
  - A saved line with no line of its kind left would have been dropped without a word the next time the item was saved; it now stays as saved (saving then says the item can't have it).
  - The three new database changes are one now (one rebuild of the stat values table on the real database instead of two), checked from v2.2.0's database shape.
  - The page's unsaved score and the server's saved score combined IED lines separately and could differ by 0.01; one shared calculation now.
  - Each potential table is built once and reused; a click-through check that no longer tested a negative stat value does again.
  - **Not changed (the owner):** 1% All Stat stays one typed value (14.65 to start, the owner's own): everyone types their own for now, and v5.0.0's stat sheet will work it out.

## v2.2.0 (2026-10-27): Star Force

- **The Star Force page**, the Gear group's third page (layout A of 5 mockups): each item that can still take stars, cheapest per 1% final damage first by its **best jump** (from where it stands, the target with the cheapest meso per 1% FD for that jump alone; e.g. 19→21★ together when 20→21★ is cheap), with the next tap's success chance.
- **For the picked item:** its stars, saved from here too (the same stars as Equipment, with Save / Cancel); a **boom cost** (plain meso) and boxes for an item too rare to risk (**Modes 1 1 4 4** or **4 4 4 4**); a summary for the target star (median, exact average and 75/90/99% unlucky costs, final damage, median and exact average booms, the chance of a boom); every next star with its pick, **unrounded** rates, costs, final damage, running totals and the best jumps; graphs of the cost to get there, the booms on the way and the cost per star.
- **The cheapest Enhancement Mode or Safeguard per star**, worked out with the boom price; the **events as checkboxes** (30% off, 30% fewer booms, 5/10/15, +1 star) and the **MVP tier** as a setting.
- **Targets:** the star to stop at for a budget, taking best jumps while they're within it.
- **Sources:** tadeucci's calculator, checked against masonym's, MathBro's, the wiki and Nexon's v.269 notes; the owner checked the rates in game. Our maths matches tadeucci's engine to the meso (every tap cost for 8 levels × 30 stars, 5 cases with events and MVP) and masonym's solver for the +1 event. The medians and unlucky costs come from 20,000 seeded runs simulated star by star (checked against tapping every run out); 30★ plans in about 0.1 s.
- **Along the way, from the owner's review of the mockups:** a blended "to here, all in" column was dropped (it credited a dear star with cheaper stars' final damage) for honest per-star figures and running totals; the cost-per-star graph stops at the target; long climbs group their boom counts into ranges (a 30★ plan booms hundreds of thousands of times, which had hung the page).
- The flames service now shares one "equipped items" helper with Star Force.
- **Mutation testing** found 90-odd gaps along the way, mostly loose tests (another class's stars, an order that happened to be right already, the graphs' data), now tested; a few lines that can't change anything simplified or marked with why (e.g. "4 4 4 4" at 20–21★, where Mode 4 is the cheapest anyway).
- **From the review pass** (10 findings, 5 fixed):
  - Typing a boom cost and ticking a box straight away could lose the cost (the box saved the cost last loaded); the pair is now saved together from the boxes.
  - The boom cost box and both budget boxes (Flames and Star Force) had no upper limit: a huge budget made the whole page fail to load; now refused in the box.
  - An MVP tier the list doesn't know (a hand-edited database) made every cost nonsense; it now counts as none.
  - Tidying: a row's star button set the target twice; a leftover alias and an oddly named type.
  - **Not changed:** the simulation runs on each click (a tenth of a second at most, for one person on this Mac); reading the gear before checking the character is yours, to save a few milliseconds.
- **From a final review after the tests and click-through** (the owner's call; 9 findings, 5 fixed, 1 planned):
  - The item panel could switch items by itself: shown without a click as "the cheapest", a save that re-ordered the row jumped it to another item, with the planned star; **the Flames page had the same flaw**. Both now stay on the item worked on.
  - Switching world kept the old item and planned star (switching character already reset them).
  - The MVP menu flipped back to "None" for a moment while saving; it now shows the setting as soon as it's saved, and an unknown saved tier reads as "none" everywhere (checked where settings are read).
  - The budget box was copied between Flames and Star Force (which is how the earlier upper-limit bug needed fixing twice): one shared box now. The Targets note said "less than" where the rule is "at most".

## v2.1.0 (2026-10-24): flames, all the way through

- **The Flames page**, under a new **Gear group** in the rail (Gear ▾: Equipment, Flames; a menu above the bar on a narrow window). The flame odds and costs planned for v2.3.0 came with it, so Potential is now v2.3.0 and the best upgrade v2.4.0.
- **The flame score:** each item's flames in main stat, from the character's stat values, with the best it could have ("133 / 207.4"). Each job's main and secondary stats are known (mages use Magic ATT; Xenon, Demon Avenger, the two-secondary thieves and Zero have their own rules). Shown under each icon on the Equipment page (coloured by how close to its best) and live in its editor.
- **Black Flames, worked out exactly** from Nexon Korea's official odds: for each item, cheapest per 1% final damage first, the meso per 1% final damage, the chance and the meso to any better roll, the average gain when it's better, the flames for a 25/50/70/99% chance, and a graph of every score a flame can give (or the cost and gain curves). Checked against mafhcow's own engine (the same to 3–4 decimals) and a million simulated flames.
- **Targets:** pick what 1% final damage is worth (2.5–40B) and see the score to stop flaming each item at.
- **Flames are edited on either page** (one saved set); on the Flames page the numbers and the order change on Save.
- **The Black Flame price** is a site setting (3m by default). **The stat values' defaults are the owner's** (1 ATT = 4, 1% all stats = 10, secondary 0.125, 1% boss/damage = 12) and the "1 HP" box is gone (a Demon Avenger's main stat already is HP).
- **The picked character carries over** between the Gear pages (and after reloading, in that browser tab).
- **From the review pass** (9 findings, 7 fixed):
  - A Black Flame price over 2,147,483,647 meso (e.g. 2500 typed for 2.5B) passed the check and then crashed in the database; it's now refused with a message.
  - Targets counted a roll just under the stop score as reaching it (the stop score was rounded to the nearest hundredth instead of up), so it showed slightly too few flames.
  - On a wide window the Gear tab flipped its (hidden) menu state on every click, which could show a stray menu after narrowing the window.
  - A failed save's message stayed after switching character or world on the Flames page.
  - Any settings save (theme, world) recalculated the Flames numbers; now only the price does.
  - "Flames needed" showed "—" (never) for extremely unlikely upgrades (a chance near 1 in 10¹⁷ rounded away); now exact.
  - The page's live score used its own copy of the server's rounding rule; both now share one (`flameLinePoints`).
  - **Not changed:** the board is recalculated on each request (64 ms for 14 items, so not worth a cache); Demon Avenger's STR lines score 0, as in mafhcow's calculator (asked the owner).
- Mutation testing found 62 gaps along the way (most were the Targets numbers and edge cases of the maths, now tested; a cache removed; an older refresh test that passed by accident, counting the Flames requests as gear reloads, fixed).
- Tests: the maths with hand-worked numbers and mafhcow's figures; the page's clicks and saves; bugs planted by hand in the page (8, all caught after one test was extended); the click-through gained 20 checks (the Flames page, the phone-width menu, the remembered character), and found a layout bug at phone width (the flame grid pushed the page sideways), now fixed.

## v2.0.1 (2026-10-24): Star Force fixes after the owner's review

- **Secondaries' stars use the armor figures**, not the weapon figures: Nexon Korea's Astra notice says Astra secondaries gain like Lv. 200 armor (v2.0.0 followed masonym's choice). Kataras (the Astra Blade follows the Arcane Umbra katara's rule) and Zero's Lapis still gain like weapons. An Astra secondary at 22★ now adds ATT +106 (Lv. 200 armor), not the weapon figures.
- **Every star adds the item's class stats** ("only class-relevant stats": the wiki; masonym agrees). v2.0.0 gave 16★–22★ only to the stats an item shows, a rule that came from StrategyWiki alone.
- **StrategyWiki is no longer a source** (the owner: too outdated to rely on). What it backed now stands on other sources: 17★ weapons at Lv. 128–159 (masonym and a Korean weapon table: Fafnir 16★ +8, 17★ +9), and GMS's Lv. 151+ potential step (a GMS bug report on Nexon's forum, the wiki, brendonmay's calculator). Shoes' +2 speed from 11★ is now unconfirmed (masonym against the wiki).
- **Decided with the owner:** Destiny Stage 1 is fixed at 22★ (Nexon's patch note); Stage 2 goes to 25★ (the wiki and NamuWiki; nobody on Heroic has one yet, so assumed true). A physical weapon's Magic ATT flame is the same as its ATT flame (as the grid already showed).
- **NamuWiki's weapon table** (pasted by the owner) confirms every weapon figure we had for 16★–25★, settles 17★ at Lv. 128–159 (+7/+8/+9; the wiki was wrong), and confirms Lv. 200–249 weapons' 26★–30★ (+37 … +41) and Lv. 250 weapons' 16★–22★ (both had been masonym's guesses). Korea's star figures match GMS's sources everywhere they overlap.
- **Still unknown anywhere:** Lv. 138–199 weapons from 26★ and Lv. 250 weapons from 23★ (nobody stars those that far; masonym's estimates stay, marked on the page).
- **From the review pass** (7 findings; 6 addressed):
  - Zero's Lapis (secondaries) could be set below 22★, and Genesis Lapis showed no stars at all; they now come with 22★ like the Genesis and Destiny weapons.
  - Shoes' disputed +2 speed from 11★ wasn't flagged on the page; it is now, like the unknown weapon figures ("this item's figures aren't confirmed").
  - Items showing no main stat (hearts) had no test for getting class stats from stars; one now pins it.
  - The potential step's crit rate and damage lines lost their source with StrategyWiki; Nexon's own tables back them (Korea raises exactly those lines by 1% from Lv. 120–200 to 201+), and the notes now say so consistently.
  - The bracket lookup was written twice.
  - **Not changed:** a typed katara gains like armor, since a typed item has no type to say "katara" (rare; noted as a limit).
- **From a second review pass** (the owner's call: each review finds new things; 9 findings, 7 addressed):
  - The shoes' note said every star from 11★ was "not confirmed by any source", which overstated it; the page now says exactly what's disputed (speed and jump from 11★, a difference of 1), and the unknown weapon figures get their own wording. The server sends these notes with each item.
  - A Lapis or Genesis item saved below its new 22★ minimum (possible before this version) is now flagged ("Saved with 10★, but this item comes with 22★"), like the existing above-limit note.
  - The generator now checks the Lapis type after fixing wiki typos, and reports any Genesis or Destiny item left without stars, so the Lapis bug can't quietly come back.
  - A typed secondary now says it gains stars like armor (a katara would gain like a weapon).
  - A test-only helper was removed, and the bracket lookup no longer copies the list on each call.
  - Non-Astra kodachis and bladebinders are taken to gain like armor, a gap no source covers (noted in DESIGN.md).
  - **Not changed:** a weapon showing one main stat still gains both its class stats from stars (the wiki's "class stats", and masonym gives all four).
- **Mutation testing rule changed** (the owner, 2026-10-24): before each version, only the files whose code changed; a full run only for a major version or when something shared changed (test setup, configs, widely used helpers). CLAUDE.md and the mutation-audit skill say so.
- **Tests:** 583 server and 321 app tests, including NamuWiki's weapon table for every bracket and the Genesis Guards' fixed 22★ worked out by hand (ATT +170 from its own 172). Mutation testing of the changed code: 100%. `qa:check`: 222/222.

## v2.0.0 (2026-10-24): gear details (stars, potential, flames, hammers)

- **Under the gear window** (layout A of 5 mockups): a row of every equipped item's icon, and an editor for the picked item, with Save / Cancel; clicking another item drops unsaved changes without asking (the owner's choice).
  - **Star Force** laid out as in the game (1–15 on top, 16–30 below, in groups of 5), each item's own limit, and what the stars add; Genesis weapons fixed at 22★, Destiny weapons from 22★.
  - **Potential:** a rank and 3 lines picked from the lines that kind of item can really roll at that rank and level. No bonus potential: Kronos and Hyperion are Heroic worlds, which don't have it (nor scrolling).
  - **Flames:** a grid of every flame the item can roll, with real values; boss items tiers 3–7, others 1–5; up to 4.
  - **Exceptional Hammers** on the six items that take them (Original Sin of Pride and Immortal Legacy up to 3, the four Pitched pieces 1).
  - **A summary** like the game's tooltip: each stat's total with its parts (base, stars, flames, hammers).
  - **Typed "Other items"** get the same editor once you give their level, boss tick and (weapons) attack.
  - **Stat values** per character under the window (1 ATT = 2.44 main stat, 1% All Stat = 12.21, …, 0.785% final damage per 100 flame score; mafhcow's defaults), for v2.1.0's flame scores.
  - **One Guardian Angel Ring and one Dawn Guardian Angel Ring** at a time (the wiki marks them "exclusive equipment").
- **The figures, every level and item type, each checked against a second source** (the owner's rule for this version):
  - **Star Force:** the wiki's tables, checked against masonym.dev (every armor figure matches) and StrategyWiki. Where they disagree, two agreeing sources win: 17★ weapons at Lv. 128–159, shoes' speed from 11★, armor HP from 3★. **Not confirmed by any source** (marked on the page): weapons from 26★ and Lv. 250 (Destiny) weapons, which masonym took from another simulator's guess; secondaries following the weapon table.
  - **Flames:** the wiki's tables; which stats each kind of item rolls and the level rules from **Nexon Korea's official page**; checked against mafhcow's calculator (weapon attack flames rounded up). Gollux items and the Horntail necklaces roll normal flames; Immortal Legacy (the only medal that can) and Ayame's Treasure roll boss flames.
  - **Potential:** **Nexon Korea's official tables for every kind, rank and level range**, read by hand (`scripts/potential-fetch.mjs`: 2,000 requests, one every 2 seconds; `scripts/potential-data.mjs` translates them into GMS's wording, and every line translated). brendonmay's cubing calculator only has Lv. 120–200, and adds 1% for Lv. 160+ by its own admission a guess. **GMS's one known difference is applied:** items from Lv. 151 get Korea's Lv. 201+ values (13% instead of 12% at Legendary), and +1% on the right lines where Korea has no Lv. 201+ table. Checked against StrategyWiki's GMS tables: 2,257 values agree; the 119 that differ are Max HP % at Lv. 160 (unconfirmed; brendonmay sides with us) and Korea's current lower Lv. 50 values for Demon Aegis and hearts.
  - **Each item's own figures** (base stats, star limit, boss flames, what it can take) from its own wiki page, through `scripts/gear-data.mjs`.
- **From the review pass** (9 findings; 8 addressed):
  - The potential file it read was built mid-download, with 7 of 20 kinds (rebuilt complete; a test now checks every item's kind has tables).
  - Swapping an item briefly showed the old item's stars and flames on the new one (and could save them onto it).
  - A typed item could claim a different kind than its slot (a "weapon" in the hat slot).
  - Changing a typed item's level or boss tick left stars, flames or lines it could no longer have.
  - Typed items got no stats from 16★–22★, typed gloves no attack from stars, and a typed weapon with no attack offered "+0" attack flames.
  - The slot order and the per-kind rules were written in several places.
  - **Not changed:** the StatValues migration's "AUTOINCREMENT" is Prisma's own doing and harmless (the id is always the character's).
- **Found by checking the figures:** the cross-check against StrategyWiki showed Lv. 160 overalls, secondaries, emblems, belts, earrings and hearts were missing GMS's 13% (Korea has no Lv. 201+ table for them; fixed). My first cross-check script also misread StrategyWiki's chance tables as values.
- **Tests:** 583 server and 321 app tests, in California time and UTC, many against hand-worked numbers (a Lv. 200 hat at 22★: STR +145, ATT +106; the Genesis Sword's fixed 22★: ATT +228; every flame bracket). Full mutation testing: 100% (server and shared, and the app's logic), after fixing the gaps it found: secondaries and magic weapons' stars, gloves with only magic attack, DEX/INT/MP flames, the save hooks, details staying with their slot (one test only passed because the database happened to list a detail-less row first), and code that could never change a result (simplified; three boundary coincidences at Lv. 120 and Lv. 200 marked with their reason). `qa:check`: 222/222, with 17 new checks (22★ and an INT T7 flame on a Lv. 160 hat worked out by hand: INT 239, LUK 176, Magic ATT 95; the 13% lines; saving; dropping unsaved changes; stat values; bad requests).
  - **Planted bugs in the page** (14): all caught.
  - **My mistakes along the way:** a mockup's star figures guessed and stopped at 22★ (the owner caught it); a test that only passed because its check was ignored; tests that didn't wait for the board, or rendered two pages at once; test titles and item names typed wrong; and pre-emptive mutation-testing exemptions I added and then removed.

## v1.5.0 (2026-10-24): the gear tab (equipped items)

- **The Gear tab** (in place of the last TBD tab): each character's equipped items in **the game's own equipment window**, all its slots plus the three totems. Click a slot for its list (scrolling, in groups, each item with its icon, level and set), None, or **Other item** with a typed name. Stars, potential and flames are for v2.0.0.
  - **Only the character's class's items**, weapons by the job's weapon types. A job the list doesn't know yet is offered every item, with a note.
  - **The rules the owner set:** one special skill (Oz) ring in the ring slots; a Ring of Restraint or Continuous Ring Lv. 4+ shows a **+** for the passive ring slot (Weapon Jump, or the Continuous Ring when it isn't the active one), and a passive ring whose slot closes stays saved, faded, uncounted; **an overall greys out a saved bottom** without unequipping it.
  - **Set counts**, with a lucky Genesis or Destiny weapon's **+1** for each armor set with 3+ pieces.
- **The item list** (633 entries, every job's weapons and secondaries) is built by hand from the MapleStory Wiki with `scripts/gear-data.mjs`, to re-run after a GMS patch; **icons** are downloaded by hand into the data folder's `item-icons/` with `scripts/gear-icons.mjs` (never in git; the app never contacts the wiki).
  - **Changed from the plan:** the plan said to confirm items in maplestory.io's GMS data, but its newest real GMS data is v.211, so it didn't know items like Oath of Death. The GMS check is now: **the item has its own page on the GMS wiki** (the Korean-only "Sanguinary Spirit" has none, and is left out). Ids, pictures, levels, jobs and types come from each item's own page, because the set pages had slips (AbsoLab's Bandit and Pirate Suits sharing an id, a fan typed "Chain", an id "1254p26"). Three items' own pages gave another item's id (Royal Wanderer Hat, Eternal Pirate Coat, Liquid-Metal Heart); those use the set page's id or, for Liquid-Metal Heart, the one in maplestory.io's old GMS data (1672077).
  - **Small choices made along the way:** the Astra secondary is listed at its final stage (like the finished event rings); items with an untradable and a tradable version list the first; lucky weapons aren't also counted as Eternal pieces (the wiki lists them on the Eternal pages; counting both would count them twice); Beast Tamer isn't in the job table (Beast Tamers were converted into Lynn).
  - **Gaps that come from the game:** Dual Blade has 3 secondaries (Neville sells no Lv. 100 katara) and Erel Light 3 (newer than the Frozen box); Dawn Warrior, Hero and Paladin have 5 (two Astra choices); Zero has only its Genesis and Destiny weapons.
- **From the review pass** (10 findings; 7 addressed):
  - A name typed in "Other item" but not used stayed in the box when switching slots, so "Use" could save it in the wrong slot.
  - A bottom under an overall couldn't be selected, so it couldn't be emptied without taking the overall off. It's still greyed out and uncounted, but can be picked now.
  - The server accepted a typed name in the passive ring slot (the page never offers one); it's refused now.
  - A job named like a built-in property ("constructor") would have crashed the board.
  - Each item group scrolled on its own inside the list.
  - The board checked the disk once per item for icons, and the page looked items up slowly on every render.
  - **Not changed:** the Oz rules are written on both the server (what's refused) and the page (what's shown), as with the other tabs, each side tested; Oz ring levels share one icon (the wiki has one per ring); icons are cached by browsers for 30 days (an item's picture doesn't change).
- **Tests:** 504 server and 290 app tests, in California time and UTC, including facts the item list must always hold (unique keys, every job can fill its weapon and secondary slots, the owner's picks are there and the Korean-only item isn't, Ren's and Night Walker's four secondaries). Full mutation testing: 100% (server and shared, and the app's logic). `qa:check`: 205/205, with 24 new checks for the Gear tab (Kanna's six fans and four secondaries, the overall, the lucky +1, the passive ring slot, typed items, saving, bad requests, a narrow window).
  - **Found by mutation testing:** missing checks for a character's passive slot opened by another character's ring, rings that aren't special skill rings beside the opener, the save hook (instant display, one at a time, reloads), each armor set's lucky bonus, and two test files that read the item list on load (a broken list showed as "nothing failed"). A name check was simplified.
  - **Planted bugs** in the page (overall, the +, Oz rings off, typed names, the faded passive ring, and the three review fixes): all caught.
  - **My mistakes along the way:** a first generator run that trusted maplestory.io (it dropped real items like Oath of Death and the Frozen secondaries); job text cut at the ")" in "Arch Mage (Fire, Poison)"; a click-through check that counted every slot instead of the empty ones; and page tests that didn't wait for the board, or used a fake server that forgot saves.

## v1.4.0 (2026-10-24): the symbol calculator

- **The Symbols tab** (in place of the next TBD tab), the layout the owner described: character tabs; an Arcane / Sacred switch with a card per symbol (level, symbols held, days a week, weekly clears); the tab's Force and when everything is maxed with the meso to go; each symbol's time to max; a selector coupon box with **two suggestions** (everything maxed soonest, and the most Force soonest); and a Force forecast graph.
  - Sacred includes Tallahart and Geardock (Grand Sacred, which adds to Sacred Force). Geardock has no selector coupon; Sacred selectors cover Tallahart since v.271.
  - A calculator: saved as typed, per character; the checklist doesn't feed it.
- **Costs from the game's formulas** (the MapleStory Wiki's cost tables match them for all 194 rows), worked out in whole tenths: in ordinary decimals, 7 of the 194 rows come out 10,000–100,000 meso too low (Vanishing Journey Lv. 2, Cernium Lv. 5 and 10, Arteria Lv. 5 and 10, Tallahart Lv. 5, Geardock Lv. 5; e.g. Cernium Lv. 5 → 6 would be 331,400,000 instead of 331,500,000). Symbols a day as of v.271 (Arcane dailies 40, weekly content 80 per clear; Cernium 30, the rest 15).
- **From the review pass** (9 findings; 7 addressed):
  - A typed value fitted back to the current one (Lv. 25 on a maxed Arcane symbol) stayed in the box, and was still sent to the server. The box now shows what's kept, and an unchanged value isn't sent.
  - Saved values are fitted to the current game figures when the page loads, so a later patch lowering a top level can't show "NaN" Force.
  - The graph says when it shows only the first two years, and says "nothing is levelling up" instead of drawing an empty box.
  - The "maxed soonest" suggestion stops once everything is covered, so typing a huge coupon count doesn't loop once per coupon.
  - A leftover one-item list in the rail.
  - **Not changed:** the server rebuilds the cost tables on each request, and the page keeps some small logic inline (covered by page tests and planted bugs). Both are fine for one person on this Mac.
- **Tests:** 466 server and 263 app tests, in California time and UTC. Full mutation testing: 100% (server and shared, and the app's logic). `qa:check`: 181/181, with 15 new checks for the Symbols tab, several against hand-worked numbers (Arcana ≈ 2.3 days and Esfera ≈ 24.2 days to max, 258.59M meso to go, where 300 coupons go), plus saving, the Sacred tab, bad requests and a narrow window.
  - **Found by tests and planted bugs:** an emptied number box saved 0 instead of putting the old value back; with nothing unlocked, the coupon box said "never" and the graph's dates piled up and ran off the edge.
  - **Found by mutation testing:** missing checks for a maxed symbol with no days, symbols arriving exactly at a level's cost, coupons between symbols with different rates, locked symbols in the suggestions, and the symbol saves' order and reloads. Several conditions that couldn't change a result were simplified away.
  - **My mistakes along the way:** a wrong hand calculation (weekly clears included), a test comment claiming a row was a rounding case when it wasn't (Cernium Lv. 5 is; Lv. 9 isn't) and a changelog line naming Carcion among the rounding cases (it isn't: 7 rows are, listed above), a click-through check matching the footnote's "Not unlocked", and a test that changed the fake "last check" before the page had its first answer (the same race was in the Bosses and Checklist tests, which passed by luck: all three wait now).

## v1.3.0 (2026-10-23): the daily and weekly checklist

- **The Checklist tab** (in place of the next TBD tab), layout C of five mockups: one character at a time, with tabs showing each one's counts ("D 6/14 · W 5/12").
  - **Daily and Weekly side by side** (one-offs under Weekly), each split into **Arcane symbols, Sacred symbols and Other** (the owner's addition after picking C), with each task's level and its limit or "custom" badge.
  - **Limits are enforced when ticking:** a task shared per world or per account (Ursus once per account, Monster Park 2 characters per world, Epic Dungeon 2 per account, …) is greyed out on the others once its limit is used, saying who did it. Per account covers both worlds.
  - **A side panel** with the daily and weekly countdowns in your time, and who used each limited task.
  - **Resets** like the boss tracker: a tick belongs to its day or week, so nothing is deleted and past ticks are kept for a history later; the page reloads at a reset and after each check of Nexon.
- **The planning menu:** every task in two columns, by reset and category, levels shown (flagged when above the character's) but not enforced.
- **Your own tasks:** name, category, a daily or weekly reset (any day) or none (a one-off), which worlds, and a limit (per character, or N characters per world or account). Editable and deletable from the planning menu.
- **The presets** (`server/src/gameFigures/checklist.ts`, as of v.271): the 6 Arcane River and 8 Grandis dailies, Monster Park, Ursus; the 6 Arcane River weeklies, Erda's Request, Epic Dungeon, Monster Park Extreme, Legion Weekly Dragon, Guild Culvert and Flag Race, Mu Lung Dojo. **Research found that weekly content moved to Thursday 00:00 UTC in v.264 (Nov 2025)**: the plan's old "weekly quests: Monday" was out of date.
- **Shared:** the game's weekly reset day (`WEEKLY_RESET_DAY`), weeks from any day (`weekStarting`), and the reset clock used by the Bosses and Checklist tabs (`useResetClock`).
- **Fixed: the database test could crash the test run.** Its "migrations match the schema" check started Prisma with a blocking call, which sometimes crashed the process at exit when tests run in worker threads, as mutation testing's do (it crashed two runs in three that way). It made today's full mutation run fail before testing anything. It now runs Prisma without blocking (six threaded runs out of six pass).
- **Fixed: after a reset, if this Mac's clock is ahead of the server's,** the page asked once, got the old period back, and never asked again (on the Bosses tab too, from v1.2.0). It now asks again every 10 seconds until the reset moves.
- **Removed:** reloading the Bosses tab's data when characters change on Home. That tab isn't on screen then, and it loads fresh when opened (found by mutation testing: nothing could notice the reload).
- **From the review pass** (10 findings, all addressed):
  - Changing a custom task's worlds left its ticks on the other world, where they could block a per-account limit with no way to untick them. Moving a task off a world now takes it off that world's characters.
  - Changing a daily task to weekly could make today's tick count as this week's (a weekly period from Friday and Friday's date had the same name). Weekly periods are now named "week-…".
  - The board loaded every tick ever and repeated queries per limited task; it now reads only the current periods, in a few queries.
  - The period calculation moved from services/ to calc/ (the project's layout rule), with its own tests; "Thursday" is now one shared constant instead of five copies.
  - A tick's error stayed on screen after switching character or world; an old delete error could show on a new task form; the count box accepted any number (over 50, the browser now refuses to send the form).
- **Tests:** 445 server and 234 app tests, in California time and UTC. Full mutation testing: 100% (server and shared, and the app's logic); harmless narrowing in the board's database reads is marked with reasons. `qa:check`: 166/166, with 21 new checks for the Checklist tab (planning, categories, ticks kept after reloading, Ursus blocked across both worlds, Monster Park's 2 per world, a custom Monday task, daily resets, deleting a custom task, bad requests, a narrow window).
  - **Found by tests and planted bugs:** clearing the count box and typing "3" gave 13 (the box refilled itself with 1); a weekly task saved without touching the day would have been sent with none (the box showed Thursday anyway).
  - **Found by mutation testing:** missing checks for two characters with different plans, two limited tasks at once, unticking one task among several, and a world change leaving other tasks and the staying world's ticks alone; the weekday names; reloads limited to the checklist.
  - **My mistakes along the way:** a test helper that called the fake server twice, a broken planted bug (an unclosed bracket), click-through checks that matched "Monster Park Extreme" for "Monster Park" or compared uppercase headings, and an incremental mutation result reused after I added a check inside an existing test (rerun with --force).

## v1.2.0 (2026-10-23): the weekly boss tracker

- **The Bosses tab** (in place of the first TBD tab), for one world at a time like Home: layout A of five mockups, worked on over three rounds.
  - **A card per character**, in one row that scrolls sideways: its planned bosses as a checklist with each boss's banner, difficulty, party and meso per person, and Black Mage under "Monthly". Only planned bosses can be ticked; ticks are saved at once.
  - **The summary:** meso so far out of planned this week, bosses cleared, the world's crystals against its 180 limit, Black Mage's meso separately (monthly), and the countdown to the weekly reset in your time.
  - **The 14-crystal limit:** past a character's 14 weekly crystals, the least valuable are marked "not counted" with a warning (and past the world's 180, the least valuable of the rest).
  - **Resets:** weekly at Thursday 00:00 UTC, Black Mage on the 1st of each month. Nothing is deleted at a reset: a tick belongs to its week (or month), so a new week starts empty and past weeks are kept for the boss history later. The page reloads by itself when a reset passes.
- **The planning menu:** every boss once in game order, as big cards 2 per row, with its difficulty (one per boss) and party size (up to what the game allows: 3 for the newest bosses, 2 for Extreme Lotus), and the meso per person. The plan stays week to week. Save, Cancel, Escape, or a click outside.
- **Boss prices** (`server/src/gameFigures/bosses.ts`, as of v.270): the MapleStory Wiki's table, checked against masonym.dev's data (they agree on 55 of 57 prices; Jupiter's stays unconfirmed), ×5 for Heroic worlds, split equally and rounded down. The limits and reset times come from Nexon's v.255 patch notes.
- **Boss pictures:** the game's boss banners, in the data folder's new `boss-art/` (never in git: Nexon's art), at their real size on the cards and 2× with sharp pixels in the menu. Better art for the menu is on the "Later" list (smooth enlarging and Real-ESRGAN were tried and turned down).
- **Fixed: the QA copy could leave its copy of your data behind** in the temporary folder when stopped. Stopping from two places at once (a signal, and a part ending because of it) returned early from the second and exited before deleting. Found when a copy was left over today; it happened when the stop reached every part at once, as Ctrl+C can.
- **From the review pass** (9 findings; 7 fixed):
  - A quick untick right after a tick could send "ticked" twice (the box only changed when the board reloaded). Ticks now show at once and are sent one at a time, in order.
  - The Bosses tab didn't reload after a refresh while it was open, so levels and avatars went stale. (I had removed the line that did it earlier, thinking it did nothing; the review was right that the tab needs to watch for refreshes itself.)
  - A future patch removing a difficulty or lowering a party limit would have made the whole tab fail to load, with the planner unreachable to fix it. Old plans now load: removed entries are left out, oversized parties count as the largest allowed.
  - After a reset, the page could ask for the board every second while the server's clock was behind. It now asks once per reset.
  - A tick and a plan save at the same moment could leave a tick for a boss no longer planned. The tick is now checked and saved in one transaction.
  - The "is this your character?" check had three copies; there's now one, `ownCharacter()`, for when login comes.
  - Plans are matched with a lookup instead of a search per boss.
  - **Not changed:** loading the full character list for the tab and checking the 29 picture files on each load. Both are negligible for one person on this Mac.
- **Tests:** 411 server and 206 app tests, in California time and UTC. Full mutation testing: 100% (server and shared, and the app's logic). Two mutants are marked as harmless with their reasons: the database filter that only narrows what's read for the board, and the name of the tick queue. `qa:check`: 145/145, with 27 new checks for the Bosses tab (planning, the 14-crystal limit, Extreme Lotus's party of 2, Escape without saving, ticks kept after reloading, weekly and monthly resets, the other world, bad requests, a narrow window).
  - **Found by mutation testing:** nothing checked that unticking one boss leaves the others ticked, that the world's crystal count leaves out a character's over-14 ones, or that ticking reloads only the board. And a tie-break I wrote between equal crystals did nothing (JavaScript's sort already keeps their order), so it's gone.
  - **Found by planting bugs in the page by hand:** 15 of 16 were caught at first. The miss: the page could have reloaded the board every second without any test noticing. That's checked now.
  - **My mistakes along the way:** test expectations that put Zakum in a plan twice, forgot a character on Hyperion, and misread how the browser tool reports a disabled section; a test variable typed too narrowly; and the useful refresh line I removed (above).

## v1.1.0 (2026-10-23): the level line

- **"EXP per day | Level"** at the EXP chart's top left (layout B of five mockups) swaps the chart between the daily EXP bars and **the level line**. The range, boxes, dates and countdown stay the same, and each view has its own heading.
  - **The line:** the level on each checked day, with progress through the level (278 at 93% is 278.93), so it climbs smoothly between level-ups. Nothing new is collected: it comes from the totals already saved.
  - **Highlighted dots** (gold in Ren, pink in Pochacco) mark level-ups. A level-up on a day that wasn't checked shows on the next checked day, whose tooltip says "reached 278 since the last check (Oct 19)". Today is a white dot, and up to 14 days every checked day gets a small dot.
  - **The scale** is rounded out to quarter levels ("278 · 25%"), with lines every quarter, level, or few levels, and never above level 300.
  - Each day has a tooltip ("Lv. 278 · 93.00%", rounded down so an unfinished level never shows 100.00%).
- **Fixed: a range reaching level 300 counted it as 301**, crediting an extra level to its "% of a level a day" (since v0.9.0). Found while building the line.
- **Dropped from the plan for now: the Lookup tab.** Per-day EXP for characters we don't track isn't possible without checking them over and over at scale, which means getting around Nexon's limits (as open-source scrapers do). Noted under "Later", with how it could come back. The versions after it moved up one. The plan's Bosses version gained research on MapleScouter (KMS-only; an open-source reverse-engineering of its boss maths exists, without a license).
- **The level cap (300) now lives in the shared package**, used by the EXP table and the page alike.
- **From the review pass** (9 findings, all fixed):
  - The line's points sat slightly off their day columns, and at 90 days a narrow window could scroll sideways. The level chart's columns are now gapless, and the line shares their box.
  - The note said "gold dots" (they're pink in Pochacco).
  - A level-300 character got a "300 · 25%" line.
  - 99.996% showed as "100.00%". My first fix showed 278.2 as "19.99%", because of how 278.2 is stored, and a test caught it.
  - An inconsistent record (more gained than its total) would have made the whole EXP section fail. Its gain is now ignored. My first guard invented level-ups from level 1, and a test caught that too.
  - Duplicated date formatting.
  - The page hard-coded 300.
  - The switch sat inside the chart's heading, so screen readers read the buttons as the title.
- **Tests:** 373 server and 177 app tests, in California time and UTC. Mutation testing on the changed code: 100%. `qa:check`: 118/118, with new checks for the Level view (against a hand-worked 90-day history), a narrow window, and points lining up with their days.
  - **My mistakes along the way:** test expectations that compared levels exactly (EXP-built fractions are a hair off), used fractional EXP, or miscounted which days are in "7 days". I also first drew dots on every day at 90 days, which crowded the line.

## v1.0.1 (2026-10-23): testing that doesn't depend on your data, and safer updates

From a look at how we test: what was redundant, and what was weak.

- **`npm run qa:check`, the click-through, is now part of the project** (it used to be a throwaway script of mine that expected your data's numbers). It starts an empty QA copy with a **fake Nexon** and checks the production build in Chrome. 111 checks:
  - every page and button, and the edge cases (name rules, not found, the other world, numbers that don't fit the EXP table, level 300, the shared Legion, reordering at both ends, delete and cancel, the EXP table's jumps, both themes, and the Ren sky after switching)
  - a known 90-day history, checked against hand-worked numbers
  - a real refresh with a level-up and a character that vanished
  - eight kinds of failure, bad requests, and a narrow window

  It caught the Ren bug when that was put back on purpose.
- **The fake Nexon** (`server/scripts/fakeNexon.ts`): made-up characters on this Mac, answering like the real one, with real little avatar pictures and controls to change or remove characters. No internet, nothing sent to Nexon. Also for hand tests: `npm run qa -- --fake-nexon`. It needed one setting, `NEXON_IMAGES_URL`, which only accepts an http(s) address on this Mac.
- **`app:restart` rehearses first.** It tries the new version on a copy of your real database (on port 4756), updating it and loading every character, and stops before touching anything real if that fails. `npm run app:rehearse` does only that. Tried for real: on your data, with the port taken, and interrupted with Ctrl+C (nothing left behind).
- **The GitHub check builds the production page too**, so a broken build shows there, not at `app:restart`.
- **Testing rules** (`CLAUDE.md`):
  - no separate coverage step (100% mutation testing implies it)
  - hand-planted bugs only where mutation testing doesn't reach
  - page tests check what's shown and what happens, not exact wording (except where the words matter)
  - `qa:check` before every version, and each new feature adds its checks there
- **From the review pass** (10 findings, 9 fixed):
  - **My mistake:** while adding the rehearsal I'd moved the step that waits for the updated app to answer, so `app:restart` would no longer tell you whether the app came back up.
  - An old rehearsal server left on its port could have answered for a broken new version; the rehearsal now refuses a taken port and checks it's still its own server answering.
  - Ctrl+C during a rehearsal left its server, the copy of your data and the new build behind.
  - A failed start hid the new version's output.
  - The rehearsal copied avatars and theme art it never used.
  - Smaller: a raw error instead of a clear one, the images setting accepting `file://` addresses, `qa:check` not saying when the QA copy didn't start, and the fake Nexon crashing on malformed requests.
  - Not changed: the rehearsal and the QA copy each keep their own list of "isolate everything in a temp folder" settings (one is TypeScript, the other plain JavaScript); comments in each point at the other.
- **Tests:** 364 server and 167 app tests, in California time and UTC. Mutation testing on the changed code (the new setting and the image address): 100%. `qa:check`: 111/111.
  - **My mistakes along the way:** fake data with more EXP than its level holds (the app rightly refused it; it's now a deliberate check), and a refresh expectation that forgot the other world's characters.

## v1.0.0 (2026-10-23): first real use

The always-on app is in real use, with real characters tracked from 2026-10-23.

- **Fixed: switching to the Ren theme drew the blossom background in black** (a black tree without blossoms, black petals, a faded moon) until a reload. Reported from real use. The background started a moment before the page switched to Ren's colors, which only Ren's settings define, so it read blank colors. Now the background carries Ren's colors itself (whatever the page's theme), and the page also switches theme before anything on it starts. It only happened in the production build that the always-on app runs. Checked on the production build, including with the second layer taken out.
- **`npm run qa` now tests the production build** (http://127.0.0.1:4753, as the always-on app serves it); the development build (4754) runs some code twice on purpose, which is why my click-through missed the bug above. The rule in `CLAUDE.md` says so.
- **The README** is rewritten for using the app: what it does, where the numbers come from (history starts when a character is added; Nexon updates its rankings on its own schedule), the always-on app's commands, backups and how to restore one, and the dev and QA copies.
- **The EXP table was re-checked:** GMS is still on v.271, whose EXP cut it includes; v.272 (November) isn't out yet, and gets re-checked when it is.
- **From the review pass** (9 findings, 6 real): the Ren fix no longer depends on the order things start in (above); `npm run qa` now stops its build too if stopped during it, and says the production page is built once (restart after changes); the README's backup restore now says to delete SQLite's leftover side files; and the addresses say `127.0.0.1:4750`, where the app actually listens (`localhost` works in browsers but not every tool). Not changed: a "stale colors" case that can't happen (the sky only shows in Ren), and the QA copy's build, which takes a third of a second.
- **Decided: nothing waits on real data.** Bugs noticed in use are fixed in whichever version is open, and the reality checks (Nexon's lag, our EXP per day against another site) happen once there's data.
- **Tests:** 362 server and 167 app tests, in California time and UTC.
  - New: the page is already Ren's when the background starts (fails on the old code), and the background is marked as Ren itself.
  - No mutation run: nothing it covers changed since v0.10.0's full runs (100%). The rule now says so: a full run before a version only when covered code changed.
  - The click-through on the production build passed, apart from one check where my script expected the dev copy's older rank numbers (the QA copy now copies the real database, which has the current ones). On the production build the petals kept falling through every way of switching themes.

## v0.10.0 (2026-10-23): backups and the always-on app

- **The always-on app.** A macOS launch agent starts MikuTracker at login and again if it stops, on http://localhost:4750, with the real database. It runs from its own copy of `main` in the data folder's `app/`, with backups and the 4-hourly Nexon refresh on.
  - **Commands:** `npm run app:install` / `app:restart` / `app:status` / `app:uninstall`. A restart backs up, copies `main`, migrates, builds and swaps the copy in.
  - Its log is `~/Library/Logs/MikuTracker/app.log`.
  - `npm start` is gone.
- **Daily backups** of the real database, made with SQLite's own backup and named by the UTC day.
  - **When:** at start if there's none from today, then checked hourly; before every install or restart (`…-before-update.db`); and by hand with `npm run backup`.
  - **Kept:** the newest 30, plus the first of each month for 12 months (about 42 at most).
  - Decided not to add a "back up now" button or a "start over empty" command.
- **Bugs found and fixed:**
  - **The dev copy and the real app would have shared one `avatars/` folder,** so deleting a character in one would have deleted the other's pictures. The dev copy now has its own `dev-avatars/` and `dev-backups/`, and its two existing pictures were moved.
  - **One interrupted backup would have blocked backups for the rest of that day:** its half-written temporary file made SQLite refuse the next try. It's now cleared first. (Goal Tracker has the same bug.)
  - **Deleting a character right after a move that went nowhere** (Alt+→ on the last tab, or a drag dropped where it started) **crashed the page to blank.** Found by testing every button by hand; the tabs now ignore a leftover order that doesn't list exactly the current characters.
  - **"Failed to fetch"** (the browser's words when the server can't be reached) now reads "Couldn't reach MikuTracker's server. Is it running?".
  - **From the review pass** (`/code-review`, 10 findings, 9 real; the tenth, reading the backups folder twice, isn't worth changing):
    - `app:restart` moved the running app's libraries into the new copy before it was ready, and migrated the database and deleted the old files while the old app was still running. It now builds the new copy with the running app untouched (libraries cloned), and only then stops, backs up, migrates and swaps; a failure restarts the old app.
    - A before-update backup counted as the day's backup, so an update day got no regular one. Now only a regular one counts.
    - The dev copy's own folders were chosen from `MIKU_DATABASE` only, so `DATABASE_URL` pointing at `dev.db` would have used the real backups and avatars. Now decided by the database file.
    - A reorder the server failed to save stayed on screen as if saved; it now goes back to the saved order (the error shows). An unchanged order no longer leaves a draft behind at all.
    - `npm run qa`: a failure exited as success, its tsx and vite processes could outlive it and keep the ports, and a failed copy left its folder behind. All fixed and tried for real.
    - Finding Node for the launch agent no longer crashes `app:status` or `app:uninstall` when `which node` fails.
- **New way of testing** (decided 2026-10-23, written into `CLAUDE.md`):
  - **`npm run qa`:** a throwaway copy of the app (your data copied into a temporary folder, its own ports 4753/4754, deleted when stopped). All testing by hand or in a browser happens there, never on the dev copy or the always-on app.
  - **Mutation testing now covers the code where accuracy matters:** server, shared, and the app's `lib/` and `api/`. The page's components are checked with normal tests, screenshots, and a click-through of every button on the QA copy before each version. Also reality checks against real data, and a review pass before each commit.
- **The plan after v1.0.0** now has its own version for everything, each to be discussed before building: Lookup tab, leveling chart, avatar history, Docker check, data size check, weekly boss tracker, daily and weekly checklist, symbols, HEXA, gear tab, flame / potential / Star Force calculators (v2.0.0+), and bosses (v3.0.0). Export and login are noted for later.
  - Version numbers now go by importance (`CLAUDE.md`).
- **Tests:** 362 server and 165 app tests, in California time and UTC. Server coverage is 100%.
  - **Mutation testing:** server 1249/1249 (plus 8 that looped forever and were stopped); the app's logic 423/423 under the new scope. The real data folder was unchanged by the full runs.
  - **The launch agent's settings file** is read back by macOS's own `plutil`.
  - **9 deliberate bugs** in backups, the launch agent and the folders: 8 were caught at first, and the ninth (a backup written straight to its final name) led to the new interrupted-backup test, which found the bug above.
  - **The by-hand click-through:** 112 checks of every button, page and edge case (adding level-300 Kraane, name checks, not found, wrong world, reordering at both ends, delete and cancel, the EXP table's jumps, both themes, eight kinds of failure, bad requests to the server, a narrow window). All pass after the fix.
  - **My mistakes along the way:** four failures in my first click-through were my script's (a wrong search address, two buttons sharing a style, reading the highlight a split second early). I had also tested on the dev copy and restored it by hand, which is why the QA copy exists now.

## v0.9.0 (2026-10-21): EXP ranges, and today's bar

From using v0.8.0. Backups and the always-on app move to v0.10.0.

- **Today's bar grows with each check of Nexon** (every 4 hours), instead of the chart showing only finished days.
  - Each check now adds the EXP gained since the check before to the day's saved `gained`. The first check of a day counts from the last check before it.
  - A character added this morning shows its EXP after the next check, instead of waiting for tomorrow.
  - **When a check finishes,** the page loads the characters and the chart again by itself.
  - **Existing saved days** were filled in by the `daily_gained` migration from the day before's total (0 for each character's first day). Tried on a throwaway database and on `dev.db`.
- **7, 14, 30 and 90-day ranges** (layout B of the mockup) replace the three stats. Each range's box shows:
  - the daily average
  - the share of a level gained a day ("+20.5% a day", across level-ups)
  - the total EXP

  Today counts in every range. Clicking a box, or the buttons at the top right of the chart, picks a range: the chart shows that many bars, the average line is that range's, and **Time to level uses its average**.
  - At 30 bars the amounts are smaller; at 90 they're only in the tooltips. The dates thin out and always include "Today".
  - The best-day stat is gone (it isn't in the chosen layout).
- **No meaningless scale** when every day is 0 or "no data".
- **Noted for after v1.0.0:** a gear tab (each piece with its flame and flame score, stars and potential) and, maybe, an upgrade advisor using MapleScouter's information, depending on what it allows.
- **Tests:** 337 server and 159 app tests, in California time and UTC. Server coverage is 100%. Mutation testing: server 1105/1105 (plus 8 that looped forever and were stopped), app 902/902. The real data folder was unchanged by the full runs.
  - 12 deliberate bugs in the checks, the ranges, the page and the reloading were all caught.
  - **Gaps the full runs found, now covered:**
    - another character's checks on the same days
    - three days of checks in a row
    - a character added and not checked again until the next day
    - a snapshot for a character with none yet
  - **Removed as unnecessary:** two conditions in the reloading and the history check, which could never change what happens.
  - **My mistakes along the way:**
    - a test expectation that put a check inside the 7 days when I meant just before them
    - a time-to-level figure worked out wrong by hand (8.7 months instead of 8.6)
    - a made-up level curve in the mockup that ran forever at 90 days
    - a test file that didn't save on the first try

## v0.8.0 (2026-10-21): the character view

- **The EXP section, below the selected character:** EXP over the last 7 days, the daily average (14 days) and the best single day, with its date.
- **The daily EXP chart:** one bar per finished UTC day for the last 14 (today isn't finished, so it isn't a bar).
  - Each bar has its amount above it ("5.60T", or "0" for a checked day without EXP), its day below, and its exact EXP in a tooltip (mouse or keyboard).
  - A day that wasn't checked is a hatched "no data" stub. Its EXP lands on the next checked day, marked "2 days", and such a combined bar is never the best day.
  - A round-numbered scale, and a dashed line at the daily average with its legend.
  - "New day in 20h 49m 05s · 00:00 UTC is 5:00 PM your time", counting down each second. At 00:00 UTC the chart is fetched again, so yesterday's bar appears.
  - With no history yet: no scale, and a note saying the first bar appears once a full UTC day has been checked.
- **Time to level:** at the daily average, the time to the next level and the next multiple of 5, the EXP to go, and roughly when (in local time). A new character says "Not enough history yet"; one with no EXP in 14 days says "Not at this pace"; level 300 says there's nothing left.
- **Decided while building:** the daily average divides by the days actually tracked (up to 14), not always 14, so a newly added character's average isn't too low. With no snapshot in the last 14 days, there's no average.
- **The API:** `GET /api/characters/:id/progress` (bars, stats and goals; 404 for another owner's character).
- **Tests:** 328 server and 147 app tests, in California time and UTC. Server coverage is 100%. Mutation testing: server 1081/1081 (plus 8 that looped forever and were stopped), app 809/809. The real data folder was unchanged by the full runs.
  - 8 deliberate bugs in the EXP math, the API and the chart were all caught.
  - Gaps the full runs found and now covered: the countdown's timer being stopped, the chart's grid lines, the best day's date note, and that only the chart is fetched again at 00:00 UTC. The snapshots' order now doesn't matter to the EXP math (it sorts them itself), with a test.
  - The countdown's effect is marked as not needing its list of inputs tested: the whole section is rebuilt for each character, so they never change.
  - **Fixed after looking at screenshots:** a squashed chart with missing dates, a meaningless "1, 1, 1, 0, 0" scale with no history, and "Not at this pace" shown for new characters.
  - **My mistakes along the way:** two hand-calculated dates in tests were wrong (the page was right, and one date depends on the time zone, so the test now expects each zone's own date); a test expected an average from month-old data; and a test counted the new progress requests as character-list requests.

## v0.7.0 (2026-10-21): the refresh (every 4 hours)

- **Every 4 hours, every character is looked up in Nexon's rankings again** (decided instead of once a day: a watch saw no ranking changes for hours, so when Nexon updates is unclear).
  - Checked when the server starts and every 15 minutes, so a sleeping Mac catches up. Runs never overlap.
  - Each check updates the character and today's snapshot, and downloads the avatar only when its look changed.
  - Only where `MIKU_REFRESH` is on (the always-on app from v0.9.0); `npm run refresh` does one by hand.
- **One snapshot per character per UTC day,** updated in place with the day's latest numbers. A day with no change still keeps its snapshot (0 EXP gained), so "didn't play" and "not checked" stay different.
- **Characters no longer found** (renamed, dropped out, or on the other world) are marked "not found since …", keep their history, and say so on Home. Found again, the mark goes.
- **When Nexon can't be reached or answers strangely,** the run stops at once, records why, and marks nobody missing. One character's EXP not fitting the table fails only that one.
- **Each run is recorded** (`RefreshRun`, `GET /api/refresh`). Home shows "Checked Nexon today at 08:03 UTC (1:03 AM your time)", or the problem.
- **Ranks have their own tiles:** world rank ("Kronos rank") and overall rank (all NA worlds), next to Legion and raid power.
- **Tried for real:** a refresh of the dev copy's two real characters updated both, keeping one snapshot each for the day.
- **Housekeeping:**
  - the `/mutation-audit` skill now describes the app's mutation testing, jsdom's limits and the data-safety rules
  - `npm run db:migrate -- --name …` now passes the name to the right command (it used to land on `prisma generate`)
  - the brief moved to `tempdata/`
  - the site isn't being made for phones for now (desktop only)
- **Tests:** 306 server and 125 app tests, in California time and UTC. Server coverage is 100%. Mutation testing: server 992/992 (plus 7 that looped forever and were stopped), app 638/638. The real data folder was unchanged by the full runs.
  - 9 deliberate bugs in the refresh and its display were all caught (the two local-day ones only in the California-time run, which is why every suite runs in both).
  - Gaps the full runs found and now covered: the refresh's tab order (my test added characters in an order that matched it), and recording a failure that isn't an error object.
  - **My mistakes along the way:**
    - an edit wrote a stray `\n` into `server/package.json`, which crashed the running dev copy until restarted
    - a test's fake served the same picture for a "new look"

## v0.6.0 (2026-10-21): the add-a-character box, improved

From using v0.5.0. The plan's later versions moved up by one: the daily refresh is now v0.7.0, the character view v0.8.0, and backups and the always-on app v0.9.0.

- **The + box opens directly below the +,** with matching left edges, above the sections under it. Before, it was hidden behind the next section and opened off the left of the page. Near the right edge it slides left to stay inside its section, and measures again when a result makes it wider.
- **The search result is a full preview** (layout C, chosen from five in `docs/add-character-mockup.html`, which is kept):
  - the character's **real avatar at 2×** (192 px, sharp pixels)
  - level, the EXP bar, world and overall rank, Legion and raid power
  - **Add <name>**

  The server downloads the avatar during the search and sends it as image data, so the page still never contacts Nexon.
- **Adding right after a search is instant:** the server remembers each owner's latest search (picture included) and uses it, with no new Nexon requests. A new search replaces it, adding uses it up, and after an hour it looks the character up again.
- **Legion is shared by a world's characters:** Nexon lists it under one character per account per world. Once that character is added, every character there shows its Legion ("listed under" that character); until then it's **N/A**, with a hint.
- **Noted for after v1.0.0:** a separate tab to look up any character without adding it.
- **The box has a solid background** (in Ren, the text behind it showed through).
- **Tests:** 282 server and 116 app tests, in California time and UTC. Server coverage is 100%. Mutation testing: server 876/876 (plus 7 mutants that looped forever and were stopped), app 593/593. The real data folder was unchanged by the full runs.
  - **New tests:** the remembered search (used, replaced, used up, the other world, the hour), the shared Legion, the box's position and sliding (with made-up sizes, since the test browser can't lay out pages), and the preview.
  - **Fixed along the way:**
    - I accidentally deleted the box's Escape / click-outside code while changing it; the existing tests caught it.
    - Two survivors from the full runs: `forgetSearches` was untested, and the re-measure wasn't checked from an already-slid position.

## v0.5.0 (2026-10-21): characters on Home

- **Home has characters:**
  - the world switcher (saved)
  - character tabs with avatars: click to select; drag or Alt + ←/→ to reorder, shown at once and saved
  - **+** to search a name and **Add** it
  - the selected character's level, EXP bar ("86.92% to level 286 · 86.5T / 99.5T EXP"), ranks and Legion
  - **Delete**, which asks first and removes the history too
- **Adding looks the character up in Nexon itself**, saves its first snapshot, selects it, and downloads its avatar.
  - Duplicates are refused (named as Nexon spells them), even when added at the same moment.
  - A failed avatar download doesn't stop the add.
- **Avatars are saved in the data folder:** only from Nexon's https servers, checked to really be pictures, named after their contents, and kept for the planned avatar history. Unused files are removed after a delete.
- **New tables:** `Character`, `Snapshot`, `Avatar` and `Selection`. Tab positions are always 0, 1, 2… in each world.
- **API:** `/api/characters` (list, add, reorder, select, delete), and settings can save the world. `AVATAR_DIR` was added to the config. The Nexon client can download images, through the same polite queue.
- **Tried for real** in the dev copy: batterboi was added through the real API and Nexon, shown in both themes, then deleted (its avatar file was removed too).
- **Incident, found and fixed:** the real `theme-art/` folder, with the Pochacco picture from v0.2.0, was deleted, and an empty `fresh/` test folder appeared in the real data folder.
  - **Cause:** mutation testing broke `config.ts` so the data folder fell back to the real one. The config's guard only checked the database path, so a test's clean-up (`rmSync` of the theme-art folder) and a database test then worked in the real folder.
  - **No database was touched,** and the art was restored from `tempdata/`.
  - **The fix has three layers:**
    - test runs get a fake home folder, set in the test setup, which mutation testing never changes
    - the guard now covers every folder, against both the given and the account's own home
    - tests that create or delete files use the test setup's paths

    Reproduced first. Afterwards, four broken configs (including the guard switched off) and full mutation runs of server and app left the real folder exactly as it was.
  - **Follow-up found while checking:** in worker threads (how mutation testing runs tests), `os.homedir()` ignores a changed `HOME`, so the fake home only worked under plain `npm test`. The config now takes the home folder from `HOME` when it's set, and a test checks this; the suite also passes when run in threads.
- **Prisma 7:** `migrate dev` no longer regenerates the database code, so `npm run db:migrate` now does it.
- **Tests:** 266 server and 105 app tests, in California time and UTC. Server coverage is 100%. Mutation testing: server 820/820 (plus 6 mutants that looped forever and were stopped), app 557/557.
  - Mutation runs and deliberate bugs found many untested behaviors, all now covered. Among them:
    - an old look returning as the current avatar
    - each character showing its own avatar
    - closing the gap after deleting a middle or first tab in either world
    - Alt + arrow not triggering the browser's own Back/Forward
    - the + box starting clean
    - Home while loading
    - errors during saving other than duplicates
  - **Corrected along the way:**
    - two "saves nothing" tests that checked before anything could have been sent
    - one test that compared a list with itself
    - one drag test that expected the wrong order (the code was right)
    - my claim that a missing avatars folder crashed delete (it didn't: the guard was already there, just untested)

## v0.4.0 (2026-10-21): the Nexon rankings client

- **Looking a character up** in Nexon's public rankings on Kronos or Hyperion (`server/src/nexon/`).
  - Three requests: the world board (level, EXP, job, avatar, world rank), the overall board (overall rank among all NA worlds) and the Legion board (Legion level and raid power, or "not listed").
  - The result uses Nexon's spelling of the name.
- **Every reply is checked:** sensible levels, EXP and ranks, and avatars only from Nexon's own https servers. EXP that doesn't fit the EXP table is reported, because a GMS patch may have changed the table.
- **Clear errors:** on the other world ("SakuraRin is on Hyperion, not Kronos."), not in the rankings, unreachable (retried twice, waiting 2 s then 6 s), changed shape, and EXP table mismatch.
- **Polite:** one request at a time, at least 1.5 s apart, even when two lookups happen at once, with a 15 s timeout.
- **`/api/search?world=…&name=…`.** Names must be 1–12 letters and numbers, and worlds 45 or 70; bad input is refused without asking Nexon.
- **`npm run nexon:check -- <name> [world]`:** a live check by hand. It was run against the real rankings: found on Kronos, "on Kronos, not Hyperion", and "not found" all behaved as expected.
- **The worlds moved to `shared/`** (the app will show their names), and `NEXON_RANKINGS_URL` was added to the config.
- **Tests:** 203 server and 69 app tests, in California time and UTC. Server tests can't reach the network: any real request fails loudly. Mutation testing: server 594/594 (plus 6 mutants that looped forever and were stopped, which counts as caught), app 300/300.
  - Deliberate bugs and mutation runs exposed gaps, now covered:
    - the "one request at a time" test's fake Nexon answered too fast to ever overlap
    - the real client's parts were untested
    - an error status with a normal-looking body
    - a pause of exactly zero
    - the default location of the built app
  - One test of mine waited through real retry pauses (about 10 s), and was removed because a quicker test already covered it.

## v0.3.0 (2026-10-21): game figures, EXP math, and the EXP table tab

- **The EXP table tab:** the GMS EXP needed for every level from 1 to 299.
  - Ranges: 1–199, 200–299 (the default) and All.
  - Jump to a level: marks the row and scrolls to it, switching ranges if needed.
  - Each row: the exact EXP, the short form, the change from the level before (big jumps in red) and the total from level 1. The header row stays visible while scrolling.
  - It says the table is current as of GMS v.271.
- **Game figures** (`server/src/gameFigures/`): the worlds (Kronos 45, Hyperion 70) and the GMS EXP table, with sources. A test confirms that v.271's announced cuts for levels 210–259 turn the old GMS table into this one, and that no other level changed.
- **EXP math** (`server/src/calc/`):
  - total EXP and its reverse
  - progress through a level
  - EXP to reach a level
  - UTC days and the next 00:00 UTC
  - time to the next level and to the next multiple of 5

  Impossible progress is refused.
- **Formatting** (`client/src/lib/format.ts`): EXP to 3 significant digits, durations and future dates.
- **`/api/exp-table`.**
- **GitHub workflow:** the checkout and Node setup actions moved to v7, replacing the retiring versions.
- **Tests:** 131 server and 69 app tests, in California time and UTC. Mutation testing: server 419/419, app 300/300.
  - Mutation runs and deliberate bugs exposed untested behavior, now covered: impossible progress passed straight into `totalExp` and `progress`; scrolling to a jumped-to row; jumping at the edges of the ranges; an invalid jump leaving everything else alone; only one range button showing as chosen; and a +50% change not being marked as a big jump.
  - One of my hand-calculated expected values was wrong (+130.8% instead of +131.7%), not the code, and was corrected.

## v0.2.0 (2026-10-21): the skeleton

The first app code: a working website with the feature tabs and the two themes, its API, and the full test setup.

- **The app:** feature tabs down the left edge (Home, four TBD tabs, then the EXP table and Themes at the bottom), each with its own address. Home and the EXP table are placeholders for now.
- **Themes:** Ren (the default) and Pochacco, saved on the server. The Themes tab shows each theme's own preview.
  - Theme art lives in the data folder (never in git), and each theme uses its own art when present.
  - Ren otherwise draws a moonlit blossom tree with falling petals; Pochacco shows gingham.
- **API:** `/api/health`, `/api/settings` (the theme) and `/api/theme-art`. Errors always come back as clear JSON. Big numbers are sent exactly, or refused.
- **Settings in one place** (`server/src/config.ts`). It refuses: a test run without a throwaway database, or with one inside the real data folder; addresses other than this Mac (except Docker with `MIKU_IN_CONTAINER=1`); bad ports; and on/off typos.
- **Database:** Prisma 7 with SQLite and the first table (`Settings`, one row per owner). `npm run db:migrate` works on `dev.db`.
- **Commands:** `npm run dev` (dev copy on 4751/4752 with `dev.db`) and `npm start` (port 4750, real database).
- **Tests:** 76 server and 24 app tests, in California time and UTC.
  - Server coverage is 100%.
  - Mutation testing: server 261/261, app 106/106, with three mutants marked as provably harmless, each with its reason.
  - The GitHub workflow runs the typecheck and tests on version branches.
- **Fixed during this version:**
  - The test-database guard would have treated a folder named like `..cache` as outside the real data folder.
  - In the Pochacco theme, the Ren card's preview showed Pochacco's art.
- **Docs:** `DESIGN.md` (how it works now) and `CLAUDE.md` (how we work). The `PLAN.md` updates from v0.1.1 onward: the leveling line chart, the data-size check and the Docker check after v1.0.0; keeping saved data forever; and Stryker moved to the start.
- **Research:** `scripts/nexon-watch.mjs` logs when Nexon's rankings update, to pick the daily refresh time.

## v0.1.1 (2026-10-20): plan updates

- `PLAN.md`: added avatar history (seeing each character's old looks) to "After v1.0.0". From v0.5.0, avatar images are saved under a name taken from their contents and never overwritten, so the history needs no rework later.
- `PLAN.md`: the rankings are expected to update more than once a day. The update watch at the start of v0.2.0 now only picks the time of the daily refresh.

## v0.1.0 (2026-10-20): planning and mockups

No app code yet.

- `PLAN.md`: what v1.0.0 includes, the versions and steps to get there, the testing done at every step, risks, decisions, and research (Nexon's rankings data, the GMS EXP table current as of v.271, reset times).
- `docs/theme-examples/index.html`: the approved mockup. It has the left tab rail, Home in separate sections, character tabs, the daily EXP chart, time to level, the EXP table tab with the real GMS table, and the Ren and Pochacco themes.
- `README.md` and `CHANGELOG.md`.
- `.gitignore` (which keeps `tempdata/` and theme art out of git) and `.claude/settings.json` (the commands Claude may run without asking).
