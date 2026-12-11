# Math

How MikuTracker's numbers are worked out, where the figures behind them come from, and how they were checked.

The [Features](../features/index.md) tab says what each page shows and what it counts. This tab says **how**. Each page here has:

- **the method**, in plain words first, then the formulas;
- **a worked example**, with numbers you can follow by hand;
- **where the figures come from** (Nexon, the MapleStory Wiki, community tools), with which source wins when they disagree;
- **how it was checked**: against other tools' own code, simulations, or real screenshots.

## Ideas used everywhere

### Game time is UTC

MapleStory's days are **UTC days**: the daily reset is 00:00 UTC, weekly bosses and content reset on Thursday 00:00 UTC, and Black Mage on the 1st of each month. Every "per day" or "this week" in the app is worked out in UTC, whatever your computer's time zone, and only *shown* in your local time.

### Final damage per 1%: one yardstick for every upgrade

The Gear pages compare very different upgrades (a Black Flame, a star, a cube) with one number: **how much meso it costs to gain 1% final damage that way**.

1. An upgrade's stats are turned into **main stat** using your character's **stat values** (what 1 ATT, 1% boss damage and so on are worth in main stat; see [Stat efficiency](stats/efficiency.md)).
2. Main stat is turned into **% final damage** with "final damage per 100 main stat".
3. The upgrade's average cost is divided by the final damage it adds on average:

$$
\text{meso per 1\% FD} = \frac{\text{average cost}}{\text{average final damage gained (\%)}}
$$

Lower is better. Because every system ends in the same unit, the [Upgrades](gear/upgrades.md) page can rank them all in one list.

### Exact where possible, simulated where not

Whenever a chance can be worked out exactly (every flame roll, every cube roll, the average cost of a star), the app does that, so the numbers don't change from one load to the next. Where only a simulation will do (the spread of Star Force costs, Quanah's 90% figure), the simulation is **seeded**: it draws the same "random" runs every time, so the page still shows the same numbers on every load.

### Checked against someone else's work

Most calculators were checked by running **another tool's own code** side by side with MikuTracker's on the same inputs (mafhcow's flames, tadeucci's Star Force, brendonmay's cubes, mapledoro's MapleScouter rebuild), and against **real answers** where possible (MapleScouter's results, in-game screenshots). The pages checked this way say how close they came.

## The pages

| Group | Pages |
|---|---|
| Characters | [EXP per day and time to level](characters/exp.md) |
| Bossing | [Crystals and meso](bossing/crystals.md) |
| Progression | [Symbols](progression/symbols.md) · [The HEXA order](progression/hexa.md) · [Familiar totals](progression/familiars.md) |
| Stats | [The score](stats/score.md) · [How the figures were measured](stats/measured.md) · [Boss clears](stats/boss-clears.md) · [Stat efficiency](stats/efficiency.md) |
| Gear | [Flames](gear/flames.md) · [Star Force](gear/star-force.md) · [Potential](gear/potential.md) · [Upgrades](gear/upgrades.md) · [Gear figures](gear/figures.md) |
| Quanah | [Time remaining](quanah/time-remaining.md) · [Upgrading](quanah/upgrading.md) · [Drops and farming](quanah/drops.md) · [The 90% and percentiles](quanah/simulation.md) · [Rates from logs](quanah/rates.md) |
