# Rules and boundaries

A few rules hold everywhere in the code, whatever the feature. Some keep the game account safe, some keep the data private, and some keep the numbers right. The rest are about how the project itself is kept: where things are written down, how versions are numbered, and how a change goes from idea to release.

## Safety and privacy

**Never read the game client, its memory, or automate the game.** Those can get an account banned. Character data comes only from Nexon's public rankings; everything else is typed in by hand or worked out from game figures.

**The data never leaves the Mac.** The only outside requests are to Nexon (rankings and avatars) and Google Fonts. Scripts that download game figures or pictures are run by hand and are never part of the app.

**The server binds `127.0.0.1`.** It refuses any other address until a login exists, so no other machine can reach it. The one exception is Docker: `HOST=0.0.0.0` with `MIKU_IN_CONTAINER=1`, with the container's port published to `127.0.0.1` only. See [Running it](running.md#settings).

**Other people's art never goes in git.** Theme pictures, boss banners, item icons and MapleScouter's pictures live in the data folder on the Mac. A missing picture shows a letter. See [Game figures](game-figures.md#pictures).

**MapleScouter.** The app never calls MapleScouter. The figures behind the Stats page were measured by hand from MapleScouter's own pages and saved captures of them, then written into the game figures. See [How the figures were measured](../math/stats/measured.md).

## Getting the numbers right

**Game time is UTC.** Daily resets, weekly resets and "EXP per day" use UTC days, computed explicitly in UTC whatever the computer's time zone, and are only shown in local time. Tests run in two time zones to catch slips. See [EXP per day](../math/characters/exp.md).

**Big numbers are `BigInt` in the database.** EXP and raid power are stored as `BigInt`, and sent as plain JSON numbers, which are exact up to 9,007,199,254,740,991. The most EXP a character can have, 8,509,498,537,428,819, fits.

**Game figures live in one place**, each with its source and patch. See [Game figures](game-figures.md).

**No hard-coded colors.** The page uses only the theme's CSS variables (`client/src/styles/themes.css`), so every theme works everywhere. Ren is the default.

## How the project is kept

Three files at the top of the repo hold everything about the project's state:

| File | What it holds |
|---|---|
| `DESIGN.md` | How the app works **now**, part by part, with the decisions behind it. Updated in place whenever behavior changes, so it never describes old behavior. Shown on this site as [Full design notes](design-notes.md). |
| `PLAN.md` | What's planned next, by version and step, with decisions, risks and research. When something is built, its description moves into `DESIGN.md`. |
| `CHANGELOG.md` | What each version changed. |

## Versions

Versions are numbered `MAJOR.MINOR.PATCH` by importance, rather than strict semantic versioning:

- the **first number** for major changes;
- the **second** for features;
- the **third** for small fixes.

Every version gets:

- a `CHANGELOG.md` entry;
- the same `version` in all four `package.json` files (root, `server`, `shared`, `client`);
- an annotated git tag (`vX.Y.Z`).

**One branch per version.** Work happens on the version's branch, and `main` is fast-forwarded to it when the version is done. Pushing a version branch runs the GitHub checks (see [Testing](testing.md#on-github)). The always-on app only ever runs `main`, so a version reaches daily use only once it's finished.

## How a change is made

- **Discuss before building.** The plan, the code and any product decisions are talked through first.
- **Mockups before a new page.** A new or changed page gets mockups in the browser, revised until they're agreed, before any code.
- **A version is built in one go**, not in parts. Parts would be separate versions.
- **Short text on the pages:** name · have / need · hours, no sentences in the lines.
- **Before committing**, the page is clicked through on a QA copy, the checks in [Testing](testing.md#the-order-before-each-commit) are done, and the next version number is agreed.

---

*How it's built → [Running it](running.md) · [Testing](testing.md) · [Game figures](game-figures.md) · [Full design notes](design-notes.md)*
