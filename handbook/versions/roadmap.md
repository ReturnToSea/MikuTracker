# Roadmap

What's planned for MikuTracker, in order. Every version is discussed in detail and mocked up before it's built, so the plans below can still change, and none of them has a date. What's already done is in the [Changelog](changelog.md).

**Now: v6.2.2**: Quanah's short potential picker, the gloves' Crit Damage, the Mapae at Lv. 160, on hand / needed on Progress, and Normal Malefic Star first for the Pitched items.

---

## Next

### v6.3.0: Erel Light's HEXA tab in Quanah

The SHINE classes (Erel Light and Sia Astelle) have **Erda Link** instead of the HEXA Matrix: a tree of stones (Origin, Ascent, the Ultimates, split stones of 15 levels, dozens of one-level stat stones and the SHINE Stones that can fail). The app has no figures for it yet, so a Quanah Erel Light's HEXA tab says so and Progress counts its HEXA as 0 hours, which makes the total too small. This version gives Erel Light its own HEXA tab in event mode, built from the Erda Link tree and its recommended order, and feeds the real fragment counts into Progress. What the tab looks like, and which stones count, are still to be decided.

## v7.0.0: This site goes live

The pages you're reading were written first, as plain Markdown. This version turns them into the published site: the MkDocs configuration, the look (Ren's colors, light and dark), the formulas drawn properly, search, and automatic publishing whenever the main branch changes. It also adds pictures: screenshots taken from an empty test copy with made-up characters, so no one else's art and none of the developer's own data ever ends up on the site.

## v8: The delayed changes

Work set aside while Quanah went first, split into a few versions:

- **v8.0.0, boss and checklist history.** Past weeks' cleared bosses and meso, and past days' and weeks' checklist ticks. The ticks are already kept; this adds a way to see them.
- **v8.1.0, the Pitched page's follow-ups.** Whether a character can clear the boss for a Pitched item it's missing (from the Boss clear rates), and the drop log extended to the newer bosses and their drops (Grindstones, the Brilliant Boss set, Exceptional Hammers).
- **v8.2.0, the Upgrades page's Star Force steps, and 1 s of cooldown.** Today Upgrades lists only an item's next star jump; this keeps each item on the list one step after another. And a hat's single second of cooldown starts counting for something.
- **v8.3.0, Stats accuracy fixes.** The small gaps found when the score was checked against MapleScouter that don't need a class measured in full: stat efficiency's boss damage, Night Walker's boss rates, Zero's Hard Mayrin rate.
- **v8.4.0 onward, every class measured.** A few classes at a time, each class's own figures and score curve measured against MapleScouter's answers, the way Ren, Lethe and Night Walker already are, until every class is.

## v9: Automatic stats

Today the Stats page is typed in from the game's Stats window. This version works it out instead, from everything the app already knows: gear (stars, flames, potential, set effects), symbols, HEXA Stat, familiars, and level, plus a few things typed once (Legion, Hyper Stats, Ability, links, passive skills). First the typed sheet simply follows changes made in the app (an item starred, a symbol leveled); then the full calculation, a few jobs at a time, checked against real Stats windows. The typed window stays as the fallback and as a check: "worked out vs your Stats window".

## v10: Standalone calculators

Flames, potential and Star Force as calculators of their own, not tied to a saved character or its gear: any item, any flames or lines, with your own stat values. The math already exists on the Gear pages; these are new pages around it, one version each (flames, then potential, then Star Force).

## v11: Smaller extras

Lower-priority additions, one small version each: potential **targets picked by lines** ("33% ATT or better", and which line combinations reach a score); potential extras (event and boss cubes, Kanna's HP, Zero's second weapon); **star transfer** on the Star Force page; more totems and rental gear in the gear list; **avatar history**, every look a character has had, with the date it first appeared; and **themed dropdowns**, every dropdown in the app drawn in the theme's look instead of the browser's own.

## v12: Moving to a server

Everything needed only if the app moves off the Mac: running in Docker, a **login** (needed before it answers anywhere but the machine it runs on), backups off the machine, and an **export** of everything typed into the app as a second safety net.

---

## For later

Planned, with no version yet:

- **A Curve view on the Stats page:** the class's score curve, with your own point on it, once every class is measured.
- **The SHINE classes on the normal HEXA page:** Erda Link for roster characters, after the Quanah version.
- **New content from GMS patches:** for example the Bellona boss and the 3rd HEXA Skill node, added to the figures once the data is available.
