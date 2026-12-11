# Flames

How the Flames page scores an item's flames, works out every score one Black Flame can give, and turns that into meso per 1% final damage, flames for a chance, and a score to stop at.

## The flame score

Every flame line is turned into **main stat** with your character's stat values (see [Stat efficiency](../stats/efficiency.md)), then the lines are added up. Weapons use the same scale; their flames are just bigger.

| Flame line | Worth in main stat, per point |
|---|---|
| Main stat | 1 |
| Secondary stat | the secondary ratio (0.125 to start) |
| Two-stat line | both halves added: a Warrior's STR+DEX is $1 + 0.125 = 1.125$ |
| ATT (Magic ATT for mages) | the "1 ATT" value (4 to start) |
| All Stats % | the "1% All Stat" value (14.65 to start) |
| Boss damage %, Damage % | the "1% Boss / Damage" value (12 to start) |
| HP, MP, DEF, speed, jump, level reduction | 0 |

A few jobs work differently, as they do in game:

- **Xenon**: STR, DEX and LUK are all main stats, so a pair of them counts 2 per point.
- **Demon Avenger**: HP is the main stat (1 per HP), and All Stats % counts nothing, since it doesn't raise HP.
- **Zero**: boss and damage % count twice on its weapon, because its flames are copied to its secondary.
- The DEX pirates use DEX as main stat, and Shadower, Dual Blade and Cadena have two secondary stats.

Each line is rounded to the hundredth on its own, so a saved score and the rolls it's compared with add up the same way:

$$
\text{score} = \sum_{\text{lines}} \frac{\operatorname{round}(100 \times \text{worth} \times \text{value})}{100}
$$

The **best** an item could have is its 4 best lines at its top tier.

## Every roll of one Black Flame

A Black Flame rerolls all the flames. Nexon Korea publishes its odds:

| Lines | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| Chance | 40% | 40% | 16% | 4% |

| Tier | 2 | 3 | 4 | 5 |
|---|---|---|---|---|
| Chance | 29% | 45% | 25% | 1% |

**Boss items always get 4 lines, and every tier is two higher** (4 to 7). Each line is a different stat, and every stat the item can roll is equally likely (19 stats on weapons and on other items). So every set of $k$ stats is equally likely, and each line's tier is rolled on its own.

The app works out the chance of every score exactly. With $n$ stats in the item's pool:

$$
P(\text{score} = s) = \sum_{k=1}^{4} \frac{P(k \text{ lines})}{\binom{n}{k}} \sum_{\text{sets of } k \text{ stats}} P(\text{their tiers add up to } s)
$$

Listing every set would be slow, so it goes stat by stat instead. For each number of lines picked so far, it keeps the chance of each total. A stat is either skipped, or added as one more line at each tier. At the end, each count of lines is divided by the number of ways to pick it.

A reroll that comes out exactly like the old flames is rerolled in game. That case is too small to matter and is left out.

## What a flame does from your score

A Black Flame keeps the better of the old and new flames, so a worse roll only costs the flame. From a current score $c$, with $P(s)$ the chance of each score:

$$
p = \sum_{s > c} P(s) \qquad E[\text{gain}] = \sum_{s > c} P(s)\,(s - c)
$$

- **Chance of better** is $p$, and **average gain if better** is $E[\text{gain}] \div p$.
- **Flames to any better roll** average $1 \div p$, so **meso to any better roll** is $\text{price} \div p$.
- **Meso per 1% final damage** (the yardstick from the [Math overview](../index.md)):

$$
\text{meso per 1\% FD} = \frac{\text{price}}{E[\text{gain}] \times \text{FD per 100} \div 100}
$$

- **Flames for an $x$ chance** of a better roll: the fewest $n$ with $1 - (1 - p)^n \ge x$, which is

$$
n = \left\lceil \frac{\ln(1 - x)}{\ln(1 - p)} \right\rceil
$$

## The stop score

With a budget in meso per 1% final damage, the stop score is where one more flame starts costing more than the budget. That happens when the average gain falls to

$$
g^{*} = \frac{\text{price} \times 100}{\text{FD per 100} \times \text{budget}}
$$

