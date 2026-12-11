# The HEXA order

How the HEXA page knows what each core level is worth to your job, how it turns that into an upgrade order, how HEXA Stat nodes fit in, and what everything costs.

## Each job's damage per core level

MapleScouter measured, for every job, how much damage the HEXA cores give at each level. MikuTracker uses those figures through **chablades/mapledoro's copy**, collected before MapleScouter stopped answering scripts, and puts them together with **mapledoro's method, in its own code**.

The figures come in a few kinds, all as a share of the job's damage with **every core at 30**:

- **each core at a level, the rest at 30** (for example "Mastery 1 at 15");
- **every core at 0**, and **each core alone**, the rest at 0;
- **pairs of Mastery cores** at levels 0 and 1, for two cores that boost the same skill.

### Adding up the cores

Most cores just add up. Call $f_c$ the figure with core $c$ at 0 and the rest at 30. The core's whole value is $1 - f_c$, and at level $L$ it keeps a share $\kappa_c(L)$ of it (0 at level 0, 1 at level 30). What it still lacks at level $L$ is

$$
\text{loss}_c(L) = (1 - f_c)\,\bigl(1 - \kappa_c(L)\bigr)
$$

and the job's damage, as a share of every core at 30, starts as

$$
\text{pool} = 1 - \sum_c \text{loss}_c(L_c)
$$

Two refinements follow:

- **Mastery pairs.** Where two Mastery cores interact, the pair's measured grid (each core at 0 and 1) replaces the sum of their two losses. Levels between 1 and 30 are interpolated by each core's share kept.
- **Cores that multiply.** Some cores multiply a share $s$ of the damage instead of adding to it. The method finds them from the "alone" figures: every core that isn't a Mastery core and whose share is more than 0.08 above the job's median counts. That's about 50 cores on 35 jobs, often the 3rd Common node with its flat ATT (and, for example, Thunder Breaker's and Paladin's 1st Boost core). Each such core $j$, with loss $d_j$, scales the pool, and several on one job combine:

$$
\text{pool} \times \prod_j (1 - s_j\,d_j) - \sum_j (1 - s_j)\,d_j
$$

A core the figures put above its level 30 at level 0 (Lynn's and Mo Xuan's 3rd Common node) counts as worth nothing, since a level never lowers damage.

### Filling the levels that weren't measured

Not every level was measured. The gaps are filled from the job's own measured levels:

- **Not even level 1 measured:** the core follows **Ren's curve** for its kind of core. Ren is the most fully measured job.
- **Mastery cores and the 3rd Common node:** a straight line between measured levels, or, where the MapleStory Wiki's skill table shows a stat that steps up every few levels, those steps fitted to the measured levels (given enough measured levels: at least 5, and a fit that can be told apart from a straight line).
- **The other cores:** Ren's curve or a straight line between measured levels, whichever predicts the core's own measured levels better (given enough measured levels: more than 3; otherwise Ren's curve).

## The order

The order is built the same way for every job. It starts with every node at the level the 6th job gives (Origin 1, the rest 0). Each step then takes the **jump** with the most damage per fragment. A jump is one node from its level now to any higher level.

$$
\text{worth of a jump} = \frac{\ln\bigl(\text{damage after} / \text{damage before}\bigr)}{\text{fragments}}
$$

Using the log means two jumps in a row add up, so a jump of several levels compares fairly with a single level. A core whose next level gives little but whose level after that gives a lot can jump straight there. Ties go to the first node, then the shortest jump. The steps repeat until every node is at 30. Sol Janus is never in the order, because it adds no damage.

### Nodes that also give flat ATT

On 18 jobs the 3rd Common node is a buff that also gives **flat ATT** (Kanna's, Adele's, Ark's and others), and so does Zero's 4th Mastery node: 19 jobs in all. MapleScouter measured that ATT apart from the core figures: mapledoro's `CORE_ATT` table gives it at levels 1 and 30, sometimes 15, with straight lines between them and nothing at 0. It multiplies the cores' damage:

$$
\text{damage} = \text{cores' share} \times \Bigl(1 + \frac{\text{ATT}(L) \times v_{\text{ATT}} \times \text{FD per 100 main stat}}{100 \times 100} \Bigr)
$$

Here $v_{\text{ATT}}$ is what 1 ATT is worth in main stat for your character (see [Stat efficiency](../stats/efficiency.md)). So on those jobs the order depends on your character, and that node's rows are marked as estimates (≈).

## HEXA Stat

### What a node is worth

Each line's amount at its level (from the main-line or additional-line table) is turned into final damage with your character's stat values:

$$
\text{FD}_{\text{line}} = \text{amount}(L) \times v_{\text{stat}} \times \frac{\text{FD per 100 main stat}}{100}
$$

Damage % is valued as boss damage. The main-stat line is flat main stat that % doesn't multiply. Xenon's and Demon Avenger's main-stat lines (All Stats, HP) aren't worked out yet. A line with no stat picked gets **the best stat for your character**, the way players pick them: the stat worth most on the main line (if no other node has it there), the next ones on the additional lines. The node then says "best stats assumed".

What a node gives at rank 20 is an **average** over every way its random rank-ups can go.

### What rank-ups cost

Every rank-up costs by the **main line's level at that moment**, and raises the main line with a chance that also depends on its level. Otherwise it raises one of the additional lines.

| Main line level | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
|---|---|---|---|---|---|---|---|---|---|---|
| Fragments | 10 | 10 | 10 | 20 | 20 | 20 | 20 | 30 | 40 | 50 |
| Main line chance | 35% | 35% | 35% | 20% | 20% | 20% | 20% | 15% | 10% | 5% |

**Spent so far.** The main line's own rank-ups cost exactly one of each level below it. The additional lines' rank-ups could have come at any point, and the levels can't tell when. So their cost is the **expected cost over every order they could have come in**, each weighted by how likely the game makes it. An additional rank-up while the main line is at level $k$ has chance $1 - p_k$. This is exact when every order costs the same (main line at 0–2).

**Still to come.** The expected cost to rank 20 from where the node is now, worked out over every outcome.

### Where HEXA Stat goes in the order

Each HEXA Stat node gets the same measure as the other steps: the log of its rank-20 gain (from scratch, on average) over its fragments (unlock plus average rank-ups). It goes before the first step worth less, and never before the HEXA Stat node before it.

## Costs per level

The costs are the MapleStory Wiki's tables. The skill nodes (Origin, Ascent) have their own table. **Mastery costs ×0.5 and Boost (Enhancement, E1–E4) ×0.75** of it, each level rounded up. Sol Janus, Sol Hecate and the 3rd Common node have their own tables.

| Node | Sol Erda to 30 | Fragments to 30 |
|---|---|---|
| Origin, Ascent | 150 | 4,500 |
| Mastery | 83 | 2,252 |
| Boost | 123 | 3,383 |
| Sol Janus, Sol Hecate | 208 | 6,268 |
| 3rd Common node | 137 | 4,035 |

HEXA Stat unlocks cost 5 Sol Erda + 10 fragments (I), 10 + 200 (II) and 15 + 350 (III).

!!! note "Lethe"
    Lethe arrived after MapleScouter stopped answering scripts, so mapledoro has no measured figures for her. Her levels come instead from **MapleScouter's own HEXA order** for her, scaled to match MapleScouter's own calculation with every core at the same level. Her order on the page is MapleScouter's order as given, with each step's gain worked out from those figures.

## Worked example

**Ren's first steps.** With every node at its free level, Ren's damage is 52.68% of what it is with every core at 30. The order's first step is Mastery 3 (Wish Unending) 0 → 1: **+5.33%** for 50 fragments.

$$
\frac{\ln 1.0533}{50} = 0.001038 \text{ a fragment}
$$

The next steps are Mastery 1 0 → 1 (+2.06% for 50 fragments, $\ln 1.0206 / 50 = 0.000408$), Mastery 2 0 → 1 (+1.95% for 50), then Sol Hecate 0 → 1 (+3.76% for 125, $\ln 1.0376 / 125 = 0.000295$: more damage, but less per fragment). These four are exactly MapleScouter's own first four.

**A HEXA Stat node's spend.** Main line at 3, plus one additional rank-up. The main line cost 10 + 10 + 10 = 30. The additional rank-up came while the main line was at 0, 1 or 2 (10 fragments, each with weight 0.65) or at 3 (20 fragments, weight 0.80):

$$
30 + \frac{3 \times 0.65 \times 10 + 0.80 \times 20}{3 \times 0.65 + 0.80} = 30 + \frac{35.5}{2.75} \approx 42.9 \text{ fragments}
$$

From scratch, a node's rank-ups to 20 cost about **323 fragments** on average, plus its unlock.

## Where the figures come from

- **Damage per core level:** MapleScouter, through chablades/mapledoro's copy. Lethe: MapleScouter's own HEXA order and calculation.
- **Flat ATT from a node:** MapleScouter's measurements, through mapledoro's `CORE_ATT`.
- **Costs per level:** the MapleStory Wiki. They match MapleScouter's costs at every level (through hexa-matrix-tracker), and InvenGlobal's total for the 3rd Common node.
- **HEXA Stat:** unlock costs from Nexon and the wiki; rank-up costs and chances from the wiki, with the cost table confirmed in game; line amounts from MapleScouter's page code and the wiki, which agree at every level.
- **Node names:** the MapleStory Wiki's "<job>/Skills" pages.

## How it was checked

- **Against mapledoro's engine:** the same damage share for every job, in 5,406 cases (each core alone at seven levels, and mixes of levels). Lynn's and Mo Xuan's 3rd Common node and Lethe are the exceptions, for the reasons above.
- **Against MapleScouter's own orders** (Ren's and Hoyoung's, captured by hexa-matrix-tracker): within **0.1 of a level a node** on average (0.07 and 0.08). Ren's first four steps are MapleScouter's exactly, with the same gains to 0.01%.
- **HEXA Stat's expected costs** were checked against simulated rank-ups: 200,000 runs for the cost to come, and **300,000 runs** for the cost so far (each end state's average within 0.4%).
- **Lethe:** MapleScouter's share after each of its 186 steps exactly.

---

*Feature → [HEXA](../../features/progression/hexa.md)*
