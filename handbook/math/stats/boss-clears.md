# Boss clears

How the Boss clear view turns your score into a clear rate for each boss, picks its tag, and finds the score you'd need. It's MapleScouter's method, as chablades/mapledoro ported it from MapleScouter's page, written as MikuTracker's own code.

## The clear rate

Each boss has a **cut**: MapleScouter's crowdsourced score that clears it solo. A boss with no solo mode has a party cut instead: the score of one member of a full party. Cuts are measured with **every gap at its best**: high enough level, Arcane Force and Sacred Force.

The rate compares the damage you bring, after your gaps, with the damage the cut stands for:

1. Take the **damage your score stands for**: the curve's figure behind the score, unrounded (see [The score](score.md)). A 300% boss uses the 300% figure.
2. Cut it by **three gaps**, each against its best.
3. Divide by the damage the boss's cut stands for on the same curve.
4. Multiply by the boss's **difficulty rate**.
5. Multiply by **Ascent's timer bonus**.

$$
\text{rate} = \frac{\text{your damage} \times \prod_{\text{gaps}} \frac{\text{gap damage}}{\text{its best}}}{\text{curve}(\text{cut})} \times \text{difficulty rate} \times \text{Ascent bonus}
$$

**1 = 100%** is a solo clear right at the cut.

### The three gaps

| Gap | How it's read | Best |
|---|---|---|
| Level | your level minus the boss's: a table from 40 below (0%) to 5 above | +5: 120% |
| Arcane Force | your Arcane Force as a share of the boss's: 10% to 150% | 150% of the boss's (Black Mage: 110%) |
| Sacred Force | your Sacred Force minus the boss's: 5% to 125% | +50: 125% |

Each gap's loss is $1 - \text{damage there} / \text{best}$. They multiply, and the tile's hover shows each one and the total.

### Ascent's timer bonus

The Ascent skill has 3 uses timed for a 20-minute fight, one every 5.667 minutes. A boss that dies sooner gets more of them per HP. With $p$ the rate before the bonus and $a$ the Ascent core's share of your damage:

$$
n = \min\Bigl(3, \Bigl\lceil \frac{20}{p \times 5.667} \Bigr\rceil\Bigr), \qquad \text{bonus} = 1 + \frac{3a}{n} - a
$$

Below about 176% the bonus is 1. From there to about 353% it's $1 + a/2$, and above that $1 + 2a$. Hard Lucid has its own divisor.

## Tags

| Tag | Clear rate |
|---|---|
| **Easy** | 200% and up |
| **Possible** | 110% and up |
| **Solo Min** | 90% and up |
| **Party-able** | 25% (6-member boss), 36% (3-member), 55% (2-member) |
| **Party Min** | 15%, 30%, 45% |
| **Impossible** | below that |
| **Can't Enter** | under the boss's entry level |

A solo-only boss (Champion and Destiny modes, and Mayrin) only has Easy, Possible and Solo Min.

A **party-only boss** rates you as one member of a full party of characters like you. Its tags say how many such characters it takes: **"1p Min Cut"** to **"6p Min Cut"** (for a 6-member boss: 510%, 255%, 170%, 127.5% and 90%). Once you could clear it alone, it shows your solo rate and the solo tags. The solo rate is the party rate divided by 5.1 / 0.9 for a 6-member boss (2.7 / 0.9 for a 3-member one), and "alone" means 90% or more.

## The score needed

The tile's "score needed" is the score that clears the boss at exactly 100%, as this boss sees it (a party-only boss on the solo scale). It's found by **halving**: 60 steps between a million times less and a million times more than the cut's damage, on a log scale. The result is then read off the curve as a score.

## What else counts

- **Each boss's own Sacred symbol**, when it's maxed on the Symbols page: +20 damage % points against that boss (380% bosses).
- **The Genesis Pass's Power of the Adversary**, when its tile is on: ATT +20, All Stats +20 (Demon Avenger: HP +1,000), boss damage +10% and IED 10%, added to the sheet, and Arcane Power +150. It applies against the Arcane River bosses, Lotus and Damien.
- **Kaling** has its own damage figure, which moves with the Ascent core's share (mapledoro's fit).
- **Mayrin** (Challenger only) uses 95% of the 380% figure and 5% of MapleScouter's "Normal" figure (every HEXA core at 30).
- **Champion Black Mage**'s difficulty rate is Hard's × 0.75, as MapleScouter has it since v.272.

## Worked example

**A made-up Ren** from [The score](score.md): level 285, score 52,370, Arcane Force 1,350, Sacred Force 400, Ascent at 30 (2.30% of its damage).

| Boss | Gaps | Rate | Tag |
|---|---|---|---|
| Normal Kalos (level 280, Sacred 300) | none | 119.2% | Possible |
| Hard Seren (level 275, Sacred 200) | none | 205.9% | Easy |
| Extreme Black Mage (level 280, Arcane 1,320) | Arcane −9.1% | 21.1% | Party Min |
| Hard Limbo (level 285, Sacred 500) | level −8.3%, Sacred −96% | 0.4% | Impossible |

- **Normal Kalos:** level +5 and Sacred +100 are both at their best, so there's no gap. The rate is $119.2\%$, so your damage is $1.192 / 1.0592 = 1.125$ times what Kalos's cut of 49,800 stands for. The score needed is 48,599.
- **Hard Seren:** before Ascent the rate is 203.5%. That's above 176%, so $n = 2$ and the bonus is $1 + 0.0230/2 = 1.0115$, which gives 205.9%.
- **Extreme Black Mage:** a 300% boss, so its row uses the 300% score (52,841). 1,350 / 1,320 = 102% of its Arcane Force reads as 100%, against a best of 110%: a loss of $1 - 1.00/1.10 = 9.1\%$.
- **Hard Limbo:** level +0 reads 110% against 120% (8.3% lost). Sacred 400 − 500 = −100 is below the table: 5% against 125% (96% lost).

## Where the figures come from

- **Each boss's level, defense, Force, party size and cut:** mapledoro's boss table (MapleScouter keeps its cuts on its server). 57 difficulties, in MapleScouter's own order, with entry levels from the MapleStory Wiki.
- **Difficulty rates:** mapledoro's, **corrected from MapleScouter's own answers**. For each boss, the factor that makes MikuTracker's rate equal MapleScouter's, given MapleScouter's own damage figures for the same sheet. Across sheets the factors are combined as a **geometric mean**. A boss is corrected only when **at least two classes agree within 3%**. Most current bosses came out 1–12% easier than mapledoro's table, Extreme Seren and Extreme Black Mage 17–20%.
- **The gap tables, tags and Ascent timing:** MapleScouter's page code, through mapledoro. Possible starts at 110% as on MapleScouter (mapledoro uses 130%).
- **Phase HP:** MapleScouter's boss script.

## How it was checked

- **Against mapledoro's code:** 108 random sheets across every job and every boss give the same rate, tag, adjusted score, score needed and gaps, to 0.035% (the rounding of its score).
- **Against MapleScouter's own rates:** given MapleScouter's damage figures for a captured sheet, every boss's rate is MapleScouter's within 1.5%. The rates the app itself gives for that sheet are MapleScouter's within 0.3% on the median.

---

*Feature → [Boss clears](../../features/stats/boss-clears.md)*
