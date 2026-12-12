# Time remaining

How the [Progress](../../features/quanah/progress.md) page turns your Quanah character, its gear, its HEXA and the [Settings](../../features/quanah/settings.md) into hours: a section at a time, a block at a time, counting only what's on hand. It also covers % complete, the days left and the "—" and "never" marks.

## Sections, blocks and needs

The plan has four sections, done one after another. Each section has up to four **blocks**, one per activity (Farming, Bossing, Battlesim, Upgrading). Each block has **needs**: a level to reach, Crystals to farm, fragments to collect.

- **Needs farmed at the same time overlap.** An hour of 3-3 gives Crystals, tickets, Grindstones, EXP and fragments all at once. So a Farming block's hours are its **longest** need, not the sum. The same goes for section 2's leveling Battlesim.
- **Boss runs and upgrading add up.** Each run and each tap takes its own time, so the Bossing and Upgrading blocks are sums.
- **A section's hours are its blocks added.** You farm, then run bosses, then upgrade.
- **The whole plan's hours are the sections added.**

For a Farming block with needs $n_i$ and rates $r_i$ (per hour, from Settings), where "on hand" is what the sections before leave of it and the boss drops are this section's planned runs' Crystals and Mapae Fragments (0 for the rest):

$$
\text{farming hours} = \max_i \frac{n_i - \text{on hand}_i - \text{boss drops}_i}{r_i}
$$

## Section by section

| Section | Where | Its hours |
|---|---|---|
| 1. 18/18 | Proving Fields | Your typed hours (about 14), in full until it's 18 / 18. There's no working out part of it. |
| 2. Lv. 281 | Leveling Battlesim | The longest of: the levels to 281, the Crystals its upgrading costs, Sol Janus to 20. Then its upgrading, added. |
| 3. 3-2 / 3-3 farming | The field you pick, and bosses | The longest farming need (Crystals, Gold, Silver, Grindstones, EXP to 285, Sol Hecate to 20, Mapae Fragments), plus the boss runs, plus the upgrading. |
| 4. Post-endgame | The same field, bosses, fragment-focused Battlesim | The longest farming need (Crystals, Gold, Mapae Fragments), plus the boss runs, plus the rest of the HEXA, plus the upgrading. |

Which bosses section 3 and 4 run, and how many times, is on [Drops and farming](drops.md). What the upgrading takes is on [Upgrading](upgrading.md).

### Leveling

Leveling Battlesim takes **the same hours for every level** from 260 to 281 (Settings: 2 to start), whatever EXP the level needs. The % into your current level comes off:

$$
\text{level hours} = (281 - \text{level} - \tfrac{\%}{100}) \times \text{hours a level}
$$

From 281 to 285 the plan uses the **EXP table** instead: the EXP still needed (less the % into the level), divided by the field's EXP an hour. Battlesim gives next to no EXP after 281, so this is a farming need in section 3.

### Sol Janus, Sol Hecate and the rest of the HEXA

- **Sol Janus** (section 2) and **Sol Hecate** (section 3) are goals **by level**: the fragments of the levels left to 20. People level them early, to farm.
- **The rest of the HEXA** (section 4) is everything the HEXA tab counts, less those two's levels up to the level wanted on the HEXA tab (at most 20). Sol Janus's levels past 20 count only when Count Sol Janus is ticked there.
- **The fragments you own** go to Sol Janus first, then Sol Hecate, then the rest, like anything else on hand (below).
- **An Erel Light** has Erda Link instead: the same Janus and Hecate goals (both wanted at 30 in the end), and the rest of the stones wanted on its tab. A SHINE Stone can fail, and from level 11 it can drop a level, so it counts at its **average**: to reach level $L$, with an attempt's cost $c$, success $p$ and drop chance $d$,

$$
E(L) = \frac{c + d \times E(L-1)}{p}
$$

(the same for its meso). That gives the public Discord sheet's own figures: about 90 fragments to 10, 1,798 to 16 and 581,576 to 20. Each simulated player draws its tries instead, for the 90%.

## Only what's on hand

Each resource (Crystals, Gold and Silver tickets, Grindstones, Mapae and HEXA fragments) counts **only what's on hand**: what you typed, or the HEXA tab's fragments owned. Each section uses what it needs of it, and **what the sections before don't use goes on to the next**, never below 0:

$$
\text{on hand}_{\text{next}} = \max\big(0,\ \text{on hand} - (\text{need} - \text{boss drops})\big)
$$

