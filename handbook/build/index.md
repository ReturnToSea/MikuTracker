# How it's built

How MikuTracker's code is laid out, how a click on a page becomes an answer, and how the parts are kept apart so each can be tested on its own. The [Features](../features/index.md) tab says what the pages show, and [Math](../math/index.md) says how the numbers are worked out. This tab is about the code and how it runs.

## Three packages

The repo is one npm workspace with three packages. They share one language (TypeScript) and one set of input rules.

| Package | Folder | What it does |
|---|---|---|
| **The server** | `server/` | Express 5 with Prisma 7 on SQLite. It holds the data, asks Nexon's rankings, works out every number, and serves the API and the built page. |
| **The shared rules** | `shared/` (`@miku/shared`) | zod rules for every input (a character's name, a boss plan, a gear item's details), plus a few lists both sides need: worlds, classes, levels. The server checks with them; the app uses them too, so both agree on what's allowed. |
| **The app** | `client/` | React 19, Vite and Tailwind 4. The page you click. It never works anything important out on its own: it asks the server. |

The server listens on `127.0.0.1` only, so nothing but this Mac can open it. In production, the same server also serves the built page, so there is one address: http://127.0.0.1:4750.

## How a request travels

Take the Home page asking for a character's last 90 days:

1. **The page** calls a hook from `client/src/api/`. That folder is the only place the app talks to the server.
2. **The request** goes to `GET /api/characters/12/progress` on the same address.
3. **The login check** (`server/src/middleware/auth.ts`) marks whose request it is.
4. **The route** (`server/src/routes/characters.ts`) reads the address, checks any input with the shared zod rules, and calls a service.
5. **The service** (`server/src/services/progress.ts`) checks the character is the owner's, reads its snapshots from the database through Prisma, and hands plain values to the calculations.
6. **The calculations** (`server/src/calc/dailyGains.ts`, `levelGoals.ts`) turn the snapshots into bars, averages and goals. They read the game's figures (the EXP table) from `server/src/gameFigures/`.
7. **The answer** goes back as JSON. Big numbers are sent as exact JSON numbers (see [The API](api.md)).

```
page → client/src/api → Express route → service → calc (pure) + gameFigures
                                            ↓
                                     Prisma → SQLite
```

## The layers

| Layer | Folder | Its job | Knows about |
|---|---|---|---|
| Routes | `server/src/routes/` | The API's addresses. Read the request, check its input, call a service, send the answer. | HTTP, the shared rules, services |
| Services | `server/src/services/` | Connect the database to the calculations: load rows, check ownership, save, shape the answer. | Prisma, calc, gameFigures |
| Calculations | `server/src/calc/` | Every formula: EXP per day, crystals, flames, Star Force, cubes, HEXA, the score, Quanah's plan. | Only plain values and gameFigures |
| Game figures | `server/src/gameFigures/` | The game's own numbers, each with its source and patch. | Nothing |

**Why `calc/` has no database and no HTTP:** a function that only takes values and returns values is easy to test by hand. A test can feed it a worked example and compare the answer, with no database to fill and no server to start. It also makes mutation testing fast and complete: every `calc/` file is mutation-tested to 100% (see [Testing](testing.md)). The same idea holds in the app: display logic lives in `client/src/lib/` as plain functions, separate from the components.

## One owner, for now

There is no login yet, because the server only answers this Mac. Still, the code is written as if there could be many owners:

- **`requireAuth`** (`server/src/middleware/auth.ts`) runs in front of every `/api` request. Today it marks the request as the sole owner's.
- **`currentOwner()`** (`server/src/owner.ts`) is the only way code reads whose request it is.
- **`ownCharacter()`** (`server/src/services/characters.ts`) answers 404 for a character that isn't the owner's, for every service.
- **Top-level tables carry an `ownerId`**, except `RefreshRun` (see [Database](database.md)).

Adding login later means changing only `auth.ts` and `owner.ts`.

## Settings read on first use

Every setting lives in `server/src/config.ts`, read from environment variables with defaults for this Mac. They are read the first time `getConfig()` is called, not when the file is imported. The database connection works the same way: `db()` opens it on first use.

Two reasons:

- **A problem shows up where it's used.** A bad setting fails the request or command that needed it, with a clear message.
- **Mutation testing stays honest.** Code that runs on import would make a broken version look like it survived.

Moving the app to a server or Docker means setting these variables, not changing code. See [Running it](running.md).

## The pages in this tab

| Page | What it covers |
|---|---|
| [The app (client)](client.md) | The React app: its folders, addresses, themes and tests. |
| [The API](api.md) | Every route, one line each, and how errors and big numbers come back. |
| [Nexon's rankings data](nexon.md) | Where character data comes from, the 4-hour refresh, and avatars. |
| [Game figures](game-figures.md) | The game's numbers in `gameFigures/`, their sources and how they're rebuilt after a patch. |
| [Database and backups](database.md) | The SQLite tables, migrations, and daily backups. |
| [Running it](running.md) | The dev copy, the QA copy, and the always-on app. |
| [Testing](testing.md) | Tests, mutation testing, the click-through, and the fake Nexon. |
| [Rules](rules.md) | The project's conventions: UTC, BigInt, no hard-coded colors, what never happens. |
| [Full design notes](design-notes.md) | DESIGN.md shown as is: every part, with the decisions behind it. |

---

*Features → [All pages](../features/index.md) · Math → [Overview](../math/index.md)*
