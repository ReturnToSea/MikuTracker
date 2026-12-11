# The score

How the Stats page turns a typed Stats window into MapleScouter's score, and how it works out the game's own Final Damage and General Range.

## The damage formula

The score starts from a damage figure. It's **MapleScouter's formula as chablades/mapledoro rebuilt it** from MapleScouter's answers, written as MikuTracker's own code (see [How the figures were measured](measured.md)).

Damage is a **product of groups**. Inside a group things add up; between groups they multiply. Every group starts from the **class's hidden amount** (its passives, as measured) and adds what's typed:

$$
\text{damage} = \text{scale} \times S \times A \times P \times D \times C \times \text{Def} \times H \times O
$$

| Group | What goes in |
|---|---|
| $S$, stat term | the stats, weighted by job (below) |
| $A$, flat ATT | the class's + base ATT + event ATT + buffs + flat ATT from a HEXA node |
| $P$, ATT % | the class's + (ATT % + buffs + Continuous Ring) / 100 + Ring of Restraint |
| $D$, damage | the class's + (Damage % + Boss % + Additional Status Damage + event Damage % and Boss % + buffs, links, ring) / 100 + Artifact Final Attack (for jobs with final attacks) |
| $C$, crit damage | the class's + (Crit DMG % + buffs + the archer jobs' crit rate term) / 100 |
| $\text{Def}$, defense | the share of the boss's defense that gets through (below) |
| $H$, HEXA cores | the cores' share of the damage with every core at 30 (see [The HEXA order](../progression/hexa.md)) |
| $O$, the rest | multipliers: Heroic world, Special Inner Ability's passive levels, one-handed (each by class), Liberation 1.1, Ruin Force Shield 1.1, elemental resistance, cooldown %, Cooldown Not Applied, summon duration (Lara), under level 260 × 0.97 |

The **scale** is the class's own size factor. The formula assumes every hit crits. For the seven archer-type jobs whose crit rate turns into crit damage, crit rate counts as at least 100.

**ATT's "% Not Applied" isn't in the score.** MapleScouter's formula takes only base ATT. It still counts toward the Attack total and General Range.

### The stat term

