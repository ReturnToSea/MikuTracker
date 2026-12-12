import { QUANAH_FIELDS, QUANAH_LEVEL_MIN, QUANAH_LINES, QUANAH_ORBS, type QuanahProgressInput } from "@miku/shared";
import { useState } from "react";
import { Link } from "react-router";
import { useQuanah, useQuanahProgress, useSaveQuanahCharacter, useSaveQuanahProgress } from "../api/hooks";
import type { Hours, QuanahBoard, QuanahProgressBoard } from "../api/types";
import { Box } from "../components/QuanahBox";
import { costText, countText } from "../lib/quanah";
import { bossText, daysLeft, doneShare, drawn, finish, hoursText, leftText, paceText, pctText, percentileText, stretches, timeText } from "../lib/quanahProgress";

// Event World Quanah's Progress page (v6.1.0; v6.2.0: layout 2 of tempdata/v62/mockups/): % complete and the hours left,
// the time left in the event, the level and what's on hand typed under it, the bar with a tick per section; the sections
// on the left, the picked one on the right as its Farming / Bossing / Battlesim / Upgrading blocks, each line "name ·
// have / need · hours", Upgrading's opening to say what to do item by item; the Dimensional Skills (a side goal) under
// the sections.

type Save = (f: (p: QuanahProgressInput) => QuanahProgressInput) => void;
type Section = QuanahProgressBoard["sections"][number];
type Row = Section["blocks"][number]["rows"][number];
type Character = NonNullable<QuanahBoard["character"]>;

const LINK = { gear: "/event/quanah/gear", hexa: "/event/quanah/hexa" } as const;
const HELD = { max: 1e9, whole: true };
const ON_HAND = [
  ["crystals", "Crystals"],
  ["gold", "Gold"],
  ["silver", "Silver"],
  ["grindstones", "Grindstones"],
  ["mapae", "Mapae Frags"],
] as const;

function Overall({ b, c, ends, onSave, onLevel }: { b: QuanahProgressBoard; c: Character; ends: string; onSave: Save; onLevel: (level: number) => void }) {
  const done = doneShare(b.overall.left, b.overall.total);
  const parts = stretches(b.sections);
  const p = b.progress;
  const now = new Date();
  const days = daysLeft(ends, now);
  const end = finish(b.overall.left, p.hoursADay, ends, now);
  return (
    <section className="block" aria-label="Overall">
      <div className="p-top">
        <div>
          <span className="p-big">{pctText(done)}</span> <span className="muted">complete</span>
        </div>
        <div className="p-stat">
          <b>{hoursText(b.overall.left)}</b>
          <span>{b.overall.total === "never" ? "" : `left of ${hoursText(b.overall.total)}`}</span>
        </div>
        <div className="p-stat" title="9 in 10 players would be done by then">
          <b>{hoursText(b.overall.p90)}</b>
          <span>90%</span>
        </div>
        <div className="p-stat" role="group" aria-label="Time left in the event">
          <b>{days === 0 ? "over" : `${days} ${days === 1 ? "day" : "days"}`}</b>
          <span>{paceText(b.overall.left, ends, now)}</span>
        </div>
        <div className="p-stat" role="group" aria-label="At your own hours">
          <span className="row">
            <Box value={p.hoursADay} label="Hours a day" rule={{ max: 24 }} onCommit={(v) => onSave((p) => ({ ...p, hoursADay: v! }))} /> h a day
          </span>
          <span className={end ? (end.late ? "warn" : "good") : ""}>{end ? `done ${end.text}${end.late ? ", after the event" : ""}` : b.overall.left === "never" ? "never" : p.hoursADay === 0 ? "your own pace" : "—"}</span>
        </div>
      </div>
      <div className="p-hand" role="group" aria-label="On hand">
        <label>
          Level
          <Box value={c.level} label="Level" rule={{ min: QUANAH_LEVEL_MIN, max: 300, whole: true }} onCommit={(v) => onLevel(v!)} />
        </label>
        <label>
          %
          <Box value={p.pct} label="% into the level" rule={{ max: 99.999 }} onCommit={(v) => onSave((p) => ({ ...p, pct: v! }))} />
        </label>
        {ON_HAND.map(([k, name]) => (
          <label key={k}>
            {name}
            <Box value={p[k]} label={`${name} on hand`} rule={HELD} size={k === "crystals" ? "md" : "sm"} onCommit={(v) => onSave((p) => ({ ...p, [k]: v! }))} />
          </label>
        ))}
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
              <i style={{ width: `${drawn(d) * 100}%` }} />
            </span>
            <span className="tiny muted">{leftText(s.left)}</span>
          </button>
        );
      })}
    </div>
  );
}

