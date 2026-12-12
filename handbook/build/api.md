# The API

The server's API, grouped by area, one line per route. Every address starts with `/api`, every answer is JSON, and every route belongs to the owner of the request (see [One owner, for now](index.md#one-owner-for-now)). The routes live in `server/src/routes/`, mounted in `server/src/app.ts`.

A route that takes a world uses `?world=45` (Kronos), `70` (Hyperion) or `900` (Challenger). `:id` is a character's id. "204" means the save worked and there's nothing to send back.

## Characters, search and progress

| Method | Path | What it does |
|---|---|---|
| GET | `/characters?world=` | The world's characters in tab order, and which one is selected. |
| POST | `/characters` | Adds a character: looked up in Nexon (or the latest search, if under an hour old); on Challenger, as typed. 201. |
| PATCH | `/characters/:id` | Renames a Challenger character or sets its level. |
| PUT | `/characters/order` | Saves the world's tab order (every character exactly once). |
| POST | `/characters/:id/select` | Selects the character. 204. |
| DELETE | `/characters/:id` | Deletes the character and everything that belongs to it. 204. |
| GET | `/characters/:id/progress` | The last 90 UTC days: EXP bars, levels, 7/14/30/90-day averages and level goals. |
| GET | `/search?world=&name=` | Looks a character up in Nexon's rankings and downloads its avatar (sent as image data). |
| GET | `/refresh` | How the latest 4-hour refresh went. |

## Settings, EXP table and art

| Method | Path | What it does |
|---|---|---|
| GET | `/settings` | Theme, world, Black Flame price and MVP tier (defaults made on first read). |
| PUT | `/settings` | Saves any of them. |
| GET | `/exp-table` | The GMS EXP table, levels 1–299, with its patch. |
| GET | `/theme-art` | Each theme's background picture address, or null. |
| GET | `/health` | Answers `{ ok: true }`. |

## Bosses and Pitched

| Method | Path | What it does |
|---|---|---|
| GET | `/bosses?world=` | The weekly boss board: bosses, each character's plan and ticks, limits and totals. |
| PUT | `/bosses/:id/plan` | Replaces a character's boss plan. This week's ticks follow it. |
| PUT | `/bosses/:id/clears/:boss` | Ticks or unticks a planned boss for this week (this month for Black Mage). |
| GET | `/pitched?world=` | The Pitched grid: the 10 items, who has which, and counts. |
| PUT | `/pitched/:id/items/:item` | Ticks an item, or saves how and when it was got. |
| DELETE | `/pitched/:id/items/:item` | Unticks an item (and takes back what it logged). |
| PUT | `/pitched/:id/crystals` | Saves the character's Pitched Whisper Crystals. |
| GET | `/pitched/:id/log` | The weekly drop log, newest week first. |
| POST | `/pitched/:id/drops` | Logs a drop from a week's clear. |
| DELETE | `/pitched/:id/drops/:week/:boss/:item` | Removes a logged drop. |
| POST | `/pitched/:id/clears` | Adds a clear to the log. |
| DELETE | `/pitched/:id/clears/:week/:boss` | Removes a clear added in the log, with its drops. |

## Checklist and Symbols

| Method | Path | What it does |
|---|---|---|
| GET | `/checklist?world=` | Every task on the world, each character's plan and what's done this period. |
| PUT | `/checklist/:id/plan` | Replaces a character's task list. |
| PUT | `/checklist/:id/ticks/:task` | Ticks or unticks a task (checks per-world and per-account limits). |
| POST | `/checklist/tasks` | Adds your own task. |
| PUT | `/checklist/tasks/:id` | Changes your own task. |
| DELETE | `/checklist/tasks/:id` | Deletes your own task. |
| GET | `/symbols?world=` | Every symbol's costs and Force, and what each character typed. |
| PUT | `/symbols/:id/:symbol` | Saves one symbol as typed. |

## Gear

| Method | Path | What it does |
|---|---|---|
| GET | `/gear?world=` | The gear window: slots, every listed item, jobs, and what each character has equipped. |
| GET | `/gear/options?item=` | What can be set on an item: stars, flames, potential lines, hammers (`?kind=&level=…` for a typed item). |
| PUT | `/gear/:id/:slot` | Puts a listed or typed item in a slot, or empties it. |
| PUT | `/gear/:id/:slot/details` | Saves an item's stars, flames, potential and hammers. |
| PUT | `/gear/:id/stat-values` | Saves what each stat is worth to the character. |
| GET | `/gear/:id/flames?budget=` | Each flameable item's score, chances and meso per 1% final damage. |
| GET | `/gear/:id/flames/:slot` | One item's flame score distribution and curves. |
| GET | `/gear/:id/starforce?events=&budget=` | Each item's next stars: chances, costs and where to stop. |
| GET | `/gear/:id/starforce/:slot?events=&target=` | One item's star-by-star table, best jumps and graphs. |
| GET | `/gear/:id/potential?events=&budget=` | Each item's potential score, cube figures and where to stop. |
| GET | `/gear/:id/potential/:slot?events=&target=` | One item's cube distribution and cubes to a target. |
| GET | `/gear/:id/upgrades?sf=&cubes=` | Every system's next step, cheapest per 1% final damage first. |

