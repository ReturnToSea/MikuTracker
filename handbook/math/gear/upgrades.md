# Upgrades

How the Upgrades page ranks the next step in every system in one list. It has no math of its own: it takes each Gear page's figures and puts them in the same kind of row.

## One row per step

Each item gets up to three rows, one per system, each worked out exactly as its own page does:

| System | The step | Its cost | What it adds |
|---|---|---|---|
| Flames | Black Flames until any better roll | the meso to a better roll: $\text{price} \div p$ | the average final damage of a better roll |
| Star Force | the item's best jump, booms priced as on the Star Force page | the jump's average cost, climbs back included | the jump's final damage |
| Potential | the cheaper cube, until any better roll | the meso to a better roll: $E \times \text{price}$ | the average final damage of a better roll |

Each row's cost is the **whole step**, not one flame or one cube. Its figure is the yardstick from the [Math overview](../index.md):

$$
\text{meso per 1\% FD} = \frac{\text{the step's average cost}}{\text{the step's average final damage}}
$$

For flames this is the same number the Flames page shows per flame: $(\text{price} \div p) \div (E[\text{gain}] \div p \times \text{FD per 100} \div 100)$, and the $p$ cancels. The list is sorted by it, cheapest first. A step that adds nothing (the best flames, the last star) isn't listed. The one exception is a cube a hat needs just to reach its minimum cooldown: it's listed last as "needed", with no meso per 1%.

## Why averages

Every cost on the page is an **average**, not a median. Averages add up: the average cost of two stars is the sum of their averages, and the same holds across flames, stars and cubes. So a plan built from these rows costs, on average, what the rows add up to. Medians don't add up that way.

## The chart

The chart puts every step at its average cost (across) and the final damage it adds (up), both on scales of tens. On those scales, every step with the same meso per 1% lies on one straight line, so the dashed lines mark 100m, 1B, 10B and 100B per 1%. Up and to the left is better.

## Worked example

The small item from the [Flames](flames.md#worked-example) page, at a score of 30: a better roll comes 0.1196 of the time, so its row costs $3\text{m} \div 0.1196 = 25.08\text{m}$. A better roll adds 10.38 points on average, $10.38 \times 0.785 \div 100 = 0.0815\%$ final damage. The row's figure is $25.08\text{m} \div 0.0815 \approx 307.7\text{m}$ per 1%, the same as one flame's on the Flames page.

## Where the figures come from

From the [Flames](flames.md), [Star Force](star-force.md) and [Potential](potential.md) calculations, with the same events, Black Flame price, MVP tier, boom costs and stat values.

## How it was checked

The rows are each page's own figures, so they're checked where those are. The page's tests check that each row matches its page and that the order is cheapest first.

---

*Feature → [Upgrades](../../features/gear/upgrades.md)*
