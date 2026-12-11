# Star Force

How the Star Force page prices each tap, works out the exact average cost and booms of every star, simulates the spread of costs, and picks the best jump and the star to stop at.

## The rates

These are GMS's rates after star catching was removed (its +5% is folded in). Below 15★ nothing can boom: success falls from 99.75% at 0★ to 31.5% at 14★, and a failed tap keeps the star. From 15★:

| Tap from | Success | Boom (Mode 1) | Tap from | Success | Boom |
|---|---|---|---|---|---|
| 15★, 16★ | 31.5% | 2.055% | 22★ | 15.75% | 16.85% |
| 17★, 18★ | 15.75% | 6.74% | 23–25★ | 10.5% | 17.9% |
| 19★ | 15.75% | 8.425% | 26★ | 7.35% | 18.53% |
| 20★ | 31.5% | 10.275% | 27★ | 5.25% | 18.95% |
| 21★ | 15.75% | 12.6375% | 28★, 29★ | 3.15%, 1.05% | 19.37%, 19.79% |

From 15★ to 21★ each tap offers **Enhancement Modes**, which cost more for fewer booms (Mode 4 never booms), and on 15–17★ **Safeguard** (with Mode 1 only): no booms, +200% of the cost.

| Tap from | Mode 1 | Mode 2 | Mode 3 | Mode 4 |
|---|---|---|---|---|
| 15★, 16★ | ×1 · 31.5% · 2.055% | ×1.5 · 31.5% · 1.37% | ×2.5 · 31.5% · 0.685% | Safeguard instead |
| 17★ | ×1 · 15.75% · 6.74% | ×1.5 · 15.75% · 4.2125% | ×2.5 · 15.75% · 1.685% | Safeguard instead |
| 18★ | ×1 · 15.75% · 6.74% | ×2 · 12.6% · 4.37% | ×3.5 · 10.5% · 1.79% | ×6.5 · 8.4% · 0% |
| 19★ | ×1 · 15.75% · 8.425% | ×2 · 12.6% · 6.118% | ×3.5 · 10.5% · 3.58% | ×6.5 · 8.4% · 0% |
| 20★ | ×1 · 31.5% · 10.275% | ×2 · 26.25% · 7.375% | ×3.5 · 21% · 3.95% | ×6.5 · 15.75% · 0% |
| 21★ | ×1 · 15.75% · 12.6375% | ×2 · 12.6% · 8.74% | ×3.5 · 10.5% · 4.475% | ×6.5 · 8.4% · 0% |

