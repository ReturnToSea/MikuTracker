# Running it

MikuTracker runs as several copies on one Mac: the always-on app with the real data, a development copy, and throwaway QA copies for testing. They share one code base and differ only in settings. Every setting comes from environment variables, so moving to a server or Docker later means changing settings, not code.

It needs Node 22 or newer (`.nvmrc` says 24).

## The data folder

Nothing the app stores is in the repo. It all lives in `~/Library/Application Support/MikuTracker/`:

| Item | What it is |
|---|---|
| `miku.db` | The real data. Only the always-on app uses it. |
| `dev.db` | The development copy's database (`npm run dev`, `npm run db:migrate`). |
| `backups/` | The real data's backups: one a day, plus one before each update. |
| `dev-backups/` | The dev copy's backups. |
| `avatars/` | The real data's character avatars, each named after its contents. |
| `dev-avatars/` | The dev copy's avatars. |
| `theme-art/` | Theme pictures (shared). |
| `boss-art/` | The bosses' banners (shared). |
| `item-icons/` | Item icons and the other pictures (shared; see [Game figures](game-figures.md#pictures)). |
| `app/` | The always-on app's own copy of `main`. |

The dev copy has its own backups and avatars, picked by the database file's name. Clearing out old backups or unused avatars in one copy can never touch the other's files. The pictures are shared because they never change.

See [Database](database.md) for the tables.

## Settings

Every setting is in `server/src/config.ts`. Each is read from an environment variable (or `server/.env`), with defaults for this Mac:

| Setting | Variable | Default |
|---|---|---|
| Data folder | `MIKU_DATA_DIR` | `~/Library/Application Support/MikuTracker` |
| Which database | `MIKU_DATABASE` | `real` (`miku.db`); `dev` picks `dev.db` |
| Database (overrides both) | `DATABASE_URL` | `file:<data folder>/miku.db` |
| Backups folder | `BACKUP_DIR` | `<data folder>/backups` (`dev-backups` for `dev.db`) |
| Theme art, boss art, item icons | `THEME_ART_DIR`, `BOSS_ART_DIR`, `ITEM_ICON_DIR` | `<data folder>/theme-art`, `/boss-art`, `/item-icons` |
| Avatars folder | `AVATAR_DIR` | `<data folder>/avatars` (`dev-avatars` for `dev.db`) |
| Address and port | `HOST`, `PORT` | `127.0.0.1`, `4750` |
| Daily backups | `MIKU_BACKUPS` | `on` |
| The 4-hour Nexon refresh | `MIKU_REFRESH` | `on` |
| Nexon's rankings | `NEXON_RANKINGS_URL` | Nexon's public NA rankings address |
| A stand-in for Nexon's image servers | `NEXON_IMAGES_URL` | none (avatars come from Nexon) |

Settings are read the first time they're needed, not when the file loads, so a bad one shows up as a clear error where it's used.

**The config refuses to load when:**

- **`HOST` isn't this machine** (`127.0.0.1`, `localhost` or `::1`). There's no login yet. The one exception is Docker: `HOST=0.0.0.0` with `MIKU_IN_CONTAINER=1`, with the container's port published to `127.0.0.1` only.
- **`PORT` isn't a whole number from 1 to 65535.**
- **An on/off setting is anything but `on` or `off`**, or `MIKU_DATABASE` isn't `real` or `dev`.
- **The database isn't SQLite** (`file:…`).
- **`NEXON_IMAGES_URL` points anywhere but this Mac.**
- **A test run has no throwaway database, or its database or any folder is inside the real data folder.** See [Testing](testing.md).

## The copies

**The dev copy** (`npm run dev`) is for writing code. The API runs on 4751 with `dev.db`, migrated first, and the page on http://127.0.0.1:4752 with live reload. Backups and the refresh are off. It's never used for testing by hand.

**The QA copy** (`npm run qa`) is where all testing by hand or in a browser happens. It copies the data (the real database, with its avatars and the pictures) into a fresh temporary folder and serves it with backups and the refresh off. Ctrl+C stops it and deletes the copy, so anything goes in it.

- http://127.0.0.1:4753 is the **production build**, exactly as the always-on app serves it. Testing happens here. It's built once as the copy starts, so restart the copy after changing the page.
- http://127.0.0.1:4754 is the development build, for watching changes live.
- `--empty` starts with no data.
- `--fake-nexon` uses a fake Nexon on port 4755, with made-up characters that can be changed or removed. Without it, searching and adding ask Nexon's real rankings, read-only.

**The always-on app** is the one in daily use, at **http://127.0.0.1:4750**:

- A **macOS launch agent** starts it at login and again if it stops. A sleeping Mac just pauses it.
- It uses the real database, with **backups and the 4-hour refresh on**.
- It **runs from its own copy of `main`** in the data folder's `app/`, so work in progress never reaches it.
- Its log is `~/Library/Logs/MikuTracker/app.log`.

### Updating the always-on app

`npm run app:restart` (and `app:install`, the first time) goes in a safe order:

1. **Copy and build.** A fresh copy of `main` is built next to the running one. The running app is untouched.
2. **Rehearse.** The new version is tried on a copy of the real database in a temporary folder, on port 4756, with backups and the refresh off. It migrates the copy, starts, and loads the page, Kronos's and Hyperion's characters and each one's EXP history.
3. **Back up, migrate, swap, start.** Only then does it stop the app, back up the database, migrate it, swap the new copy in, start it, and wait until it answers.

If the build or the rehearsal fails, it stops there: nothing real has changed and the old app never stopped. If the backup or migration fails, the old app was already stopped, and it's started again. Either way **the old app ends up running**. `npm run app:rehearse` does only step 2.

## Ports

| Port | What |
|---|---|
| 4750 | The always-on app |
| 4751 | The dev copy's API |
| 4752 | The dev copy's page |
| 4753 | The QA copy: production build |
| 4754 | The QA copy: development build |
| 4755 | The fake Nexon (QA copy with `--fake-nexon`) |
| 4756 | The rehearsal during `app:restart` |

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | The dev copy on 4751 / 4752. |
| `npm run qa` | A throwaway QA copy on 4753 / 4754 (`-- --empty`, `-- --fake-nexon`). |
| `npm run qa:check` | The click-through: every button and edge case, about 3 minutes. See [Testing](testing.md). |
| `npm run backup` | Back up the real database now (`MIKU_DATABASE=dev` for the dev copy's). |
| `npm run refresh` | One refresh of every character now (`MIKU_DATABASE=dev` for the dev copy). |
| `npm run db:migrate -- --name <what>` | After a schema change: make a migration, apply it to `dev.db`, regenerate the database code. |
| `npm run nexon:check -- <name> [world]` | Look one character up in Nexon's real rankings (world 45 Kronos or 70 Hyperion), to check the data still has the expected shape. |
| `npm run app:install` | Set up the always-on app (once). |
| `npm run app:restart` | Update it after each finished version (above). |
| `npm run app:rehearse` | Only the rehearsal; nothing real changes. |
| `npm run app:status` | Is it set up, and does it answer? |
| `npm run app:uninstall` | Stop and remove it. Data and backups stay. |

The `app:*` commands refuse to run against anything but the real database.

## Moving it later

Moving to a server or a Docker container means setting the variables above, not changing code. Game math uses UTC on purpose, so the server's time zone doesn't matter. The database folder is created if it's missing, as on a new machine or in a new container.

---

*How it's built → [Database](database.md) · [Nexon's rankings](nexon.md) · [Testing](testing.md) · [Rules and boundaries](rules.md)*