function Dimensional({ p, onSave }: { p: QuanahProgressInput; onSave: Save }) {
  const setDim = (i: number, c: Partial<QuanahProgressInput["dims"][number]>) => onSave((p) => ({ ...p, dims: p.dims.map((x, j) => (j === i ? { ...x, ...c } : x)) }));
  return (
    <section className="block" aria-label="Dimensional Skills">
      <h2 className="p-h2" title="A side goal: not in % complete">
        Dimensional Skills
      </h2>
      <div className="p-dim">
        {p.dims.map((d, i) => (
          <label key={i}>
            {i < 3 ? (
              <span>{d.name}</span>
            ) : (
              <input key={d.name} className="text-input" aria-label={`Additional skill ${i - 2}`} placeholder={`Additional ${i - 2}`} defaultValue={d.name} maxLength={40} onBlur={(e) => e.target.value.trim() !== d.name && setDim(i, { name: e.target.value.trim() })} />
            )}
            <Box value={d.level} label={`${d.name || `Additional ${i - 2}`} level`} rule={{ max: 10, whole: true }} onCommit={(v) => setDim(i, { level: v! })} />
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

// What a line typed here has in its box.
const TYPED = {
  skills: { label: "Skill lines", max: QUANAH_LINES },
  jewels: { label: "Jewels at max level", max: QUANAH_LINES },
  orbs: { label: "Orbs", max: QUANAH_ORBS },
  mapaeUsed: { label: "Mapae Fragments used", max: 1e9 },
} as const;

function Line({ r, longest, p, onSave }: { r: Row; longest: boolean; p: QuanahProgressInput; onSave: Save }) {
  const [open, setOpen] = useState(false);
  if (r.items) {
    return (
      <>
        <button type="button" className="a-row a-drop" aria-expanded={open} onClick={() => setOpen(!open)}>
          <span>
            <span className="a-car" aria-hidden="true">
              {open ? "▾" : "▸"}
            </span>
            {r.name}
          </span>
          <span className="muted">{r.have}</span>
          <span className="h">{timeText(r.hours)}</span>
        </button>
        {open && (
          <div className="a-items" role="group" aria-label={r.name}>
            {r.items.map((i, k) => (
              // (two lines can differ only in their cost)
              <div key={k} className="a-item">
                <span title={i.of.length > 1 ? i.of.join(", ") : undefined}>{i.name}</span>
                <span className="muted">{i.goal}</span>
                <span className="muted">
                  ~{countText(Math.max(1, Math.round(i.n)))} {UNITS[r.name] ?? ""}
                </span>
                <span className="muted">
                  {costText(i.cost)} {i.fragments ? "Mapae Frags" : "Crystals"}
                </span>
                <span className="h">{timeText(i.hours)}</span>
              </div>
            ))}
          </div>
        )}
      </>
    );
  }
  const t = r.typed && { ...TYPED[r.typed], key: r.typed };
  return (
    <div className={`a-row${longest ? " longest" : ""}`}>
      <span>{r.from ? <Link to={LINK[r.from]}>{r.name}</Link> : r.name}</span>
      <span className="muted">
        {t && <Box value={p[t.key]} label={t.label} rule={{ max: t.max, whole: true }} onCommit={(v) => onSave((p) => ({ ...p, [t.key]: v! }))} />} {r.have}
        {r.done && <span className="tick"> ✓</span>}
        {bossText(r.bosses) && <span className="a-boss"> · {bossText(r.bosses)}</span>}
      </span>
      <span className="h">
        {r.along ? "" : hoursText(r.hours)}
        {r.target !== undefined && <span className="muted"> · {percentileText(r.target)}</span>}
      </span>
    </div>
  );
}
const UNITS: Record<string, string> = { "Star Force": "taps", Potential: "rolls", Flames: "flames" };

function SectionView({ s, i, p, onSave }: { s: Section; i: number; p: QuanahProgressInput; onSave: Save }) {
  const d = doneShare(s.left, s.total);
  const blocks = s.blocks.filter((b) => b.rows.length > 0);
  const size = (h: Hours) => (h === "never" ? Infinity : (h ?? 0));
  // a block whose needs are farmed at once takes its longest one (shown in gold)
  const longest = (b: Section["blocks"][number]) => (b.activity === "Farming" || b.activity === "Battlesim" ? Math.max(...b.rows.map((r) => size(r.hours))) : 0);
  const timed = blocks.filter((b) => b.rows.some((r) => !r.along));
  return (
    <section className="block p-sec" aria-label={`${i + 1}. ${s.title}`}>
      <div className="p-sec-head">
        <h2>
          {i + 1}. {s.title}
        </h2>
        <div className="right">
          <span className="p-bar sm">
            <i style={{ width: `${drawn(d) * 100}%` }} />
          </span>
          <b>{pctText(d)}</b>
          <span>{leftText(s.left)}</span>
        </div>
      </div>
      {timed.length > 1 && (
        <div className="p-sum3">
          {timed.map((b) => (
            <div key={b.activity}>
              <span className={`act ${b.activity}`}>{b.activity}</span>
              <b>{hoursText(b.hours)}</b>
              <span className="tiny muted">{b.p90 !== b.hours ? `90% ${hoursText(b.p90)}` : ""}</span>
            </div>
          ))}
        </div>
      )}
      {blocks.map((b) => (
        <div key={b.activity} className="a-block" role="group" aria-label={b.activity}>
          <div className="a-head">
            <span className={`act ${b.activity}`}>{b.activity}</span>
            {b.where === "Advanced Fields" ? (
              <div className="segmented a-field" role="group" aria-label="Where">
                {QUANAH_FIELDS.map((f) => (
                  <button key={f} type="button" aria-pressed={p.field === f} onClick={() => onSave((p) => ({ ...p, field: f }))}>
                    {f === "a32" ? "3-2" : "3-3"}
                  </button>
                ))}
              </div>
            ) : (
              <span className="tiny muted">{b.where}</span>
            )}
            {timed.includes(b) && <b>{hoursText(b.hours)}</b>}
          </div>
          {b.rows.map((r, j) => (
            // (a boss can have two lines: the first and the second of its name)
            <Line key={`${r.name}-${b.rows.slice(0, j).filter((x) => x.name === r.name).length}`} r={r} longest={size(r.hours) > 0 && size(r.hours) === longest(b)} p={p} onSave={onSave} />
          ))}
        </div>
      ))}
      {s.key === "s1" && (
        <label className="tiny muted">
          18/18's hours <Box value={p.skillHours} label="18/18's hours" rule={{ max: 10_000 }} onCommit={(v) => onSave((p) => ({ ...p, skillHours: v! }))} />
        </label>
      )}
    </section>
  );
}

export function QuanahProgressPage() {
  const q = useQuanah();
  const c = q.data?.character ?? null;
  const board = useQuanahProgress(c !== null);
  const save = useSaveQuanahProgress();
  const saveChar = useSaveQuanahCharacter();
  const b = board.data;
  // the section to show: the first not done, until one's picked
  const [pick, setPick] = useState<string | null>(null);
  const first = b?.sections.find((s) => drawn(doneShare(s.left, s.total)) < 1)?.key ?? b?.sections[0]?.key ?? "s1";
  const shown = pick ?? first;
  const onSave = save.change;
  const error = q.error ?? board.error ?? save.error ?? saveChar.error;
  return (
    <div className="q-stack">
      <h1 className="visually-hidden">Quanah Progress</h1>
      {error && (
        <p className="error block" role="alert">
          {error.message}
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
          <Overall b={b} c={c} ends={q.data!.ends} onSave={onSave} onLevel={(level) => saveChar.mutate({ name: c.name, job: c.job, level, arcane: c.arcane, dawn: c.dawn })} />
          <div className="p-split">
            <div className="q-stack">
              <SectionNav b={b} pick={shown} onPick={setPick} />
              <Dimensional p={b.progress} onSave={onSave} />
            </div>
            {b.sections.map((s, i) => (s.key === shown ? <SectionView key={s.key} s={s} i={i} p={b.progress} onSave={onSave} /> : null))}
          </div>
          <p className="tiny muted">
            "—": not typed in <Link to="/event/quanah/settings">Settings</Link> yet. "never": a rate there is 0.
          </p>
        </>
      )}
    </div>
  );
}