**A boom drops the item** to 12★ (from 15–19★), 15★ (from 20★), 17★ (from 21–22★), 19★ (from 23–25★) or 20★ (from 26★ up). The item isn't lost: it's restored with its flames and potential kept, so only the stars and the restore price (the item's **boom cost**) are lost.

## What a tap costs

The level is rounded down to tens ($L = 10\lfloor \text{level} \div 10 \rfloor$), then, for a tap from star $s$:

$$
\text{base} = 100 \times \operatorname{round}\!\left(\frac{L^3 \,(s + 1)^{2.7}}{D_s} + 10\right) \qquad \text{0–9★: } 100 \times \operatorname{round}\!\left(\frac{L^3\,(s + 1)}{2500} + 10\right)
$$

$D_s$ is 20,000, except 10★ 40,000, 11★ 22,000, 12★ 15,000, 13★ 11,000, 14★ 7,500, 17★ 15,000, 18★ 7,000, 19★ 4,500 and 21★ 12,500.

A mode multiplies the base, and the discounts multiply that: 30% off is ×0.7, and **MVP** takes 3% (Silver), 5% (Gold) or 10% (Diamond+) off taps from 16★ or below. Safeguard's extra 200% is never discounted, so a Safeguarded tap costs $\text{base} \times (\text{discount} + 2)$.

The **events**, in any combination: 30% off; 30% fewer booms (every boom chance ×0.7, on taps from 21★ or below); 5/10/15 (those taps can't fail); +1 star (a success from 10★ or below adds two stars). Shining Star Force is the first two together.

## The exact average per star

Clearing star $s$ once: a tap costs $c$, succeeds with chance $p$ and booms with chance $b$. A boom adds the boom cost $K$ and the climb back from the drop star $d$, whose average is the sum of the lower stars' averages, $R = \sum_{k=d}^{s-1} A_k$. Otherwise the star stays. So the average $A_s$ satisfies

$$
A_s = c + b\,(R + K + A_s) + (1 - p - b)\,A_s
$$

which gives tadeucci's closed form, and the same for booms:

$$
A_s = \frac{c + b\,(R + K)}{p} \qquad B_s = \frac{b\left(1 + \sum_{k=d}^{s-1} B_k\right)}{p}
$$

The app works these out from 0★ up, so every climb back is already known. At each star it tries every choice (each mode, Safeguard) and keeps the **cheapest average**, unless the item's "too rare to risk" box fixes the pick. The average to reach a target is the sum of $A_s$ along the path (which skips stars with the +1 event).

## The spread: median and unlucky costs

An average hides how bad an unlucky run can be, so the median and the 75 / 90 / 99% costs are **simulated**: 20,000 runs, seeded, so the page shows the same numbers every time.

The simulation goes star by star. For each star on the path, and every star from 12★ up, it draws 20,000 samples of what clearing that star costs: taps until one succeeds. On a boom it adds the boom cost and a climb back made of **random samples from the lower stars** (each with its own luck), instead of tapping them again. One run is one sample of each star on the path, added up. The averages shown are still the exact ones.

## Final damage, the best jump and the stop star

The stats a star adds (see [Gear figures](figures.md)) are scored in main stat exactly like flame lines, then turned into final damage with "final damage per 100". A star's meso per 1% final damage is $A_s$ divided by its final damage.

Stars don't get evenly dearer: 20→21★ can be cheaper per 1% than 19→20★, and booms add a climb back. So the **best jump** from star $i$ is the target $j$ with the lowest

$$
\frac{\sum_{s=i}^{j-1} A_s}{\sum_{s=i}^{j-1} \text{FD}_s}
$$

(a tie keeps the nearer star), then again from $j$. The **stop star** for a budget takes best jumps while each costs at most the budget per 1%. It uses averages, not medians: over many upgrades the average is what you spend, and averages add up across stars and systems.

## Worked example

A Lv. 200 hat on a Ren with the starting stat values, no events, no boom cost.

- **The 15★ tap:** $200^3 \times 16^{2.7} \div 20{,}000 + 10 = 713{,}164.8$, rounded to 713,165, so **71,316,500 meso**.
- **The climb back to 15★** (no booms below it): $54{,}281{,}700 \div 0.42 + 90{,}416{,}500 \div 0.3675 + 159{,}763{,}600 \div 0.315 \approx 882.46\text{m}$.
- **Clearing 15★ with Mode 1:** $(71{,}316{,}500 + 0.02055 \times 882.46\text{m}) \div 0.315 \approx 283.97\text{m}$, with $0.02055 \div 0.315 = 0.065$ booms. Mode 2 would average 377.98m and Safeguard 679.2m, so Mode 1 is picked.
- **17→18★:** the climb back from 12★ is 1.509B, so clearing it averages $(130{,}688{,}600 + 0.0674 \times 1.509\text{B}) \div 0.1575 \approx 1.476\text{B}$, with 0.486 booms.
- **What 18★ adds:** +15 STR, +15 DEX, +14 ATT, worth $15 + 15 \times 0.125 + 14 \times 4 = 72.875$ main stat, so $72.875 \times 0.785 \div 100 = 0.572\%$ final damage.
- **That star's meso per 1%:** $1.476\text{B} \div 0.572 \approx 2.58\text{B}$.

## Where the figures come from

The rates (after star catching), the modes, Safeguard, the cost formula, the boom drops, the events and MVP are from **tadeucci's** Star Force calculator, checked against **masonym.dev** (the same rates, modes, costs, drops and events), **MathBro's** calculator (the same costs and drops) and the **MapleStory Wiki**. Nexon's v.269 patch notes confirm the rules: no Mode 4 on 15–17★ (Safeguard is the same), Safeguard's extra not discounted. The rates were also checked in game. The 30% fewer booms event is taken to cover 21→22★ too; Nexon's "below 21 Stars" wording is treated as a mistake.

## How it was checked

- **tadeucci's engine**, run side by side: every tap cost for 8 levels × 30 stars, and the exact average cost and booms of 5 cases (events, MVP tiers, 5/10/15), all to the meso.
- **masonym.dev's exact solver** for the +1 star event, to the meso (for example, a Lv. 160 item from 3★ to 12★: 39,056,790).
- **The simulation** against a plainer one that taps every run out (40,000 runs each): the same medians, 75 / 90 / 99% costs, booms and chance of a boom within the noise, and averages that land on the exact ones.

---

*Feature → [Star Force](../../features/gear/star-force.md)*
