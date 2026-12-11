# Stats

A character's **Stats window, typed in**, laid out the way MapleScouter's "Enter Directly" page takes it, and what MikuTracker works out from it: **MapleScouter's score**, the game's **Final Damage** and **General Range**, which bosses you can clear, and what each stat is worth.

The page has three views under the score: **Stats sheet**, **[Boss clear](boss-clears.md)** and **[Efficiency](efficiency.md)**. There's one sheet per character.

## The score

At the top: **MapleScouter's score** (its "HEXA value", the number boss cuts are compared against) at **380% and 300% boss defense**, plus MapleScouter's **"Normal"** score beside it (every HEXA core at 30).

There's no score when your IED is too low for the boss defense to leave any damage, shown as "—".

## What you type

- **Each stat row** (main stat, secondary, and the extra ones some jobs have: the LUK thieves' second secondary, Xenon's three, Demon Avenger's HP and STR; ATT or Magic ATT) as **Base / % / % Not Applied**, as the game's window shows them.
- The **familiars' stat %** (the game's window leaves them out).
- **Damage, Boss Damage, IED, Crit Rate, Crit Damage**, Cooldown Reduction (seconds and %), Buff Duration, **Cooldown Not Applied** (at most 27.5%), Ignore Elemental Resistance, Additional Status Damage, Summon Duration, Arcane and Sacred Force.
- **Liberation**, Combat Orders, the Ruin Force Shield (Demon Slayer and Demon Avenger), and one-handed or two-handed (Hero, Paladin, Dawn Warrior).

A number past a box's limit is kept to the limit, with "At most …" under the box.

**Worked out, not typed:** Level (from Nexon), World, **Final Damage**, **General Range** (the top of your damage range) and your ATT total. Both Final Damage and General Range were checked against a real MapleScouter screenshot and match exactly.

## Buffs, links and the rest

- **Buffs:** GMS's buffs as tick tiles with their pictures, each feeding the MapleScouter box it belongs to. They come in MapleScouter's order, with two "one of these" groups for potions and foods that don't stack. Guild skills and Champion's Renown take a level.
- **The Sacred symbol buff** turns on by itself once every Sacred symbol is maxed on the Symbols page.
- **Event stats**, with their own **On** tick: the daily event buffs, typed ATT, Damage, Boss, IED, Crit DMG and All Stats, and event Arcane and Sacred Power (which only count for boss clears).
- **Links:** MapleScouter's ten links, each to its level, and the Wild Hunter Legion card.
- **HEXA:** your levels from the HEXA page, shown here.
- **Legion Artifact**, **Special Inner Ability** and **Oz rings**.

## What doesn't count, and why

To match MapleScouter, a few things you might expect to count don't:

- **ATT's "% Not Applied"** counts toward the Attack total and General Range, **but not the score**. MapleScouter's formula only takes base ATT.
- **The Artifact's extra target, Inner Ability's +1 Mob Targeted and the Weapon Jump Ring** don't change the score. They're shown to match MapleScouter's page, and hovering says so.
- **What your job can't have doesn't count**, whatever's saved (for example the Ruin Force Shield on a job that isn't a Demon).
- **Normal Enemy Damage** is grayed out: MapleScouter ignores it.

## Where the figures come from

A small block at the very bottom says, for your class, whether its figures and its score curve were **measured against MapleScouter** or are **mapledoro's**, as of which day, and which patch the boss figures are from.

## Saving

Changes save as you go. The sheet updates by itself when your HEXA levels, Sacred symbols or level (from a refresh) change, and saving it updates the stat values on the Gear pages.

---

*Math → [The score](../../math/stats/score.md) · [How the figures were measured](../../math/stats/measured.md)*
