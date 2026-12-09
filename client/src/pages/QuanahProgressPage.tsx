import type { QuanahProgressInput } from "@miku/shared";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useQuanah, useQuanahProgress, useSaveQuanahProgress } from "../api/hooks";
import type { PlanSection, QuanahProgressBoard } from "../api/types";
import { doneShare, hoursText, pctText, stretches } from "../lib/quanahProgress";

// Event World Quanah's Progress page (v6.1.0; layout D2 of tempdata/v61/mockups/): % complete and the hours left
// by hours, the bar with a tick per section; the sections on the left, the picked one on the right as its
// Farming / Bossing / Battlesim blocks, each line "name · have / need · hours"; the tickets on hand typed at the
// top; the Dimensional Skills (a side goal) under the sections.

const LINK: Record<string, string> = {
  gear: "/event/quanah/gear",
  hexa: "/event/quanah/hexa",
};

// A number box saved when it's left or Enter is pressed (an emptied box goes back to what's saved).
function Num({ value, label, min, max, onCommit, wide = false }: { value: number; label: string; min: number; max: number; onCommit: (n: number) => void; wide?: boolean }) {
  const [text, setText] = useState(String(value));
  // (what was last sent: leaving the box after Enter sends nothing more)
  const sent = useRef(value);
  useEffect(() => {
    sent.current = value;
    setText(String(value));
  }, [value]);
  const commit = () => {
    const n = Math.floor(Number(text));
    if (text.trim() === "" || !Number.isFinite(n)) return setText(String(value));
    const v = Math.max(min, Math.min(max, n));
    setText(String(v));
    if (v !== sent.current) {
      sent.current = v;
      onCommit(v);
    }
  };
  return <input className={`text-input count${wide ? " wide" : ""}`} type="number" aria-label={label} min={min} max={max} value={text} onChange={(e) => setText(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === "Enter" && commit()} />;
}

function Overall({ b, onSave, level }: { b: QuanahProgressBoard; onSave: (p: QuanahProgressInput) => void; level: string }) {
  const done = doneShare(b.overall.left, b.overall.total);
  const parts = stretches(b.sections);
  const p = b.progress;
  return (
    <section className="block" aria-label="Overall">
      <div className="p-top">
        <div>
          <span className="p-big">{pctText(done)}</span> <span className="muted">complete</span>
        </div>
        <div className="p-stat">
          <b>{hoursText(b.overall.left)}</b>
          <span>left of {hoursText(b.overall.total)} on average</span>
        </div>
        <div className="p-stat">
          <b>{hoursText(b.overall.p90)}</b>
          <span>90% of players done by</span>
        </div>
        <div className="p-stat">
          <b>{level}</b>
          <span>the Quanah character</span>
        </div>
        <div className="p-stat">
          <span>Tickets on hand</span>
          <span className="row small">
            <Num value={p.gold} label="Gold tickets on hand" min={0} max={1_000_000} onCommit={(v) => onSave({ ...p, gold: v })} /> Gold
            <Num value={p.silver} label="Silver tickets on hand" min={0} max={1_000_000} onCommit={(v) => onSave({ ...p, silver: v })} /> Silver
          </span>
        </div>
      </div>
      <div className="p-track" role="img" aria-label={`${pctText(done)} complete`}>
        {parts.map((s, i) => (
          <i key={i} className="p-fill" style={{ left: `${s.from}%`, width: `${s.width * s.done}%` }} />
        ))}
        {parts.slice(1).map((s, i) => (
          <i key={i} className="p-tick" style={{ left: `${s.from}%` }} />
        ))}
      </div>
      <div className="p-labels">
        {parts.map((s, i) => (
          <span key={i} style={{ left: `${s.from}%`, width: `${s.width}%` }} title={`${i + 1}. ${b.sections[i]!.title}`}>
            {i + 1}. {b.sections[i]!.title}
          </span>
        ))}
      </div>
    </section>
  );
}

function SectionNav({ b, pick, onPick }: { b: QuanahProgressBoard; pick: string; onPick: (k: string) => void }) {
  return (
    <div className="p-nav" role="group" aria-label="Sections">
      {b.sections.map((s, i) => {
        const d = doneShare(s.left, s.total);
        return (
          <button key={s.key} type="button" aria-pressed={s.key === pick} onClick={() => onPick(s.key)}>
            <span className="t">
              <b>
                {i + 1}. {s.title}
              </b>
              <span>{d === 1 ? <span className="tick">✓</span> : pctText(d)}</span>
            </span>
            <span className="p-bar">
              <i style={{ width: `${(d ?? 0) * 100}%` }} />
            </span>
            <span className="tiny muted">
              {hoursText(s.left)} left of {hoursText(s.total)}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function Dimensional({ p, onSave }: { p: QuanahProgressInput; onSave: (p: QuanahProgressInput) => void }) {
  return (
    <section className="block" aria-label="Dimensional Skills">
      <h2 className="p-h2">Dimensional Skills</h2>
      <p className="tiny muted">A side goal: not in % complete.</p>
      <div className="p-dim">
        {p.dims.map((d, i) => (
          <label key={i}>
            {i < 3 ? (
              <span>{d.name}</span>
            ) : (
              <input
                key={d.name}
                className="text-input"
                aria-label={`Additional skill ${i - 2}`}
                placeholder={`Additional ${i - 2}`}
                defaultValue={d.name}
                maxLength={40}
                onBlur={(e) =>
                  e.target.value.trim() !== d.name &&
                  onSave({
                    ...p,
                    dims: p.dims.map((x, j) => (j === i ? { ...x, name: e.target.value.trim() } : x)),
                  })
                }
              />
            )}
            <Num
              value={d.level}
              label={`${d.name || `Additional ${i - 2}`} level`}
              min={0}
              max={10}
              onCommit={(v) =>
                onSave({
                  ...p,
                  dims: p.dims.map((x, j) => (j === i ? { ...x, level: v } : x)),
                })
              }
            />
            <span className="muted">/10</span>
            <span className="p-bar sm">
              <i style={{ width: `${d.level * 10}%` }} />
            </span>
          </label>
        ))}
      </div>
    </section>
  );
}

function Section({ s, i, p, onSave }: { s: PlanSection & { total: number | null }; i: number; p: QuanahProgressInput; onSave: (p: QuanahProgressInput) => void }) {
  const d = doneShare(s.left, s.total);
  const blocks = s.blocks.filter((b) => b.rows.length > 0);
  // the longest farming need (shown in gold)
  const longest = (rows: PlanSection["blocks"][number]["rows"]) => Math.max(...rows.map((r) => r.hours ?? 0));
  return (
    <section className="block p-sec" aria-label={`${i + 1}. ${s.title}`}>
      <div className="p-sec-head">
        <h2>
          {i + 1}. {s.title}
        </h2>
        <div className="right">
          <span className="p-bar sm">
            <i style={{ width: `${(d ?? 0) * 100}%` }} />
          </span>
          <b>{pctText(d)}</b>
          <span>
            {hoursText(s.left)} left of {hoursText(s.total)}
          </span>
        </div>
      </div>
      {!s.all && (
        <div className="p-sum3">
          {(["Farming", "Bossing", "Battlesim"] as const).map((a) => {
            const b = s.blocks.find((x) => x.activity === a);
            return (
              <div key={a}>
                <span className={`act ${a}`}>{a}</span>
                <b>{b ? hoursText(b.hours) : "—"}</b>
                <span className="tiny muted">{b && b.p90 !== b.hours ? `90% ${hoursText(b.p90)}` : ""}</span>
              </div>
            );
          })}
        </div>
      )}
      {blocks.map((b) => (
        <div key={b.activity} className="a-block" aria-label={b.activity}>
          <div className="a-head">
            <span className={`act ${b.activity}`}>{b.activity}</span>
            <span className="tiny muted">{b.where}</span>
            {!s.all && <b>{hoursText(b.hours)}</b>}
            {!s.all && b.p90 !== b.hours && <span className="tiny muted">90% {hoursText(b.p90)}</span>}
          </div>
          {b.rows.map((r) => (
            <div key={r.name} className={`a-row${b.activity === "Farming" && !s.all && r.hours !== null && r.hours > 0 && r.hours === longest(b.rows) ? " longest" : ""}`}>
              <span>{r.from ? <Link to={LINK[r.from]!}>{r.name}</Link> : r.name}</span>
              <span className="muted">
                {r.typed === "orbs" ? (
                  <>
                    <Num value={p.orbs} label="Orbs used" min={0} max={6} onCommit={(v) => onSave({ ...p, orbs: v })} /> / 6
                  </>
                ) : (
                  r.have
                )}
              </span>
              <span className="h">{r.along ? "" : `${hoursText(r.hours)}${r.p90 !== undefined && r.p90 !== r.hours ? ` · 90% ${hoursText(r.p90)}` : ""}`}</span>
            </div>
          ))}
        </div>
      ))}
      {s.key === "s1" && (
        <p className="tiny muted">
          18/18's hours (typed): <Num value={p.skillHours} label="18/18's hours" min={0} max={10_000} onCommit={(v) => onSave({ ...p, skillHours: v })} /> h
        </p>
      )}
    </section>
  );
}

export function QuanahProgressPage() {
  const q = useQuanah();
  const c = q.data?.character ?? null;
  const board = useQuanahProgress(c !== null);
  const save = useSaveQuanahProgress();
  const b = board.data;
  // the section to show: the first not done, until one's picked
  const [pick, setPick] = useState<string | null>(null);
  const first = b?.sections.find((s) => (doneShare(s.left, s.total) ?? 0) < 1)?.key ?? b?.sections[0]?.key ?? "s1";
  const shown = pick ?? first;
  const onSave = (p: QuanahProgressInput) => save.mutate(p);
  return (
    <div className="q-stack">
      <h1 className="visually-hidden">Quanah Progress</h1>
      {(q.isError || board.isError || save.error) && (
        <p className="error block" role="alert">
          {(q.error ?? board.error ?? save.error)!.message}
        </p>
      )}
      {(q.isPending || (c && board.isPending)) && <p className="notice muted block">Loading…</p>}
      {q.data && !c && (
        <p className="notice block">
          Make your Quanah character on the <Link to="/event/quanah/gear">Gear tab</Link> first.
        </p>
      )}
      {c && b && (
        <>
          <Overall b={b} onSave={onSave} level={`Lv. ${c.level}`} />
          <div className="p-split">
            <div className="q-stack">
              <SectionNav b={b} pick={shown} onPick={setPick} />
              <Dimensional p={b.progress} onSave={onSave} />
            </div>
            {b.sections.map((s, i) => (s.key === shown ? <Section key={s.key} s={s} i={i} p={b.progress} onSave={onSave} /> : null))}
          </div>
          <p className="tiny muted">
            Averages, and 90%: the time 9 in 10 players would be done by (stars, rolls and drops simulated). "—": a rate, cost or run time not in <Link to="/event/quanah/settings">Settings</Link> yet.
          </p>
        </>
      )}
    </div>
  );
}
