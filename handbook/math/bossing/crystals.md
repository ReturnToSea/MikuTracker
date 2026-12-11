# Crystals and meso

How the Bosses page works out what each clear pays, which crystals can actually be sold under the weekly limits, and when a boss week or month starts and ends.

## Meso per person

Every boss difficulty drops a crystal with a fixed base price. MikuTracker's worlds (Kronos, Hyperion and Challenger) are all **Heroic**, and Heroic worlds pay **5×** the base price. A party splits the crystal equally, and the game drops any fraction of a meso:

$$
\text{meso per person} = \left\lfloor \frac{\text{price} \times 5}{\text{party size}} \right\rfloor
$$

Whether the game multiplies by 5 before or after the split isn't documented. MikuTracker multiplies first. Splitting first rounds down before the ×5, so it can lose a little more; the two orders never differ by more than 4 meso a person, so the choice doesn't matter in practice.

## Which crystals count

The game limits how many weekly crystals can be sold:

- **14 per character** each week;
- **180 per world** each week, across all of that world's characters.

Past a limit, a clear still happens but its crystal can't be sold. The rule for picking which ones count is the same at both levels: **keep the most valuable, and of equal values, the earlier one.** A crystal's value is its meso per person, after the party split, not the boss's price: a solo clear can outrank a pricier boss split 6 ways. In symbols, for a list of crystal values $v_1, \dots, v_n$ and a limit $k$, sort them by value from high to low, keeping the original order among equals, and count the first $k$.

It's applied in two steps:

1. **Per character:** each character's planned weekly crystals; anything past their 14 most valuable is marked "not counted" (the character limit).
2. **Per world:** all crystals that survived step 1, from every character on the world, in tab order; anything past the 180 most valuable of those is marked "not counted" (the world limit).

Only counted crystals go into the week's planned and earned meso. The planning menu uses the same rule while you edit a plan, so its warning matches the board.

## The boss week and month

Weekly bosses reset on **Thursday at 00:00 UTC**. A boss week is named by the Thursday it starts on ("2026-10-22"). The next reset is that Thursday plus 7 days.

Black Mage is a **monthly** boss: it resets on the **1st of each month at 00:00 UTC**. A boss month is named "2026-10", and resets on the 1st of the next (December rolls into January).

Black Mage's crystal **doesn't count toward the 14 or the 180**. It's shown separately on the page, with its own monthly total.

## Worked example

**Splitting a crystal.** Normal Damien's base price is 33,800,000.

- Solo: 33,800,000 × 5 = **169,000,000**.
- Party of 3: 169,000,000 ÷ 3 = 56,333,333.3…, rounded down to **56,333,333**. (Splitting first would give ⌊33,800,000 ÷ 3⌋ × 5 = 56,333,330: 3 meso less.)

**The week.** On Wednesday Oct 21, 2026 at 5:00 PM in California it's already 00:00 UTC on Thursday Oct 22. A clear then belongs to the boss week "2026-10-22", which resets on Thursday Oct 29 at 00:00 UTC.

**The character limit.** MikuBeam plans 15 weekly bosses with values (in millions) 40, 10, 150, 20, 60, 130, 70, 5, 80, 90, 100, 110, 120, 140 and 30. The 14 most valuable count; only the **5** is left out.

**Ties.** With values 3, 8, 3, 3 and a limit of 2, the 8 counts and so does the **first** 3; the later two 3s don't.

## Where the figures come from

- **Prices:** the MapleStory Wiki's "Intense Power Crystal" table (base, non-Heroic prices, GMS v.270), checked against masonym.dev's boss data. They agree on every price except **Jupiter's** (Normal 593M vs 591M, Hard 1,190.6M vs 1,205.2M). The wiki's is used, and Jupiter is the one price not yet confirmed. GMS v.271 changed no prices. GMS v.272 made Hard Hilla, Chaos Pink Bean and Normal Cygnus daily bosses and removed Easy Cygnus, so they aren't listed.
- **The 5× on Heroic worlds:** the wiki ("these values are quintupled in GMS Heroic Worlds").
- **Party sizes:** up to 6, except First Adversary, Malefic Star, Limbo, Baldrix and Jupiter (3) and Extreme Lotus (2). Both sources agree.
- **Limits and resets:** 14 a character and the Thursday reset from Nexon's v.255 patch notes, which also say only daily and monthly crystals can still be sold past the weekly limit. 180 a world from the wiki. Black Mage's monthly reset from StrategyWiki.

## How it was checked

- **Meso per person:** hand-worked cases, such as Hard Lucid solo (100,800,000 × 5 = 504,000,000), Extreme Lotus in a party of 2 (698,750,000), and a made-up price of 11 split two ways (55 ÷ 2 = 27.5, rounded down to 27).
- **Counted crystals:** the limit example and tie example above, plus edge cases (a limit of 0, more room than crystals).
- **Weeks and months:** across month and year ends, and in both California time and UTC, so a computer's own time zone can't shift a reset.
- **The boss list:** spot checks against the wiki's table, game order, harder difficulties paying more, and the party limits.

---

*Feature → [Bosses](../../features/bossing/bosses.md)*
