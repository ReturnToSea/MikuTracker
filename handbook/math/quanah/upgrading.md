# Upgrading

How the plan works out what each Quanah item's Star Force, potential and flames take, in taps, rolls and flames, then in Crystals and time. Each item is upgraded only in the section that asks for it, from where the section before left it (the goals are in the [Gear](../../features/quanah/gear.md#goals-by-section) page's table).

## Star Force

Quanah's Star Force works as on Heroic worlds, paid in Crystals. The plan uses the normal Star Force chances (the same code as the [Star Force](../gear/star-force.md) page, with no events and no MVP):

- **Each item its own way, star by star.** From 15★ each star has its pick of Modes 1–3 and Safeguard (to 17★) or Mode 4 (from 18★), as set in the item's editor. To start, the Pitched items and the Eternal gloves, cape and shoes take the safest way (never booming), everything else Mode 1.
- **Booms drop to 12★**, and the climb back is counted: its taps, its cost, and the booms on the way up again.
- **Each boom uses up a copy.** The plan farms those copies too: a Pitched item's from its own boss, a Dawn piece's from its bosses, an Eternal's as boxes (see [Drops and farming](drops.md)).
- **The cost of a tap** is Settings' figure for that star and that way, at the item's level. Settings has columns for **Lv. 140, 160, 200 and 250**; an item uses its own level's, or the nearest one below (the lowest for anything under 140). The Mapae has its own column, in Mapae Fragments.

For a run from star $a$ to star $b$, the average taps, cost and booms are the sums of each star's averages along the way, climbs back included. If a star the run can tap has no cost typed (any star from 12★, or from $a$ if that's lower, up to $b$), its cost is "—", but its taps and booms are still known.

## Potential

There are no cubes in Quanah. A potential roll costs Crystals and works **like a Bright Cube**: you keep the old lines or take the new ones.

