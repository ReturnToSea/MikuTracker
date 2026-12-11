# EXP per day and time to level

How Home turns Nexon's rankings into EXP per day, range averages, "levels a day" and the time to the next level. Everything rests on one idea: turn a character's level and EXP into a single **total EXP** number, then subtract.

## Total EXP

Nexon's rankings report a character's progress as two numbers: the **level** and the **EXP into that level**. That pair is awkward to subtract across a level-up, so the app turns it into the EXP earned since level 1 with 0 EXP:

$$
\text{total}(L, e) = \sum_{\ell=1}^{L-1} \text{need}(\ell) + e
$$

where $\text{need}(\ell)$ is the EXP from level $\ell$ to $\ell + 1$ in the [EXP table](#where-the-figures-come-from). EXP gained between two checks is then just the difference of two totals, whether or not a level-up happened in between.

The most a character can ever have (level 300) is 8,509,498,537,428,819 EXP. That is still below $2^{53}$, so JavaScript numbers hold every total exactly.

Progress that can't exist is refused: a level outside 1–300, EXP that isn't a whole number from 0 to one short of the next level, or any EXP at level 300.

## EXP per day

The always-on app checks Nexon every 4 hours. Each character keeps **one snapshot per UTC day**, updated in place by every check that day. A snapshot holds the day's latest total and **gained**, the EXP earned that day:

$$
\text{gained}_{\text{check}} = \text{total}_{\text{now}} - \text{total}_{\text{previous check}}
$$

Each check adds its share to the day's `gained`. A character's very first check has nothing before it, so it starts at 0.

- **The daily bars** are each day's `gained`, oldest first, ending with today. Today's bar grows with each check.
- **Days without a snapshot** (the Mac was off) are "no data". Their EXP isn't lost: the next check measures from the last total it saw, so the next checked day carries it. That bar **covers** the days since the previous snapshot (shown as "2 days", "5 days"). A character's first day covers 1.

Because every gain is a difference of totals, the bars always add up to the real change in total EXP.

## Range totals and the daily average

The four ranges are **7, 14, 30 and 90 days, today included**. For $N$ days ending today:

1. **Start point:** the total at the end of the day before the range, taken from the last snapshot on or before that day (even if a few days just before weren't checked).
2. **End point:** the latest snapshot.
3. **Days:** from the start point's day to today, with today counted as a whole day even though it isn't over.

$$
\text{range total} = \text{total}_{\text{end}} - \text{total}_{\text{start}} \qquad
\text{daily average} = \frac{\text{range total}}{\text{days}}
$$

If the last snapshot before the range is older (say 11 days before today in a 7-day range), the days run from there, so missed days still count as days.

**A character first tracked inside the range** has no snapshot before it. Its start is where its first day began: that day's total minus that day's `gained`. Its days run from that first day to today, both included. So a character tracked for 3 days is averaged over 3 days, not 14.

With no snapshot in the range at all, there's nothing to show ("—").

## Levels a day

The share of a level gained a day uses the level **with progress through it**:

$$
\text{level}^{+} = L + \frac{e}{\text{need}(L)}
$$

So 285 at 86.91% is 285.8691. Level 300 is just 300 (it has no "next level" to be 100% through, and counting it as 301 would credit an extra level). Then:

$$
\text{levels a day} = \frac{\text{level}^{+}_{\text{end}} - \text{level}^{+}_{\text{start}}}{\text{days}}
$$

with the same start, end and days as the range total. Because level⁺ runs smoothly across level-ups, "+20.5% a day" means a fifth of a level a day, wherever in the level it falls.

## Time to the next level

At the chosen range's daily average, Home shows two goals: the **next level**, and the **next multiple of 5** (207 → 210, 285 → 290, never past 300). When they're the same level (209 → 210) there is one goal; at 300 there are none.

$$
\text{EXP to go} = \text{total}(T, 0) - \text{total}(L, e) \qquad
\text{days} = \frac{\text{EXP to go}}{\text{daily average}}
$$

At an average of 0 the days are unknown ("Not at this pace").

## Worked example

**A 7-day range.** Today is Oct 21, so the range is Oct 15–21. Snapshots (total, gained): Oct 14 (500, 0), Oct 15 (600, 100), Oct 20 (1,200, 600), Oct 21 (1,900, 700).

- Bars: Oct 15 shows 100; Oct 16–19 are "no data"; Oct 20 shows 600 and **covers 5 days** (Oct 16–20); Oct 21 shows 700.
- Start: Oct 14's total, 500. End: 1,900. Range total: 1,400.
- Days: Oct 14 to Oct 21 is 7. Daily average: 1,400 ÷ 7 = **200**.

**First tracked inside the range.** LeekSpin is added on Oct 19 and gains 300 that day, ending at 5,300. On Oct 21 it's at 6,000. Start: 5,300 − 300 = 5,000. Days: Oct 19, 20 and 21, so 3. The 30-day average is 1,000 ÷ 3 ≈ **333**, not 1,000 ÷ 30.

**Time to level.** MikuBeam is level 285 at 86.91%: 86,486,032,612,903 of 99,512,176,519,276 EXP, so level⁺ = 285.8691. At 3.00T a day:

| Goal | EXP to go | Days |
|---|---|---|
| 286 | 99,512,176,519,276 − 86,486,032,612,903 = 13,026,143,906,373 | ≈ 4.34 |
| 290 | that, plus need(286) to need(289): 521,045,756,254,961 | ≈ 173.7 |

## Where the figures come from

The EXP table is GMS **as of v.271** (September 2026), which cut the EXP needed for levels 210–259: about 8% for 210–214, rising step by step to 58% for 250–259. These are the same cuts KMS made in March 2026.

- **Source:** whackybeanz.com's "Everything EXP" table, its **MapleSEA / KMS / TMS** option, which already has the cuts. Its separate "GMS" option still shows GMS before v.271.
- Above level 270 the two tables differ by a few hundred EXP out of trillions (rounding); the MapleSEA / KMS one is used.
- The table is re-checked after each GMS patch that changes the EXP needed to level.

## How it was checked

- **The v.271 cut:** a test takes the old GMS table and checks that every level in 210–259 is the old value with that range's announced cut (within one percentage point), and that every other level is unchanged.
- **Published values:** levels 225, 230 and 239 match Namu Wiki's KMS table exactly; the sum from 1 to 300 is 8,509,498,537,428,819.
- **The daily math:** tests worked out by hand (the examples above are two of them), and simulated histories with random missed days, checking that the bars always add up to the real change in total EXP.

---

*Feature → [Home](../../features/characters/home.md)* · *[The EXP table](../../features/characters/exp-table.md)*