The average gain from a score $t$, $g(t) = \sum_{s > t} P(s)(s - t)$, falls as $t$ rises. Between two possible scores, the same scores are above $t$, so $g(t) = W - t\,Q$ is a straight line, with $W = \sum_{s>t} P(s)\,s$ and $Q = \sum_{s>t} P(s)$. The app walks up the pieces and solves $t = (W - g^{*}) \div Q$ on the right one. The answer is exact, not searched for.

The graph's curves run from 0 to the score that 99.9% of rolls stay at or below.

## Worked example

**A small item, by hand.** Four stats, only STR counts, 10 points a tier, not a boss item. STR is among the lines $0.4 \times \tfrac14 + 0.4 \times \tfrac24 + 0.16 \times \tfrac34 + 0.04 \times 1 = 0.46$ of the time, so one flame gives:

| Score | 0 | 20 | 30 | 40 | 50 |
|---|---|---|---|---|---|
| Chance | 54% | 13.34% | 20.7% | 11.5% | 0.46% |

From a score of 30, at 3m a flame and 0.785% final damage per 100:

- $p = 0.115 + 0.0046 = 0.1196$, about 1 flame in 8.4;
- $E[\text{gain}] = 0.115 \times 10 + 0.0046 \times 20 = 1.242$, so 10.38 if better;
- meso per 1% FD $= 3{,}000{,}000 \div (1.242 \times 0.00785) \approx 307.7\text{m}$;
- flames for 25 / 50 / 70 / 99%: 3, 6, 10, 37.

**A real item.** A Lv. 200 boss hat on a Ren with the starting stat values, flamed STR tier 5 (55), STR+DEX tier 5 ($30 \times 1.125 = 33.75$), ATT tier 4 ($4 \times 4 = 16$) and All Stats tier 3 ($3 \times 14.65 = 43.95$): a score of **148.70**. Its best is 268.80 (All Stats 7%, STR 77, STR+DEX 42, STR+INT 42). The app's own functions give 3,701 possible scores, and:

- chance of better 1.573% (about 1 in 64), $E[\text{gain}] = 0.2501$, 15.90 if better;
- meso to any better roll 190.7m; meso per 1% FD $3\text{m} \div (0.2501 \times 0.00785) \approx 1.53\text{B}$;
- flames for 25 / 50 / 70 / 99%: 19, 44, 76, 291;
- with a 10B budget the stop score is 173.60, so this hat is still worth flaming.

## Where the figures come from

- **The odds**: Nexon Korea's official probability page for flames (Black and Eternal Flames: lines, tiers, boss items, equal stats). GMS is assumed to use the same odds; mafhcow's and Whackybeanz's calculators assume it too.
- **The values**: the MapleStory Wiki's Bonus Stats tables. Single stats step every 20 levels, two-stat lines every 40, HP and MP every 10. Boss damage is 2% a tier; damage %, All Stats % and armor ATT are 1 a tier.
- **Which stats each item rolls**, and which items roll boss flames: see [Gear figures](figures.md).

**Weapon attack** is a share of the weapon's own attack, rounded up (as mafhcow's calculator does). Boss weapons use the first formula, other weapons the second:

$$
\left(\left\lfloor \frac{\text{level}}{40} \right\rfloor + 1\right) \times \text{tier} \times 1.1^{\,\text{tier} - 3}\,\% \qquad\qquad \left(\left\lfloor \frac{\text{level}}{40} \right\rfloor + 1\right) \times \text{tier} \times 1.1^{\,\text{tier} - 1}\,\%
$$

A 340-ATT Lv. 200 boss weapon at tier 7: $6 \times 7 \times 1.1^{4} = 61.49\%$, and $340 \times 61.49\% = 209.07$, so +210 ATT.

## How it was checked

- **mafhcow's flame engine**, run side by side on four items (Lv. 200 and Lv. 250 boss armor, a Lv. 150 belt that isn't a boss item, and a 340-ATT Genesis weapon): the same chances and average gains to 3–4 decimals, and the same number of possible scores. mafhcow rounds scores to 0.1; MikuTracker keeps them exact.
- **A million simulated flames** agree with the exact distribution.
- **Hand-worked tests** like the small item above, which don't reuse the code under test.

---

*Feature → [Flames](../../features/gear/flames.md)*
