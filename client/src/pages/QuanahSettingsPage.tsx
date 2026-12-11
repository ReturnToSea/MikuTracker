import { QUANAH_MODE_FROM, QUANAH_SETTINGS_DEFAULTS, QUANAH_SF_COLUMNS, QUANAH_SF_STARS, type QuanahBoss, type QuanahSettingsInput, type QuanahSfColumn, quanahModes } from "@miku/shared";
import { useState } from "react";
import { useFlameGoals, useQuanahBosses, useQuanahSettings, useSaveQuanahSettings } from "../api/hooks";
import type { QuanahBossView } from "../api/types";
import { Box } from "../components/QuanahBox";
import { type BoxRule, expText, FLAME_GOALS, minutesText, parseExp, parseMinutes, RATE_ROWS, RESOURCE_LABELS, scoresText } from "../lib/quanahSettings";

// Event World Quanah's Settings (v6.1.0; the owner: two tabs, numbers only): what an hour of each activity gives and
// each boss's tickets, drops and time a run; and the costs (a Star Force tap each way, by item level; rolls; the
// seconds each takes; the flame goals). v6.2.0: every box can go back to its starting value. One set, kept when the
// character is deleted.

// (the server's own limits: quanahSettingsInput)
const RATE: BoxRule = { max: 1e15, empty: true };
const TICKETS: BoxRule = { max: 10, whole: true };
const RUNS: BoxRule = { min: 1, max: 1e6 };
const RUNS_OR_NONE: BoxRule = { min: 1, max: 1e6, empty: true };
const PER_RUN: BoxRule = { max: 1e6, empty: true };
const TIME: BoxRule = { min: 1, max: 36_000, whole: true, empty: true };
const TAP: BoxRule = { max: 1e9, empty: true };
const ROLL: BoxRule = { max: 1e9 };
const SECONDS: BoxRule = { max: 600 };
const FLAMES: BoxRule = { min: 1, max: 100_000, whole: true };
const START = QUANAH_SETTINGS_DEFAULTS;

type Save = (f: (s: QuanahSettingsInput) => QuanahSettingsInput) => void;

