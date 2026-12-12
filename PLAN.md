# Plan

What we're building for v1.0.0, the versions and steps on the way there, the decisions behind them, and research findings. When a part is built, its description moves into `DESIGN.md` (added with the first code; it describes how the app works **now**), and this file keeps only what's next.

## v1.0.0 in one paragraph

A local website, always running on this Mac, that tracks GMS characters on **Kronos** and **Hyperion**. You add a character by searching its name. Once a day, after 00:00 UTC, the app looks every character up in Nexon's public rankings data and saves a snapshot. From those snapshots it shows:
- level and EXP progress, as a percentage and as have / needed
- ranks and Legion
- a bar chart of EXP gained per UTC day
- the 7-day total, the 14-day daily average and the best day
- the estimated time to the next level and to the next multiple of 5

An EXP table tab shows the current GMS EXP for each level. Two themes (Ren and Pochacco) can be switched in a Themes tab. The approved look is the mockup in `docs/theme-examples/index.html`.

## What v1.0.0 includes

**Layout** (as in the mockup)
- Feature tabs down the far left edge of the screen: Home and the **TBD placeholder tabs** at the top (each opens a "still to be decided" page), EXP table and Themes at the bottom.
- Home is split into separate sections: world switcher and character tabs; character and stats; daily EXP chart; time to level. Small corners, no single surrounding box.

**Worlds and characters**
- World switcher: Kronos (ID 45) and Hyperion (ID 70). Each world keeps its own characters and remembers which one was selected.
- Adding: **+** at the end of the character tabs opens a search box. Search for a name, see the result (avatar, level, job, world), then click **Add**. Clear messages for each case:
  - not found in the rankings
  - on the other world
  - already added
  - Nexon unreachable
- Character tabs show the icon, name, level and job. Click to switch; drag left and right (or Alt + ←/→) to reorder. The order is saved.
- Deleting asks first, and also deletes the character's history.

**The character view**
- Avatar, name, job, world, overall rank and world rank.
- Level, with an EXP bar: "86.91% to level 286 · 86.5T / 99.5T EXP".
- Legion level and raid power: the character's own Legion lookup, since Legion belongs to the account.
- Stats: EXP over the last 7 days, the 14-day daily average, and the best day.
- **Daily EXP chart:** one bar per finished UTC day for the last 14 days, with the amount above each bar, a dashed 14-day average and a hover/focus tooltip. A live countdown shows when the next UTC day starts, in local time, and the chart moves on by a day at 00:00 UTC.
- **Time to level**, at the 14-day daily average: to the next level, and to the next multiple of 5 (207 → 210, 285 → 290). Each shows the EXP still needed, the time ("≈ 4.3 days", "≈ 5.6 months") and an estimated date. It handles "no EXP in 14 days" and level 300.

**Daily refresh**
- Once a day after 00:00 UTC (the exact time depends on when Nexon updates; see Risk 1). It catches up on start-up or wake if it was missed. It's checked hourly while the app runs, like Goal Tracker's backups.
- One character at a time with a short pause between requests, a timeout, and a couple of retries.
- Every Nexon response is checked against the shape we expect. A changed shape is reported, not saved.
- A snapshot is saved only when the data changed. On failure the last saved data stays on screen, with "Updated …" or the error shown on Home.

**EXP table tab:** levels 1–299 from the GMS table (see the game figures below). Range buttons (1–199, 200–299, All), jump to a level, the short form, the change from the level before, the total from level 1, and a header row that stays visible while scrolling.

**Themes tab:** Ren (the default) and Pochacco, saved as a setting.
- Theme art (Pochacco's background, and Ren's later) lives in the data folder, never in git. The app serves it from there.
- Without the art, each theme falls back to its own drawn background: Ren's ink tree with petals, Pochacco's gingham.

**Behind the scenes**
- **Backups:** daily, plus before every database update. Kept: the newest 30 plus one per month for 12 months.
- **Always-on app:** a macOS launch agent runs it from its own copy of `main`. Commands: `app:install`, `app:restart`, `app:status`, `app:uninstall`, `app:fresh-start`.
- **Two databases:** the real one (`miku.db`) and a dev one (`dev.db`), both in `~/Library/Application Support/MikuTracker/`.
- Only listens on `127.0.0.1`. No analytics. The only outside requests are to Nexon (rankings and avatars) and Google Fonts.

## How the code is organized (same pattern as Goal Tracker)

- `shared/`: zod input rules used by the server and the app (character search, add, reorder, settings).
- `server/src/config.ts`: **every** setting in one place, from environment variables with local defaults: data folder, database file, backup folder, theme-art folder, host, port, whether backups and the daily refresh run, and the refresh time.
- `server/src/gameFigures/`: the worlds and the GMS EXP table, each figure with its source and patch/date.
- `server/src/calc/`: pure calculations, with no database and no HTTP:
  - UTC days and the next 00:00 UTC
  - converting level + EXP into total EXP
  - EXP gained per UTC day from snapshots
  - stats
  - time to the next level and the next multiple of 5
- `server/src/nexon/`: the rankings client. It builds the request, fetches, checks the response with zod, and turns it into our own shape. `fetch` is passed in, so **tests never reach the real Nexon**: they use a fake with saved sample responses.
- `server/src/services/`: connect the database to `calc/` and `nexon/` (characters, snapshots, refresh, settings).
- `server/src/routes/`: the API. `server/src/owner.ts`: the one place that says whose data this is.
- `client/src/api/`: the only place the app talks to the server. `client/src/lib/`: display logic as plain tested functions (EXP formatting, durations, chart scaling). `components/` and `pages/` are mostly layout.

**Database (Prisma, SQLite):**
- `Character`: owner, world, name, the name in lowercase for finding duplicates, job, latest level and EXP, avatar, tab order, added time, last refresh result.
- `Snapshot`: character, captured time, UTC day, level, EXP, total EXP, ranks, Legion level, raid power. Big numbers use `BigInt`.
- `Settings`: theme, selected world, selected character per world.
- `RefreshRun`: when each daily refresh ran, and what happened.
- Deleting a character deletes its snapshots.

## Testing at every step

Each step below ends with all of these done and passing:
1. **Tests for every new behavior.** Prefer checks that don't reuse the code under test: hand-computed values, step-by-step simulations, and facts that must always hold (for example, the daily gains add up to the total change).
2. **Every new test is shown to fail on the old or broken code** before it's trusted.
3. `npm test` (server, then app, each in California time and in UTC) and `npm run typecheck`.
4. **Incremental Stryker** on the code the step touched, with `--concurrency 2` and `nice -n 19`, until every mutant is caught. A mutant is only disabled with a written reason, and only if it provably can't change behavior.

Before each version is committed: `npm run test:coverage`, a **full** Stryker run of the server and the app, a CHANGELOG entry, matching `version` in every `package.json`, and a version number you've agreed to. Then push the version branch so the GitHub checks run. You push `main` and the tags.

Rules carried over from Goal Tracker:
- Tests use a throwaway database, and the code throws if a test run has none.
- Only `Date` is faked, starting from a fixed time.
- API tests use one server per file, bound to `127.0.0.1`.
- No test ever touches the network.
- This Mac has 8 GB of memory: at most two mutation runs at once, and nothing else heavy alongside them.

## Versions and steps

### v0.1.0: planning and mockups (this save)
`README.md`, `PLAN.md`, `CHANGELOG.md`, `.gitignore`, `.claude/settings.json`, and the approved mockup in `docs/theme-examples/`. No app code.

### v0.2.0: the skeleton — done
Built and described in `DESIGN.md`; see `CHANGELOG.md`. Still running: the **Nexon update watch** (`scripts/nexon-watch.mjs`, research only), started 2026-10-21 03:35 UTC on the top 5 of that week's EXP ranking. Check it with `node scripts/nexon-watch.mjs --summary`; its result picks the daily refresh time in v0.7.0. As of 04:06 UTC: no changes in about 1.5 hours.

### v0.3.0: game figures, EXP math, and the EXP table tab — done
Built and described in `DESIGN.md`; see `CHANGELOG.md`.

### v0.4.0: the Nexon rankings client — done
Built and described in `DESIGN.md`; see `CHANGELOG.md`.

### v0.5.0: characters on Home — done
Built and described in `DESIGN.md`; see `CHANGELOG.md`. (The `Snapshot` table and the first snapshot on adding came in this version; v0.7.0 adds the daily ones and `RefreshRun`.)

### v0.6.0: the add-a-character box, improved — done
Not in the original plan: came from using v0.5.0. Built and described in `DESIGN.md`; see `CHANGELOG.md`. (The later versions moved up by one.)

### v0.7.0: the refresh (every 4 hours) — done
Built and described in `DESIGN.md`; see `CHANGELOG.md`.

### v0.8.0: the character view — done
Built and described in `DESIGN.md`; see `CHANGELOG.md`. (The daily average divides by the days actually tracked, up to 14, instead of always 14 as first planned, so a newly added character's average isn't too low.)