**Nothing a section farms is counted ahead.** Section 3's farming for Lv. 285 gives more Crystals than section 3 needs, but section 4 doesn't count them until you type them as on hand. So section 4 and the total read high until you play (on a fresh start, about 23 h of HEXA and 50 h of Crystals), and the plan never promises time you won't spend. Within a section, everything farmed at once still counts (the formula above), and so do its own boss runs' drops.

**A resource's line** on Progress is on hand over **everything needed up to the end of that section** (each section's need added, from your gear as it is now; a section whose goals are reached needs 0):

$$
\text{line} = \text{on hand}\ /\ \sum_{\text{sections so far}} \text{need}
$$

with **"from bosses ~X"** after it (that section's boss drops, which come off its hours, not off the need shown) and **✓** when that sum is 0. For example, 100,000 Crystals on hand, section 2 needing 60,000, section 3 394,245 and section 4 2,369,685: "100,000 / 60,000", "100,000 / 454,245", "100,000 / 2,823,930". Section 3 farms 354,245 (the 40,000 section 2 leaves come off), section 4 all of its 2,369,685.

## % complete, days left and hours a day

The plan is worked out twice: once from where you are, and once **from the start** (Lv. 260, nothing on hand, nothing done). A section's hours from the start are never less than its hours left.

$$
\%\ \text{complete} = 1 - \frac{\text{hours left}}{\text{hours from the start}}
$$

- **Days left** count to March 9, 2027, 23:59 UTC; a part of a day counts as one.
- **Hours a day to finish by the end** = hours left ÷ the time left, in days (the exact fraction, not the rounded-up count).
- **Your finish day** = today + hours left ÷ your typed hours a day. It's marked when that's after the event ends.

## "—" and "never"

Each need's hours are its amount over a rate:

- **"—"** when a rate, cost or run time it uses isn't typed in Settings. The hours can't be worked out.
- **"never"** when the rate is **0**. Dividing by 0 gives endless hours.
- **"never" wins.** When a block, section or the whole has both, it shows "never": one endless need makes the total endless, whatever the unknown ones turn out to be.
- A need of 0 or less is 0 hours, whatever its rate.

## Worked example

Section 2 at the starting Settings (leveling Battlesim: 2 hours a level, 3,500 Crystals and 500 HEXA fragments an hour). A Night Lord at **Lv. 270, 40% into it**, Sol Janus at **Lv. 10**, 10,000 Crystals on hand, its section-2 upgrading costing 80,000 Crystals. It's already **18 / 18**, so section 1 is done and adds nothing to the stock:

| Need | Working | Hours |
|---|---|---|
| Level | $(281 - 270 - 0.4) \times 2$ | **21.2** |
| Crystals | $(80{,}000 - 10{,}000) \div 3{,}500$ | 20.0 |
| Sol Janus | 2,013 fragments (Lv. 10 → 20) $\div 500$ | 4.0 |

The level is the longest, so the Battlesim block is **21.2 h**, and the section is that plus its upgrading. While leveling, those 21.2 h also give $21.2 \times 3{,}500 = 74{,}200$ Crystals. With the 10,000 on hand, less the 80,000 used, **4,200 Crystals** go on to section 3. Likewise $21.2 \times 500 = 10{,}600$ HEXA fragments, less Sol Janus's 2,013: **8,587** go toward Sol Hecate.

Now suppose the whole plan is 600 h from the start and 450 h left, on December 11, 2026 at 00:00 UTC:

- % complete: $1 - 450 \div 600 = 25\%$.
- Time left: 88 days 23 h 59 min, so **89 days left**, and $450 \div 88.999 \approx$ **5.1 h a day** to finish.
- At 4 h a day: $450 \div 4 = 112.5$ days, so **April 2**, after the event ends.

## Where the figures come from

- Every rate, run time and cost is a **Setting**, with starting figures from real play (see [Settings](../../features/quanah/settings.md)). Nexon publishes no rates or costs for Quanah.
- **Hours a level** is a flat guess per level, simpler than an EXP rate for Battlesim.
- The EXP table for 281 → 285 and the HEXA fragment costs are the app's game figures.

## How it was checked

The plan's tests (`server/test/quanahPlan.test.ts`, `server/test/quanahProgress.test.ts`) use figures worked out by hand: the Battlesim block's longest need, 42 h for Lv. 260 → 281, the Crystals and fragments section 2 hands on, endless winning over unknown, and a section's start never less than what's left. The page's own sums (% complete, days left, hours a day, finish day) are tested in the app's tests.

---

*Feature → [Progress](../../features/quanah/progress.md) · [Settings](../../features/quanah/settings.md)*
