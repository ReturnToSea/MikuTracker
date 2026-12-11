# Database and backups

All of MikuTracker's data is one SQLite file, read and written through Prisma 7. It lives in the data folder on the Mac, never in the repo, and the always-on app backs it up once a day. The tables are in `server/prisma/schema.prisma`, the connection in `server/src/db.ts`, and the backups in `server/src/backups.ts`.

## Where the data lives

Everything is in `~/Library/Application Support/MikuTracker/`:

| File or folder | What it is |
|---|---|
| `miku.db` | The real data. Only the always-on app uses it. |
| `backups/`, `avatars/` | The real data's backups and avatar files. |
| `dev.db` | The development copy's database (`npm run dev`, `npm run db:migrate`). |
| `dev-backups/`, `dev-avatars/` | The dev copy's own, so cleaning up one never touches the other's files. |

Which folders go with which database is decided by the database file's name, however it was picked. The connection opens on first use (`db()`), and the folder is created if it's missing, as on a new Mac.

## Tables

Every table that isn't hanging off a character carries an **`ownerId`**, except `RefreshRun` (the log of refreshes), so the data is ready for more than one owner (see [One owner, for now](index.md#one-owner-for-now)). Tables about one character hang off `Character` and go when it does.

| Area | Tables | What they hold |
|---|---|---|
| Settings | `Settings` | One row per owner: theme, world, Black Flame price, MVP tier. |
| Characters | `Character` | Name (with a lowercase copy for spotting duplicates), world, job, latest level, EXP, ranks and Legion, tab position, when it was added, checked, or went missing. Unique per owner, world and name. |
| | `Snapshot` | **One per character per UTC day**: the day's latest level, EXP, ranks and Legion, and **`gained`**, the EXP gained that day. Kept forever. |
| | `RefreshRun` | Each refresh: start, end, counts, and the problem if any. |
| | `Avatar` | Every avatar file a character has had, with when it was first and last seen. |
| | `Selection` | The selected character on each world. |
| Bosses | `BossPlan`, `BossClear` | Each character's boss plan, and a tick per boss per boss week (per month for Black Mage). |
| Checklist | `ChecklistTask`, `ChecklistPlan`, `ChecklistTick` | Your own tasks, which tasks a character does, and a tick per task per period. |
| Symbols | `SymbolState` | One symbol of a character, as typed. |
| Gear | `GearSlot`, `StatValues` | What's in each slot with its details (as JSON), and what each stat is worth to the character. |
| Typed pages | `HexaPlan`, `FamiliarPlan`, `StatSheet` | The HEXA, Familiars and Stats pages, each as typed, stored as JSON. |
| Pitched | `PitchedLog`, `PitchedItem`, `PitchedCrystals`, `PitchedClear`, `PitchedDrop` | When the drop log started, the items a character has, its crystals, and the log's clears and drops. |
| Quanah | `QuanahCharacter`, `QuanahItem`, `QuanahHexa`, `QuanahProgress` | The event character (one per owner), its items, HEXA and Progress page. Not tied to a `Character`. |
| | `QuanahSettings`, `QuanahLog` | The planner's settings and the Rates tab's farming logs. Kept when the Quanah character is deleted. |

A few rules hold across them:

- **Tab positions in each world are always 0, 1, 2, …** Adding goes at the end, deleting closes the gap, reordering renumbers.
- **A missing snapshot means "not checked".** A day whose numbers didn't change still has one, with 0 gained. So a gap in the history means the Mac was off.
- **Big numbers are `BigInt`.** EXP and raid power can pass 2 billion, which plain integers can't hold. The API sends them as exact JSON numbers (see [The API](api.md#big-numbers)).
- **Choice fields are plain strings** (a theme, an MVP tier), not database enums, so the schema would also work on Postgres.

## Typed pages stored as JSON

The HEXA, Familiars and Stats pages, the Quanah items and the Quanah pages have many fields that change shape as the game does. Rather than a column per field, each is saved as **the JSON of its shared input type** (`HexaInput`, `StatsInput`, and so on).

- **Checked on save and on read.** The same zod rules check it both ways.
- **A saved row that no longer passes falls back** to the defaults (or "nothing typed"), instead of breaking the page.
- **What still fits is kept.** For the Stats sheet and Quanah's Progress and Settings, `overlay` (`server/src/services/saved.ts`) walks the defaults field by field and keeps each saved value of the same kind, so adding or removing a field only resets that field. Familiars drop a line or badge the figures no longer have and keep the rest.

## Deleting a character

Deleting a character removes everything that hangs off it: its snapshots, avatars and selection, its boss plan and ticks, checklist plan and ticks, symbols, gear slots and stat values, HEXA, Familiars and Stats pages, and its Pitched ticks, crystals, drops and clears. Avatar files no one uses any more are then removed from the folder. Your own checklist tasks and your settings stay.

## Migrations

Each change to `schema.prisma` comes with a migration in `server/prisma/migrations/`, a SQL file that updates an existing database.

- **`npm run db:migrate -- --name <what>`** writes one, applies it to `dev.db`, and regenerates the database code.
- **A test fails if the schema changed without a migration**, so the two can't drift apart.
- **The always-on app** applies new migrations with `prisma migrate deploy` during `app:restart`, after a backup and after rehearsing on a copy of the real data (see [Running it](running.md)).

## Backups

A backup is a copy of the database made with **SQLite's own backup**, which is safe while the app is running. It's written under a temporary name first, so a copy cut short never looks finished.

| | |
|---|---|
| **Name** | One per UTC day: `miku-2026-12-11.db`, in `backups/` |
| **When** | When the server starts if there's no copy from today, then checked every hour (the Mac isn't always on, so nothing waits for a clock time) |
| **Before every update** | `app:install` and `app:restart` make `miku-<day>-before-update-<HHMMSS>.db` (UTC time), one per update |
| **By hand** | `npm run backup` (replaces today's copy); `MIKU_DATABASE=dev npm run backup` for the dev copy's |
| **Kept** | The newest 30, plus the first of each month for the last 12 months: about 42 at most. Older ones are removed after each backup; other files in the folder are left alone. |
| **Where it runs** | Only where `MIKU_BACKUPS` is on: the always-on app. Off for the dev copy and tests. |

A before-update copy doesn't count as the day's backup, since it was taken before the day's changes.

!!! note "Same drive"
    Backups sit on the same drive as the database. They protect against mistakes and bugs, not a lost or broken Mac. Time Machine to an external drive covers that.

## Restoring a backup

1. Stop the app: `npm run app:uninstall` (data and backups stay).
2. Copy the backup over `~/Library/Application Support/MikuTracker/miku.db`.
3. Delete any `miku.db-journal`, `miku.db-wal` or `miku.db-shm` next to it. They're SQLite's leftovers from the old file and could undo the restore.
4. Start the app again: `npm run app:install`.

---

*Build → [Nexon's rankings data](nexon.md) · [Running it](running.md) · [Full design notes](design-notes.md)*
