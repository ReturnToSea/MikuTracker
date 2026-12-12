# MikuTracker

Personal website for tracking MapleStory (GMS) characters on Kronos and Hyperion: level, EXP per UTC day, time to level, and the GMS EXP table. Character data comes from Nexon's public rankings data, never from the game client. It runs locally on one Mac, built so it can move to a server or Docker later by changing settings.

- **`DESIGN.md`**: how the app works **now**, part by part, with the decisions behind it. Read the relevant part before changing behavior; update it in place when behavior or a decision changes (it must never describe old behavior).
- **`PLAN.md`**: what's planned next, by version and step, with decisions, risks and research. When something is built, move its description into DESIGN.md and remove it from the plan.
- **`CHANGELOG.md`**: what each version changed.
- **`docs/theme-examples/index.html`**: the approved mockup (open it in a browser).

## Layout

- `server/`: Express 5 + Prisma 7 (SQLite) API.
  - `src/config.ts`: **every** setting.
  - `src/owner.ts` and `src/middleware/auth.ts`: whose data a request is about.
  - `src/calc/` (from v0.3.0): pure calculations, with no database and no HTTP.
  - `src/services/`: connect the database to them.
  - `src/routes/`: the API.
- `shared/` (`@miku/shared`): zod input rules used by the server and the app.
- `client/`: React 19 + Vite + Tailwind 4 app.
  - `src/api/`: the only place it talks to the server. Response types are imported from the server's code, type-only.
  - `src/lib/`: display logic as plain tested functions.
  - `src/looks/`: canvas drawing only, checked by eye.
  - `src/components/` and `src/pages/`: mostly layout.
