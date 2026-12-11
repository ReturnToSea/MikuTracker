# The 90% and percentiles

How the [Progress](../../features/quanah/progress.md) page gets its two kinds of hours: **the average**, and **the 90%**, the time 9 in 10 players would be done by. It also explains why the Mapae's double prime is shown by percentile.

## The average

Every random step in the plan has a mean:

| Step | Its mean |
|---|---|
| Tries until something with chance $p$ | $1/p$ (a drop, a potential roll, a flame) |
| A Star Force run | its average taps, cost and booms |
| "Not already done" (an earlier roll or flame that met a later goal too) | $1 - p$ |

The average plan puts each mean in place of its step, then works out the sections as on [Time remaining](time-remaining.md). It's exact for each step, and the same on every load. It's the plan with each step at its mean, not the true mean of the whole: where the plan takes the longest of several needs, the average of that longest isn't worked out.

## The 90%: 600 simulated players

A spread can't be added up from means, because the plan takes the longest of several needs and makes choices along the way. So the plan also runs **600 simulated players**. Each one draws every random step:

- **every star**: each Star Force run is drawn from 400 simulated runs of it (each star's success, boom and climb back);
- **every potential roll and flame**: tries until a success with chance $p$, drawn from the geometric spread:

$$
\text{tries} = \left\lceil \frac{\ln(1 - u)}{\ln(1 - p)} \right\rceil, \quad u \text{ uniform in } [0, 1)
$$

- **every drop**: each Pitched box (and which of the 7 it holds), each own-boss drop, Kalos's and the Dawn pieces, each Eternal box.

Each player's hours are worked out section by section, the same way as the average. The 90% is the 541st of the 600, sorted lowest first. The same players give **each section's 90%, each block's 90% and the whole plan's**: a player's whole is its own sections added, so the whole's 90% isn't the sections' 90%s added.

**Seeded:** the "random" numbers come from a fixed seed, so the page shows the same numbers on every load. The players are worked out once a load.

### "—" and "never" in the 90%

- If any player's hours can't be worked out (a Setting not typed), the 90% is **"—"**.
- A player who never gets there (a rate of 0 it needs) sorts last. The 90% is **"never"** only when at least 60 of the 600 players, 1 in 10, never get there.

## The Mapae's double prime

The Mapae's double prime is 1 roll in about 3,193 (a Night Lord's Mapae at Lv. 140), at 2 Mapae Fragments a roll:

$$
\text{average} = \frac{2}{1/3{,}193} \approx 6{,}385 \text{ Fragments}
$$

**Rolling without luck gets no closer.** Each roll has the same chance, so after 6,385 Fragments with no double prime, the average still to go is another 6,385. A countdown would be wrong. So the Mapae's line has **a target**: a total of Fragments used on it, typed on its line, and its hours are from there to the next target.

1. **The average** first: 6,385.
2. Past it, **the Fragments by which a share $p$ of players have it**: 70%, 75%, 80%, 85%, 90%, 91%, 92% … 99%, 99.5%, 99.9%.
3. Past 99.9%, another average on top of what's used.

The rolls are geometric: after $n$ rolls, a share $1 - (1 - q)^n$ of players have it, with $q$ the chance a roll. For a rare $q$ that's very close to the exponential $1 - e^{-nq}$. Setting it to $p$ and turning rolls into Fragments:

$$
\text{target}(p) = -\,\text{average} \times \ln(1 - p)
$$

The 3L rolls of section 3 count toward it: their Legendary rolls are added to the Fragments typed. The targets are for the average only; in the 90%, each simulated player draws the Mapae's rolls like any other item's.

## Worked example

The Night Lord's Mapae, average 6,385 Fragments:

| Share of players with it | Working | Fragments used |
|---|---|---|
| average | $2 \div (1/3{,}193)$ | 6,385 |
| 70% | $-6{,}385 \times \ln 0.30$ | 7,688 |
| 75% | $-6{,}385 \times \ln 0.25$ | 8,852 |
| 80% | $-6{,}385 \times \ln 0.20$ | 10,277 |
| 90% | $-6{,}385 \times \ln 0.10$ | 14,703 |
| 99% | $-6{,}385 \times \ln 0.01$ | 29,405 |

With 7,000 Fragments used and no double prime yet, the average is passed but the 70% mark isn't, so the next target is **7,688, the 70th percentile**: 688 Fragments to go. At 3.4 Fragments a Normal Star run with its Gold farmed (see [Drops and farming](drops.md#mapae-fragments)), that's about 202 runs.

## Where the figures come from

- The chances behind each step are the ones on [Upgrading](upgrading.md) and [Drops and farming](drops.md): the game's Star Force chances, Nexon's potential tables, and Settings' drop rates (guesses; Nexon publishes none).
- The exponential is an approximation of the geometric; for chances as rare as a double prime the two differ by under 0.02%.

## How it was checked

`server/test/quanahPlan.test.ts` draws 200,000 simulated players per kind of step and checks they average the formulas (within 1%); checks the Mapae's targets (the average, then 70%, 75%, 80%…, then another average) and that 70% of 200,000 players rolling at 1 in 50 are done by the 70% mark; checks the 90% is "never" only when enough players never finish (600 Gold on hand, none an hour); and checks that every random step is drawn once a player, for the sections and the whole alike.

---

*Feature → [Progress](../../features/quanah/progress.md)*