### v0.9.0: EXP ranges, and today's bar — done
Built and described in `DESIGN.md`; see `CHANGELOG.md`. (From using v0.8.0: today's bar grows with each check, and 7, 14, 30 and 90-day ranges replaced the three stats. Layout B of the mockup.)

### v0.10.0: backups and the always-on app — done
Built and described in `DESIGN.md`; see `CHANGELOG.md`. (No "back up now" button and no "start over empty" command: decided 2026-10-23 they're not needed. The dev copy got its own avatars and backups folders.)

### v1.0.0: first real use — done
The always-on app in real use: the README rewritten for using it, the EXP table re-checked (still current at v.271), the Ren sky fixed after switching themes, and `npm run qa` testing the production build. See `CHANGELOG.md`.

**Decided 2026-10-23: nothing waits on real data.** Bugs noticed while using the app are fixed in whichever version is being worked on then, and the reality checks below are done once there's enough data, also in whichever version is open.

**Reality checks, once there's data:**
- **How far Nexon's rankings lag behind the game.** Next time a character levels up, note when the game showed it and when the always-on app first does; that shows roughly how often Nexon updates. (On 2026-10-23 at 08:31 UTC Nexon listed RemyRabbit at level 278, 93.3%, which matched the game as far as we know.)
- **Our EXP per day against another site** (for example mapleranks) for the same characters and days.
- **Check the real data size** (was v1.2.1; moved here 2026-10-23, since it only needs a few weeks of real use): after some real use, measure the database (snapshots), the avatar images and the backups folder, and compare them with the estimates (about 100 bytes per snapshot, so about 36 KB per character per year). Revisit the "keep forever" decision only if the real numbers are much bigger.
- **The EXP table** was re-checked on 2026-10-23: GMS is still on v.271 (whose EXP cut it includes), and v.272 (the November update, test server Oct 29 – Nov 1) isn't out yet. **Re-check it when v.272 is released.**

## After v1.0.0

**Every version here is an early plan: each one gets discussed in detail before it's built.** Version numbers go by importance (the first number for major changes), not strict semver.

### v1.1.0: Leveling line chart — done
Built as layout B of the mockup (a "Level" switch on the EXP chart); described in `DESIGN.md`, see `CHANGELOG.md`.

### v1.2.0: Weekly boss tracker — done
How it works is in DESIGN.md ("Bosses"). **Still unconfirmed:** Jupiter's prices (the wiki's 593M / 1,190.6M against masonym.dev's 591M / 1,205.2M), and whether the Heroic ×5 is applied before or after the party split (a few meso at most). Check both in the game or a newer source. History of past weeks is under "Later": the ticks of past weeks are already kept.

### v1.3.0: Daily and weekly checklist — done
How it works is in DESIGN.md ("Checklist"). **Still to check:** Flag Race's Thursday reset (from the owner; not documented in what was found). History of past days and weeks is under "Later" (the ticks are kept).

### v1.4.0: Symbol calculator — done
How it works is in DESIGN.md ("Symbols"); the costs, Force and symbols a day are in `server/src/gameFigures/symbols.ts` with their sources. **Still to check in the game:** Vanishing Journey and Chu Chu Island giving 40 a day (we assume their story quest is done). (The weekly quest's 240 once a week is GMS v.272's patch notes, v4.3.0.)

### v1.5.0: Gear tab (equipped items) — done
How it works, what's listed and how the list is checked are in DESIGN.md ("Gear"). **Still to check in the game:** that the Guild Castle Brooches are the guild shop's totems.

### v2.x: gear details, then the best upgrade per meso
Planned 2026-10-24 with the owner, one version per step, each building on the last:
- **v2.0.0, gear details — done.** How it works, the figures and their sources are in DESIGN.md ("Gear details"). **Still to confirm** (no readable source yet): Lv. 138–199 weapons from 26★ and Lv. 250 (Destiny Stage 2) weapons from 23★ (unknown everywhere: nobody stars them that far; masonym's estimates, marked on the page); shoes' speed +2 from 11★ or 12★ (masonym and the wiki disagree; a 12★+ pair of shoes in game would settle it).
- **v2.1.0, flames — done.** The flame score, the Gear group in the rail and the Flames page (Upgrade and Targets, Black Flames, the odds and costs that were planned for v2.3.0): how it works, the maths and the sources are in DESIGN.md ("Flames"). **Still to check:** that GMS uses Korea's Black Flame odds (Nexon Korea's page; mafhcow and Whackybeanz assume it too). The owner thinks Xenon may value one stat until breakpoints; scored as three equal main stats for now.
- **Each system all the way through, cost included** (decided 2026-10-24: upgrades aren't 100%, so final damage alone doesn't say whether an upgrade is worth it):
  - **v2.2.0, Star Force — done.** The Star Force page (layout A of 5 mockups, `tempdata/gear-research/starforce.html`): how it works, the maths, the figures and their sources are in DESIGN.md ("Star Force"). Not done (the owner, 2026-10-27): star transfer (starring a fodder copy and moving its stars): v11.2.0.
  - **v2.3.0, potential — done.** The Potential page (layout A of 5 mockups, `tempdata/gear-research/potential.html`), the potential lines' stat values (one set shared by every page; 1% all stat now 14.65), and the corrected Lv. 151+ potential values: how it works, the maths, the figures and their sources are in DESIGN.md ("Potential" and "Gear details"). Research in `tempdata/cubes/` (brendonmay's code and data, the side-by-side comparison, Nexon's notices). **Later** (the owner, 2026-10-28): event and boss cubes (free, or at a value the owner sets); Kanna's HP (it adds to her damage too); checking Zero (whether its second weapon's potential counts); double rank-ups, if a rate turns up; better GMS rank-up rates, if someone measures them (the spreadsheet's are from 2016); whether GMS fixed the 12% HP on Lv. 151+ items (only Demon Avenger's scores depend on it). **Targets by lines** (v11.0.0; the owner, 2026-10-28, after comparing with brendonmay's calculator): a target score on the Potential page is just a number, so nothing says what lines it means (a click near 1,938 looked like "33% ATT", which is 1,776 for a Ren). Show **which line combinations reach a target, with their shares** (for 1,776 with Glowing: ATT + ATT + IED 62%, ATT + ATT + ATT 15%, ATT + Boss + IED 15%, ATT + IED + IED 8%), and let a target be **picked by lines** too, as brendonmay's "33% ATT or better" (then its cost matches brendonmay's, ours being the same maths: checked 2026-10-28, 1 in 74.7 and 1 in 4,355 cubes alike).
- **v2.4.0, the cheapest upgrade — done.** The Upgrades page: how it works is in DESIGN.md ("Upgrades"). What was decided (2026-10-28):
  - **Only a ranking, no new maths:** each system's next step per item exactly as its own page works it out (Flames: one Black Flame; Star Force: the best jump; Potential: the cheaper cube to any better roll), merged into one list by meso per 1% final damage, cheapest first. Booms are priced as on Star Force already (the restored star from Nexon's table, the climb back, each item's boom cost and its two "too rare to risk" boxes); nothing about booms or restoring changes. (Research confirming the trace rules: `tempdata/traces/notes.md`.)
  - **One row per item and system** (an item can appear three times), not only each item's cheapest.
  - **Each row's cost is the whole step, alike for every system** (the owner, 2026-10-28: the mockup showed every flame step as "3m, one flame", which isn't what the upgrade costs): Flames the **meso to any better roll** (Black Flame price ÷ the chance a flame is better: 1 in 14 × 3m = 42m) and the final damage that better roll adds on average; Potential the cheaper cube's meso to any better roll; Star Force the best jump, booms included. (Meso per 1% FD is unchanged: per try or until better, it's the same ratio.)
  - **Every page's events** as checkboxes (Star Force's four, Double Miracle Time, the cube sale), none ticked to start, not saved; the site settings (MVP tier, Black Flame price) apply as on their pages.
  - **A fifth Gear page**, one character at a time (character tabs, like the other Gear pages).
  - **The layout** (five mockups on the real maths, `tempdata/gear-research/upgrades.html`; the owner chose A and E's chart, 2026-10-28): the Gear pages' usual top (world switch, character tabs), then the page's title with a **List | Chart** switch (like Upgrade / Targets) and the events. **List** (layout A): a table, one row per step: the item, the system, the step, meso per 1% final damage (the cheapest in gold), its average cost, the final damage it adds, the chance; clicking a row opens that system's page with the item picked. **Chart** (from E): every step as a dot, its average cost against the final damage it adds (both on scales of tens), coloured by system, dashed lines for the same meso per 1%; clicking a dot shows that step's figures and the item's other steps.

- **Sources (decided 2026-10-24):** the owner allows using data and methods from community tools and sites (most are extracted game data), for this personal project, to build and to check our numbers. We write our own code (their repos have no license) and never read or extract the game client ourselves. Each figure keeps its source next to it.
  - **Flames:** the wiki's tables (`Bonus Stats/Stat Tables`); the odds and the score method from mafhcow's flame calculator (from MathBro's data); checked against whackybeanz.com's flame calculator.
  - **Star Force:** starforce.tadeucci.dev (`rates.js`): GMS rates after star catching was removed (the wiki's rates × 1.05, e.g. 15→16★ 31.5% with 2.055% booms; checked in-game by its author) and the v.269 Enhancement Modes' rates and cost multipliers; the wiki's cost formula (GMS divisors) and stats per star; checked against masonym.dev.
  - **Potential:** MathBro's cubing calculator (brendonmay), from Nexon Korea's official tables (scraped 2023-08-28). Those are the rates GMS has (owner, 2026-10-24), so they count as accurate, not estimates. The wiki gives the stat % caps by level.
  - **Set bonuses:** the wiki; checked against whackybeanz.com.
  - Not maplehub.io: it's for MapleStory N, not GMS.

### v2.4.1: Skill cooldown as a table, a minimum for hats, and fewer repeated reads — done
How it works is in DESIGN.md ("Gear details" stat values, "Potential" and "Upgrades"). Decided with the owner 2026-10-29, from the Ren Discord's figures; a fix version of its own (it needed its own testing). Checked against brendonmay's engine side by side (`tempdata/cubes/compare-cooldown-results.txt`). The single read was timed before and after on a copy of the real data: about 2 ms of a ~70 ms request saved; the rest is the flame and potential maths (see below).
- **Noted for later (2026-10-29):** the Upgrades request's time is the flame and potential maths (flames ~40 ms, potential ~25–37 ms for 25 slots); keeping each item's worked-out rolls between requests (until its gear or stat values change) would cut it. Not needed yet.

### The order (the owner, 2026-10-29)
v3 HEXA (Ren, then every job), then Familiars; v4 Stats and the bosses each character can clear (decided 2026-11-04: bosses are a Stats feature, v4.1.0); v5 pitched items, boss drops and history; v6 automatic stats (added 2026-11-03: the stat sheet worked out from what's entered instead of typed); v7 the standalone calculators (their maths is done: built after Stats, which can fill in their stat values); v8 low-priority extras; v9 the server move with export.

**Reshuffled 2026-12-09 (the owner):** v6 **Quanah** (the event world, new: v6.0.0–v6.3.0; v6.1.0 HEXA, Progress, Settings and the planner together, the owner, 2026-12-09; v6.2.0 the ideal endgame targets); v7 **the delayed changes** (v5.2.0's history, the old v4.7.0, the Pitched follow-ups and the Stats accuracy work left over from v4.x, split into v7.x.x below); then the old v6–v9 moved down by two: v8 automatic stats, v9 the standalone calculators, v10 low-priority extras, v11 the server move with export.

**Reshuffled 2026-12-11 (the owner):** a new **v7.0.0, the handbook site** (below: its config files and pictures; the pages themselves were written in Markdown on 2026-12-11), and everything after it moved down one: v8 the delayed changes, v9 automatic stats, v10 the standalone calculators, v11 low-priority extras, v12 the server move with export.

### v3.0.0–v3.2.0: HEXA (6th job) progress, then Familiars
A major version (decided 2026-10-23: a lot of work; moved from v4.0.0 on 2026-10-29, before Stats and Bosses, which need it). Each roster character's HEXA skill levels, entered by hand, and the Sol Erda and Sol Erda Fragments still needed to finish them. The levels also feed v4.0.0's stats and v5.0.0's bosses (they matter for boss damage).
- **v3.0.0 (HEXA for Ren), v3.1.0 (every job, HEXA Stat's damage) and v3.2.0 (Familiars; a node's flat ATT; estimates from the server): built.** How they work: DESIGN.md "HEXA" and "Familiars". v3.2.0: released 2026-11-02. One plan item dropped on the way, for the owner to know: building every job's order ahead in the figures script (an ATT job's order depends on the character's 1 ATT value, so orders stay built on first use and kept).

### v4.0.0–v4.1.0: Stats, and the bosses each character can clear
A major version, in smaller steps, after HEXA (v3: its levels are needed) (the owner, 2026-10-28). Each roster character's **stats**, and what they're worth.
- **v4.0.0, the typed Stats page and MapleScouter's score: done** (how it works: DESIGN.md "Stats"; planned with the owner 2026-11-03, research in `tempdata/stats/`).
- **v4.1.0, the boss clears, stat efficiency, test mode and MapleScouter's order: done** (2026-11-05; how it works: DESIGN.md "Stats", "Boss clears", "Stat efficiency"; planned with the owner 2026-11-04 with the picker and mockups, research in `tempdata/v41/`).
- **Left for later, from v4.1.0's planning (the owner, 2026-11-04):**
  - **Arctic Friends and Baby Dragon Food** count nothing until their effect is known (a capture of MapleScouter with each ticked would show it).
  - **The Weapon Jump Ring:** how it counts for the classes that use it (MapleScouter's damage doesn't).
  - **The coming GMS patch** changes many buffs (the Genesis Pass's among them) and bosses: revisit the buff values and rebuild the boss figures (`npx tsx scripts/boss-clear-data.mjs` with a fresh capture) then.
  - **A party calculator:** needs its own way to save party members' stats (not your own characters: one plays at a time): to talk about.
  - **Hand checks against MapleScouter** (the owner, 2026-10-28): real sheets typed by hand into its Enter Directly page, the score, stat efficiency and boss clears compared with ours; differences reported, not hidden. The first (the owner's Ren): ours 0.25% low (44,705 / 45,194 against 44,820 / 45,311), from MapleScouter's hidden fields; its boss clears match within 0.4% (54 of 55; Champion Black Mage: the fix).
- **The data:** copied once, by hand, never scraped (MapleScouter blocks scripted requests since Oct 2026; never work around it): mapledoro's figures and boss cuts, the phase HP and pictures from the owner's own captures. A snapshot goes stale after big patches: the page says its date.

### v4.2.0: Challenger World, Lethe and Mayrin — done
2026-11-10 (planned with the owner with the picker and mockups, layout A; how it works: DESIGN.md "Home", "Checklist", "HEXA", "Boss clears"; the planning notes and research, MapleScouter's Challenger mode included, in `tempdata/v42/PLAN-v420-notes.md`). Left for later from it:
- **MapleScouter's Challenger mode** (~3.3% more damage, ~1.2% higher clear rates on current bosses) isn't used (the owner: the same bosses); its rule couldn't be worked out from the captures.
- **Lethe:** Astra Quill once the wiki has its page (rerun `node scripts/gear-data.mjs`; still none on 2026-11-17). Her HEXA order and Stats: v4.3.0.
- **Bellona** (GMS 2026-12-16): with MapleScouter's and mapledoro's data then. **The 3rd Skill node** (Void Origin for Lethe; every class) from the same date.

### v4.3.0: Lethe's Stats and HEXA, and v.272's weekly changes — done
2026-11-17 (planned with the owner with the picker; how it works: DESIGN.md "HEXA", "Stats", "Bosses", "Symbols", "Checklist"; sources: GMS v.272's patch notes, Nexon's news data `https://g.nexonstatic.com/maplestory/cms/v1/news/47132`, and mapledoro's v.272 update of 2026-11-15/16). Left for later from it (the owner):
- **The boss clears for v.272** (not in v4.3.0; **done in v4.4.0**, below): bosses lost ~32% HP (Hard Black Mage 64.9%); mapledoro's boss cuts were redone for v.272 (MapleScouter's per-boss changes, Hard Black Mage ~2.17× easier against Extreme, **Champion Black Mage now Hard × 0.75 in MapleScouter's own numbers**, so our fix may go; **Mayrin's cut from a second class**). Needs a fresh capture of MapleScouter's Boss Info page from the owner for the new phase HP. Kai: skipped (the owner: very easy).
  - **The owner's captures of 2026-11-17** (`tempdata/maplescoutermayrin*.com.har`, Lethe and Ren, Lv. 278, v.272, no Challenger mode): MapleScouter now lists **Mayrin, Kai and Bellona for GMS characters** too (should Mayrin show for everyone? to ask). Worked back below 100% (no Ascent bonus), two classes agreeing: **Hard Mayrin ≈ 44,700** (ours 43,300), **Normal ≈ 18,000–18,200** (the weaker capture, `…rennormal`; ours 18,600). Above ~175% the quick working-back differs by class (Ascent's bonus): the rebuild checks the strong captures with our full calculation. **Our Ren curve is ~13% under MapleScouter's at a 380 stat of ~16,000** (the weak Ren; Lethe's matches): to check. The page code in `…mayrinren` has **every boss's v.272 phase HP** (the `hp` table in chunk 7176), maybe enough without a Boss Info capture.
  - **Bellona** (later, the owner, 2026-11-17): the same page code has her (Easy/Normal/Hard: Lv. 280, Sacred 400/450/550, IED 380%, up to 3, phase HP); her cut needs a capture with enough Sacred Power.
- **The Legion revamp** (Legion grid removed; Legion Points; the raid placed automatically): check by hand whether Nexon's rankings still give Home's Legion.
- **MapleScouter's HEXA order for more classes:** Lethe's levels come from the owner's capture of MapleScouter's order (v4.3.0); the same works for any class whose figures are thin (Hoyoung, the five with an unmeasured core), a capture each. Its order then shows HEXA Stat III only (the sheet had I and II open): a capture from before HEXA Stat II would show where MapleScouter places it.

### v4.4.0: the boss clears for v.272, Mayrin, and Cooldown Not Applied — done
2026-11-17 (the owner). How it works: DESIGN.md "Boss clears", "Stats". Left for later from it:
- **Re-check mapledoro's boss table when it updates** (the owner): compare its difficulty rates with ours (`boss-clear.json`'s `corrections` say how far MapleScouter's answers moved them), and rebuild.
- **v4.5.0's check against MapleScouter** may use Claude driving the owner's Chrome: settled 2026-11-18, see v4.5.0's walkthrough.
- Not in it (the owner): the green potion (attack speed only, counts nothing), Sparkling Red and Blue Star kept in their groups (people choose), Bellona (after 2026-12-16).

### v4.5.0: the score curves, measured from MapleScouter, and the full check — done
2026-11-18 (the owner). How it works: DESIGN.md "Stats" (Score curves, where the figures come from), "Boss clears" (Figures). Research, the walkthrough and both sessions: `tempdata/v45/RESEARCH.md`, its tools and answers in `tempdata/v45/` (the full check: `npx tsx tempdata/v45/check.ts`). Left for later from it:
- **Measure the other classes' curves in full, a session at a time** (the owner; **v8.4.0 onward**, below): ~5 classes a session (4 calculations each, aimed with `tempdata/v45/aim.ts`, written into the page's saved draft as v4.5.0's session did), the owner's characters' classes first; then `scripts/curve-data.mjs`. Each its own small version or a few sessions per version: to decide when planning the next one. Xenon and Mechanic first among the rest (their mid curves ~2% off, so their boss rates ~4% off), Demon Avenger (its HP box takes the base value: aim with ours).
- **Recalibrating our damage from MapleScouter's answers: done in v4.6.0** (Ren, Lethe, Night Walker; the other classes over later versions).
- **Gaps the full check found, to fix in a later version** (the owner: over 1% elsewhere, fixed later; the shared ones in **v8.3.0**, each class's own with its measurements from **v8.4.0**): our damage (Ren −0.7 to −1.0%, Lethe +1.1 to +1.6%; on the walkthrough's sheets Cannoneer and Mechanic −4.5%, Demon Avenger +6%, Adele +1.6%; on the session's end-game sheets Xenon −10%, Mechanic −13%); boss rates (Night Walker +2.0% with its damage within 0.3%: its Ascent share?); stat efficiency (boss damage +1 to +2.3% on every sheet, secondary stat % up to +1.6%); Zero's Hard Mayrin rate 3.3% under Lethe's (Mayrin's mix of damage?).
- **When MapleScouter's version label changes** (its result popup, now "KMS 1.2.383"): one session spot-checking a couple of measured classes; a re-measure planned only if they're over ~0.5% off (the owner). `curve-data.mjs --since` the day it changed.
- **Bellona** is in MapleScouter's boss list now (Easy, Normal, Hard): for when the owner plans it (after 2026-12-16).
- **Erel Light** (SHINE: not in the app yet) has its walkthrough answer saved for when it is.
- **A flaky click-through step** (**at the end of v6.x.x, before the full mutation run**, below) (2026-12-05, v5.1.0): once, `qa:check`'s request for the HEXA page (`GET /api/hexa/:id`, after HEXA Stat II's save) had its connection reset (ECONNRESET); the rerun passed 431/431. Nothing near it had changed. Watch whether it comes back (the server busy working out an order?).
- **A flaky test** (**at the end of v6.x.x, before the full mutation run**): the Symbols tab's "each symbol's card, the totals, each time to max, the coupons and the forecast" (client/test/symbols.test.tsx) failed once in a full run (2026-11-18), passing on every rerun: find out why (timing under load?).

### v4.6.0: our damage, recalibrated against MapleScouter (Ren, Lethe, Night Walker) — done
2026-11-19 (the owner). How it works: DESIGN.md "Stats" (the formula, the measured classes, where the figures come from) and "HEXA" (Lethe). Research, the six sessions and their answers: `tempdata/v45/RESEARCH.md` (2026-11-19 entries), `tempdata/v46/` (the probes: `probe.ts`, `probe-answers.jsonl`; the fixture maker `make-fixture.ts`). Left for later from it:
- **The other classes** (**v8.4.0 onward**): the shared fixes only; theirs in later versions, with their curve sessions: a sheet, buff duration 0, Angelic Buster's link 0, **Illium's link 0 and 1** (MapleScouter counts it by class; mapledoro's until then, the owner), Restraint 5, a check sheet; **its curve at 380% and 300% and its Ascent/Kaling share** (Night Walker's boss rates are +0.8% from those, v4.6.2).
- **Watch mapledoro's repo:** if it re-measures classes after 2026-11-17, `stats-data.mjs` picks them up.
- **Mutation testing's crash** (**at the end of v6.x.x, before the full mutation run**) **(2026-11-19):** a test worker segfaulted in Stryker's first test run, with two workers both times and once with one (plain test runs never: three clean in a row); one worker got through on a retry. Find out why (the SQLite driver under Stryker's coverage? Node 25.6?) before the next version's run.
- **Left open (2026-11-19; v8.4.0 onward):** Lethe's HEXA cores' own shares (her figures are scaled per level to MapleScouter's calculation, every core at one level; two mixed-level sheets are ±0.16%): measuring each core would take ~12 cores × a few levels. Ren's weakest v4.5.0 curve sheet (+0.12%). Lethe's sheet with Mastery 2 at 2: MapleScouter's calculation ignores that level, though its own HEXA order counts it. (Night Walker's check sheet: settled, its Illium link.)

### v4.6.2: the boss clear rates, as MapleScouter's — done
2026-11-19 (the owner). How it works: DESIGN.md "Boss clears" (Figures). The 3 calculations: `tempdata/v46/cooldown-rates.jsonl`, `tempdata/v45/RESEARCH.md`. Left for later: Night Walker's +0.8% (its 300% curve and Ascent/Kaling share: **v8.3.0**).

### For later (the owner, 2026-11-19): a Curve view on the Stats page
A fourth view after Efficiency showing the class's score curve (damage → score), maybe with the character's own point on it. Only after every class's figures and curves are measured (the owner; after the v8.4.0 series): plan it then. Questions for then: what it shows (380% and 300%, the measured points against the curve, where the character sits), and whether it says which parts are measured.

### For later (after v4.1.0): the SHINE classes
Decided 2026-11-01 (the owner): not in v3.1.0; probably after the boss clears (v4.1.0 since 2026-11-04).
- **The SHINE classes' Erda Link:** Erel Light and Sia Astelle have **Erda Link instead of the HEXA Matrix** (the wiki); the HEXA page says so for now. mapledoro's figures do have both classes' cores, so their damage could work the same way. To research first: Erda Link's nodes and costs per level (the wiki lists "SHINE" nodes, two of their four Mastery nodes still "TBA"), whether it has anything like HEXA Stat, and whether MapleScouter's figures for them are Erda Link's.

### v5.0.0: Pitched items and the weekly drop log — done
2026-12-05 (planned with the owner with the picker and mockups A–G: C's grid, G's log). How it works: DESIGN.md "Pitched". Research: `tempdata/v50/RESEARCH.md` (GMS's drops and costs from Nexon's patch notes, saved in `tempdata/v50/patch-notes/`); mockups `tempdata/v50/mockups/`. Left for later: the mutation run (the one-time exception, at the end of v6.x.x, below); whether a character can clear the boss for an item it's missing and the newer bosses' drops (v8.1.0); each boss's drops on the Stats page (v5.1.0, done).

### v5.1.0: Each boss's drops on the Stats page — done
2026-12-05 (planned with the owner with the picker and mockups A–E: A, one row of tiles, with corner badges). How it works: DESIGN.md "Boss clears" (Each boss's drops). Research: `tempdata/v51/RESEARCH.md` (GMS's drops per boss, from Nexon's patch notes and the GMS wiki; how they differ from Korea's); mockups `tempdata/v51/mockups/`. **Still to check in game** (marked unconfirmed on hover): Malefic Star's Sol Erda Energy (the GMS wiki's 290 / 600, Korea's 380 / 550); which Mayrin difficulty drops what (Korea's split used); whether ring boxes and Eternal armor boxes are personal on Heroic (shown personal, the owner's call). Drop rates aren't published.

### v6.x.x: Quanah (the owner, 2026-12-09)
**Event World: Quanah** (GMS, 2026-11-11 to 2027-03-09 23:59 UTC): a Challenger World character leaps in at Lv. 260 with its 6th job and progresses differently (Libae's Supercharged Equipment with hologram skill lines and jewels, orbs, Quanah Crystals in place of meso, the Inspector's Mapae, Boss Entry Passes, Battlesim, Proving Fields). A tracker for **one Quanah character**: how far along it is and the hours left. Planned with the owner 2026-12-09 (the picker); **research and every decision: `tempdata/v60/RESEARCH.md`**. Sources: Nexon's event page and Maple Memo (news 47304, 48935, through `g.nexonstatic.com/maplestory/cms/v1/news/<id>`); **trusted by the owner:** Shapaz and Dormi's "Meta Progression" guide (`tempdata/v60/images/`, six pictures) and **The Quanah Files** (PiercedMoon, `tempdata/v60/images/The Quanah Files (UPDATED).pdf`); fan sites only as leads.

**Decided (the owner):**
- **Event mode:** an **Event** button on the normal rail (the bottom group, above the EXP table) swaps the whole app to event mode: the normal tabs gone, **a group per event** ("Quanah", opening to its tabs: **Progress, Gear, HEXA, Settings**; more events maybe later, each its own group), **Themes and Back** at the bottom.
- **The Quanah character:** its own world, **one character**, typed by hand (no Nexon look-ups, no EXP tracking), **only in event mode** (the normal app never shows it); its build (NA / CN / EU, 18 skill lines each). Kept and editable after the event ends.
- **Progress: % complete and hours left, by hours**, in **major sections**, one after another, each with **parts** (overlapping parts count as the longest one's hours, each still tracked; how exactly: in the mockups). **Start** (Lv. 260, just entered, nothing yet) is the 0% point. Each part counts by its own measure (lines of 18, items of 10, a level, stars of 22…):
  1. **18/18:** the 18 skill lines of the build.
  2. **Lv. 281:** Lv. 281 (by levels: each takes about the same time), jewels (max-level jewels equipped, x / 18), Sol Janus 20, orbs (x / 6), Lv. 4 rings (Restraint and Continuous), the 8 Libae pieces at 21★ 2L, weapon and secondary 3 lines, emblem 2 lines, the Inspector's Mapae obtained.
  3. **3.2 / 3.3 farming** (the guide's Steps 3.2, 3.3): the 8 Libae pieces at 22★ 3L, Lv. 5 rings, weapon / secondary / emblem 3 lines, the Pitched and Eternals obtained, and at 22★ 3L (two parts), Sol Hecate 20, Normal Malefic Star cleared, the Mapae at 22★ 3L.
  4. **Post-endgame grind:** maxed HEXA, a double-prime Mapae (2 prime lines).
  - **A side goal, not in % complete: Dimensional Skills:** ATT%, Crit DMG%, Drop Rate% (each level x / 10), Additional 1 and 2 (x / 10).
- **The Gear tab:** every item the parts need (no picking slots: every item is known), in two sections. **In Quanah:** the 8 Libae pieces (stars, potential lines, their 3 skill lines, their jewels), weapon / secondary / emblem (lines only: no stars in Quanah), the 10 real Pitched (the Pitched page's 10; Hologram copies don't count), the Inspector's Mapae, the 2 rings. **Post Quanah:** the 7 Eternal pieces, an Arcane weapon (the Libae weapon is lost at the leap). **Two buttons:** **Arcane** (Eternal hat, top, bottom, shoulder; Arcane gloves, cape, shoes) and **Dawn** (adds its 4 pieces to In Quanah, with the Pitched). Potential lines picked like the normal Equipment editor; reuse the normal Gear pages' code where it fits.
- **The HEXA tab:** the HEXA page copied for the Quanah character; maxed HEXA, Sol Janus and Sol Hecate read from it.
- **Hours:** each part's hours editable on the page; **worked out where farm rates allow**: Star Force, potential (Quanah Crystals), the Mapae (Mapae Fragments), HEXA (Sol Erda Fragments, ~900 an hour farming them on purpose), the Pitched / Eternal drops (tickets an hour, each boss's minutes and seconds per run, typed drop chance, tickets per run); the rest typed. Rates per activity (each section assumes one). Mapae Fragments from farming and from Gold ticket bosses; Sol Erda from farming stages and the dungeon.
- **The Settings tab:** the costs, the farm rates, the bosses. **Costs aren't published** (Nexon and The Quanah Files: Star Force, potential and flames work as on Heroic worlds, with Quanah Crystals): typed, each with its source and whether it's confirmed, starting from the leads (Star Force 25 / 50 / 60 / 70 / 90 Crystals a tap by star, potential ~20 and flames ~10 a roll: Altord's tool; the Mapae's potential 2 Mapae Fragments a reroll: The Quanah Files' screenshot), corrected from the game.

**The versions** (the owner, 2026-12-09: data first, so no part is typed by hand and then replaced; each planned with mockups before it's built):
- **v6.0.0: Event mode and the Quanah Gear tab: built** (2026-12-09; how it works: DESIGN.md "Event mode: Event World Quanah"; layout B of five mockups, `tempdata/v60/mockups/gear.html`). Left for later from it (the owner): **each jewel socket's colour and level, checked against the build** (v6.0.0 counts max-level jewels, assuming the right ones); **the Mapae's real item level** (Lv. 140 assumed, a box on it).
- **v6.1.0: Quanah HEXA, Progress, Settings and the planner: built** (2026-12-09; how it works: DESIGN.md "Event mode: Event World Quanah"; planning notes `tempdata/v61/PLANNING.md`, mockups `tempdata/v61/mockups/`, D2). Left for later from it: the Gear tab's hours by item (v6.2.0, below); where the Dawn and Arcane pieces come from (no source known: only their stars and lines count).
- **v6.1.1: v6.1.0's code review, and the planner's goals and rates corrected: built** (2026-12-11, planned with the owner with the picker; what changed: `CHANGELOG.md`; how it works: DESIGN.md "Event mode: Event World Quanah"). **Still to check in game:** what a Mapae potential roll costs at Legendary (2 fragments was seen at Epic) and the Mapae's real level and lines: double prime's ~6,400 fragments (the owner remembered ~8,000) follow from both.
- **Two versions** (the owner, 2026-12-11; three until the goals were merged into the first): **v6.2.0** the calculator, Progress, every stage's gear goals and the time upgrading; **v6.3.0** Erel Light's own HEXA tab. Research, with sources: `tempdata/v62/RESEARCH.md`. Nothing can be checked in game for now.
- **v6.2.0: the Rates tab, every stage's goals, how each item is starred, and the time upgrading: built** (2026-12-11; how it works: DESIGN.md "Event mode"; every decision and figure: CHANGELOG.md, `tempdata/v62/`). **Still to settle:** a hat's −1 s cooldown line counts as prime (as −2 s); the Crystals to restore a boomed Mapae (100 at masonym.dev) aren't counted; the tap costs are masonym.dev's formula, to correct from the game.
- **v6.2.2: the short potential picker, the gloves, the Mapae at Lv. 160, on hand / needed on Progress, Normal Malefic Star first: built** (2026-12-12, planned with the owner with the picker and mockups on the owner's data; how it works: DESIGN.md "Event mode"; what changed: CHANGELOG.md; every answer: `tempdata/next-fixes/NOTES.md`). **Still to check in game:** a Mapae roll's cost at Legendary (2 Fragments, seen at Epic).
- **v6.3.0: Erel Light's HEXA tab: next, not started; nothing about how it looks or works is decided.**
  - **What the owner asked for** (2026-12-11): a full overhaul of the Quanah HEXA tab, **only when the Quanah character is an Erel Light** (theirs is, Lv. 260 that day); every other class keeps today's tab. Everything about it is to be discussed first.
  - **The problem today:** a SHINE class (Erel Light, Sia Astelle) has Erda Link, not HEXA, and the app has no figures for it. `gameFigures/hexa.ts hexaJob()` gives null for them (`isShine`), so the HEXA tab says "HEXA for Erel Light isn't in the figures yet", the levels can't be typed, and the Progress tab counts Sol Janus, Sol Hecate and the rest of the HEXA as 0 hours (`services/quanahProgress.ts quanahProgressBoard`: `janusT`, `hecateT`, `restAll`). So the total is too small for the owner. The normal HEXA page says it's a SHINE class.
  - **The figures are saved** (`tempdata/v62/erda-link/`, on this Mac only, never committed; what they say and how far they were checked: `tempdata/v62/RESEARCH.md` section 4): `mapledoro-erda-link-data.ts` (the tree: every stone's place, kind, name, picture id, the links between them) and `mapledoro-erda-link-order.ts` (the recommended order, one row per level: stone, level, Sol Erda, fragments, final damage; 339 rows for Erel Light), and `hascone-hexa_costs.json` (costs per level). The two agree wherever they could be compared; there's no official table. If the folder's gone: github.com/chablades/mapledoro (features/tools/erda-link) and github.com/doIIarplus/hascone (src/scouter/data/hexa_costs.json).
  - **What Erda Link is, for Erel Light** (fragments to the max): Origin 4,415, Ascent 4,500, the two Ultimates (M1, M2) 2,245 each, Eternal Light 3,383, each 0 to 30; Eternal Guardian, Sentinel Rise and Destruction of Roan, each **split over two stones of 15** (827 + 827); **Sol Janus and Sol Hecate 0 to 30, one level at a time, at HEXA's own costs** (2,916 to 20, 6,268 to 30; the owner corrected an earlier note that said otherwise); ~45 stat stones of one level (50–125 each: crit, boss damage, EXP, drop rate…), with the links between them; SHINE Stones 1–4 (levels to 20, the order takes them to 16: ~1,800 each **on average, they can fail**). The whole order: 1,179 Sol Erda and ~38,200 fragments with Janus at 1, ~44,400 with Janus at 30. Tree of Stars isn't in the data.
  - **To ask the owner first:** what the tab should show (the tree as in the game, a list by kind, or the recommended order with what's next); which stones' levels are typed, and how (the ~45 one-level stones: ticks, or "done up to here" in the order?); what counts as done for Progress's "rest of the HEXA" (the whole order, only what adds damage, or stones wanted one by one as on HEXA); SHINE Stones: their average cost, and typed how; whether farming stones (EXP, drop rate) count; Sol Janus to 20 for farming, as now; whether the normal HEXA page gets it too (roster characters; Sia Astelle's data is in the same files) or only Quanah; the pictures (mapledoro's icon ids: the HEXA pictures come from `scripts/hexa-icons.mjs`).
  - **Where it plugs in:** saved now as `QuanahHexa` (`HexaInput` JSON: HEXA's nodes), so Erda Link needs its own saved shape and shared rules; Progress needs from it the levels of Janus and Hecate, the fragments to 20 of each, and the fragments of the rest (left, and from nothing) less those owned; the fragment calculator's hours by activity (v6.2.0) can be reused (`HexaPage.tsx`'s `FarmRates`). `qa:check` has no Erel Light character yet.
- **v6.3.1: more changes noticed while using the app (after v6.3.0; the owner, 2026-12-12): collecting, nothing planned yet.**
  - **The Dawn Guardian Angel Ring is needed by everyone**, not only with the Dawn button on (today it's in the Dawn group, shown only with Dawn): to plan how it shows on the Gear tab and counts on Progress (its goals, its copies from Chaos Guardian Angel Slime) without the rest of the Dawn set.
- Then the full mutation run (below).

**Still to check:** Star Force's rates in Quanah (Altord's still drop a star on failure; our v.269 Heroic ones don't); every Crystal cost; the Mapae's Star Force cost; drop rates (none published).

### At the end of v6.x.x: the full mutation run (a one-time exception, the owner, 2026-12-09)
**A one-time exception to CLAUDE.md's rule** (mutation testing before each version; a full run for a major version), which itself stays as written: v5.0.0's run was delayed by the owner (2026-12-05), v5.1.0 had none, and **v6.x.x's versions skip theirs too**. Instead, **one full run (`npm run test:mutate:full`) at the end of v6.x.x, before v7.0.0 starts**, every survivor caught or provably behavior-neutral (marked with its reason). It covers everything changed since v4.6.2: v5.0.0's new files (`calc/pitched.ts`, `services/pitched.ts`, `routes/pitched.ts`, `gameFigures/pitched.ts`, the shared rules, `client/src/lib/pitched.ts`, the hooks), v5.1.0's (`gameFigures/bossDrops.ts`, `services/bossDrops.ts`, `client/src/lib/stats.ts`), v6.x.x's, and the shared test helper changed in v5.0.0 (`client/test/server.tsx`). After it, CLAUDE.md's rule applies again as written. **Before the run** (they can spoil it):
- **Mutation testing's crash** (v4.6.0's notes above): a test worker segfaulting in Stryker's first test run; find out why first.
- **The flaky checks** (v4.5.0's notes above, and one more seen 2026-12-09 in v6.0.0's first `qa:check`: "[Drops] the pictures load", Normal Kalos's drop pictures checked before they'd loaded, passing on the rerun; and two app tests timing out at 5 s once in v6.0.0's last full run, the Bosses planning menu's "lists every boss once…" and the Checklist's "a refused tick says why…", both passing on every rerun): `qa:check`'s ECONNRESET on the HEXA page and the Symbols test that failed once; a flaky test can make a planted bug look caught, or survived, by chance.

### v7.0.0: The handbook site goes live: its config files and pictures (the owner, 2026-12-11)
The handbook (a GitHub Pages site about everything MikuTracker does and how it's built) had its pages written in Markdown on 2026-12-11, on the branch `docs-site`, in `handbook/` (`docs/` keeps the mockups, never published); the outline, the coverage check and every decision: `tempdata/site/OUTLINE.md`. That session was Markdown only (the owner: the config files were too close to coding), so this version makes it a site. Modelled on the owner's touhouAI site (github.com/ReturnToSea/touhouAI: MkDocs + Material, deployed by a workflow).
- **`mkdocs.yml`:** MkDocs + Material; `docs_dir: handbook`; the tabs **Home, Features, Math, How it's built, Versions** (`navigation.tabs`, sections, indexes; Quanah a folder under Features); the nav from the outline; light / dark / follow system; search; "edit this page"; **`pymdownx.snippets`** (the Changelog and the full design notes are pulled in from `CHANGELOG.md` and `DESIGN.md` with `--8<--`, so they're always current; base path the repo root) and **`pymdownx.arithmatex` + KaTeX** (the Math pages' formulas are written as `$…$`).
- **The look:** Ren's colours in `handbook/stylesheets/extra.css`; a mockup in the owner's browser first.
- **`requirements-docs.txt`** (`mkdocs-material`) and **`.github/workflows/docs.yml`**: `mkdocs build --strict` and deploy with `actions/deploy-pages` on pushes to `main` that touch the handbook (the owner pushes `main`, so the site updates then); Pages set to "GitHub Actions" in the repo's settings, by the owner. To decide: whether `tests.yml` also runs the strict build on version branches, so a broken link shows up before `main`.
- **Pictures** (none in the Markdown version): screenshots only from `qa:check`'s empty copy with the fake Nexon and no theme art, boss art or item icons (none of those may be in git, and the owner's data never leaves the Mac); which screens: to decide then.
- **CLAUDE.md and the checklist:** the handbook's folder in Layout, and a step in each version: a feature, a calculation or a rule changed → its handbook page; the Roadmap's line moved.
- **No app code changes**, so no mutation run of its own (the full run at the end of v6.x.x comes just before).
- **What's already written** (2026-12-11, the owner's review tab by tab): 60 pages, Home, Features (Quanah its own folder, with **About the event** from `tempdata/v60/` research and images), Math (formulas as `$…$` / `$$` blocks for arithmatex), How it's built, Versions (Roadmap, hand-written, a short paragraph a version, "Now: vX" at the top; Changelog a pull-in); outline, coverage check and decisions in `tempdata/site/OUTLINE.md`. Every tab reviewed against the code by helpers (Math twice); every link and anchor resolves; only plain fenced code, tables, admonitions (8 pages) and math are used.
- **The config needs:** `docs_dir: handbook`, `edit_uri: edit/main/handbook/`, the nav from the outline (tabs Home, Features, Math, How it's built, Versions); extensions `admonition`, `tables`, `attr_list`, `toc` (permalinks; the pages link to headings by MkDocs's default slugs, e.g. `about.md#libaes-supercharged-equipment`), `pymdownx.superfences`, `pymdownx.highlight`, `pymdownx.arithmatex` (generic) with KaTeX's script and stylesheet, and `pymdownx.snippets` with `base_path` at the repo root and `check_paths: true` (the Changelog page pulls in `CHANGELOG.md`, Full design notes `DESIGN.md`).
- **Check when the pull-ins first render:** text in `<…>` outside backticks in DESIGN.md or CHANGELOG.md is swallowed as HTML (the real names were taken out with plain words for that reason); neither file has Markdown links today, so `--strict` won't trip on them. MapleScouter's session details in DESIGN.md stay (the owner, 2026-12-11).
- **The look:** the owner found the dense tables hard to read in a plain preview (the Quanah Gear goals table especially): try them in the real theme first, and restyle in `extra.css` if needed.
- **Keeping the site current (the CLAUDE.md step):** a version that changes a feature, a calculation or a rule updates its Features / Math / Build page; the Roadmap's "Now" line and its finished entry move; figures quoted on the pages that change with game data or defaults are re-checked when those change: Quanah's flame goal scores and Settings starting figures (Features → Quanah Gear and Progress), the boss difficulty count (55, 57 on Challenger), the jobs (54), the gear list ("over 600").
- **Out-of-date notes the review found, outside the site** (not v7.0.0's: fix in whichever version touches them; DESIGN.md's header fixed in v6.2.2, with a test that keeps it current): DESIGN.md's gear count (633, now 643), its Database section (no `QuanahSettings`, `QuanahProgress`, `QuanahHexa`), its address list (event mode's other pages), its "Running it" table (no `qa`, `qa:check`, `nexon:check`, `app:rehearse`) and "Tests" (full mutation run "before each version", where CLAUDE.md says major versions or shared changes); README.md (v1.0.0, Kronos and Hyperion only); code comments: `config.ts` calls the refresh "daily", `gameFigures/gear.ts` says maplestory.io v.270 (the script uses v.211), a middle figure in a `stats.test.ts` comment.

### v8.x.x: the delayed changes (the owner, 2026-12-09; v7.x.x until 2026-12-11)
What v4.x and v5.x left for later, after Quanah, split as agreed with the owner (2026-12-09). Each version is planned in detail before it's built, as always. Left where they are (fixed in whichever version is open when the data turns up): Bellona and the 3rd Skill node (GMS 2026-12-16), Astra Quill, Arctic Friends and Baby Dragon Food, the Weapon Jump Ring, the mapledoro re-check, the Legion revamp check, MapleScouter's Challenger mode, the SHINE classes, the party calculator (to talk about).

### v8.0.0: Boss and checklist history (v5.2.0 until 2026-12-09; v7.0.0 until 2026-12-11)
Moved from v5.1.0 by the owner (2026-12-05). Past weeks' cleared bosses and meso, and past days' and weeks' checklist ticks (moved out of v1.2.0 and v1.3.0 on 2026-10-23: not core to them; the ticks are already kept).

### v8.1.0: The Pitched page's follow-ups (v7.1.0 until 2026-12-11)
After the history (v8.0.0): both build on the boss weeks and the drop log.
- **Can a character clear the boss for a pitched item it's missing?** Not in v5.0.0. On the Pitched page's grid, for an item a character doesn't have, show whether it can clear the boss that drops it, from the Stats page's Boss clear rates (e.g. "Hard Lucid: 340% (Easy)", on hover or as the cell's colour). Which version: to talk about.
- **The drop log for the newer bosses.** v5.0.0's weekly drop log covers only the bosses that drop pitched items, and only the 10 pitched items. Later: the stronger bosses too (Kalos, Kaling, First Adversary, Malefic Star, Limbo, Baldrix, Jupiter…), with their drops: Grindstones of Life and Faith, the Brilliant Boss Set (Oath of Death, Original Sin of Pride, Blissful Nightmare, Immortal Legacy, Whisper of the Source), Exceptional Hammers and the like. Which version: to talk about. (v5.1.0's drop lists, `gameFigures/bossDrops.ts`, already have their drops.)

### v8.2.0: The Upgrades page's Star Force steps, and 1 s of cooldown (v4.7.0 until 2026-12-09; v7.2.0 until 2026-12-11)
Moved out of v4.2.0 on 2026-11-10 (the owner); v4.3.0, then v4.4.0 and v4.5.0, until 2026-11-17 (v.272's changes went first); v4.6.0 until 2026-11-19 (the damage recalibration went first).

**The Upgrades page's Star Force steps**
Noted 2026-11-05 by the owner; made v4.2.0 the same day (next, before v5.0.0). The Upgrades page lists an item's Star Force only as its next single star; once that's taken, the item doesn't come back for stars, so the list never shows the path past one star. Idea: keep each item in the list, one entry per further step, grouped at breakpoints (for example up to 18★ as one step, then 21★, then 1★ at a time after that). To settle then: which breakpoints (the same for every item, or by its level and boss tag), how a group's cost and final damage are worked out (expected meso to reach it, booms included), and how the steps of one item sit among the others' in the cheapest-first order. Worth knowing then: the rows already use the Star Force page's best jump (19→21★ when 20★ alone isn't worth it), and an item's chain of best jumps never gets cheaper per 1% from one jump to the next, so its steps keep their order in the list; fixed breakpoints don't promise that. Questions drafted for the picker: how the steps are split (the best-jump chain, fixed breakpoints, or the chain cut at breakpoints), how far they go (the last star, a budget, a few per item, a set star), how a later step shows it needs the earlier one, and whether the Chart gets a dot per step.

**1 s of skill cooldown** (a small change; the owner, 2026-11-05): **count it.** A hat whose cooldown lines add up to 1 s is worth nothing now (the gear pages' cooldown values start at 2 s). Work out a 1 s value from the Stats page the same way as 2–6 s (from the sheet's seconds without the hat's, + 1 s), with a 1 s box like the others (typed overrides it); the Potential and Upgrades pages then count a −1 s line. Needs a `cd1` column (a migration), the shared rules, `cooldownFd`, `statEfficiency`'s cooldowns, the boxes, and the hat minimum's choices (1 s too?: to ask). The hat minimum itself stays as it is (the owner, 2026-11-05).

### v8.3.0: Stats accuracy, the shared fixes (v7.3.0 until 2026-12-11)
The gaps v4.5.0's full check found that don't need a class measured in full (v4.5.0's and v4.6.2's notes above): **stat efficiency** (boss damage +1 to +2.3% on every sheet, secondary stat % up to +1.6%); **Night Walker's boss rates +0.8%** (its 300% curve and Ascent/Kaling share); **Zero's Hard Mayrin rate 3.3% under Lethe's** (Mayrin's mix of damage?).

### v8.4.0 onward: The other classes, measured against MapleScouter (v7.4.0 until 2026-12-11)
A patch version for every few sessions (~5 classes a session), until every class is measured (v4.5.0's and v4.6.0's notes above): each class's own figures (a sheet, buff duration 0, Angelic Buster's link, Illium's link 0 and 1, Restraint 5, a check sheet), its curve at 380% and 300% and its Ascent/Kaling share, then `scripts/class-data.mjs` and `scripts/curve-data.mjs`; **the owner's characters' classes first, then Xenon, Mechanic and Demon Avenger** (their mid curves ~2% off); each class's own damage gaps from v4.5.0's full check (Cannoneer, Mechanic, Demon Avenger, Adele, Xenon); Lethe's HEXA cores' own shares. Then the Stats page's Curve view (above).

### v9.0.0–v9.1.0: Automatic stats (v6 until 2026-12-09; v8.0.0–v8.1.0 until 2026-12-11)
Added 2026-11-03 by the owner: a big version **after the boss clears (v4.1.0) and the boss records (v5, then v8.0.0's history)**. The stat sheet **worked out from what's entered** instead of typed, so changing items (or anything else the app knows) updates the stats, the score, stat efficiency and the boss clears by itself. The typed stat window (v4) stays as the override and fallback, and as **the check: "worked out vs your stat window"** per character, the gap pointing at what's missing.
- **Familiars' main stat % lines** (v4 types them, decided 2026-11-03): filled in from the Familiars page.
- **v9.0.0, the typed sheet follows what changes in the app:** when an item is swapped, starred, reflamed or cubed on the Gear pages (or a symbol, HEXA Stat or a familiar line changes), the typed numbers shift by exactly that change (the app knows the before and after). The cheap first step: "items update it" without the full calculation.
- **v9.1.0 (or more steps), the full calculation:** gear (base stats, stars, flames, potential; **set effects** from the wiki, a script like the gear list's), symbols, HEXA Stat, familiars and badges (already in the app), level and AP; **typed as systems once**: Legion (the grid's stats and each character block's, the Artifact; the owner: the blocks' stats may be small, to check), Hyper Stats, Ability, link skills, and the small sources (title, medals, emblem, pets' gear, cash gear, guild skills, Monster Collection…); and **each job's passive skills** from the wiki's skill pages (conditional ones read with care; re-run after balance patches), **a few jobs first** (Ren, Night Walker, Kanna) checked against their real stat windows, more added later.

### v10.0.0–v10.2.0: Standalone upgrade calculators (v7 until 2026-12-09; v9.0.0–v9.2.0 until 2026-12-11)
Their own tabs, used as calculators, **not tied to the saved gear or characters** (the owner, 2026-10-24: different and still useful information; v2's saved-gear pages stay as they are, a separate step; moved from v3 on 2026-10-29: the maths is done, only pages are left, and after Stats they can fill in the stat values). They reuse v2's maths (the flame odds and score from v2.1.0, then Star Force and potential).
- **v10.0.0, flames:** any item (level, boss or not, weapon attack) and flames, with your own stat values: the score, the odds and costs of a better flame, the graph, stop scores.
- **v10.1.0, potential:** how many cubes it should take for the lines you want.
- **v10.2.0, Star Force:** the expected meso, and the chance of booming, to reach a star.

### v11.0.0–v11.5.0: Low-priority extras (the owner, 2026-10-29; v8 until 2026-12-09; v10.0.0–v10.4.0 until 2026-12-11)
- **v11.0.0, Potential targets by lines:** see v2.3.0's notes above (which line combinations reach a target, with their shares; a target picked as "33% ATT or better").
- **v11.1.0, Potential extras:** event and boss cubes, Kanna's HP, Zero's second weapon (v2.3.0's notes above).
- **v11.2.0, Star transfer:** starring a fodder copy and moving its stars, on the Star Force page.
- **v11.3.0, More totems and rental equipment** (noted 2026-10-23, from the gear tab's planning): add the other totems (e.g. the weekly farmable temporary ones and rental ones) and rental gear to the gear lists.
- **v11.4.0, Avatar history** (moved here 2026-10-23, not important for now): Every avatar a character has had, with the date each one first appeared. (The image files are already kept from v0.5.0; this adds showing them.)
- **v11.5.0, Themed dropdowns** (the owner, 2026-12-12): every dropdown in the app (the Gear pages, Stats, the class picker, the Quanah editors…) drawn by the app in the theme's look instead of the browser's own box. Look only. (The handbook's screenshots, from v7.0.0, show today's until retaken.)

### v12.0.0: Moving to a server, and export (for now; likely later still; v9 until 2026-12-09; v11.0.0 until 2026-12-11)
Everything needed only when the app moves off this Mac (decided 2026-10-23). Nothing here is needed while it runs on the Mac.
- **Docker:** a Dockerfile and compose file, plus a check that the app runs in a container. Data lives on a volume (`MIKU_DATA_DIR=/data`), with `HOST=0.0.0.0` and `MIKU_IN_CONTAINER=1`, the port published only to `127.0.0.1`, and `restart: unless-stopped` doing the launch agent's job. This proves the move off the Mac works before it's needed. (Moving to Postgres is separate: it needs a fresh starting migration, and `pg_dump` for backups.)
- **Login:** needed before the app answers anywhere but the machine it runs on. Until then it refuses any other address (`config.ts`). "Whose data is this" already lives in one place (`owner.ts`), ready for it.
- **To decide then:** where it runs, HTTPS, backups off the machine, and whether to move from SQLite.
- **Export everything (JSON):** low priority; with the server move (the owner, 2026-10-29), where it matters most. Once gear, stats and checklists are entered by hand, that typing is the most valuable data in the app; backups protect it, and an export would be a second safety net.

### Later, no version yet
- **Lookup tab** (dropped from v1.1.0 on 2026-10-23): searching any player without adding them. Its one useful extra over adding them, per-day EXP, isn't possible: Nexon only publishes current numbers, so per-day history needs our own repeated checks. Sites like MapleRanks build theirs by checking characters over and over at scale; open-source scrapers show it means getting around Nexon's per-address block (about 800 requests), which we won't do, and which would risk Nexon blocking this Mac's tracking. (Nexon's weekly board does give "EXP gained this week" for anyone, but per-day is what matters here.) If it comes back: look-ups could quietly start a small, capped tracking list, with history from the first look-up. For now, adding a character to the roster is how to follow anyone.
- **Better boss art for the planning menu** (2026-10-23): the banners are only 135 × 30, so enlarged in the planning menu they look blocky. Find higher-resolution art in the same style (the user likes the banner art, not the boss models), for every boss.
- **Shoes' Star Force speed (very low priority, noted 2026-10-24):** whether shoes get +2 speed and jump per star from 11★ (masonym, what the app uses) or from 12★ (the wiki). A pair of shoes at 12★+ in game would settle it; it only ever changes speed and jump by 1.
- **Waiting on data or a check in game:** fixed in whichever version is current when the answer turns up (see the notes under v2.0.0–v2.3.0 above and the Checklist and Symbols notes).

## Risks

1. **When Nexon updates the rankings.** You expect EXP to update more than once a day, so the daily chart is fine. The update watch in v0.2.0 still runs, to choose **when** the daily refresh should happen: soon enough after 00:00 UTC to have the previous day's EXP.
2. **The rankings data is undocumented** and could change or disappear. The shape checks, `nexon:check`, and showing the last saved data keep the app usable, and nothing is lost.
3. **Characters that rename or drop out of the rankings** stop being found. They're marked "not found since …" and keep their history until you delete them.
4. **EXP table changes in a patch** can make one day's bar wrong at the moment of the patch. The table records its patch, and it gets re-checked after each GMS patch.

## Open questions

None right now.

## Decided

- **Name:** MikuTracker everywhere: the app, the data folder (`~/Library/Application Support/MikuTracker/`), the shared package (`@miku/shared`), and the launch agent (`com.mikutracker.app`).
- **Region:** GMS. **Worlds:** Kronos (ID 45) and Hyperion (ID 70), both Heroic and both NA. The IDs come from the world list in Nexon's own rankings page code (2026-10-20).
- **Character data:** from Nexon's rankings data (see the research below). Anything else is manual. Nothing reads the game client.
- **Stack:** Express 5 + Prisma 7 (SQLite), a zod `shared/` folder, and React 19 + Vite + Tailwind 4, as in Goal Tracker.
- **Ports:** 4750 for the app, 4751 for the dev API, 4752 for the dev page. All three were free on 2026-10-20.
- **Changes from Goal Tracker:**
  - one config module
  - game time is UTC (shown in local time, and tested in both time zones)
  - big numbers are `BigInt` in the database
  - "whose data is this" in one place (`owner.ts`)
- **Themes:** only Ren (the default) and Pochacco for now. Colors only come from CSS variables. Art is never committed.
- **Saved as v0.1.0** (decided 2026-10-20): the planning docs and the mockup, with no app code.
- **Missing days in the chart:** empty "no data" bars, with the combined EXP on the next day that has data, labeled with how many days it covers.
- **Avatars:** saved locally by the server; the page never contacts Nexon. Old images are kept for the avatar history planned after v1.0.0.
- **TBD tabs:** shown as placeholders in v1.0.0.
- **Refresh every 4 hours** (decided 2026-10-21), not once a day: the watch saw no ranking changes for hours, so when Nexon updates is unclear. One snapshot per character per UTC day, updated in place.
- **Ranks:** world rank and overall rank (all NA worlds), shown in two separate places.
- **Not for phones for now:** desktop browsers only. Narrow windows still work, but phones aren't checked.
- **Saved data is kept forever** (decided 2026-10-20): one snapshot per character per UTC day, saved only when something changed, and never trimmed, because the charts are redrawn from it each time. Estimated at about 100 bytes per snapshot, about 36 KB per character per year. Avatar images: a new file only for a new outfit, all kept. Deleting a character still deletes its history. The real size gets checked after v1.0.0.
- **Rankings update often enough:** you expect EXP to update more than once a day. The watch only decides the refresh time.
- **Legion:** each character's own Legion lookup, since Legion belongs to the account.
- **Claude Code settings (`.claude/`):** as in Goal Tracker. `/mutation-audit` will be adapted when Stryker is set up.
- All the layout, chart, EXP and time-to-level decisions listed under "What v1.0.0 includes".

## Research

### Nexon's rankings data (unofficial, no key)

GMS has no official API: Nexon's Open API covers only KMS, TMS and MSEA. The rankings page on nexon.com loads its data from a public JSON address. Tested 2026-10-20:

```
https://www.nexon.com/api/maplestory/no-auth/ranking/v2/na?type=overall&id=legendary&reboot_index=0&page_index=1&character_name=<name>
https://www.nexon.com/api/maplestory/no-auth/ranking/v2/na?type=world&id=<worldID>&reboot_index=0&page_index=1&character_name=<name>
https://www.nexon.com/api/maplestory/no-auth/ranking/v2/na?type=legion&id=<worldID>&page_index=1&character_name=<name>
```

Each entry has: `characterName`, `level`, `exp` (EXP into the current level), `rank`, `worldID`, `jobName` and `characterImgURL`, plus `legionLevel` and `raidPower` for `type=legion`.

| `type` / `id` | What it returns |
| --- | --- |
| `overall` / `legendary` | the all-time overall ranking |
| `overall` / `weekly` | a weekly ranking (what `gap` means there is unclear) |
| `overall` / `daily` | nothing |
| `world` / `<worldID>` | a ranking within one world |
| `legion` / `<worldID>` | Legion level and raid power |

Sites like MapleRanks most likely request this same data on a schedule and keep their own history. The Raycast MapleStory extension says it uses this data for NA and EU.

### GMS EXP table

Source: whackybeanz.com "Everything EXP", from its MapleSEA / KMS / TMS table (updated 3 June 2026). That table matches GMS after **v.271 (September 2026)**, which cut levels 210–259 by the same amounts as KMS in March 2026:

| Levels | Cut |
| --- | --- |
| 210–214 | ~8% |
| 215–219 | ~15% |
| 220–224 | ~21% |
| 225–229 | ~27% |
| 230–234 | ~33% |
| 235–239 | ~38% |
| 240–244 | ~43% |
| 245–249 | ~47% |
| 250–259 | ~58% |

- Checked against Nexon's v.271 patch notes and Namu Wiki's KMS values for levels 225, 230 and 239.
- The same site's "GMS" option still shows the table from before v.271.
- Above level 270 the site's two tables differ by a few hundred EXP out of trillions, which is rounding.
- The total from level 1 to 300 is 8,509,498,537,428,819, below JavaScript's exact limit of 9,007,199,254,740,992.

### Reset times (GMS)

From third-party guides that agree with each other; I couldn't find an official Nexon page.

| Reset | Time |
| --- | --- |
| Daily | 00:00 UTC |
| Weekly bosses | Thursday 00:00 UTC |
| Weekly quests and content | Thursday 00:00 UTC (Monday until v.264, Nov 2025) |

v1.0.0 only uses the daily one (UTC days). Check the weekly ones before any weekly features rely on them.