function Rates({ s, set, bosses }: { s: QuanahSettingsInput; set: Save; bosses: QuanahBossView[] }) {
  const put = (k: QuanahBoss, c: Partial<QuanahSettingsInput["bosses"][QuanahBoss]>) => set((s) => ({ ...s, bosses: { ...s.bosses, [k]: { ...s.bosses[k], ...c } } }));
  return (
    <>
      <section className="block" aria-label="Farm rates">
        <h2 className="p-h2">Farm rates (an hour)</h2>
        <div className="table-scroll">
          <table className="p-parts s-rates">
            <thead>
              <tr>
                <th>An hour of…</th>
                {RESOURCE_LABELS.map(([, l]) => (
                  <th key={l}>{l}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {RATE_ROWS.map(([a, name]) => (
                <tr key={a}>
                  <td>{name}</td>
                  {RESOURCE_LABELS.map(([r, l]) => (
                    <td key={r}>
                      {r === "exp" && a === "levelSim" && (
                        <label className="tiny muted">
                          <Box rule={{ max: 1000 }} value={s.levelHours} start={START.levelHours} label="Levelling Battlesim: hours a level" onCommit={(v) => set((s) => ({ ...s, levelHours: v! }))} /> h a level, to 281
                        </label>
                      )}
                      {/* (EXP counts only where levels are gained by it: 3-2 and 3-3, from 281) */}
                      {(r !== "exp" || a === "a32" || a === "a33") && <Box rule={RATE} {...(r === "exp" ? { parse: parseExp, show: expText } : {})} value={s.rates[a][r]} start={START.rates[a][r]} label={`${name}: ${l} an hour`} size={r === "exp" ? "exp" : "md"} onCommit={(v) => set((s) => ({ ...s, rates: { ...s.rates, [a]: { ...s.rates[a], [r]: v } } }))} />}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="block" aria-label="Bosses">
        <h2 className="p-h2">Bosses</h2>
        <div className="table-scroll">
          <table className="p-parts s-rates">
            <thead>
              <tr>
                <th>Boss</th>
                <th>Tickets a run</th>
                <th />
                <th>Runs per drop</th>
                <th />
                <th>Time a run (m:ss)</th>
                <th>Crystals a run</th>
                <th>Mapae Frags a run</th>
                <th>Runs per Dawn piece</th>
                <th>Runs per Eternal box (hat, top, bottom, shoulder)</th>
              </tr>
            </thead>
            <tbody>
              {bosses.map(({ key: k, name, ticket, drop, own, dawn, eternal }) => {
                const b = s.bosses[k];
                const d = START.bosses[k];
                return (
                  <tr key={k}>
                    <td>{name}</td>
                    <td>
                      <Box value={b.tickets} start={d.tickets} label={`${name}: tickets a run`} rule={TICKETS} onCommit={(v) => put(k, { tickets: v! })} />
                    </td>
                    <td className="tiny muted">{ticket}</td>
                    <td>
                      <Box value={b.runsPerDrop} start={d.runsPerDrop} label={`${name}: runs per drop`} rule={RUNS} onCommit={(v) => put(k, { runsPerDrop: v! })} />
                    </td>
                    <td className="tiny muted">{drop}</td>
                    <td>
                      <Box value={b.seconds} start={d.seconds} label={`${name}: time a run (m:ss)`} parse={parseMinutes} show={minutesText} rule={TIME} onCommit={(v) => put(k, { seconds: v })} />
                    </td>
                    <td>
                      <Box value={b.crystals} start={d.crystals} label={`${name}: Crystals a run`} rule={PER_RUN} onCommit={(v) => put(k, { crystals: v })} />
                    </td>
                    <td>
                      <Box value={b.mapae} start={d.mapae} label={`${name}: Mapae Fragments a run`} rule={PER_RUN} onCommit={(v) => put(k, { mapae: v })} />
                    </td>
                    {/* (the Dawn ring and the rarer Eternal box are their boss's own drop: "Runs per drop") */}
                    <td title={dawn ?? undefined}>{dawn && own !== "dawn" && <Box value={b.dawnRuns} start={d.dawnRuns} label={`${name}: runs per ${dawn}`} rule={RUNS_OR_NONE} onCommit={(v) => put(k, { dawnRuns: v })} />}</td>
                    <td>{eternal && own !== "eternal" && <Box value={b.eternalRuns} start={d.eternalRuns} label={`${name}: runs per Eternal box`} rule={RUNS_OR_NONE} onCommit={(v) => put(k, { eternalRuns: v })} />}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      <section className="block" aria-label="Rings">
        <label className="small">
          Grindstones a ring, Lv. 4 → 5 <Box value={s.grindstonesPerRing} start={START.grindstonesPerRing} label="Grindstones a ring, Lv. 4 to 5" rule={{ max: 1000, whole: true }} onCommit={(v) => set((s) => ({ ...s, grindstonesPerRing: v! }))} />
        </label>
      </section>
    </>
  );
}

const columnName = (c: QuanahSfColumn) => (c === "mapae" ? "Mapae" : `Lv. ${c}`);
// The ways to tap from 15★, each star's own under its name (Safeguard to 17★, Mode 4 from 18★).
const WAYS = ["Mode 1", "Mode 2", "Mode 3", "Mode 4", "Safeguard"];

function Costs({ s, set }: { s: QuanahSettingsInput; set: Save }) {
  const [column, setColumn] = useState<QuanahSfColumn>("160");
  const goals = useFlameGoals();
  const tap = (star: number, way: number, name: string) => (
    <Box
      key={`${column}-${star}-${way}`}
      value={s.sf[column][star]![way]!}
      start={START.sf[column][star]![way]!}
      label={`${columnName(column)}: ${star}→${star + 1}★${name === "Normal" ? "" : `, ${name}`}`}
      rule={TAP}
      onCommit={(v) => set((s) => ({ ...s, sf: { ...s.sf, [column]: s.sf[column].map((row, i) => (i === star ? row.map((x, j) => (j === way ? v : x)) : row)) } }))}
    />
  );
  return (
    <section className="block" aria-label="Costs">
      <div className="p-sec-head">
        <h2 className="p-h2">Star Force: a tap ({column === "mapae" ? "Mapae Fragments" : "Crystals"})</h2>
        <div className="segmented" role="group" aria-label="Item level">
          {QUANAH_SF_COLUMNS.map((c) => (
            <button key={c} type="button" aria-pressed={c === column} onClick={() => setColumn(c)}>
              {columnName(c)}
            </button>
          ))}
        </div>
      </div>
      <div className="s-costs">
        <table className="p-parts s-cost">
          <thead>
            <tr>
              <th>Star</th>
              <th>Normal</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: QUANAH_MODE_FROM }, (_, star) => (
              <tr key={star}>
                <td>
                  {star}→{star + 1}★
                </td>
                <td>{tap(star, 0, "Normal")}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="q-stack">
          <div className="table-scroll">
            <table className="p-parts s-cost">
              <thead>
                <tr>
                  <th>Star</th>
                  {WAYS.map((w) => (
                    <th key={w}>{w}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: QUANAH_SF_STARS - QUANAH_MODE_FROM }, (_, i) => QUANAH_MODE_FROM + i).map((star) => (
                  <tr key={star}>
                    <td>
                      {star}→{star + 1}★
                    </td>
                    {WAYS.map((w) => {
                      const way = quanahModes(star).indexOf(w);
                      return <td key={w}>{way >= 0 && tap(star, way, w)}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="s-2">
            <div>
              <h2 className="p-h2">Rolls</h2>
              <table className="p-parts">
                <tbody>
                  {(
                    [
                      ["cube", "A potential roll", "Crystals"],
                      ["flame", "A flame", "Crystals"],
                      ["mapaeRoll", "The Mapae: a potential roll", "Mapae Fragments"],
                    ] as const
                  ).map(([k, name, unit]) => (
                    <tr key={k}>
                      <td>{name}</td>
                      <td>
                        <Box value={s[k]} start={START[k]} label={name} rule={ROLL} onCommit={(v) => set((s) => ({ ...s, [k]: v! }))} />
                      </td>
                      <td className="tiny muted">{unit}</td>
                    </tr>
                  ))}
                  {(
                    [
                      ["tap", "Time a Star Force tap"],
                      ["roll", "Time a potential roll"],
                      ["flame", "Time a flame"],
                    ] as const
                  ).map(([k, name]) => (
                    <tr key={name}>
                      <td>{name}</td>
                      <td>
                        <Box value={s.secs[k]} start={START.secs[k]} label={name} rule={SECONDS} onCommit={(v) => set((s) => ({ ...s, secs: { ...s.secs, [k]: v! } }))} />
                      </td>
                      <td className="tiny muted">seconds</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div>
              <h2 className="p-h2">Flame goals</h2>
              <table className="p-parts" title="Done at the score one flame in so many reaches">
                <thead>
                  <tr>
                    <th />
                    <th>Flames</th>
                    <th>Score</th>
                  </tr>
                </thead>
                <tbody>
                  {FLAME_GOALS.map(([k, name]) => (
                    <tr key={k}>
                      <td>{name}</td>
                      <td>
                        <Box value={s.flameGoals[k]} start={START.flameGoals[k]} label={`${name}: flames`} rule={FLAMES} onCommit={(v) => set((s) => ({ ...s, flameGoals: { ...s.flameGoals, [k]: v! } }))} />
                      </td>
                      <td className="muted">
                        {scoresText(goals.data?.find((g) => g.goal === k)?.scores ?? [])}
                        {goals.data?.find((g) => g.goal === k)?.noAtt && <span className="warn"> · its ATT isn't typed (Gear)</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function QuanahSettingsPage() {
  const q = useQuanahSettings();
  const save = useSaveQuanahSettings();
  const [tab, setTab] = useState<"rates" | "costs">("rates");
  const bosses = useQuanahBosses();
  const s = q.data;
  return (
    <div className="q-stack">
      <h1 className="visually-hidden">Quanah Settings</h1>
      {(q.isError || bosses.isError || save.error) && (
        <p className="error block" role="alert">
          {(q.error ?? bosses.error ?? save.error)!.message}
        </p>
      )}
      {(q.isPending || bosses.isPending) && <p className="notice muted block">Loading…</p>}
      {s && bosses.data && (
        <>
          <section className="block">
            <div className="segmented" role="group" aria-label="Settings">
              <button type="button" aria-pressed={tab === "rates"} onClick={() => setTab("rates")}>
                Rates and bosses
              </button>
              <button type="button" aria-pressed={tab === "costs"} onClick={() => setTab("costs")}>
                Costs
              </button>
            </div>
          </section>
          {tab === "rates" ? <Rates s={s} set={save.change} bosses={bosses.data} /> : <Costs s={s} set={save.change} />}
        </>
      )}
    </div>
  );
}
