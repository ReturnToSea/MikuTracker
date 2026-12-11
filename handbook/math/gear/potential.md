# Potential

How the Potential page scores an item's lines, works out every roll of a Glowing or Bright Cube exactly, and turns cubing until a better roll into meso per 1% final damage.

## The line score

Each line is turned into **main stat** with your character's stat values, rounded to the hundredth on its own, and the lines are added up, as on the [Flames](flames.md) page.

| Line | Worth in main stat, per point |
|---|---|
| Stat % | that stat's 1% value: a main stat 12.97 and a secondary stat 1.68 to start (each of Xenon's three, a third of 12.97) |
| Flat stat | 1 for a main stat, the secondary ratio for a secondary stat |
| All Stats % / flat | the "1% All Stat" value / each stat it raises |
| ATT % / flat ATT (Magic ATT for mages) | the "1% ATT" value (53.82) / the "1 ATT" value (4) |
| Boss damage %, Damage % | the "1% Boss / Damage" value (12) |
| Critical damage % | its value (42.38) |
| Ignore defense, cooldown | combined first (below) |
| Crit rate, HP, MP, DEF, drop, meso, recovery… | 0 |

A **Demon Avenger**'s HP lines are its main stat, and its STR, DEX, INT, LUK and all stats lines count nothing.

Two kinds of line work the way they do in game rather than simply adding:

- **Ignore defense lines multiply.** Each line leaves $1 - x_i$ of the boss's defense, so the item's lines give $1 - \prod_i (1 - x_i)$, worth the 1% IED value for the bosses' defense picked (20.52 at 380%, 15.6 at 300%).
- **Cooldown lines add their seconds first**, then count once. The cooldown value is a table of % final damage at 2–6 s. An empty box takes the nearest filled box below it; 1 s counts as nothing. The final damage is turned back into score: $\text{fd} \div \text{FD per 100} \times 100$.

## Every roll of one cube

Each of the 3 lines has its own table of options and chances for the item's kind, level and rank (Nexon Korea's tables; the red cube's for Glowing, the black cube's for Bright). The app walks every combination of the three lines and adds up the chance of each score, combining the IED lines and the cooldown seconds at the end of each roll.

Three adjustments make the tables behave as the game does:

- **Line limits** (Nexon Korea's rule): at most 1 Decent skill line, 1 invincibility-time line, 2 "ignore damage" lines and 2 "invincible chance" lines. Once a kind is full, the later lines leave it out and the rest are rescaled: $\text{chance} \div (1 - \text{left-out chances})$. Boss, IED and drop rate can fill all 3 lines.
- **Korea's chances are rounded**, so a line's can add up to a hair over 100%. Then each is divided by their own total.
- **What's missing from 100%** (lines that couldn't be translated, none of them damage lines) counts as a line worth 0.

Below Legendary a cube can also **rank the item up**, one rank at a time. With rank-up chance $u$, one cube gives the next rank's roll $u$ of the time and this rank's roll otherwise.

## Cubing until a better roll

From a current score $x$, the app works out **cubing until a roll beats $x$**, rank-ups included, exactly, from Legendary down. At rank $r$, let $q_r$ be the chance a roll beats $x$ and $u_r$ the rank-up chance ($u = 0$ at Legendary). Each cube:

$$
\text{ends} = u_r\,q_{r+1} + (1 - u_r)\,q_r \qquad \text{up} = u_r\,(1 - q_{r+1}) \qquad \text{stay} = (1 - u_r)(1 - q_r)
$$

The average number of cubes $E_r$ is one cube, plus the next rank's cubes if it moves up, plus $E_r$ again if it stays:

$$
E_r = 1 + \text{up} \times E_{r+1} + \text{stay} \times E_r \quad\Longrightarrow\quad E_r = \frac{1 + \text{up} \times E_{r+1}}{1 - \text{stay}}
$$

The average final score works the same way. At Legendary this is just $E = 1 \div q$.

**Glowing and Bright** both keep cubing until a roll beats the current lines, so Bright's choice only matters for what you keep along the way: Bright takes a roll that scores higher or ranks the item up. The difference between the cubes is in their tables, their rank-up chances and their prices.