## HEXA, Familiars and Stats

| Method | Path | What it does |
|---|---|---|
| GET | `/hexa?world=` | The world's characters for the HEXA tabs, each with whether its job is known. |
| GET | `/hexa/:id` | One character's HEXA Matrix worked out: costs left, the order, fragments. |
| PUT | `/hexa/:id` | Saves the HEXA page as typed. |
| GET | `/familiars/:id` | One character's familiars and badges, with totals. |
| PUT | `/familiars/:id` | Saves the familiars and badges as typed. |
| GET | `/stats/:id` | One character's Stats page worked out: score, boss clears, stat values, drops. |
| PUT | `/stats/:id` | Saves the Stats sheet as typed. |
| POST | `/stats/:id/try` | Test mode: works the page out for a sheet as typed. Nothing is saved. |

## Event mode: Quanah

None of these take a character id: there is one Quanah character per owner.

| Method | Path | What it does |
|---|---|---|
| GET | `/quanah` | The Quanah character and its class's items by section, each as typed and counted. |
| PUT | `/quanah/character` | Makes or changes the Quanah character. |
| DELETE | `/quanah/character` | Deletes it, its gear, HEXA and Progress (Settings and logs stay). |
| GET | `/quanah/items/:key/options?att=` | An item's star limit, flame grid and potential lines, and the picker's short lists (`picks`, v6.2.2). |
| GET | `/quanah/items/:key/star-force?stars=&modes=` | Each star's ways from 15★ and what they take to 22★ on average. |
| PUT | `/quanah/items/:key` | Saves one item as typed. |
| GET | `/quanah/hexa` | The Quanah character's HEXA board. |
| PUT | `/quanah/hexa` | Saves its HEXA input (409 for an Erel Light: Erda Link). |
| GET | `/quanah/erda-link` | An Erel Light's Erda Link: every stone with its levels, what it needs and gives, the totals, the activities' fragment rates (v6.3.0). |
| PUT | `/quanah/erda-link/level` | A stone's level now or wanted (its path brought in; 409 naming what lowering it would take with it, until `confirm`). |
| PUT | `/quanah/erda-link/want` | Want everything (SHINE Stones to 16) or as now. |
| PUT | `/quanah/erda-link/owned` | The fragments owned. |
| GET | `/quanah/settings` | The planner's settings (farm rates, bosses, costs). |
| PUT | `/quanah/settings` | Saves them. |
| GET | `/quanah/bosses` | The planner's bosses and their drops. |
| GET | `/quanah/progress` | Hours left per section and overall, with the 90% figure, and what each item still takes. |
| PUT | `/quanah/progress` | Saves what's typed on the Progress page. |
| GET | `/quanah/flame-goals` | Each flame goal's score by item level for the character's class. |
| GET | `/quanah/rates` | Every farming place with its rates and logs. |
| POST | `/quanah/logs` | Adds a farming log. |
| PUT | `/quanah/logs/:id` | Changes a log. |
| DELETE | `/quanah/logs/:id` | Deletes a log. |

## Files outside the API

These aren't JSON: the server serves them straight from the data folder.

| Path | What |
|---|---|
| `/theme-art/…` | Theme pictures. |
| `/boss-art/…` | Boss banners. |
| `/item-icons/…` | Gear, HEXA, familiar, Stats and emblem icons (cached 30 days). |
| `/avatars/…` | Character avatars, named by content (cached for a year, never change). |

Any other address gets the built page. An unknown `/api/…` address gets a 404.

## Input

Every body and query is checked with the zod rules from `@miku/shared` before anything else runs. Many routes add rules only the game's figures can answer ("Stars go up to 22 on this item", "Extreme Lotus allows a party of up to 2"). Those come back as a 400 with that message, and nothing is saved.

## Errors

Errors always come back as JSON, `{ error: "…" }`, turned into answers in one place (`server/src/middleware/errors.ts`):

| Problem | Status | Body |
|---|---|---|
| Input that breaks the rules | 400 | `error: "Invalid input"` and `issues`: each problem with its path (`plan.0.partySize`) and message |
| A rule from the game's figures | 400 | The message, as is |
| Malformed JSON | 400 | `"Malformed JSON"` |
| A body over 100 KB | 413 | `"That's too large to send"` |
| A duplicate (a character already added, a second clear that week) | 409 | The message, or `"Already exists"` |
| A missing record, or another owner's | 404 | The message, or `"Not found"` |
| A Nexon problem | 404, 409, 502 or 503 | The message and its `kind` (see [Nexon's rankings data](nexon.md#checks-and-errors)) |
| Anything unexpected | 500 | `"Server error"`: details are logged on the server, never sent |

Another owner's character answers 404, not 403, so the API never says whether it exists.

## Big numbers

EXP and raid power are `BigInt` in the database. JSON has no BigInt, so they're sent as plain JSON numbers, which are exact up to 9,007,199,254,740,991. The most EXP a character can have, 8,509,498,537,428,819, fits. The server's JSON writer (`jsonValue` in `server/src/app.ts`) refuses anything bigger with an error rather than rounding it.

---

*Build → [Nexon's rankings data](nexon.md) · [Database and backups](database.md) · [Full design notes](design-notes.md)*
