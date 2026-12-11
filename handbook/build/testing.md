# Testing

Accuracy comes first, so testing is strict. Every behavior gets a test, and the tests are themselves tested: mutation testing plants small bugs and checks that some test catches each one. On top of that, a click-through drives the real page in a browser, and a code review reads each version's changes before it ships.

## The rules

- **Every behavior gets a test.**
- **A new test must fail on the old code.** Before trusting a test, break the code on purpose (or undo the fix) and check the test catches it.
- **Prefer checks that don't reuse the code under test:** values worked out by hand, step-by-step simulations, and facts that must always hold. A test that recomputes the answer the same way as the code only proves the code agrees with itself.
- **Page tests check what's shown and what happens**, not exact wording, except where the words carry the meaning (error messages, warnings, numbers).

## Running the tests

`npm test` runs every server test, then every app test, **each twice: in California time and in UTC**. Game time is UTC, so a test that only passes in one time zone has found a local-time mistake. `npm run typecheck` checks all three packages.

**Fake time.** Tests fake only `Date`, starting at **Tue Oct 20, 2026, 19:00 UTC**. Timers and everything else run normally.

**The server's tests** use a throwaway SQLite database in the temporary folder, built from the same migrations as the real one before the run and deleted after. Tables are cleared between tests. A test fails if the schema changed without a migration. API tests get a fresh app per request, bound to `127.0.0.1`.

**The app's tests** run in a simulated browser against a fake server (`client/test/server.tsx`).

## Tests never touch the real data

Even with the code broken on purpose, a test can't reach `~/Library/Application Support/MikuTracker/`:

- **A throwaway database and data folder** for every run, set in `server/vitest.config.ts`.
- **A fake home folder** (`HOME`). Even a broken config can then only find a fake "real" data folder. The config reads the home folder from `HOME`, so this works in worker threads too.
- **The config refuses** a test run's database or any of its folders inside the real data folder, checked against both the fake home and the account's real one.
- **Tests that create or delete files take their paths from the test setup** (`process.env.MIKU_DATA_DIR`), never from the code under test.

!!! note "Why so careful"
    Once, during mutation testing, a mutated config pointed a test's clean-up at the real `theme-art/` folder, and it was deleted. The fake home folder and the stricter checks were added so that can't happen again.

## No test reaches the network

The Nexon client takes `fetch`, the clock and the pause as arguments, so tests hand it a **fake Nexon** (`server/test/fixtures/nexon.ts`) with made-up characters that answer the way the real one was seen to. Any real `fetch` in a server test throws a loud error (`server/test/setup.ts`). See [Nexon's rankings](nexon.md).

## Mutation testing

[Stryker](https://stryker-mutator.io/) makes hundreds of small deliberate bugs, one at a time (a flipped comparison, a removed line, a changed constant), and checks that some test fails for each. A bug no test catches is a "survivor": a behavior no test really checks.

- **The target is 100%.** Every mutant must be caught, or, only if it provably can't change behavior, marked with a comment giving the reason.
- **What's covered:** `server/` and `shared/` (`npm run test:mutate`), and the app's logic in `client/src/lib/` and `client/src/api/` (`npm run test:mutate:client`).
- **Incremental:** only changed code and tests are retested. Before each version, the files whose code changed since the last version are run again with `--force`.
- **A full run** (`npm run test:mutate:full`) only for a major version, or when something shared changed: the test setup or helpers, a config, or a helper many files use. Those changes can quietly make other files' results stale.
- **What's skipped:** the page's components and pages, class names and styles, and the canvas drawing in `client/src/looks/`. Those are checked with page tests, screenshots and the click-through.

Code that runs as a file loads would make a broken version look like a survivor, so settings and the database open on first use instead.

## The click-through

`npm run qa:check` (`scripts/qa-check.mjs`) starts an empty QA copy with the fake Nexon and drives the **production build in Chrome** (through `playwright-core`). It takes about 3 minutes and depends on none of the real data. It:

- goes through **every page and button**, and the edge cases (name rules, not found, level 300, the EXP table's jumps, reordering at both ends, delete and cancel, both themes, and more);
- writes a **known 90-day history** and checks the ranges against numbers worked out by hand;
- runs a **real refresh** in which one character levels up and another goes missing;
- **fakes failures** and sends bad requests;
- checks a **narrow window**, and that the page logged **no console errors**.

Each new feature adds its checks there. Screenshots go to a folder it prints, and every changed screen gets a look.

## Beyond the tests

- **Reality checks.** Tests share our assumptions, so the numbers are also compared with real characters and other tools after real use, game figures are re-checked after each GMS patch, and calculators are checked against published examples. The [Math](../math/index.md) tab says how each one was checked.
- **A code review** of each version's changes, at the end, so it reviews what actually ships. It looks for design-level mistakes tests don't find.

## The order before each commit

1. Tests, typecheck and `npm run qa:check`.
2. The code review of the final changes.
3. Its fixes, each with a test that fails on the old code.
4. **Mutation testing once**, on all the changed files (fixes included); survivors fixed and rechecked with `--force`, only for the files that had them.
5. Every test and `qa:check` again.
6. The version is agreed, then committed.

Mutation testing comes after the review so its fixes are covered by the same run, instead of running it again.

## On GitHub

Pushing a version branch runs `.github/workflows/tests.yml`: the typecheck, every test (in both time zones) and the production build. A build that fails shows there, not when the always-on app updates. Mutation testing and the click-through run only on the Mac.

---

*How it's built → [Running it](running.md) · [Rules and boundaries](rules.md)*
