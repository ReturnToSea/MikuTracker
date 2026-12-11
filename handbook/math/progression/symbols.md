# Symbols

How the Symbols page works out what each symbol level costs, how long a symbol takes to max, where selector coupons should go, and how Force grows day by day.

## What a level costs

Each level-up costs **symbols** and **meso**, from the game's own formulas. Going from level $L$ to $L + 1$:

| | Symbols | Meso |
|---|---|---|
| Arcane | $L^2 + 11$ | $10{,}000 \times \lfloor (L^2 + 11) \times (k + 0.1L) \rfloor$ |
| Sacred and Grand Sacred | $9L^2 + 20L$ | $100{,}000 \times \lfloor (9L^2 + 20L) \times (k - 0.6L) \rfloor$ |

where $k$ is the area's meso factor: Vanishing Journey 8, then +2 an area up to Esfera 18; Cernium 13.2, then 15, 16.8, 18.6, 20.4 and Carcion 22.2; Tallahart 39.8 and Geardock 48.8.

**Force:** an Arcane symbol gives 30 at level 1 and +10 a level (220 at level 20). A Sacred or Grand Sacred symbol gives 10 at level 1 and +10 a level (110 at level 11). A symbol at level 0 isn't unlocked and gives nothing.

### Why the costs use whole tenths

Computers store decimals like 13.2 in binary, which can't hold most of them exactly. Cernium's factor at level 5, $13.2 - 0.6 \times 5 = 10.2$, is one of them: the nearest the computer can store is a hair under 10.2. Multiplied by the 325 symbols that level costs, that's $3{,}314.9999\ldots$, which rounds **down** a whole step: 331,400,000 meso instead of the game's **331,500,000**. Seven of the 194 rows across all 14 symbols would be off this way.

So the factor is worked out in tenths, using whole numbers only: $k$ becomes $10k$ (132 for Cernium), and the formula divides by 10 at the very end, just before rounding down:

$$
\text{Sacred meso} = 100{,}000 \times \left\lfloor \frac{(9L^2 + 20L) \times (10k - 6L)}{10} \right\rfloor
$$

Whole numbers are exact, so every row matches the game's table.

## Symbols a day

Each symbol's daily quest gives a fixed amount: **40** for the Arcane River areas, **30** for Cernium, **15** for Hotel Arcus to Carcion, Tallahart and Geardock. Arcane symbols also have the **Arcane River weekly quest**: 240 symbols, once a week.

You choose how many days a week you do each daily (0–7). The rate is averaged over the week:

$$
\text{symbols a day} = \frac{\text{daily} \times \text{days a week} + \text{weekly}}{7}
$$

So 5 days of 40 is $200 \div 7 \approx 28.6$ a day, and adding the weekly quest makes it $440 \div 7 \approx 62.9$.

## Time to max and meso

- **Symbols left:** the symbols needed for every level from now to the top, minus the symbols already held.
- **Days to max:** symbols left ÷ symbols a day. A symbol with nothing coming in never gets there.
- **Meso to max:** the meso of every level-up still ahead. It doesn't depend on the symbols held: meso is paid at each level-up.
- **All maxed:** the longest days-to-max of the unlocked symbols, and the sum of their meso.

## Selector coupons

A selector coupon is one symbol of your choice. Arcane selectors go to Arcane symbols; Sacred selectors go to Sacred symbols and Tallahart. Geardock has none. Only unlocked, not-yet-maxed symbols can take them. The page gives two suggestions, because "best" depends on the goal.

**Everything maxed soonest.** The finish date is set by whichever symbol has the longest wait. So coupons go **one at a time** to the symbol whose wait is currently longest:

$$
\text{wait} = \frac{\text{symbols left} - \text{coupons given so far}}{\text{symbols a day}}
$$

A symbol with nothing coming in has an endless wait, so it gets coupons first. This keeps shaving the longest wait until the coupons run out, which leaves the waits as even as possible.

**Most Force soonest.** Force comes in steps of 10 per level, whatever the symbol. So coupons buy **whole level-ups, cheapest first**: each round, the symbol whose next level needs the fewest symbols (minus what it holds) gets enough to level. Ties go to the earlier symbol. Coupons too few for the next cheapest level go toward it anyway. The page shows the Force gained.

## The Force forecast

The chart starts from today's Force. Each day, every unlocked symbol gains its averaged daily rate, and levels up whenever it holds enough for the next level (carrying the rest over). It stops when everything unlocked is maxed, or after two years.

## Worked example

**A cost.** Cernium from level 5 to 6: $9 \times 25 + 20 \times 5 = 325$ symbols, and $100{,}000 \times \lfloor 325 \times (132 - 30) \div 10 \rfloor = 100{,}000 \times 3{,}315 = 331{,}500{,}000$ meso.

**Time to max.** Arcana at level 10, holding 0, daily on 5 days a week plus the weekly quest:

- Symbols left: $\sum_{L=10}^{19} (L^2 + 11) = 2{,}185 + 110 = 2{,}295$.
- Rate: $440 \div 7 \approx 62.86$ a day. Days: $2{,}295 \div 62.86 \approx 36.5$.
- Meso to max: 356,950,000.

**Coupons.** SakuraRin has Cernium at level 9, Hotel Arcus at 5 and Odium at 2, none holding symbols, all dailies every day. On their own, everything is maxed in about 302.4 days (Odium: 4,536 left at 15 a day). With **1,000 Sacred coupons**:

| Strategy | Hotel Arcus | Odium | All maxed in |
|---|---|---|---|
| Everything maxed soonest | 280 | 720 | ≈ 254.4 days |
| Most Force soonest | 325 | 675 | ≈ 257.4 days |

Cernium (about 67 days) never has the longest wait, so it gets none. Everything maxed soonest feeds Odium until its wait drops to Hotel Arcus's, then alternates, ending with both at about 254.4 days. Most Force soonest levels Odium 2 → 3 (76), 3 → 4 (141) and 4 → 5 (224), then Hotel Arcus 5 → 6 (325, tied with Odium's next and earlier in the list), and puts the last 234 toward Odium's next level: 4 levels, +40 Force at once.

## Where the figures come from

- **Costs and Force:** the MapleStory Wiki's symbol pages and their cost tables. The formulas match all 194 rows of all 14 symbols, checked with exact fractions. Grand Sacred's Sacred Force: the v.270 patch notes.
- **Symbols a day:** the v.271 patch notes. Vanishing Journey and Chu Chu Island give 20 until a story quest is done; the page assumes it's done.
- **The weekly quest:** 240 once a week since the v.272 patch notes (up to 3 clears of 80 before).
- **Selectors:** Tallahart joined the Sacred selector in v.271; Geardock has none (v.270).

## How it was checked

- Sample rows of each symbol's cost table from the wiki, including the rows where $k - 0.6L$ isn't exact in binary; totals such as 2,679 Arcane symbols to level 20 and 252,470,000 meso for Vanishing Journey.
- The rates, time to max, both coupon strategies and the forecast are tested by hand on small made-up symbols, including ties and symbols with nothing coming in. The examples above were worked out with the app's own functions.

---

*Feature → [Symbols](../../features/progression/symbols.md)*
