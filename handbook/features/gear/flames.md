# Flames

Each flameable item's **flame score**, and what **Black Flames** would do to it.

## The flame score

An item's flames added up **in main stat**, using your character's stat values. For example, a Warrior's STR+DEX line counts as STR plus the secondary stat's share, ATT as what 1 ATT is worth, and boss or damage % as what 1% is worth. Weapons are on the same scale; their flames are just bigger. The score is shown with **the best the item could have** ("133 / 207.4"). An item with no flames saved scores 0, so it usually comes first.

Each job's stats are handled the way the game does it, including the exceptions: the DEX pirates, the jobs with two secondary stats, **Xenon** (STR, DEX and LUK are all main stats), **Demon Avenger** (HP is the main stat) and **Zero** (its weapon's flames count twice).

## Upgrade

- **The item row**, cheapest to upgrade first, with each item's **meso per 1% final damage** above it and its **chance of a better flame** below.
- **The Black Flame price** (3m to start; one setting for the whole site).
- **The picked item:** its flame grid to click, with Save / Cancel. Beside it:
    - the score / best, and the share of rolls it beats;
    - **meso per 1% final damage** for the next flame;
    - **mesos to any better roll**, on average;
    - **the average gain if better**;
    - **the chance per flame**;
    - **the flames needed for a 25 / 50 / 70 / 99% chance** of a better result, each with its meso.

A Black Flame keeps the better of the old and new flames, so a worse roll only costs you the flame.

## The graph

One series at a time, with your current score marked:

- **Distribution:** every score one flame can give, each one plotted. Hovering snaps to the nearest spike and gives the chance of that score and of **at least** that score.
- **Cost curve (+1 score):** the meso per point a flame costs from each score.
- **E[Gain] curve:** the score one flame adds, on average, from each score.

## Targets

With a budget (meso per 1% final damage), each item's **score to stop flaming at**: past it, one more flame costs more than your budget. A ✓ means it's reached; otherwise the page shows the flames and meso to get there on average.

---

*Math → [Flames](../../math/gear/flames.md)*
