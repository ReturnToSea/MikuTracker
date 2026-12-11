# Home

Your characters on each world: their level, EXP day by day, and how long until the next level.

## Characters

- **The world switch** picks Kronos, Hyperion or Challenger. Each world has its own characters and remembers which one is selected.
- **Character tabs** show each character's avatar, name, level and job. Click one to select it. **Drag** a tab left or right to reorder (or press **Alt + ← / →**); the order is used by every other page.
- **Adding a character** (the **+** at the end of the tabs): type a name and search. You get a preview exactly as Home will show it: the avatar, job, world, level, EXP bar, ranks and Legion. Then **Add**. Adding right after a search is instant, because the app reuses its own search result.
    - Names are 1–12 letters and numbers.
    - Nexon's own answer is shown as it is: "SakuraRin is on Hyperion, not Kronos."
    - A character already on the world shows as **Added**.
- **Delete** asks first, because it removes the character's whole history.

## The selected character

- Avatar, name, job, world and level, with the **EXP bar** ("86.92% to level 286 · 86.5T / 99.5T EXP").
- Four tiles: **world rank**, **overall rank** (all NA worlds), and the world's **Legion level** and **raid power**.
- **Legion is shared by a world's characters.** Nexon lists Legion under one character per account per world. Once that character is added, every character on the world shows its Legion, "listed under …". Until then it's N/A, with a hint to add that character.
- A character that drops out of the rankings (renamed, or no longer ranked) keeps its last numbers, with a note saying since when.

## EXP

- **Four ranges: 7, 14, 30 and 90 days** (today included). Each box shows the **daily average**, the **share of a level gained a day** ("+20.5% a day", which works across level-ups) and the **total EXP**. Click a box or the buttons above the chart to pick a range; 14 days to start.
- **EXP per day:** one bar per UTC day, ending with **today, whose bar grows with each check**. Each bar shows its amount, and its exact EXP in a tooltip.
    - A day that wasn't checked (the Mac was off) is a hatched **no data** stub. The next checked day carries that EXP, marked "2 days".
    - The dashed line is the range's average.
    - Below the chart, a countdown to the next UTC day, with its time in your time zone.
- **Level line:** switch the chart to **Level** to see the level on each checked day, including progress through the level (278 at 93% is 278.93), so it climbs smoothly. Dots in the theme's highlight color (gold in Ren) mark level-ups.
- **Time to level:** at the chosen range's average, the time to the **next level** and to the **next multiple of 5** (207 → 210), with the EXP to go and the date it lands on.

## Checking Nexon

The always-on app looks every character up in Nexon's rankings **every 4 hours** while the Mac is on. The top right of Home says when it last checked (or what went wrong). When a check finishes, the page updates by itself, and today's bar grows without a reload. A character's history starts when you add it.

## Challenger characters

Challenger World's characters **aren't in Nexon's rankings**, so they're added and updated by hand and never sent to Nexon.

- **Add** with a name, class (a searchable list of the 54) and level. The class can't be changed later.
- **Rename…** changes the name.
- **Change level** sets today's level. A lower level asks first, in case it's a typo.
- Instead of the EXP section, a **level per day** line shows each level as you typed it.

---

*Math → [EXP per day and time to level](../../math/characters/exp.md)* · *How it's built → [Nexon's rankings data](../../build/nexon.md)*
