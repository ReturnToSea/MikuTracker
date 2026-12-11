import type { QuanahPlace, QuanahSettingsInput } from "@miku/shared";
import { useState } from "react";
import { useDeleteQuanahLog, useQuanahRates, useQuanahSettings, useSaveQuanahLog } from "../api/hooks";
import type { QuanahLogView, QuanahRatesBoard } from "../api/types";
import { amountText, draftOfLog, fewText, type LogDraft, rateText, readLog, settingFor, spentText } from "../lib/quanahRates";
import { minutesText } from "../lib/quanahSettings";

// Event World Quanah's Rates page (v6.2.0; the owner's layout 1 of tempdata/v62/mockups/): sessions and boss runs
// logged, and what each place gives by all of its counted logs together. Two tabs: Log (the places on the left, one
// table on the right, whose columns the rates, Settings' figures, the new log and the logs share) and All rates (a card
// a place). Settings never change from here.

type Place = QuanahRatesBoard["places"][number];
type Tab = "log" | "all";

const headText = (p: Place) => [`${p.logs.length} ${p.logs.length === 1 ? "log" : "logs"}`, ...(p.rates.minutes ? [spentText(p.rates.minutes)] : []), ...(p.rates.runs ? [`${amountText("runs", p.rates.runs)} runs`] : [])].join(" · ");

function Tabs({ tab, onTab, right = "" }: { tab: Tab; onTab: (t: Tab) => void; right?: string }) {
  return (
    <div className="p-sec-head">
      <div className="segmented" role="group" aria-label="Rates">
        <button type="button" aria-pressed={tab === "log"} onClick={() => onTab("log")}>
          Log
        </button>
        <button type="button" aria-pressed={tab === "all"} onClick={() => onTab("all")}>
          All rates
        </button>
      </div>
      <span className="small muted">{right}</span>
    </div>
  );
}

function Places({ places, pick, onPick }: { places: Place[]; pick: QuanahPlace; onPick: (k: QuanahPlace) => void }) {
  return (
    <nav className="r-nav" aria-label="Places">
      {([false, true] as const).map((boss) => (
        <div key={String(boss)} role="group" aria-label={boss ? "Bosses" : "Farming"}>
          <h3>{boss ? "Bosses" : "Farming"}</h3>
          {places
            .filter((p) => p.boss === boss)
            .map((p) => (
              <button key={p.key} type="button" aria-pressed={p.key === pick} onClick={() => onPick(p.key)}>
                <span>{p.name}</span>
                <small>{p.logs.length || ""}</small>
              </button>
            ))}
        </div>
      ))}
    </nav>
  );
}

// The new log's row, or a past one's while it's edited.
function LogRow({ p, log, onDone }: { p: Place; log: QuanahLogView | null; onDone: () => void }) {
  const [d, setD] = useState<LogDraft>(() => draftOfLog(log));
  const save = useSaveQuanahLog();
  const read = readLog(p, d, log?.counted ?? true);
  const send = () => {
    if (typeof read === "string" || save.isPending) return;
    save.mutate(
      { id: log?.id ?? null, log: read },
      {
        onSuccess: () => {
          setD({});
          onDone();
        },
      },
    );
  };
  const box = (k: string, label: string, size = "", placeholder = "") => (
    <input className={`s-in ${size}`} aria-label={label} placeholder={placeholder} inputMode="decimal" value={d[k] ?? ""} onChange={(e) => setD((x) => ({ ...x, [k]: e.target.value }))} onKeyDown={(e) => e.key === "Enter" && send()} />
  );
  const problem = save.error?.message ?? (typeof read === "string" ? read : "");
  return (
    <>
      <tr className="add">
        <td>{log ? "Edit" : "New"}</td>
        <td>
          <span className="r-hm">
            {box("h", "Hours", "hm", "h")}
            {box("m", "Minutes", "hm", "m")}
          </span>
        </td>
        {p.fields.map((f) => (
          <td key={f.key} className="num">
            {box(f.key, f.label, f.key === "exp" ? "exp" : "sm")}
          </td>
        ))}
        <td className="num">
          <button type="button" className="btn tight" disabled={typeof read === "string" || save.isPending} onClick={send}>
            {log ? "Save" : "Add"}
          </button>
          {log && (
            <button type="button" className="link-btn" onClick={onDone}>
              Cancel
            </button>
          )}
        </td>
      </tr>
      {problem && (
        <tr>
          <td colSpan={p.fields.length + 3} className="tiny warn">
            {problem}
          </td>
        </tr>
      )}
    </>
  );
}

