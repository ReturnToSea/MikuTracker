# Stat efficiency

How the Efficiency view works out what one more of each stat is worth in main stat, and how those values become the Gear pages' stat values.

## The method

Efficiency works the way MapleScouter's "Detail Eff." table does, and the way chablades/mapledoro rebuilt it:

1. Add **one more** of a stat to a copy of your sheet (1 ATT, 1% boss damage, 1% crit damage, and so on).
2. Work out how much the **damage** grows (see [The score](score.md)).
3. Divide by how much **one main stat** makes it grow.

$$
\text{value of a stat} = \frac{\text{damage with one more of it} / \text{damage} - 1}{\text{damage with one more main stat} / \text{damage} - 1}
$$

Every value is measured against **380% bosses**, so they all compare on the same footing. 1% IED is also given against **300%** in its own box.

### Why the values come out as they do

Damage is a product of groups, so one more point in a group grows the damage by that point over the group's total. One main stat adds its weight × (1 + main %) to the stat term $S$:

$$
\text{1 main stat} = \frac{w_{\text{main}} (1 + \text{main \%})}{S}, \qquad \text{1 ATT} = \frac{1}{A}, \qquad \text{1\% boss} = \frac{0.01}{D}, \qquad \text{1\% crit damage} = \frac{0.01}{C}
$$

Each stat's value is its own share over the main stat's share. So a stat is worth less the more you already have of its group.

### IED

1% IED means **1% more of the defense still kept is ignored**, the way an item's IED line works. If the class keeps a share $\text{kept}$ of the boss's defense, that defense keeps 99% of $\text{kept}$:

$$
\text{1\% IED} = \frac{0.01 \times \text{kept}}{1 - \text{kept}}
$$

Against 300% bosses, $\text{kept}$ is $3/3.8$ of the 380% figure.

### Final damage per 100 main stat

**% final damage from 100 main stat** is how much 100 more main stat grows the damage, in percent. It's the "per 100 score" figure the Gear pages use to turn main stat into final damage:

$$
\text{FD per 100 main} = \Bigl(\frac{\text{damage with 100 more main stat}}{\text{damage}} - 1\Bigr) \times 100
$$

### Hat cooldown

A hat's 2–6 seconds of skill cooldown are valued in % final damage. MikuTracker starts from the sheet's Cooldown Reduction **without the equipped hat's seconds**, since the sheet already counts the hat. It then asks how much the curve's damage grows with that many seconds more:

$$
\text{FD for } s \text{ seconds} = \Bigl(\frac{\text{curve damage at (sheet} - \text{hat} + s)}{\text{curve damage at (sheet} - \text{hat)}} - 1\Bigr) \times 100
$$

The bonus comes from the class's cooldown table at the score before cooldown, as on [The score](score.md).

## Where it's used

These values are the **stat values on every Gear page**: they score flames and potential lines and turn Star Force stats into final damage (see [Flames](../gear/flames.md)). The HEXA page also uses them to value HEXA Stat lines (see [The HEXA order](../progression/hexa.md)). A value you type on a Gear page overrides the worked-out one.

## Worked example

**A made-up Ren** from [The score](score.md): main stat 6,000 base, 600%, 20,000 not applied; IED 95%. Its groups: $S = 257{,}250$, $A = 3{,}520.6$, $D = 5.004$, $C = 2.450$, defense kept 0.1286.

- One main stat adds $4 \times 7 = 28$ to $S$: a share of $28 / 257{,}250 = 0.0001088$.
- **1 ATT:** $1 / 3{,}520.6 = 0.000284$, over 0.0001088: **2.61** main stat.
- **1% boss:** $0.01 / 5.004 = 0.001998$: **18.36** main stat.
- **1% crit damage:** $0.01 / 2.450 = 0.004082$: **37.50** main stat.
- **1% IED at 380%:** $0.01 \times 0.1286 / 0.8714 = 0.001476$: **13.56** main stat. At 300% (kept 0.1015): **10.38**.
- **FD per 100 main stat:** $2{,}800 / 257{,}250 = $ **1.088%**.
- **1 main stat that % doesn't multiply:** $4 / 28 = $ **0.143** main stat.

The app's own functions give the same values for this sheet. A 4-second hat on the same sheet (with no other cooldown) adds 4.08% final damage.

## Where the figures come from

- **The method:** MapleScouter's "Detail Eff." table, as chablades/mapledoro rebuilt it.
- **The damage behind it:** the Stats page's formula and figures (see [The score](score.md) and [How the figures were measured](measured.md)).
- **Cooldown bonuses:** each class's cooldown table, from mapledoro's figures.

## How it was checked

- **By the formula:** on random sheets of every job, each value is worked out by hand from the formula's groups (the shares above) and matches the app's to about one part in a million.
- **Against MapleScouter's own table** for a real Ren: within 0.1% for every stat. Boss damage is within 0.7%, because MapleScouter measures boss damage at 380% and the rest at 300%.

---

*Feature → [Efficiency](../../features/stats/efficiency.md)*
