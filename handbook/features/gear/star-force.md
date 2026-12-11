# Star Force

What the next stars cost and what they add, for every equipped item that can still take stars.

## Settings on the page

- **Events** as checkboxes, any combination: 30% off, 30% fewer booms, 5/10/15, +1 star up to 10★ (Shining Star Force is the first two together). Not saved.
- **The MVP tier:** None, Silver (3%), Gold (5%) or Diamond+ (10%), a setting for the whole site.

## Upgrade

- **The item row**, cheapest first by each item's **best jump** (below): its meso per 1% final damage and the star it reaches.
- **The picked item:**
    - **Its boom cost:** what restoring it after a boom costs. **A boom doesn't lose the item**: it's restored with its flames and potential kept, at the star it drops to, so only the stars and the restore price are lost. 0 means booms are counted but not priced.
    - **"Too rare to risk"** boxes: **Modes 1 1 4 4** or **Modes 4 4 4 4**, to force the safest ways to tap on an item you can't afford to boom.
    - **Its stars**, with Save / Cancel.
    - **The summary for the target:** the median cost, the **average cost**, the unlucky costs (75 / 90 / 99%), the final damage and meso per 1%; the median and average booms, and the chance of at least one boom.
    - **The stars table:** a row per tap along the way, with the pick (mode or Safeguard), success and boom rates (unrounded), the cost per tap, average cost, final damage, this star's meso per 1%, and the running totals. Click a row to plan up to that star.

## The best jump

Stars don't get evenly more expensive. 20→21★ can be cheaper per 1% final damage than 19→20★, and booms add a climb back. So for each item, the page finds **the target star with the cheapest meso per 1% final damage for that jump alone**, then again from there.

## The graph

For the target: **the cost to reach it** (every simulated run, with the median and 75 / 90 / 99% marks), **booms on the way**, and **the cost per star**.

## Targets

With a budget, each item's **star to stop at**: the best jump is taken while it costs at most the budget per 1% final damage, then again from there. Each item's own boom cost and "too rare to risk" boxes count. **Targets use the average cost, not the median**, because over many upgrades the average is what you actually spend.

---

*Math → [Star Force](../../math/gear/star-force.md)*
