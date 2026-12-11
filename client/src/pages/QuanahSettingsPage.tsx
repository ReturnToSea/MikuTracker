import { QUANAH_SF_LEVELS, QUANAH_SF_STARS, type QuanahBoss, type QuanahSettingsInput } from "@miku/shared";
import { useEffect, useRef, useState } from "react";
import { useQuanahBosses, useQuanahSettings, useSaveQuanahSettings } from "../api/hooks";
import type { QuanahBossView } from "../api/types";
import { type BoxRule, minutesText, parseMinutes, RATE_ROWS, readBox, RESOURCE_LABELS } from "../lib/quanahSettings";

// Event World Quanah's Settings (v6.1.0; the owner: two tabs, numbers only): what an hour of each activity gives,
// each boss's tickets, runs per drop and time a run, Star Force by kind; and the costs (Star Force Crystals a tap
// by item level, typed from the game; a cube, a flame, a Mapae roll). One set, kept when the character is deleted.

// A number box, saved when it's left or Enter is pressed (once: leaving it after Enter sends nothing more). Emptied
// where it can be: not known yet. Anything its rule doesn't allow goes back to what's saved (v6.1.1).
const asNumber = (t: string) => Number(t);
const asText = (v: number) => String(v);
function Box({ value, label, rule, onCommit, parse = asNumber, show = asText, small = true, exp = false }: { value: number | null; label: string; rule: BoxRule; onCommit: (v: number | null) => void; parse?: (t: string) => number; show?: (v: number) => string; small?: boolean; exp?: boolean }) {
  const [text, setText] = useState(value === null ? "" : show(value));
  const sent = useRef<number | null>(value);
  useEffect(() => {
    sent.current = value;
    setText(value === null ? "" : show(value));
  }, [value, show]);
  const commit = () => {
    const read = readBox(text, rule, parse);
    const v = read === undefined ? sent.current : read;
    setText(v === null ? "" : show(v));
    if (v !== sent.current) {
      sent.current = v;
      onCommit(v);
    }
  };
  return <input className={`s-in${small ? " sm" : ""}${exp ? " exp" : ""}`} aria-label={label} placeholder="—" value={text} onChange={(e) => setText(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === "Enter" && commit()} />;
}
// (the server's own limits: quanahSettingsInput)
const RATE: BoxRule = { max: 1e15, empty: true };
const TICKETS: BoxRule = { max: 10, whole: true };
const RUNS: BoxRule = { min: 1, max: 1e6 };
const TIME: BoxRule = { min: 1, max: 36_000, whole: true, empty: true };
const TAP: BoxRule = { max: 1e9, empty: true };
const ROLL: BoxRule = { max: 1e9 };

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
                      <Box
                        rule={RATE}
                        value={s.rates[a][r]}
                        label={`${name}: ${l} an hour`}
                        small={false}
                        exp={r === "exp"}
                        onCommit={(v) => set((s) => ({ ...s, rates: { ...s.rates, [a]: { ...s.rates[a], [r]: v } } }))}
                      />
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
          <table className="p-parts">
            <thead>
              <tr>
                <th>Boss</th>
                <th>Ticket</th>
                <th>Tickets a run</th>
                <th>Runs per drop</th>
                <th />
                <th>Time a run</th>
              </tr>
            </thead>
            <tbody>
              {bosses.map(({ key: k, name, ticket, drop }) => {
                const b = s.bosses[k];
                return (
                  <tr key={k}>
                    <td>{name}</td>
                    <td>{ticket}</td>
                    <td>
                      <Box value={b.tickets} label={`${name}: tickets a run`} rule={TICKETS} onCommit={(v) => put(k, { tickets: v! })} />
                    </td>
                    <td>
                      <Box value={b.runsPerDrop} label={`${name}: runs per drop`} rule={RUNS} onCommit={(v) => put(k, { runsPerDrop: v! })} />
                    </td>
                    <td className="tiny muted">{drop}</td>
                    <td>
                      <Box
                        value={b.seconds}
                        label={`${name}: time a run (m:ss)`}
                        parse={parseMinutes}
                        show={minutesText}
                        rule={TIME}
                        onCommit={(v) => put(k, { seconds: v })}
                      />{" "}
                      <span className="tiny muted">m:ss</span>
                    </td>
                  </tr>
                );
              })}
              <tr>
                <td>Normal Malefic Star</td>
                <td />
                <td />
                <td>
                  <Box value={s.mapaePerStarRun} label="Normal Malefic Star: Mapae Fragments a run" rule={{ max: 1000 }} onCommit={(v) => set((s) => ({ ...s, mapaePerStarRun: v! }))} />
                </td>
                <td className="tiny muted">Mapae Fragments a run</td>
                <td />
              </tr>
            </tbody>
          </table>
        </div>
      </section>
      <div className="s-2">
        <section className="block" aria-label="Star Force">
          <h2 className="p-h2">Star Force (to 22★)</h2>
          <table className="p-parts">
            <tbody>
              <tr>
                <td>Libae's gear, the Inspector's Mapae, Arcane, Dawn</td>
                <td>no Safeguard</td>
              </tr>
              <tr>
                <td>Pitched, Eternal gloves / cape / shoes</td>
                <td>Safeguard, Modes 4-4-4-4</td>
              </tr>
              <tr>
                <td>Eternal hat / top / bottom / shoulder</td>
                <td>
                  <label>
                    <input type="checkbox" aria-label="Safeguard the Eternal hat, top, bottom and shoulder" checked={s.safeguardEasyEternals} onChange={(e) => {
                        const on = e.target.checked;
                        set((s) => ({ ...s, safeguardEasyEternals: on }));
                      }} /> Safeguard
                  </label>
                </td>
              </tr>
            </tbody>
          </table>
        </section>
        <section className="block" aria-label="Rings">
          <h2 className="p-h2">Rings</h2>
          <label className="small">
            Grindstones a ring, Lv. 4 → 5 <Box value={s.grindstonesPerRing} label="Grindstones a ring, Lv. 4 to 5" rule={{ max: 1000, whole: true }} onCommit={(v) => set((s) => ({ ...s, grindstonesPerRing: v! }))} />
          </label>
        </section>
      </div>
    </>
  );
}

