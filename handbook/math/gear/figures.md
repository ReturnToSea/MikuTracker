# Gear figures

Where the item data behind the Gear pages comes from: the gear list, what each star adds, the flame values, the potential tables and the hammers, and which source wins when they disagree.

## The gear list

The list of items (Root Abyss, AbsoLab, Arcane Umbra, Eternal, Genesis and Destiny weapons, the boss accessory sets, Gollux, rings, hearts, medals, totems, secondaries and more) is rebuilt by hand from the **MapleStory Wiki** after a GMS patch.

- **An item is kept only if it has its own wiki page.** Set pages also list Korea-only items, which have no page of their own, so the set page alone isn't proof an item is in GMS.
- **Each item's figures come from its own page**: id, picture, level, job, base stats, star limit, whether it rolls boss flames, its potential kind and its hammers. Set pages have slips (a mistyped id, a wrong type), so only an item's name is taken from them.
- **maplestory.io** is only a fallback for ids, when two wiki pages give the same id. Its newest real GMS data is v.211, so it can't be the check for what exists.

Each job's branches and weapon types come from the wiki's job pages, so each character is offered only its own class's items.

## What each star adds

The game's files hold Star Force rates and costs, but not what each star adds, so every source transcribes the same tables. The **MapleStory Wiki**'s Star Force stat tables were checked against:

- **masonym.dev**'s transcription (every armor figure matches);
- **NamuWiki**'s weapon table (Korea's figures, which match the wiki and masonym.dev on every value both have, so they're taken as GMS's too);
- a Korean weapon table (2018);
- **Nexon Korea**'s notice on Astra secondaries.

StrategyWiki is not used: it's too outdated. Where sources disagree, two agreeing win:

- **17★ on Lv. 128–159 weapons** is +7 / +8 / +9 (masonym.dev, NamuWiki and the Korean table); the wiki repeats 16★'s figure.
- **Shoes' speed and jump at 11★**: masonym.dev gives +2 from 11★, the wiki from 12★. The app follows masonym.dev, and the page notes the 1-point difference.

**Some stars aren't known anywhere**: Lv. 138–199 weapons from 26★, and Lv. 250 weapons (Destiny Stage 2) from 23★. Nobody stars those that far. The app uses masonym.dev's estimates, and the page says so on those stars.

How the stars add up:

- Every star adds the item's **class stats** (STR and DEX on a Warrior item; all four on an item any class wears). From 23★ only attack is added.
- **Weapons' 1–15★ attack compounds**: each star adds $1 + \lfloor 2\% \times \text{attack so far} \rfloor$.
- **Secondaries gain like armor**, as Nexon says of the Astra secondaries, except **kataras** and **Zero's Lapis**, which gain like weapons.
- **Genesis weapons are fixed at 22★**, and so is **Destiny Stage 1** (Nexon's patch note: no further Star Force). **Destiny Stage 2 goes to 25★** (the wiki and NamuWiki).
- **Star limits** by level: 5★ up to Lv. 94, 8★ to 107, 10★ to 117, 15★ to 127, 20★ to 137, then 30★. Each listed item's own page wins.

## Flame values and which stats each item rolls

- **The values**: the MapleStory Wiki's Bonus Stats tables. Single stats and DEF step every 20 levels (up to 10 a tier at Lv. 180–199, then 11, and 12 from Lv. 230). Two-stat lines step every 40 levels (up to 5, then 6 at Lv. 200, 7 from Lv. 250). HP and MP step every 10 levels. Weapon attack is a share of the weapon's own attack (see [Flames](flames.md)).
- **Which stats each kind of item rolls**, and the level rules: **Nexon Korea**'s official flames page. Boss damage on weapons from Lv. 90; ATT and Magic ATT on other items from Lv. 60; All Stats % from Lv. 70.
- **Boss items** (tiers 3–7, always 4 lines): the items the wiki tags as boss rewards, plus Ayame's Treasure and the Fafnir and Arcane Umbra chakrams (every other weapon of those sets is tagged, so the missing tag is taken as a wiki slip). **Gollux items and the Horntail necklaces roll normal flames.**
- A weapon's flame for an attack it doesn't have uses the other (a physical weapon's Magic ATT flame equals its ATT flame).

These were checked against mafhcow's flame calculator, which uses the same values and rounds weapon attack up the same way.

## Potential tables

- **Nexon Korea**'s official tables for both cubes, the **black** cube (GMS's Bright Cube) and the **red** cube (GMS's Glowing Cube), for every kind of item, rank and level range, each line with its chance. Korea's ranges go every 10 levels up to Lv. 119, then one table for Lv. 120 and up. Where Korea has no item of a kind at a level (no hats at Lv. 81–89), the nearest range below is used. Below the lowest range Korea has (emblems start at Lv. 60), the nearest above, its lowest, is used.
- **GMS adds 1%** to main stat, all stats, ATT, Magic ATT and damage % lines **from Lv. 151**, on every kind of item. HP, MP and DEF %, crit rate, boss, ignore defense, cooldown and flat lines stay as Korea's.
- This was **corrected from a Genesis weapon cubed on video**: it rolled 13% ATT and damage, 12% crit rate, and boss and IED of at most 40%. Korea's Lv. 201+ weapon table has 45% boss and IED and 13% crit, so Korea's Lv. 201+ tables aren't GMS's. The wiki's level table agrees: 13% stat lines from Lv. 151.
- A line that can't be translated into GMS's wording is reported when the tables are rebuilt, never guessed.

!!! note "Least sure"
    HP % lines staying at 12% from Lv. 151 rests on a Nexon forum report. Only a Demon Avenger's scores depend on it.

## Hammers

Exceptional Hammers, from the wiki's Exceptional Hammer and Exceptional Enhancement pages: one on Berserked, Magic Eyepatch, Commanding Force Earring and Dreamy Belt; three on Original Sin of Pride and Immortal Legacy. Each hammer adds a fixed bonus of All Stats, HP and MP, and ATT and Magic ATT (for example, +15 All Stats and +10 ATT a hammer on Berserked).

## Worked example

A Lv. 200 Warrior weapon with 300 ATT, starred to 22★:

- **1★**: $1 + \lfloor 2\% \times 300 \rfloor = 7$ ATT (now 307). **2★**: $1 + \lfloor 6.14 \rfloor = 7$ (314). **3★**: $1 + \lfloor 6.28 \rfloor = 7$ (321). Compounding like this, 1–15★ add **+113 ATT** in all.
- **16★ to 22★** add the Lv. 200 bracket's weapon attack, $13 + 13 + 14 + 14 + 15 + 16 + 17 = 102$, for **+215 ATT** at 22★.
- **STR and DEX** each get $2 \times 5 + 3 \times 10 = 40$ from 1–15★, then 15 a star to 22★: **+145** each.

## How it was checked

- Every star figure was compared across the sources above; each disagreement is listed here and, where it applies, shown on the page.
- Flame values against mafhcow's calculator.
- Potential tables against brendonmay's cubing calculator: its red and black tables (Korea's) match on every damage line's chance, 1,014 lines each (see [Potential](potential.md)).

---

*Feature → [Equipment](../../features/gear/equipment.md)*
