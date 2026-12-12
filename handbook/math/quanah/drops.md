# Drops and farming

How the plan decides which bosses to run, how many times, and what farming that takes: the Pitched items, the Eternals, the Dawn pieces, the Mapae Fragments and the HEXA fragments. Every rate and run time here is a Setting; the numbers below are the starting ones.

## A run's cost in hours

A boss run costs its own time **plus the farming its tickets take**. At the field you farm (3-3 to start: 10 Gold and 20 Silver an hour):

$$
\text{run cost} = \frac{\text{run seconds}}{3600} + \frac{\text{tickets a run}}{\text{tickets an hour}}
$$

A Normal Malefic Star run (3 min, 1 Gold) costs $0.05 + 1/10 = 0.15$ h. A Hard Lotus run (2 min, 2 Silver) costs $0.033 + 2/20 \approx 0.133$ h. A run time or ticket rate not typed counts as nothing here, so the choice still follows what is typed; a ticket that never drops makes that way endless.

The tickets every planned run needs, less those on hand, become Gold and Silver needs in the section's Farming block.

## The Pitched items

Seven Pitched items come two ways:

- **Normal Malefic Star's box** gives one of the 7 at random (about 100 runs a box, 1 Gold a run). A box can repeat an item you already have.
- **Each item's own boss** (Hard Lotus, Hard Damien, Hard Lucid, Hard Will, Chaos Gloom, Hard Verus Hilla, Hard Darknell) drops it in about 200 runs, 2 Silver a run.

**Normal Malefic Star first, while the Mapae's double prime isn't done.** Every Star run also gives Mapae Fragments the double prime needs anyway, so Star runs are never wasted. An own-boss run is only for its item, and a box may give that item anyway (a repeat is only for 23★ after the event, not tracked). So an item goes to its own boss only when **both**:

1. **its boss is faster than Star for that one item**: its runs per drop × its time a run, against about 7 boxes of Star runs (a box gives a particular item 1 time in 7). Run time only; the tickets are the second check. With the starting Settings, Hard Verus Hilla takes about 2.5 h for its item, Hard Will about 22 h, Star about 35 h, so both are faster;
2. **the Silver on hand covers the average runs of every item still missing whose boss passes (1)**: only what's on hand (none the section will farm counts, as everywhere on Progress), less what its other Silver runs take first (Dawn pieces, spares). Silver a set of items $S$ takes:

$$
\text{Silver}(S) = \sum_{i \in S,\ \text{faster}} \text{runs}_i \times \text{tickets}_i
$$

Until then, Star. The plan works this out **exactly** over every set $S$ of items still missing (all $2^7 = 128$ sets): at a set, the own bosses take their items when (1) and (2) hold, the box otherwise, with $7/|S|$ boxes until a new item, any missing one alike. A boss your Silver on hand already covers gets its own line. The ones that take over only once the box has given enough items are on Star's line, "Normal Malefic Star · … · ~350 runs, then own bosses ~200 runs" (which items are left is luck, so they can't be named yet).

**Once the Mapae's double prime is done,** Star runs feed nothing, and each step goes the faster way. Here $c_{\text{star}}$ is the run cost above of a Normal Malefic Star run, and $c_i$ that of item $i$'s own boss. The 100 and 200 runs are starting Settings. The expected hours $E(S)$ to get them all are the cheaper of:

$$
E_{\text{box}}(S) = \frac{7}{|S|} \times 100 \times c_{\text{star}} + \frac{1}{|S|} \sum_{i \in S} E(S \setminus i)
$$

$$
E_{\text{own}}(S) = \min_{i \in S} \Big( 200 \times c_i + E(S \setminus i) \Big)
$$

The first is "boxes until a new one ($7/|S|$ on average), which is any of the missing ones alike". The second is "farm item $i$ from its own boss, then go on".