function Costs({ s, set }: { s: QuanahSettingsInput; set: Save }) {
  const cols = [...QUANAH_SF_LEVELS, "mapae"] as const;
  return (
    <div className="s-2">
      <section className="block" aria-label="Star Force costs">
        <h2 className="p-h2">Star Force: a tap</h2>
        <p className="tiny muted">Quanah Crystals by item level (the Mapae: Mapae Fragments), typed from the game.</p>
        <div className="table-scroll">
          <table className="p-parts s-cost">
            <thead>
              <tr>
                <th>Star</th>
                {cols.map((c) => (
                  <th key={c}>{c === "mapae" ? "Mapae" : `Lv. ${c}`}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: QUANAH_SF_STARS }, (_, star) => (
                <tr key={star}>
                  <td>
                    {star}→{star + 1}★
                  </td>
                  {cols.map((c) => (
                    <td key={c}>
                      <Box
                        value={s.sf[c][star]!}
                        label={`${c === "mapae" ? "Mapae" : `Lv. ${c}`}: ${star}→${star + 1}★`}
                        rule={TAP}
                        onCommit={(v) => set((s) => ({ ...s, sf: { ...s.sf, [c]: s.sf[c].map((x, i) => (i === star ? v : x)) } }))}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="block" aria-label="Rolls">
        <h2 className="p-h2">Rolls</h2>
        <table className="p-parts">
          <tbody>
            {(
              [
                ["cube", "A cube (a potential roll, like a Bright Cube)", "Crystals"],
                ["flame", "A flame", "Crystals"],
                ["mapaeRoll", "The Mapae: a potential roll", "Mapae Fragments"],
              ] as const
            ).map(([k, name, unit]) => (
              <tr key={k}>
                <td>{name}</td>
                <td>
                  <Box value={s[k]} label={name} rule={ROLL} onCommit={(v) => set((s) => ({ ...s, [k]: v! }))} />
                </td>
                <td className="tiny muted">{unit}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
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