Each stat counts as base × (1 + %) plus what % doesn't multiply. The class's hidden base stat and the All Stats buffs are added to the base, and the familiars' stat % to the %. The class's own flat stat, and its stat per level (times main stat's %), are added on top:

$$
S = \sum_{k} w_k \Bigl[ (\text{base}_k + \text{hidden}_k)(1 + \text{\%}_k) + \text{not applied}_k \Bigr] + \text{flat} + \text{per level} \times \text{level} \times (1 + \text{\%}_{\text{main}})
$$

| Job | Weights $w$ |
|---|---|
| Most jobs | main 4, secondary 1 |
| Shadower, Dual Blade, Cadena | main 4, both secondaries 1 |
| Xenon | STR, DEX and LUK 1 each |
| Demon Avenger | HP $0.8 / 3.5$, STR 1 |

### Defense

A boss's defense keeps a share of your damage away. The class has a defense figure $k$; IED and the buffs that ignore defense shrink it:

$$
\text{kept} = k \times \prod_{\text{buffs}} (1 - \text{buff IED}) \times (1 - \text{IED}), \qquad \text{Def}_{380} = 1 - \text{kept}
$$

Against **300%** bosses the same IED faces a weaker guard: $\text{Def}_{300} = 1 - \text{kept} \times 3 / 3.8$. The 300% damage also leaves out the Sacred symbol buff's damage, which counts at 380% only. When the defense leaves nothing, there's no score: no 380% score once $\text{kept} \ge 1$ (too little IED for the class), and no 300% score once $\text{kept} \ge 3.8 / 3 \approx 1.27$.

## From damage to the score

The **score** (MapleScouter's "HEXA value") is where that damage lands on the **class's score curve**. The curve gives the damage a score stands for. MikuTracker reads it backwards, by halving, to find the score for a damage.

$$
\text{score} = \text{curve}^{-1}\Bigl(\text{damage} \times \text{curve scale} \times \bigl(1 + \text{cooldown bonus}\bigr)\Bigr)
$$

**Cooldown seconds** raise the damage before it meets the curve. The bonus comes from the class's own table if it has one, otherwise the measured classes' tables averaged and scaled to the class. It's read at the score before cooldown, so it's worth less on a stronger character. Seconds are whole; past 6 s, 6 s's bonus grows in proportion.

### The score curves

Each curve is a smooth curve through points (score, damage), straight on past its ends, the way MapleScouter's are:

- **Measured classes** (Ren and Lethe): the whole curve measured from MapleScouter's own answers, from under 5,000 to over 170,000.
- **Every other class:** **mapledoro's curve from 33,228 up**. Below that, a **shared shape** measured from MapleScouter's answers. Damage per score point dips to about 77% of its average around 15,000 and is back to about 90% at 30,000, the same for every class. Where a class has enough answers of its own below 33,228 (18 classes), the shape is scaled to fit them.

For the measured classes, the 300% curve is the 380% one times the ratio measured between them.

## Final Damage and General Range

These two are the game's own numbers, shown on the sheet, and not part of the score.

**Final Damage** multiplies its sources:

$$
\text{FD} = (1 + \text{class's}) \times 1.1_{\text{Liberated}} \times 1.1_{\text{Ruin Force Shield}} \times (1 + \text{Heroic bonus}) - 1
$$

The class's always-on Final Damage depends on Combat Orders (none, Decent or a Paladin's). The Heroic bonus is 15% below level 100, 20% below 150, 25% below 200, 35% below 250, and 45% from 250.

**General Range** is the top of the damage range:

$$
\text{range} = \Bigl\lfloor \operatorname{round}\Bigl(\frac{\text{weapon multiplier} \times \text{stat value} \times \text{ATT total}}{100}\Bigr) \times (1 + \text{Damage \%}) \times (1 + \text{FD \%}) \Bigr\rfloor
$$

The stat value is 4 × main + secondary (both secondaries for the LUK thieves), 4 × (STR + DEX + LUK) for Xenon, and for Demon Avenger its pure HP / 3.5 + 0.8 × the rest of its HP / 3.5 + STR. Each stat total is base × (1 + %), rounded down, plus what % doesn't multiply.

## Worked example

**A Mercedes from a MapleScouter screenshot** (level 286, Heroic, Liberated, Decent Combat Orders, Damage 120%):

- Final Damage: $1.500642 \times 1.1 \times 1.45 - 1 = 1.3935$, so **139.35%**.
- DEX $\lfloor 7{,}812 \times 8.84 \rfloor + 28{,}770 = 97{,}828$; STR $\lfloor 4{,}388 \times 3.05 \rfloor + 710 = 14{,}093$; ATT $\lfloor 4{,}293 \times 2.29 \rfloor = 9{,}830$.
- $1.3 \times (4 \times 97{,}828 + 14{,}093) \times 9{,}830 / 100 = 51{,}806{,}704.95$, rounded to 51,806,705.
- $51{,}806{,}705 \times 2.2 \times 2.393524 = 272{,}801{,}300.8$, so General Range is **272,801,300**.

Both match MapleScouter's screenshot exactly.

**A made-up Ren** (level 285, Heroic, Liberated, every core at 30, IED 95%). Its groups:

| $S$ | $A$ | $P$ | $D$ | $C$ | Def | $H$ | $O$ |
|---|---|---|---|---|---|---|---|
| 257,250 | 3,520.6 | 2.000 | 5.004 | 2.450 | 0.8714 | 1 | 1.595 |

With Ren's scale of 0.019744, the product is about **609.4 million**, which lands at **52,370** on Ren's 380% curve. Against 300%, the defense factor is $1 - 0.1286 \times 3/3.8 = 0.8985$, which gives 52,841. Adding 4 s of cooldown raises the 380% score to 53,250.

## Where the figures come from

- **The formula and the class figures:** chablades/mapledoro's rebuild of MapleScouter (`stats-jobs.json`), with the parts re-measured from MapleScouter's own answers on top (see [How the figures were measured](measured.md)).
- **The buffs' values:** MapleScouter's, through mapledoro. GMS-only buffs are valued by their in-game ATT.
- **The score curves:** measured from MapleScouter's answers, or mapledoro's with the shared low end (`score-curves.json`).
- **Always-on Final Damage:** the game's v.271 skill data, through mapledoro. **Weapon multipliers:** the MapleStory Wiki's damage formula. **The Heroic bonus:** StrategyWiki.

## How it was checked

- **Against mapledoro's engine:** 324 random sheets across all 54 jobs give its damage to 12 decimals and its scores exactly, on mapledoro's own curves.
- **Against MapleScouter's answers:** see [How the figures were measured](measured.md). Every saved answer is within 0.1%, with three stated exceptions within 0.2%.
- **Final Damage and General Range:** exactly MapleScouter's screenshot above.

---

*Feature → [Stats](../../features/stats/index.md)*
