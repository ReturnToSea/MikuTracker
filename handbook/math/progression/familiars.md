# Familiar totals

How the Familiars page adds up what your 3 summoned familiars' potential lines and your equipped badges give.

## How lines and badges add up

Each familiar has two potential lines. Badges (up to 8 equipped) can each give one or two stats. For every damage stat, the page shows what the familiars give, what the badges give, and the total.

- **Most stats simply add:** two 9% Damage lines and a 1% Damage badge are 19% Damage.
- **Familiar Boss DMG is capped at 120%.** Lines past that add nothing; the page shows "140% → 120%". The cap is on familiars only: a badge's Boss DMG would add on top. (None of today's 48 badges gives Boss DMG.)
- **IED combines instead of adding.** Each source ignores its share of the defense that's *left*, so for sources $x_1, x_2, \ldots$:

$$
\text{IED} = 1 - (1 - x_1)(1 - x_2)\cdots
$$

This is how IED works everywhere in the game. It's applied to the familiars' lines, to the badges, and to all of them together for the total.

Lines that aren't damage stats (HP, drops, recovery and so on) are recorded as "other" and add nothing.

## Which lines a familiar can have

The **first line** comes from the familiar's own rank's lines. The **second line** usually comes from the rank below's lines, and rarely from its own (the same line is about 100× rarer there). A Common familiar has no rank below; its second line comes from a hidden, weaker pool no one lists, so its own rank's lines stand in. The page refuses a line the rank can't have.

## Worked example

MikuBeam's three Legendary familiars, with second lines from the Unique pool or their own:

| Familiar | Line 1 | Line 2 |
|---|---|---|
| 1 | Boss DMG 50% | IED 40% |
| 2 | Boss DMG 50% | Boss DMG 40% |
| 3 | IED 50% | IED 35% |

Plus two badges with IED 3% each (Mineral and Time).

- **Boss DMG:** 50 + 50 + 40 = 140%, capped at **120%**.
- **IED from familiars:** $1 - 0.60 \times 0.50 \times 0.65 = 1 - 0.195 = 80.5\%$.
- **IED from badges:** $1 - 0.97^2 = 5.91\%$.
- **IED total:** $1 - 0.195 \times 0.9409 \approx 81.65\%$ (not 80.5 + 5.91 = 86.41).

## Where the figures come from

- **Lines:** the MapleStory Wiki's "Familiars/Stat Tables" (after v.264), the Legendary ones also checked against gms-upgrade-tracker. Unique Boss DMG is 40% only since v.264.
- **The 120% cap:** the wiki and gms-upgrade-tracker.
- **Badges:** the wiki's "Familiars/Badges", 48 badges, rebuilt by a script that reads each damage stat out of the badge's effects.
- **The line 2 rule:** the wiki, with the "about 100× rarer" figure from gms-upgrade-tracker.

## How it was checked

Tests worked out by hand: stats adding, the cap (130% shown as over; exactly 120% not), badges on top of the cap, and IED combining (30% and 40% lines with two 3% badges: 60.4822%). The example above was worked out with the app's own function.

---

*Feature → [Familiars](../../features/progression/familiars.md)*
