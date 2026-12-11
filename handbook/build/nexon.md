# Nexon's rankings data

Every character's level, EXP, ranks and Legion come from Nexon's public rankings, asked again every 4 hours. This page covers how the server asks, what can go wrong, how the refresh works, and how avatars are fetched. The code is in `server/src/nexon/`, with the refresh in `server/src/services/refresh.ts`, searching in `search.ts` and avatars in `avatars.ts`.

## Where the data comes from

GMS has no official API. The rankings page on nexon.com loads its data from a public JSON address, and MikuTracker reads the same thing. It needs no key, but it is **undocumented and can change without notice**, so every answer is checked before it's used.

What it's like, found by asking it:

- **A name matches the whole name exactly, ignoring capitals.** "mikubeam" finds MikuBeam, not MikuBeam2. An unknown name gives no results, not an error.
- **A world lookup only finds that world's characters.**
- **`reboot_index` picks the world group:** 0 is all NA worlds, 1 is Heroic only.
- **The Legion board lists one character per account**: the one whose Legion counts.

## One lookup, three requests

Looking a character up on a world asks three boards:

1. **The world board:** level, EXP into the level, job, avatar address and world rank.
2. **The overall board:** the overall rank among all NA worlds.
3. **The Legion board:** Legion level and raid power, or "not listed" when this isn't the account's Legion character.

If the character isn't on the world board, the overall board is asked instead, to tell "on another world" apart from "not ranked at all".

The result is one record: name (as Nexon spells it), world, level, EXP, job, avatar address, world rank, and overall rank and Legion (each or null). The level and EXP are also checked against the EXP table.

## Checks and errors

Every reply is checked with zod: a level from 1 to 300, whole EXP that's exact as a number, positive ranks, and an avatar only on Nexon's own https servers. Each problem has a kind and a message that can be shown as is:

| Problem | Kind | API status |
|---|---|---|
| Not on this world, but ranked elsewhere ("SakuraRin is on Hyperion, not Kronos.") | `other-world` | 409 |
| Not in the rankings at all (a typo, or too low to be ranked) | `not-found` | 404 |
| No answer, a 15-second timeout, or Nexon busy (429 or 5xx), after 2 retries waiting 2 s then 6 s | `unreachable` | 503 |
| Any other status, or a reply of an unexpected shape (not retried) | `changed` | 502 |
| The level and EXP don't fit the EXP table, probably after a GMS patch | `exp-table` | 502 |

Only `unreachable` is retried. A reply of the wrong shape won't fix itself by asking again.

## Politeness

Requests go **one at a time, at least 1.5 seconds apart**, even when two lookups happen at once (a search and a refresh, say). A failed request doesn't hold up the next. One lookup takes about 3 seconds; a refresh of many characters takes a while, which is fine.

## The 4-hour refresh

Nobody knows when Nexon updates its rankings, so the server checks every character a few times a day and catches the update whenever it lands.

- **When it's due:** when the last run *started* at least 4 hours ago, or there has never been one.
- **When it's checked:** when the server starts, then every 15 minutes. A Mac that was asleep or off catches up when it's back.
- **Runs never overlap.** A failed check is reported in the log, never fatal.
- **Only where `MIKU_REFRESH` is on:** the always-on app. It's off for the dev copy and tests. `npm run refresh` runs one by hand.
- **Challenger characters are skipped:** they're typed by hand and never in Nexon's rankings.

Each character, in world then tab order:

- **Its details are updated:** Nexon's current spelling of the name, job, level, EXP, ranks and Legion, and when it was checked.
- **Today's snapshot is created or updated in place**, adding the EXP gained since the previous check to the day's `gained`. There is one snapshot per character per UTC day (see [Database](database.md)).
- **The avatar is downloaded** only if Nexon's address for its look changed. A failed download is tried again next time.

When things go wrong:

- **A character not found** (renamed, dropped out of the rankings, moved world) is **marked missing**, not deleted. Its history and last numbers stay. If it's found again later, the mark goes.
- **Nexon unreachable, or answering in a strange shape,** would hit everyone, so the run **stops at once** and records why. Nobody is marked missing because of an outage.
- **One character's EXP not fitting the table** fails just that character. The rest carry on.
- **Every run is recorded** (`RefreshRun`): start, end, how many were checked, updated, missing and failed, and the problem if any. `GET /api/refresh` returns the latest.

## Search and add

- **Search** (`GET /api/search`) checks the name (1–12 letters and numbers) and world before asking Nexon. It downloads the avatar and sends it to the page as image data. Nexon's image address never reaches the page.
- **The server remembers each owner's latest search.** Adding that character within an hour uses it, with no new Nexon requests. Otherwise adding looks the character up again: nothing from the page is trusted.
- **A failed avatar download doesn't stop an add.** The character just has no picture yet.

## Avatars

Avatars are downloaded by the server, so the page never contacts Nexon.

- **Only from Nexon's https image servers** (`nexon.net` and its subdomains).
- **At most 1 MB,** and only if the first bytes really are a PNG, GIF or JPEG.
- **Named by a hash of their contents** (`<hash>.png`, `.gif` or `.jpg`, by their real type), so the same picture is stored once and a new look is a new file. Written under a temporary name first.
- **Stored in the data folder's `avatars/`** (`dev-avatars/` for the dev copy) and served at `/avatars/…` with long caching, since a file never changes.
- **Cleaned up** after a character is deleted: files no character uses any more are removed.

## Tests never reach Nexon

- **Everything from outside is passed in.** The Nexon client takes `fetch`, the clock and the pause as arguments. Tests hand it a fake Nexon (`server/test/fixtures/nexon.ts`) with made-up characters, answering the way the real one was seen to, and a fake clock, so no test waits 1.5 seconds.
- **Any real network request in a server test fails loudly** (`server/test/setup.ts`).
- **The QA copy** can run a fake Nexon on this Mac (`npm run qa -- --fake-nexon`), with controls to change or remove its characters. The server reaches it through `NEXON_RANKINGS_URL` and `NEXON_IMAGES_URL`; `NEXON_IMAGES_URL` may only point at this Mac.

## Checking the real thing

Since tests share the code's assumptions, a check by hand is needed now and then:

```
npm run nexon:check -- MikuBeam 45
```

It looks one character up in the **real** rankings (world 45 or 70) and shows whether the data still has the expected shape. It's never run by tests.

---

*Build → [The API](api.md) · [Database and backups](database.md) · Features → [Home](../features/characters/home.md) · Math → [EXP per day](../math/characters/exp.md)*
