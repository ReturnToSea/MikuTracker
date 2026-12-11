# How the figures were measured

Where the Stats page's formula and class figures come from, what was re-measured from MapleScouter's own answers, and how close the result is.

## The starting point: mapledoro's rebuild

MapleScouter doesn't publish its formula. **chablades/mapledoro** rebuilt it from MapleScouter's answers: the shape of the formula (the product of groups on [The score](score.md)), each class's hidden figures, the buffs' values and the score curves. mapledoro checked its engine against MapleScouter on 159 real sheets, with a median gap of 0.02%.

MikuTracker's formula is **its own code**, written to give the same results as mapledoro's. mapledoro's figures are used as data.

mapledoro's class figures came from what MapleScouter's answers carried until October 2026. MapleScouter has changed twice since (with GMS v.272, then its figures again soon after), and its answers no longer carry those figures. So the parts that changed were **measured again from MapleScouter's own answers**.

## How a figure is measured

Each measurement is a made-up sheet sent to MapleScouter, **changing one thing at a time**. MapleScouter's answer includes its damage at 380% and 300% and its stat efficiencies. Because damage is a product of groups, the efficiencies give the formula's total for each group: the damage % group, the ATT % group, the stat term. Comparing two answers that differ in one input shows exactly which group that input moved, and by how much.

## What changed, for every class

| What | Now | Before |
|---|---|---|
| Advanced Stat Potion | +30 main and secondary stat (before %), no damage | +3% damage |
| Illium link | the class's own (it stacks as you move); Ren and Lethe 7 / 10 / 13 | 3.5 / 5 / 6.5 for every class |
| Angelic Buster link | the class's own; levels 1 / 2 / 3 as 2 : 3 : 4; the only thing buff duration changes | one figure |
| Artifact Final Attack | damage %, 1.416 per 30, for jobs with final attacks | 0.136% final damage |
| Defense ($k$) | every class keeps about 0.2% more of it (a shared factor; it moves the 300% figure too) | mapledoro's figure |

mapledoro's figures held the stat potion's +30 inside every class's hidden base stat, on or off. MikuTracker takes it back out while the potion is off, for classes whose hidden base holds it (not Demon Avenger or Xenon, whose stat terms work differently).

A class not yet measured uses mapledoro's Illium link, and for Angelic Buster's link, the measured classes' average at buff duration 0 plus its own mapledoro buff-duration figure times the share the measured classes came to (about 0.80).

Everything else probed matched the formula exactly: the guild skills, the main buffs, Champion's Renown, the Ark, Kain, Cadena, Thief and Magician links at every level, HEXA at 0, level, Liberation, elemental resistance, cooldown %, Combat Orders, and the Weapon Jump Ring and extra target (which count nothing).

## The measured classes

Three classes have their own figures fitted to MapleScouter's answers, laid over mapledoro's:

| Class | Answers fitted | Held out to check |
|---|---|---|
| Ren | 66 | 1 |
| Lethe | 17 | 3 |
| Night Walker | 12 | 1 |

For each, the fit finds its **damage %**, **Angelic Buster's link** (at buff duration 0, and per point), **ATT %**, the **Ring of Restraint's level 5** (Ren and Lethe only: Night Walker's answers had no ring, so it keeps mapledoro's 0.30407), its **Illium link** where it differs, and then its **scale**. These moved noticeably. For example, Ren's own damage % came out near 20 points (the wiki's always-on passives), where mapledoro's figure was 3.6. Lethe's Ring of Restraint is her own, where mapledoro had borrowed Ren's.

Ren's and Lethe's **score curves** are also measured in full from MapleScouter's answers. Eighteen other classes, Night Walker among them, have mapledoro's curve with its low end fitted to their own answers (see [The score](score.md)).

## Worked example

**The stat potion's share.** In mapledoro's figures, a class with nothing else hidden has a hidden base of 29.956 main and 29.757 secondary stat: the potion's +30, measured with a little noise. With the potion off, those amounts come back out of the stat term:

$$
S_{\text{off}} = S_{\text{on}} - 4 \times 29.956 \times (1 + \text{main \%}) - 1 \times 29.757 \times (1 + \text{secondary \%})
$$

**Angelic Buster's link for Ren** at level 2 and buff duration 40 comes to **24.44** damage % ($21.1518 + 0.08226 \times 40$). Level 1 is 2/3 of it and level 3 is 4/3.

## Where the figures come from, on the page

A small block at the bottom of the Stats page says, for your class:

- **Class figures:** "measured against MapleScouter" or "mapledoro's", with the day they were fitted or read;
- **Score curve:** measured, mapledoro's with the low end fitted to MapleScouter's answers, or mapledoro's with the shared low end, with the day the curves were rebuilt;
- **Boss figures:** the GMS patch, and the day they were rebuilt.

## How it was checked

- **Every saved answer within 0.1%** of MapleScouter's damage, at 380% and 300%, for all three measured classes, held-out sheets included (101 saved answers, one left out, below).
- **Three exceptions within 0.2%:** Lethe's two check sheets with mixed HEXA levels (each core's own share isn't measured, only every core at one level), and Ren's weakest curve sheet (+0.12%, not explained).
- **One Lethe sheet left out:** Mastery 2 at level 2, which MapleScouter's calculation ignores though its own HEXA order counts it.
- **Group totals:** each answer's damage % within 0.1 points, ATT % within 0.05 points, and stat term within 0.05% of what its efficiencies imply.
- **Score curves:** Ren and Lethe within 0.1% of MapleScouter from about 60,000 to 160,000, and within 0.5% below 25,000. The fitted classes are within about 1% of their own answers.
- **mapledoro's engine still matches** where the rules are still its own (the potion on, the changed links at 0, no Final Attack): 324 random sheets, to 12 decimals.
- **A drift check:** every measuring session starts by re-sending a saved sheet. A different answer means MapleScouter changed, and the measurements stop until it's understood.

## What's still off

- **Classes not yet measured** keep mapledoro's own figures, from before MapleScouter's November change. Their scores can be off by more than the measured classes', until each is measured.
- **Unmeasured classes' Illium link** is mapledoro's 3.5 / 5 / 6.5, which may not be what MapleScouter counts for them.
- **Some curves:** Xenon's and Mechanic's middle curves are about 2% off their answers. Night Walker's 300% curve and Ascent share aren't measured yet.

---

*Feature → [Stats](../../features/stats/index.md) · [Test mode](../../features/stats/test-mode.md)*