function Sheet({ p, s }: { p: Place; s: QuanahSettingsInput }) {
  const [edit, setEdit] = useState<number | null>(null);
  const [asking, setAsking] = useState<number | null>(null); // the log about to be deleted
  const save = useSaveQuanahLog();
  const del = useDeleteQuanahLog();
  const error = save.error ?? del.error;
  return (
    <div className="table-scroll">
      {error && (
        <p className="error small" role="alert">
          {error.message}
        </p>
      )}
      <table className="p-parts r-sheet">
        <thead>
          <tr>
            <th />
            <th>Time</th>
            {p.fields.map((f) => (
              <th key={f.key} className="num">
                {f.label}
              </th>
            ))}
            <th />
          </tr>
        </thead>
        <tbody>
          <tr className="rate">
            <th scope="row">{p.boss ? "A run" : "An hour"}</th>
            <td>{p.rates.seconds !== null && <b>{minutesText(p.rates.seconds)}</b>}</td>
            {p.fields.map((f) => (
              <td key={f.key} className="num">
                {f.key !== "runs" && <b>{rateText(f.key, p.rates.values[f.key])}</b>}
                {fewText(p.rates.values[f.key]) && <span className="tiny warn"> {fewText(p.rates.values[f.key])}</span>}
              </td>
            ))}
            <td />
          </tr>
          <tr className="set">
            <th scope="row">Settings</th>
            <td>{settingFor(p, "time", s)}</td>
            {p.fields.map((f) => (
              <td key={f.key} className="num">
                {settingFor(p, f, s)}
              </td>
            ))}
            <td />
          </tr>
          <LogRow p={p} log={null} onDone={() => {}} />
          {p.logs.map((l) =>
            l.id === edit ? (
              <LogRow key={l.id} p={p} log={l} onDone={() => setEdit(null)} />
            ) : (
              <tr key={l.id} className={l.counted ? "" : "off"}>
                <td>
                  <input type="checkbox" aria-label="Count this log" title="Count this log" checked={l.counted} disabled={save.isPending} onChange={() => save.mutate({ id: l.id, log: { place: l.place, minutes: l.minutes, got: l.got, counted: !l.counted } })} />
                </td>
                <td>{spentText(l.minutes)}</td>
                {p.fields.map((f) => (
                  <td key={f.key} className="num" title={f.key === "exp" && l.got.exp !== undefined ? l.got.exp.toLocaleString("en-US") : undefined}>
                    {l.got[f.key] === undefined ? "" : amountText(f.key, l.got[f.key]!)}
                  </td>
                ))}
                <td className="num">
                  {asking === l.id ? (
                    <span role="group" aria-label="Delete this log?">
                      <button type="button" className="link-btn warn" disabled={del.isPending} onClick={() => del.mutate(l.id)}>
                        Delete it
                      </button>{" "}
                      <button type="button" className="link-btn" onClick={() => setAsking(null)}>
                        Keep
                      </button>
                    </span>
                  ) : (
                    <>
                      <button type="button" className="link-btn" onClick={() => setEdit(l.id)}>
                        Edit
                      </button>{" "}
                      <button type="button" className="link-btn" onClick={() => setAsking(l.id)}>
                        Delete
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ),
          )}
        </tbody>
      </table>
    </div>
  );
}

function AllRates({ places, onOpen }: { places: Place[]; onOpen: (k: QuanahPlace) => void }) {
  const logged = places.filter((p) => p.rates.minutes > 0);
  const none = places.filter((p) => p.rates.minutes === 0);
  return (
    <>
      <div className="r-cards">
        {logged.map((p) => (
          <div key={p.key} className="r-card" role="group" aria-label={p.name}>
            <h3>
              <button type="button" className="link-btn" onClick={() => onOpen(p.key)}>
                {p.name}
              </button>
              <span className="tiny muted">{headText(p)}</span>
            </h3>
            {p.rates.seconds !== null && (
              <div className="r-kv">
                <span className="muted">Time a run</span>
                <b>{minutesText(p.rates.seconds)}</b>
              </div>
            )}
            {p.fields
              .filter((f) => p.rates.values[f.key])
              .map((f) => (
                <div key={f.key} className="r-kv">
                  <span className="muted">
                    {f.label}
                    {p.rates.values[f.key]!.runsPer ? "" : p.boss ? " a run" : " an hour"}
                  </span>
                  <b>
                    {fewText(p.rates.values[f.key]) && <span className="tiny warn">{fewText(p.rates.values[f.key])} </span>}
                    {rateText(f.key, p.rates.values[f.key])}
                  </b>
                </div>
              ))}
          </div>
        ))}
      </div>
      {none.length > 0 && (
        <div className="r-none" role="group" aria-label="No logs yet">
          <span className="muted">No logs yet:</span>
          {none.map((p) => (
            <button key={p.key} type="button" className="link-btn" onClick={() => onOpen(p.key)}>
              {p.name}
            </button>
          ))}
        </div>
      )}
    </>
  );
}

export function QuanahRatesPage() {
  const q = useQuanahRates();
  const settings = useQuanahSettings();
  const [tab, setTab] = useState<Tab>("log");
  const [pick, setPick] = useState<QuanahPlace>("a33");
  const places = q.data?.places;
  const p = places?.find((x) => x.key === pick);
  return (
    <div className="q-stack">
      <h1 className="visually-hidden">Quanah Rates</h1>
      {(q.isError || settings.isError) && (
        <p className="error block" role="alert">
          {(q.error ?? settings.error)!.message}
        </p>
      )}
      {(q.isPending || settings.isPending) && <p className="notice muted block">Loading…</p>}
      {places && p && settings.data && (
        <section className="block" aria-label="Rates">
          <Tabs tab={tab} onTab={setTab} right={tab === "log" ? headText(p) : ""} />
          {tab === "log" ? (
            <div className="r-one">
              <Places places={places} pick={pick} onPick={setPick} />
              <div className="r-place">
                <h2 className="p-h2">{p.name}</h2>
                <Sheet key={p.key} p={p} s={settings.data} />
              </div>
            </div>
          ) : (
            <AllRates
              places={places}
              onOpen={(k) => {
                setPick(k);
                setTab("log");
              }}
            />
          )}
        </section>
      )}
    </div>
  );
}
