# MikuTracker

!!! quote ""
    A personal tracker for MapleStory (GMS) characters on Kronos, Hyperion and Challenger World.

MikuTracker is a website that runs on one Mac and only that Mac can open. It follows your characters' levels and EXP day by day, keeps your weekly bosses and dailies ticked off, and works out what your next upgrade is worth: Star Force, flames, potential, HEXA, symbols, and which bosses your character can clear. It also has an event mode for **Event World Quanah**, with a planner that estimates how many hours you have left.

Character data comes from **Nexon's public rankings**, checked every 4 hours. Everything else is either typed in by you or worked out from the game's own figures. The app never reads the game client.

| | |
|---|---|
| Worlds | **Kronos, Hyperion, Challenger** |
| Rankings checked | **every 4 hours** |
| Jobs it knows | **54** |
| Boss difficulties it rates | **55** (**57** on Challenger) |
| Gear items listed | **over 600** |
| Runs on | **one Mac, 127.0.0.1 only** |

---

## What's in it

- **[Characters](features/characters/home.md):** level, EXP per UTC day, time to the next level, ranks and Legion, plus the GMS [EXP table](features/characters/exp-table.md).
- **[Bossing](features/bossing/bosses.md):** a weekly boss plan with meso and crystal limits, plus the [Pitched Boss items](features/bossing/pitched.md) and a weekly drop log.
- **[Checklist](features/checklist.md):** dailies and weeklies per character, with per-world and per-account limits.
- **[Progression](features/progression/symbols.md):** the symbol calculator, the [HEXA Matrix](features/progression/hexa.md) and the upgrade order, and [familiars](features/progression/familiars.md).
- **[Stats](features/stats/index.md):** your Stats window, MapleScouter's score, [which bosses you can clear](features/stats/boss-clears.md), and [what each stat is worth](features/stats/efficiency.md).
- **[Gear](features/gear/index.md):** your equipment, then [Flames](features/gear/flames.md), [Star Force](features/gear/star-force.md), [Potential](features/gear/potential.md) and [Upgrades](features/gear/upgrades.md), each ranked by meso per 1% final damage.
- **[Event mode: Quanah](features/quanah/index.md):** the Quanah character's gear, HEXA, rates and the hours left until it's done.

## How to read this site

The site has four tabs, each for a different question:

| Tab | Answers |
|---|---|
| **Features** | What does each page show, what can I do on it, and what does it count? |
| **Math** | How are the numbers worked out, where do the figures come from, and how were they checked? |
| **How it's built** | How is the code laid out, where does the data come from, and how is it run and tested? |
| **Versions** | What's next ([Roadmap](versions/roadmap.md)) and what changed ([Changelog](versions/changelog.md)). |

Features pages end with a link to their Math page when there's math behind them, so you can go deeper only where you want to.

!!! note "What it never does"
    - **Never reads the game client**, its memory, or automates the game. Those can get an account banned.
    - **Your data never leaves the Mac.** The only outside requests are to Nexon (rankings and avatars) and Google Fonts.
    - **No one else's art is shipped.** Theme pictures, boss banners and item icons live in a data folder on the Mac, never in the code.
