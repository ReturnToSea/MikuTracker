# Rates from logs

How the [Rates](../../features/quanah/rates.md) tab turns your logged sessions into what each place gives, so you can compare it with [Settings](../../features/quanah/settings.md).

## Pooling the logs

A place's rate isn't an average of each log's rate. It's **everything its counted logs gave, over all of their time**, so a long session weighs more than a short one:

$$
\text{rate of an item} = \frac{\sum \text{amount got}}{\sum \text{hours}}
$$

- **Only counted logs** (ticked) are in it.
- **Per item:** a log counts toward an item only if that box was filled. An **empty** box means it wasn't written down, so that log's time stays out of that item's rate. A **0** means you got none, and its time counts.
- **Bosses are per run:** the Crystals, Mapae and HEXA Fragments, and Grindstones a run are the amounts over the runs (of the logs that filled that box). A run's time is all the counted logs' minutes over all their runs.

## Drops: runs per drop

A boss's drop (a Pitched item or box, a Dawn piece, an Eternal box) is shown the way Settings wants it, as **runs per drop**:

$$
\text{runs per drop} = \frac{\sum \text{runs}}{\sum \text{drops}}
$$

With no drop yet, it says "0 in 40 runs". With fewer than 5 drops it's flagged ("3 so far"): a handful of drops says little about a rate like 1 in 100.

**Small rates aren't rounded to 0.** Under 1, a rate shows two significant figures (0.033), since it's there to be copied into Settings. EXP shows short (2T).

## Worked example

Two counted 3-3 logs:

| Log | Time | Crystals | Mapae Fragments |
|---|---|---|---|
| A | 60 min | 8,500 | 3 |
| B | 30 min | 4,000 | (empty) |

- Crystals: $(8{,}500 + 4{,}000) \div 1.5 = 8{,}333$ an hour.
- Mapae Fragments: only A filled it, so $3 \div 1 = 3$ an hour. Had B said 0, it would be $3 \div 1.5 = 2$.

Two Normal Malefic Star logs, 20 runs with 2 Eternal boxes and 30 runs with 1: $50 \div 3 \approx 16.7$ runs per box, flagged "3 so far".

## Where the figures come from

Only your own logs. Nexon publishes no Quanah rates. Rates never changes Settings, and it's kept apart from what's on hand on Progress.

## How it was checked

`server/src/calc/quanahRates.test.ts` checks the pooled rates against hand-worked logs: empty boxes left out, a 0 counted, logs not ticked ignored, a boss's run time and runs per drop. The page's display (significant figures, "so far") is tested in the app's tests.

---

*Feature → [Rates](../../features/quanah/rates.md)*