The other three Pitched items have one boss each, all Gold: **Extreme Lotus** (Total Control, about 100 runs, 1 Gold), **Extreme Black Mage** (the Genesis Badge, about 50 runs, 2 Gold) and **Chosen Seren** (Mitra's Rage, about 100 runs, 1 Gold).

**Copies:** booms use up a copy each (see [Upgrading](upgrading.md)). What booms use, less the copies on hand, is farmed from the item's own boss.

## Eternals

- **The Eternal gloves, cape and shoes** come from **Extreme Kalos**'s box, which lets you pick the piece (about 1 in 15 runs, 1 Gold). In section 3: one box per missing piece, less the boxes on hand. In section 4: one per boom, less the boxes left over.
- **The hat, top, bottom and shoulder** come from **Normal Star**'s Eternal boxes (1 in 15 runs). The Normal Star runs already planned give $\text{runs} \div 15$ boxes; only the shortfall, less the boxes on hand, adds runs. With that box left empty in Settings, the boxes are taken to come along.

## Dawn pieces

When Dawn is turned on, each piece comes first from **the runs there are anyway**: a boss that drops it gives $\text{runs} \div \text{runs per piece}$ of it (about 25 runs a piece). Only the rest takes runs of its own, at the boss that makes **the whole plan fastest**. The plan tries every combination of bosses for the pieces and compares the total hours. A Gold boss can beat a Silver one when Gold is farmed anyway, and the other way round.

| Piece | Bosses |
|---|---|
| Twilight Mark | Hard Lucid, Hard Will |
| Estella Earrings | Chaos Gloom, Hard Darknell |
| Daybreak Pendant | Hard Verus Hilla, Chosen Seren |
| Dawn Guardian Angel Ring | Chaos Guardian Angel Slime (its own drop, about 200 runs) |

## Mapae Fragments

The Mapae's 3L (section 3) and double prime (section 4) cost Mapae Fragments. They come, in this order:

1. **On hand**, and **what the section's planned runs drop** (3 a Normal Star run; 1 a run for Extreme Kalos, Lotus, Black Mage and Chosen Seren to start).
2. **The farming done anyway** for the section's other needs (4 an hour at 3-3).
3. **Extra Normal Star runs on spare Gold**: Gold that farming gives beyond what the planned runs take.
4. **More Normal Star runs**, each one's Gold farmed. A run then gives its own 3 plus the farming its Gold takes:

$$
\text{fragments a run} = 3 + \frac{4 \times 1}{10} = 3.4
$$

If the runs give none, or no Gold ever drops, farming alone makes up the rest, and the Mapae's line has hours of its own. The extra runs also drop Crystals, which shortens the farming; a few rounds of working it out settle it.

## HEXA fragments

- **Sol Janus to 20** (section 2): at leveling Battlesim's rate (500 an hour).
- **Sol Hecate to 20** (section 3): at the field's rate (100 an hour at 3-3).
- **The rest of the HEXA** (section 4): at fragment-focused Battlesim's rate (900 an hour), less what earlier sections left over and what section 4's own farming gives.

## Worked example

**One Pitched item missing** (Berserked), starting Settings, 3-3:

- The box: $7 \times 100 \times 0.15 = 105$ h.
- Hard Lotus: $200 \times 0.133 \approx 26.7$ h. **The own boss wins.**

**All seven missing:** the plan opens with Normal Star, about **457 runs** on average, for the first three or four items. Then each item left comes from its own boss: about 100 runs each on average (half of 200, as each is left about half the time), Hard Will about 86 (its 6.5-minute runs keep the box worth it longer).

**Mapae Fragments:** section 4 needs 3,400, with nothing else to farm and no Gold on hand. Each extra Normal Star run gives 3.4, so it takes $3{,}400 \div 3.4 = 1{,}000$ runs. That's **50 h** of runs (3 min each, in Bossing) and **100 h** farming their 1,000 Gold (in Farming), which also gives the other 400 Fragments.

## Where the figures come from

All of these are **Settings**, with starting figures from real play ([Settings](../../features/quanah/settings.md)). Nexon publishes no drop rates for Quanah.

- **Guesses:** the bosses' Crystals a run (500 Gold, 100 Silver), and Extreme Kalos's, Lotus's and Black Mage's Mapae Fragments (1, as Chosen Seren).
- **Which boss drops what** (the Pitched items, the Dawn pieces, the Eternal boxes) is the app's game figures.
- A Gold boss's Crystals and Normal Star's runs per Eternal box change the total the most. The [Rates](rates.md) page helps correct them from your own logs.

## How it was checked

`server/test/quanahPlan.test.ts` checks the box against the own bosses with hand-worked figures (20.5 h against 81.7 h; 10.5 boxes for two items; 3.5 boxes then half of 200 runs each), the Mapae's Fragments (3 a run and 0.4 from each run's Gold: $100 \div 3.4$ runs; spare Gold first; farming alone at 0 a run), the Dawn pieces from runs there anyway (Mitra's Rage's 100 Chosen Seren runs give 4 of 5 pendants), which Dawn boss follows which tickets are farmed, and the Eternal boxes in sections 3 and 4.

---

*Feature → [Progress](../../features/quanah/progress.md) · [Settings](../../features/quanah/settings.md) · [HEXA](../../features/quanah/hexa.md)*