1. **Rank-ups to Legendary.** An item starts at its rank now (Rare if you don't have it). Each roll ranks up with the Bright Cube's chance: 17% Rare → Epic, 11% Epic → Unique, 5% Unique → Legendary. From Rare that's $1/0.17 + 1/0.11 + 1/0.05 \approx 35$ rolls on average.
2. **Rolls at Legendary until the lines asked for.** For each item, the chance $p$ that a roll gives 2 lines that count, 3 lines that count, or a double prime is worked out **exactly**: every combination of the three lines, each line with its own options and chances from **Nexon's potential tables** for that item's kind and level, counted with the Gear tab's line rules. The rolls it takes on average are $1/p$.

**Every Legendary roll is a try for later goals too.** The roll that gives 3 lines in section 3 may already be a double prime. A later goal $p_{\text{later}}$ is always a smaller set of rolls than the earlier goal $p_{\text{before}}$, so the roll that met the earlier goal also meets the later one with chance $p_{\text{later}} / p_{\text{before}}$. The later goal's rolls are:

$$
\text{rolls}_{\text{later}} = \left(1 - \frac{p_{\text{later}}}{p_{\text{before}}}\right) \times \frac{1}{p_{\text{later}}}
$$

The Mapae's double prime is worked out differently, by percentile: see [The 90% and percentiles](simulation.md#the-mapaes-double-prime).

## Flames

A flame goal is **a score to reach**: the best score that at least 1 flame in $N$ gives, with $N$ from Settings (50 for Libae's armor, 150 its weapon, 125 in section 3, 1,000 in section 4, 400 the Arcane weapon, 125 the Arcane armor). The chance of each score comes from the [Flames](../gear/flames.md) page's exact sums, with your class's stats and the stat values' defaults.

- If the item's score already reaches the goal, it's done.
- Otherwise the flames it takes on average are $1 / P(\text{score} \ge \text{goal})$. Each flame has the same chance, so the flames left never count down.
- **Later goals reuse earlier flames.** Section 3's flames are tries for section 4's higher score too, so section 4 takes the difference:

$$
\text{flames}_{\text{later}} = \max\left(0,\ \text{avg}_{\text{later}} - \text{avg}_{\text{before}}\right)
$$

## Time and cost

Each upgrade's time is its count times Settings' seconds (a tap 3 s, a roll 2 s, a flame 2 s to start):

$$
\text{hours} = \frac{\text{taps} \times s_{\text{tap}} + \text{rolls} \times s_{\text{roll}} + \text{flames} \times s_{\text{flame}}}{3600}
$$

Costs: Star Force at the item level's tap costs; a roll 20 Crystals (the Mapae: 2 Mapae Fragments); a flame 10 Crystals. A section's Upgrading block adds every item's time. Its Crystals become a farming need in that section's Farming (or Battlesim) block, and the Mapae's Fragments one too.

## Worked example

A Night Lord's **Libae top** (Lv. 160), not owned yet, starred with Mode 1 at every star, at the starting Settings. Computed with the app's own functions:

| Section | Upgrade | Working | Count | Crystals |
|---|---|---|---|---|
| 2 | 0 → 21★ | Star Force run | 123.4 taps, 3.7 booms | 4,976 |
| 2 | 2L | 35.0 rank-ups $+ 1/0.03889$ | 60.7 rolls | 1,214 |
| 2 | Flame 133 | 1 flame in 46.5 reaches 132.9 | 46.5 flames | 465 |
| 3 | 21 → 22★ | Star Force run | 79.0 taps, 3.7 booms | 3,843 |
| 3 | 3L | $(1 - 0.001543 / 0.03889) \times 648.3$ | 622.6 rolls | 12,451 |

A roll gives 2 lines that count 1 time in 25.7 and 3 lines 1 time in 648.3. Section 2's 3L-or-better rolls count for section 3, which takes 622.6 rolls, not 648.3. The flame goal is 132.9, shown rounded as 133.

Time: section 2 is $(123.4 \times 3 + 60.7 \times 2 + 46.5 \times 2) \div 3600 \approx 0.16$ h (about 10 minutes); section 3 is $(79.0 \times 3 + 622.6 \times 2) \div 3600 \approx 0.41$ h.

For flames: a Lv. 160 Pitched item's section 3 goal (147.25) is reached 1 time in 123.6, its section 4 goal (170.65) 1 time in 995.1. Section 4 takes $995.1 - 123.6 = 871.5$ flames.

Double primes are rare: 1 roll in about 4,857 for that Libae top's lines, 3,193 for the Mapae (Lv. 160; the same as at 140, only the line values differ), and 39,571 for a secondary with ATT only. The gloves' goals are their own: a Crit Damage line (section 2), one and another line that counts (section 3), and two Crit Damage lines for the Eternal gloves' double prime, each with its own chance worked out the same way.

## Where the figures come from

- **Star Force chances:** the game's normal ones, as on the [Star Force](../gear/star-force.md) page.
- **Potential lines and chances:** Nexon Korea's published potential tables, as on the [Potential](../gear/potential.md) page. Quanah's own rule is that potential works as on Heroic worlds.
- **Rank-up chances:** the Bright Cube's.
- **Costs and seconds are Settings, and guesses.** Nexon publishes no Quanah costs. The tap costs start from masonym.dev's formula, $\text{round}(\text{level}^3 \times (\text{star}+1)^{2.7} \div (2 \times 10^8))$ from 15★ (10, 20, 30 Crystals below), each mode a multiple; the Mapae's are a tenth of Lv. 160's. They aren't exact at every star.

## How it was checked

`server/test/quanahPlan.test.ts` checks each item's upgrades against hand-worked figures (rank-ups, "half the 2L rolls are 3L already", 1,000 − 125 flames), and draws 200,000 simulated players per kind of step to confirm they average the same as the formulas (within 1%). `server/test/quanahProgress.test.ts` counts the roll chances outcome by outcome (the Mapae's 1 in 3,193, the secondary's 1 in 39,571, 4,909, 1,689 and 1,200 with 0–3 Boss lines allowed), the tap cost formula, and each item's cost column.

---

*Feature → [Gear](../../features/quanah/gear.md) · [Settings](../../features/quanah/settings.md)*