From there, as for flames:

- **Mesos to any better roll** $= E \times \text{price}$; **average gain** = the average final score − the current score.
- **Meso per 1% final damage** $= E \times \text{price} \div (\text{gain} \times \text{FD per 100} \div 100)$. At Legendary this equals a Black Flame's formula, so the stop score and the curves use the [Flames](flames.md) math.
- **Cubes for an $x$ chance:** the chance of having ended is built up cube by cube over the ranks. Once almost nothing is left below Legendary, the rest follows $1 - (1 - q)^n$ directly.

**A hat's minimum cooldown:** a roll whose seconds fall under the minimum **doesn't qualify**. It counts as lower than every real score, so it's never "better". A hat already under its minimum counts as having nothing, so any qualifying roll beats it, while the gain is still counted from its real lines' score.

## Worked example

**Ignore defense.** Lines of 40%, 40% and 30% IED leave $0.6 \times 0.6 \times 0.7 = 0.252$ of the defense, so they're **74.8%**, not 110%. At 20.52 a percent (380% bosses): $74.8 \times 20.52 = 1{,}534.90$ main stat.

**A weapon's lines** on a Ren with the starting values: ATT 13% ($13 \times 53.82 = 699.66$), Boss 40% ($40 \times 12 = 480$) and IED 35% ($35 \times 20.52 = 718.2$) score **1,897.86**.

**Cooldown.** With 4 s typed as 3.34% final damage, two −2 s lines are worth $3.34 \div 0.785 \times 100 = 425.48$, not twice 2 s's value.

**Cubing, on a small made-up item.** At the top rank, 1 roll in 5 beats the current score of 1.00, and those rolls score 2.00. So $E = 5$ cubes; at 10m a cube that's 50m for +1 point. With 1% final damage per 100 score, that's 0.01%, so **5B per 1%**. The cubes for 25 / 50 / 70 / 99% are the fewest $n$ with $1 - 0.8^n$ above each: 2, 4, 6 and 21.

**With a rank-up.** Below it, no roll beats the score, and a cube ranks up 20% of the time; at the top, half the rolls beat it, so $E_{\text{top}} = 2$. Below: up $= 0.2 \times 0.5 = 0.1$, stay $= 0.8$, so $E = (1 + 0.1 \times 2) \div (1 - 0.8) = 6$ cubes.

## Where the figures come from

- **The lines and their chances**: Nexon Korea's official red and black cube tables, for every kind of item and level range; see [Gear figures](figures.md). GMS adds 1% to main stat, all stats, ATT, Magic ATT and damage % lines from Lv. 151.
- **The cubes** (Heroic Cube Shop): Glowing Cube 12m, its new lines replace the old; Bright Cube 22m, you choose the old or new lines. A cube sale is 25% off.
- **Rank-up chances**, one rank at a time:

| Cube | Rare → Epic | Epic → Unique | Unique → Legendary |
|---|---|---|---|
| Glowing | 14% | 6% | 2.5% |
| Bright | 17% | 11% | 5% |

These come from the community spreadsheet "[Post-Reboot] Cubing rates v170+" (2016), as brendonmay's and mapledoro's calculators use them. **They're estimates**: Nexon publishes no GMS rates for these cubes. Double Miracle Time doubles them. Double rank-ups have no known rate and are left out.

## How it was checked

- **brendonmay's cubing engine**, run side by side on 152 cases (both cubes, Lv. 150 and 200, hats, tops, gloves, accessories, weapons, emblems, cooldown): the same chances to the millionth of a percent. Its own red and black tables match ours on every damage line's chance (1,014 lines each).
- **The hat minimum** against the same engine: "at least 2–6 s", alone and with 9–24% stat lines, both cubes, Lv. 150 and 200, 100 cases alike.
- **A simulation** cubing one cube at a time agrees with the exact "cubing until better", and the small examples above are hand-worked tests.

---

*Feature → [Potential](../../features/gear/potential.md)*