- `scripts/`: the Stryker helpers, `nexon-watch.mjs` (research only, never part of the app), `gear-data.mjs` / `gear-icons.mjs` (rebuild the gear list and download its icons, by hand, after a GMS patch), `hexa-icons.mjs` / `hexa-data.mjs` (download the HEXA page's pictures, and rebuild every job's HEXA figures after a patch, by hand; `hexa-data.mjs` also takes the owner's captures of MapleScouter's HEXA order, kept in `hexa-scouter-orders.json`, for a class mapledoro couldn't measure: Lethe), `familiar-data.mjs` (rebuild the familiar badges list and download their pictures, by hand), `stats-data.mjs` / `stats-icons.mjs` (rebuild every job's Stats figures from mapledoro's data, and download the buffs' and links' pictures, by hand), `maplescouter-icons.mjs` (copy MapleScouter's buff, link, ring, boss and boss reward pictures from the owner's captures of its pages, by hand, after `stats-icons.mjs`), `drop-icons.ts` (download the GMS-only boss drops' pictures from the GMS wiki, by hand, with `npx tsx`, after `maplescouter-icons.mjs`), `boss-clear-data.mjs` (rebuild the boss clears' figures, by hand, with `npx tsx`: mapledoro's boss table, the phase HP from a capture of a MapleScouter page that loads its boss script, and each boss's difficulty rate corrected from MapleScouter's own answers in the owner's captures, or saved from a session (`.jsonl`), for at least two classes; `--leave-out` a class that disagrees), `curve-data.mjs` (rebuild the score curves, by hand, with `npx tsx`, after `stats-data.mjs`: the classes measured in full from MapleScouter's answers, the others mapledoro's with the shared shape below 33,228, fitted to their own answers where they have enough), `class-data.mjs` (rebuild the classes' own figures measured from MapleScouter's answers, by hand, with `npx tsx`, after `stats-data.mjs`: each listed class's own damage %, Angelic Buster's link, ATT % and scale, fitted to the answers, with `scouter-sheet.ts` turning MapleScouter's sheets into our input; the shared defaults for the classes not measured), `emblem-data.mjs` (v6.0.0: rebuild the Quanah Gear tab's class emblems from the wiki's Emblem/Classes pages and download their pictures, by hand, after a patch that adds a class or an emblem), `erda-link-data.mjs` / `erda-link-icons.mjs` (v6.3.0: rebuild Erel Light's Erda Link figures from masonym.dev's datamine, by hand, after a patch that changes Erda Link, and download its pictures: masonym's stones and background, haku.network's SHINE runestones), and `potential-fetch.mjs` / `potential-data.mjs` (download Nexon Korea's potential tables into `tempdata/` and turn them into the potential list, by hand).
- The data lives outside the repo, in `~/Library/Application Support/MikuTracker/`:
  - `miku.db`: real data; only the always-on app uses it.
  - `dev.db`: development (`npm run dev`, `npm run db:migrate`).
  - `backups/` and `avatars/`: the real data's. The dev copy has its own `dev-backups/` and `dev-avatars/`, so its clean-ups never touch the real files.
  - `theme-art/`: theme pictures (shared).
  - `boss-art/`: the bosses' banners from the game (`<boss id>.png`, shared; Nexon's art, so never in git).
  - `item-icons/`: the gear tab's item icons (`<item id>.png`, shared, never in git), downloaded by hand with `node scripts/gear-icons.mjs`; its `hexa/` folder: the HEXA page's pictures, with `node scripts/hexa-icons.mjs`; its `familiars/` folder: the badges' pictures, with `node scripts/familiar-data.mjs`; its `stats/` folder: the Stats page's buff, link and ring pictures, with `node scripts/stats-icons.mjs` then `node scripts/maplescouter-icons.mjs <captures>` (MapleScouter's); its `bosses/` folder: the boss clears' pictures (MapleScouter's), with the latter; its `drops/` folder: each boss's drops' pictures (MapleScouter's, with the latter; the GMS-only ones with `npx tsx scripts/drop-icons.ts`); the Quanah tab's class emblems (`<item id>.png` like the gear icons), with `node scripts/emblem-data.mjs`; and its `erda/` folder: the Erda Link tab's pictures, with `node scripts/erda-link-icons.mjs`.
  - `app/`: the always-on app's own copy of `main`.
- `tempdata/` is never committed. It holds the research log and the original theme art.

## Commands

- `npm test`: every server test, then every app test, each in California time and then UTC.
- `npm run typecheck`
- `npm run test:coverage`: for curiosity only; 100% mutation testing already implies it, so it's not part of the checklist.
- `npm run test:mutate` / `test:mutate:client`: Stryker mutation testing of server + shared / the app's logic. Both are **incremental** (only changed code and tests are retested). `npm run test:mutate:full` retests everything (see Testing rules for when).
- `npm run qa:check`: the click-through: every button and edge case of the production build, in a real browser, on an empty QA copy with the fake Nexon. About 3 minutes; screenshots go to the folder it prints.
- **Running them on this Mac (8 GB of memory):** the server and app runs may go at the same time, both with `nice -n 19` and `--concurrency 2`, but **nothing else heavy alongside**: no test suite, no build. One test suite at a time otherwise.
- Pushing a version branch runs `.github/workflows/tests.yml` on GitHub: the typecheck, every test, and the production build. Mutation testing and `qa:check` run only on the Mac.
- `npm run db:migrate -- --name <what>`: after changing `server/prisma/schema.prisma`, applied to `dev.db`, then regenerates the database code (Prisma 7's `migrate dev` no longer does that itself). If Prisma wants to ask a yes/no question (it can't here), write the migration with `prisma migrate diff --from-migrations prisma/migrations --to-schema prisma/schema.prisma --script` into a new `prisma/migrations/<timestamp>_<name>/migration.sql`, then `MIKU_DATABASE=dev prisma migrate deploy` and `prisma generate`. A test fails if a schema change has no migration.
- `npm run qa` (`-- --empty`, `-- --fake-nexon`): the throwaway QA copy for testing by hand or in a browser (see Testing rules).
- `npm run dev`: the development copy. The page is on http://127.0.0.1:4752 and its API on 4751, using `dev.db`, with no backups and no refresh.
- `npm run app:install` (once), `app:restart` (after each finished version: copy `main` and build it, **rehearse it on a copy of the real data**, then stop, back up, migrate the real database, swap, start), `app:rehearse` (only the rehearsal), `app:status`, `app:uninstall` (data and backups stay): the always-on app on http://127.0.0.1:4750, started by macOS at login. Its log is `~/Library/Logs/MikuTracker/app.log`.
- `npm run backup`: back up the real database now (`MIKU_DATABASE=dev` for the dev copy's). The always-on app backs up daily by itself.
- `npm run refresh`: one refresh of every character now (`MIKU_DATABASE=dev npm run refresh` for the dev copy). The always-on app refreshes every 4 hours by itself.
- `npm run nexon:check -- <name> [45|70]`: looks one character up in Nexon's **real** rankings, by hand (never in tests), to check their data still has the shape we expect.

## Conventions

- **Game time is UTC.** Daily resets and "EXP per day" use UTC days, computed explicitly in UTC, and are shown in local time.
- **Big numbers (EXP, raid power) are `BigInt` in the database** and plain numbers in JSON, which are exact up to 9,007,199,254,740,991. The most EXP a character can have, 8,509,498,537,428,819, fits.
- **Game figures** (worlds, the EXP table, boss crystal prices, symbols, the gear list, Star Force, flames, potential, HEXA, Erda Link, familiars, Stats, boss clears, the pitched items, each boss's drops) live in `server/src/gameFigures/` with their source and patch/date. After each GMS patch, read its patch notes first and change only what it touches: re-check the EXP table only when the notes change the EXP needed to level (not the EXP content gives), the boss prices when they change bosses or crystals, and rebuild the gear list (`node scripts/gear-data.mjs`), the potential list, the HEXA figures (`node scripts/hexa-data.mjs`), Erda Link's (`node scripts/erda-link-data.mjs`, when the notes touch Erda Link), the familiar badges (`node scripts/familiar-data.mjs`), the Stats figures (`node scripts/stats-data.mjs`, then the measured classes: `npx tsx scripts/class-data.mjs --since <the day MapleScouter's current figures started> --classes "<measured classes>" [--hold-out <n,…>] <captures and saved answers…>`, then the score curves: `npx tsx scripts/curve-data.mjs --since <the same day> <captures…>`) and the boss clears' figures (`npx tsx scripts/boss-clear-data.mjs --patch v.<n> <captures…>`, after the curves: a boss's cut goes through them); the pitched items and each boss's drops (`pitched.ts`, `bossDrops.ts`) by hand, from the patch notes, when they change those bosses.
- **The server binds `127.0.0.1`** and refuses other addresses until login exists. The only exception is Docker: `HOST=0.0.0.0` with `MIKU_IN_CONTAINER=1`, port published to `127.0.0.1`.
- **Front end:** no hard-coded colors; only theme CSS variables (`client/src/styles/themes.css`). Ren is the default.
- **Theme art, boss art and item icons never go in git.** They live in the data folder's `theme-art/`, `boss-art/` and `item-icons/`.
- **The user's data never leaves the Mac.** The only outside requests are to Nexon (rankings and avatars, from v0.4.0) and Google Fonts.
- **Never read the game client, read its memory, or automate the game.** Those can get an account banned.
- **MapleScouter: through its page only, and only when the owner agrees to that session** (decided 2026-11-18). Claude may drive the owner's Chrome on maplescouter.com while the owner watches: at most 20 calculations a session, about 1 a minute, made-up sheets unless the owner picks one; on a rate limit (429/430) stop and ask; the owner clicks any "are you human" check. Never call its API directly or work around its checks. The owner's own captures (HAR) are always fine. **Every session starts by re-sending one saved sheet** (decided 2026-11-19): a different answer means MapleScouter changed, so stop and re-plan.

## How we work

- **Discuss before building.** The owner likes to understand each part first: explain the plan, the code and the imports in plain language, and ask when a behavior is a product decision rather than guessing.
  - **Planning:** ask with the question picker, the recommended option first, as many questions as it takes. For a new or changed page, then **mockups opened in the owner's browser** (kept in `tempdata/`), revised until they agree.
  - **While the owner is listing notes, only collect them:** they often send several messages. Make the changes together once they say they're done.
  - **A version is built in one go**, not in parts (parts would be separate versions). Stop only for a real product decision or two of their rules contradicting; decide small things and list them at the end.
  - **Before committing a version that changes a page, open a QA copy with the owner's data** for them to click through, and commit only once they've agreed. Restarting it loses what they've typed in it: ask first, and save anything needed.
- **Short text on the pages** (the owner): name · have / need · hours, no sentences in the lines.
- **Versioning:** `MAJOR.MINOR.PATCH` by importance (the owner's scheme, not strict semver): the first number for major changes, the second for features, the third for small fixes. The planned versions are listed in `PLAN.md`. **Before committing, say what the next version should be and get agreement.** Every version gets:
  - a `CHANGELOG.md` entry
  - the same `version` in all four `package.json` files (root, server, shared, client)
  - the handbook Roadmap's "**Now: vX.Y.Z**" line and DESIGN.md's "The app (as of vX.Y.Z)", documentation-only versions too (`server/test/versions.test.ts` fails when any of these disagree)
  - an annotated git tag (`vX.Y.Z`)
- **Branches:** one branch per version; fast-forward `main` when the version is done.
  - Claude may push **version branches** to run the GitHub checks. Name the branch explicitly, `git push origin refs/heads/vX.Y.Z`, because a tag shares the name.
  - **Never push `main` or tags.** The owner pushes those.
- **Explain in plain language**, and report honestly: if something failed, was skipped, or a test was wrong, say so.

## Testing rules

- **Every behavior gets a test.** Prefer checks that don't reuse the code under test: hand-computed values, step-by-step simulations, or facts that must always hold.
- **A new test must fail on the old code.** Temporarily break the code (or revert the fix) and confirm the test catches it before trusting it.
- **Deliberate bugs by hand only where mutation testing doesn't reach:** the page, the scripts (QA copy, always-on app), and behavior across several parts. In mutation-tested code, mutation testing already plants them systematically.
- **Page tests check what's shown and what happens, not exact wording** (decided 2026-10-23), except where the words carry the meaning (error messages, warnings, numbers). Exact sentences and class names in tests mostly break on harmless wording changes. Older tests stay as they are until they're touched.
- **Tests never touch the real data.** `server/vitest.config.ts` gives every run:
  - a throwaway database and data folder
  - **a fake home folder (`HOME`)**, so even code broken by mutation testing can only find a fake "real" data folder

  `config.ts` throws if a test run's database **or any folder** is inside the real data folder, checked against both homes. **Tests that create or delete files use paths from the test setup (`process.env.MIKU_DATA_DIR`), never from `getConfig()`**: in v0.5.0 a mutated config sent a test's clean-up to the real `theme-art/` folder. The root `vitest.config.ts` runs each part through its own config and skips `.stryker-tmp*/`.
- **No test reaches the network.** The Nexon client takes `fetch`, the clock and the pause as arguments. Tests use a fake Nexon (`server/test/fixtures/nexon.ts`) with made-up characters, answering the way the real one was seen to. Any real `fetch` in a server test throws (`server/test/setup.ts`).
- **Test setup requests** go through `ok(...)` in `server/test/api.ts`, so a failed setup fails loudly. `api()` gives each request a fresh app bound to `127.0.0.1`. Tables are cleared automatically between tests (`server/test/helpers.ts`).
- **Fake time:** tests fake only `Date` (`vi.useFakeTimers({ toFake: ["Date"] })`), starting at Tue 20 Oct 2026, 19:00 UTC. Time-dependent tests run in both time zones.
- **App tests** (`client/test/`) run against a fake server (`test/server.tsx`).
- **Testing in a real browser, or by hand, only ever happens on the throwaway QA copy (`npm run qa`), never on the dev copy or the always-on app.** (Decided 2026-10-23, after a hand test on the dev copy had to be undone by hand afterwards.)
  - It copies your data (the real database once it exists, otherwise `dev.db`, with its avatars and the theme art) into a fresh temporary folder and serves it on its own ports. Backups and the Nexon refresh are off. Ctrl+C stops it and deletes the copy. `npm run qa -- --empty` starts with no data.
  - **Test on http://127.0.0.1:4753: the production build, as the always-on app serves it.** It's built when the QA copy starts, so restart the QA copy after changing the page. http://127.0.0.1:4754 is the development build, for watching changes live; it runs some code twice on purpose, which hid a production-only bug once (v1.0.0's Ren sky).
  - Anything goes in it: delete, reorder, odd histories, a broken database. Nothing needs undoing.
  - Searching and adding ask Nexon's real rankings (read-only, through the polite client), unless started with `--fake-nexon`: then a fake Nexon on this Mac (`server/scripts/fakeNexon.ts`, port 4755) answers, with made-up characters and controls to change or remove them. The app reaches it through `NEXON_RANKINGS_URL` and `NEXON_IMAGES_URL` (which may only point at this Mac).
  - **`npm run qa:check`** (`scripts/qa-check.mjs`) is the committed click-through: an empty QA copy with the fake Nexon, every button and edge case, a known 90-day history checked by hand, a level-up and a lost character through a real refresh. It depends on none of your data. **Each new feature adds its checks there.**
- **What gets which kind of check** (decided 2026-10-23: accuracy first, where it matters):
  - **Calculations and data handling** (`server/`, `shared/`, and the app's `client/src/lib/` and `client/src/api/`): tests worked out by hand, simulations, facts that must always hold, and **mutation testing at 100% before each version** (see below for which files).
  - **The page** (`client/src/components/`, `client/src/pages/`): normal tests of what you see and click; **screenshots of every changed screen**; and **`npm run qa:check` before each version**. Not mutation-tested (it mostly pinned exact wording and class names).
  - **The always-on app's updates:** `app:restart` rehearses the new version on a copy of the real data first, and stops before touching anything real if the rehearsal fails.
  - **Reality checks**, which tests can't do (they share our assumptions): compare our numbers with real characters and another site after real use; re-check game figures after each GMS patch; check calculators against published examples.
  - **A review pass** (`/code-review`) on each version's changes, for design-level mistakes tests don't find, **at the end** (decided 2026-10-28: it reviews what actually ships; v2.2.0's final review found a bug in code an earlier review had passed). The order before each commit:
    1. tests and typecheck, `npm run qa:check`;
    2. the code review of the final changes;
    3. its fixes, each with a test that fails on the old code;
    4. **mutation testing once**, on all the changed files (the fixes included), then survivors fixed and **rechecked with `--force`, only the files that had them** (decided 2026-10-29: mutation before the review meant running it again after the fixes, 3–7 long runs a version; `--force` since 2026-11-02: the incremental mode kept missing that a new test covers an old survivor, through the API or the whole app, so its rechecks had to be redone forced anyway);
    5. every test and `qa:check` again (if they need a code change, one forced recheck of that file);
    6. the owner agrees to the version, then the commit.

    One review is enough; a second only when its fixes are large, or when the owner asks.
- **Mutation testing** (`/mutation-audit`) — **v6.x.x skips it: one full run after v6.5.0, before v7.0.0 (PLAN.md, "At the end of v6.x.x"); don't start one before then** — decided 2026-10-24 (when: 2026-10-29, after the review's fixes, see the order above; not while building): **before each version, the files whose code changed** since the last version (`git diff <last version tag> --name-only -- server/src shared/src client/src/lib client/src/api`, run with `--force --mutate "<those files>"`; no changes there, no run), at 100%.
  - **A full run** (`npm run test:mutate:full`) **only for a major version** (X.0.0), **or when something shared changed**: the test setup or helpers (`server/test/`, `client/test/server.tsx`, setup files), a config (`vitest.config.ts`, `stryker*.mjs`), or a helper many files use (e.g. `server/src/http.ts`, `db.ts`, `config.ts`, `calc/utcDays.ts`). Those are the changes that can quietly turn untouched files' results stale.
  - **Every mutant must be caught**, or, only if it provably can't change behavior, marked with `// Stryker disable next-line <Mutator>: <reason>` on the line above.
  - **Code that runs on import** makes a broken version look like a survivor, so open things on first use instead (`getConfig()`, `db()`).
  - **What's skipped:** the page's components and pages (see above), the app's class names and styles (`scripts/stryker-ignore-looks.mjs`), and `client/src/looks/`. Looks are checked on screenshots.
