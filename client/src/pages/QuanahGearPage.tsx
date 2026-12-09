import { CLASSES, POTENTIAL_RANKS, QUANAH_BUILDS, QUANAH_LEVEL_MIN, type QuanahCharacterInput, type QuanahItemInput } from "@miku/shared";
import { Fragment, type ReactNode, useEffect, useState } from "react";
import { useDeleteQuanahCharacter, useQuanah, useQuanahOptions, useSaveQuanahCharacter, useSaveQuanahItem } from "../api/hooks";
import type { QuanahBoard, QuanahItemView } from "../api/types";
import { Stars } from "../components/GearDetails";
import { lineChoices, rankName, toggleFlame, withRank } from "../lib/gearDetails";
import { draftOf, fitPotential, flameText, groupCount, isDirty, potentialText, ringText, skillShort, starsText, toSave } from "../lib/quanah";

// Event World: Quanah's Gear tab (v6.0.0, event mode; layout B of five mockups, tempdata/v60/mockups/):
// the one Quanah character, then a table per section (In Quanah, Post Quanah), a row per item; a row
// opens its editor under it. Hours, Crystals and Mapae Fragments show "—": v6.1.0 works them out by section, on
// the Progress page (by item: still to decide, PLAN.md v6.2.0).

const NEW: QuanahCharacterInput = { name: "", job: "Night Lord", level: QUANAH_LEVEL_MIN, build: "EU", arcane: false, dawn: false, wseBoss: false };
const SUB = {
  in: "Everything used while in Quanah. Libae's gear is lost at the leap; the rest leaves with you.",
  post: "For after the leap.",
} as const;
const DASH = "—";

// The hours left and what's still needed, by item: not yet (the Progress page has them by section).
function Sums() {
  return (
    <span className="q-sum" title="Not worked out by item yet: the Progress tab has the hours by section">
      <b>{DASH} h</b>
      <span>
        {DASH} <span className="muted">Crystals</span>
      </span>
      <span>
        {DASH} <span className="muted">Mapae Fragments</span>
      </span>
    </span>
  );
}

function CharacterForm({ start, onSave, saving, error, onDelete, children }: { start: QuanahCharacterInput; onSave: (c: QuanahCharacterInput) => void; saving: boolean; error: string | null; onDelete?: () => void; children?: ReactNode }) {
  const [c, setC] = useState(start);
  const [asking, setAsking] = useState(false);
  // (by its contents: the page gives a new object each time it draws, which mustn't drop what's typed)
  const startKey = JSON.stringify(start);
  useEffect(() => setC(start), [startKey]);
  const changed = JSON.stringify(c) !== JSON.stringify(start);
  const set = (p: Partial<QuanahCharacterInput>) => setC((x) => ({ ...x, ...p }));
  return (
    <section className="block" aria-label="Quanah character">
      <div className="q-char">
        <label className="field">
          Name
          <input className="text-input" aria-label="Name" value={c.name} maxLength={12} onChange={(e) => set({ name: e.target.value })} />
        </label>
        <label className="field">
          Class
          <select aria-label="Class" value={c.job} disabled={Boolean(onDelete)} title={onDelete ? "The class can't change: delete the character and make it again" : undefined} onChange={(e) => set({ job: e.target.value as QuanahCharacterInput["job"] })}>
            {CLASSES.map((j) => (
              <option key={j}>{j}</option>
            ))}
          </select>
        </label>
        <label className="field">
          Level
          <input className="text-input count" type="number" aria-label="Level" min={QUANAH_LEVEL_MIN} max={300} value={c.level} onChange={(e) => set({ level: Math.floor(Number(e.target.value) || 0) })} />
        </label>
        <div className="field">
          Build
          <div className="segmented" role="group" aria-label="Build">
            {QUANAH_BUILDS.map((b) => (
              <button key={b} type="button" aria-pressed={c.build === b} onClick={() => set({ build: b })}>
                {b}
              </button>
            ))}
          </div>
        </div>
        <div className="row">
          <button type="button" className="btn" disabled={!changed || saving || c.name.trim() === ""} onClick={() => onSave(c)}>
            {onDelete ? "Save" : "Make my Quanah character"}
          </button>
          {onDelete && (
            <button type="button" className="btn ghost" disabled={!changed} onClick={() => setC(start)}>
              Cancel
            </button>
          )}
          {onDelete && !asking && (
            <button type="button" className="btn quiet" onClick={() => setAsking(true)}>
              Delete…
            </button>
          )}
          {onDelete && asking && (
            <span className="q-ask" role="group" aria-label="Delete the Quanah character?">
              <span className="small">Delete {start.name} and all of its gear?</span>
              <button type="button" className="btn" onClick={onDelete}>
                Delete
              </button>
              <button type="button" className="btn ghost" onClick={() => setAsking(false)}>
                Keep
              </button>
            </span>
          )}
        </div>
      </div>
      {children}
      {error && <p className="error small">{error}</p>}
      {!onDelete && <p className="tiny muted">One Quanah character, typed by hand (it isn't in Nexon's rankings, and only shows in event mode).</p>}
    </section>
  );
}

function Editor({ item, onClose }: { item: QuanahItemView; onClose: () => void }) {
  const [d, setD] = useState<QuanahItemInput>(() => draftOf(item));
  // a new draft only for another item or what's saved changing (a reload of the board mustn't drop edits)
  const savedKey = `${item.key}|${JSON.stringify(item.saved)}`;
  useEffect(() => setD(draftOf(item)), [savedKey]);
  const opts = useQuanahOptions(item.key, { level: item.levelBox ? d.level : undefined, att: item.attBox ? d.att : undefined });
  const save = useSaveQuanahItem();
  const o = opts.data;
  // new options (the Mapae's level changed): the draft's lines fitted to them
  useEffect(() => {
    if (o) setD((x) => (JSON.stringify(fitPotential(x.potential, o.potential)) === JSON.stringify(x.potential) ? x : { ...x, potential: fitPotential(x.potential, o.potential) }));
  }, [o]);
  const dirty = isDirty(d, item);
  const set = (p: Partial<QuanahItemInput>) => setD((x) => ({ ...x, ...p }));
  const acts = (
    <div className="row">
      <button type="button" className="btn" disabled={!dirty || save.isPending} onClick={() => save.mutate({ key: item.key, item: toSave(d, item) })}>
        Save
      </button>
      <button type="button" className="btn ghost" disabled={!dirty} onClick={() => setD(draftOf(item))}>
        Cancel
      </button>
      <span className={dirty ? "small gold" : "tiny muted"}>{dirty ? "Unsaved changes" : "Saved"}</span>
      <button type="button" className="btn quiet tight" onClick={onClose}>
        Close
      </button>
      {save.error && <span className="error small">{save.error.message}</span>}
    </div>
  );
  if (item.ring) {
    return (
      <div className="q-ed">
        <h3>{item.name}</h3>
        <div className="segmented" role="group" aria-label="Ring level">
          {([0, 4, 5] as const).map((l) => (
            <button key={l} type="button" aria-pressed={(d.ring ?? 0) === l} onClick={() => set({ ring: l, have: l > 0 })}>
              {ringText(l)}
            </button>
          ))}
        </div>
        {acts}
      </div>
    );
  }
  const rank = d.potential?.rank;
  return (
    <div className="q-ed">
      <h3>{item.name}</h3>
      <div className="meta row">
        <span>Lv. {item.levelBox ? d.level : item.level}</span>
        {item.starMax > 0 && <span>up to {item.starMax}★</span>}
        <label className="small">
          <input type="checkbox" aria-label="Obtained" checked={d.have} onChange={(e) => set({ have: e.target.checked })} /> Obtained
        </label>
        {item.levelBox && (
          <label className="small">
            Item level <input className="text-input count" type="number" aria-label="Item level" min={1} max={300} value={d.level ?? item.level} onChange={(e) => set({ level: Math.max(1, Math.min(300, Math.floor(Number(e.target.value) || 1))) })} />
            {!item.levelConfirmed && <span className="q-unconf"> unconfirmed (Lv. 140 assumed)</span>}
          </label>
        )}
        {item.attBox && (
          <label className="small">
            Its own ATT <input className="text-input count" type="number" aria-label="Weapon attack" min={0} max={2000} value={d.att ?? 0} onChange={(e) => set({ att: Math.max(0, Math.min(2000, Math.floor(Number(e.target.value) || 0))) })} />
            <span className="tiny muted"> (its attack flames are a share of it)</span>
          </label>
        )}
      </div>
      {!o ? (
        <p className="small muted">Loading…</p>
      ) : (
        <div className="q-ed-grid">
          <div>
            {item.starMax > 0 ? (
              <>
                <h4>Stars</h4>
                <Stars value={d.stars} min={0} max={item.starMax} onChange={(n) => set({ stars: n })} />
                <div className="tiny muted">
                  {d.stars}★ of {item.starMax}
                </div>
              </>
            ) : (
              <p className="tiny muted">Takes no stars in Quanah.</p>
            )}
            {o.potential && (
              <>
                <h4>Potential</h4>
                <div className="q-pot">
                  <label>
                    <span>Rank</span>
                    <select aria-label="Rank" value={rank ?? ""} onChange={(e) => set({ potential: e.target.value ? withRank(d.potential, e.target.value as (typeof POTENTIAL_RANKS)[number], o) : null })}>
                      <option value="">None</option>
                      {POTENTIAL_RANKS.map((r) => (
                        <option key={r} value={r}>
                          {rankName(r)}
                        </option>
                      ))}
                    </select>
                  </label>
                  {rank &&
                    [0, 1, 2].map((i) => (
                      <label key={i}>
                        <span>Line {i + 1}</span>
                        <select aria-label={`Line ${i + 1}`} value={d.potential!.lines[i] ?? ""} onChange={(e) => set({ potential: { rank, lines: d.potential!.lines.map((l, j) => (j === i ? e.target.value || null : l)) } })}>
                          <option value="">—</option>
                          {lineChoices(o, rank, i).map((l) => (
                            <option key={l}>{l}</option>
                          ))}
                        </select>
                      </label>
                    ))}
                </div>
              </>
            )}
            {item.skills && o.skills && (
              <>
                <h4>Skill lines</h4>
                <div className="q-pot">
                  {[0, 1, 2].map((i) => (
                    <label key={i}>
                      <span>Skill {i + 1}</span>
                      <select aria-label={`Skill line ${i + 1}`} value={d.skills?.[i] ?? ""} onChange={(e) => set({ skills: (d.skills ?? [null, null, null]).map((s, j) => (j === i ? e.target.value || null : s)) })}>
                        <option value="">—</option>
                        {o.skills!.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
                <h4>Jewels</h4>
                <label className="small">
                  Max-level jewels{" "}
                  <select aria-label="Max-level jewels" value={d.jewels ?? 0} onChange={(e) => set({ jewels: Number(e.target.value) })}>
                    {[0, 1, 2, 3].map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>{" "}
                  of 3
                </label>
                <p className="tiny muted">Assumes the right jewels for the build (each socket's colour and level: a later version).</p>
              </>
            )}
          </div>
          {o.flames.length > 0 && (
            <div>
              <h4>Flames</h4>
              <table className="flames q-flames">
                <thead>
                  <tr>
                    <th />
                    {[1, 2, 3, 4, 5, 6, 7].filter((t) => o.flames.some((r) => r.values[t - 1] !== null)).map((t) => (
                      <th key={t}>T{t}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {o.flames.map((r) => (
                    <tr key={r.stat}>
                      <th scope="row">{r.stat}</th>
                      {r.values.map((v, t) =>
                        o.flames.some((x) => x.values[t] !== null) ? (
                          <td key={t}>
                            {v !== null && (
                              <button type="button" className="flame" aria-pressed={d.flames[r.stat] === t + 1} aria-label={`${r.stat} tier ${t + 1}`} onClick={() => set({ flames: toggleFlame(d.flames, r.stat, t + 1) })}>
                                {v}
                              </button>
                            )}
                          </td>
                        ) : null,
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      {acts}
    </div>
  );
}

function ItemTable({ board, section }: { board: QuanahBoard; section: QuanahBoard["sections"][number] }) {
  const [open, setOpen] = useState<string | null>(null);
  const build = new Set<string>(board.build?.lines.map((l) => l.skill));
  return (
    <div className="table-scroll">
      <table className="q-table">
        <thead>
          <tr>
            <th aria-label="Picture" />
            <th>Item</th>
            <th>Lv.</th>
            <th>Stars</th>
            <th>Potential</th>
            <th>Flame score</th>
            <th>Skill lines</th>
            <th>Jewels</th>
            <th>Hours left</th>
          </tr>
        </thead>
        <tbody>
          {section.groups.map((g) => (
            <Fragment key={g.key}>
              <tr className="grp">
                <td colSpan={9}>
                  {g.title} {groupCount(g.key, g.items) && <span className="cnt">· {groupCount(g.key, g.items)}</span>}
                  {g.key === "wse" && <span className="tiny muted"> · weapon: Libae's (W)</span>}
                </td>
              </tr>
              {g.items.map((i) => {
                const p = potentialText(i);
                return (
                  <Fragment key={i.key}>
                    <tr className={`item${open === i.key ? " q-picked" : ""}`} onClick={() => setOpen(open === i.key ? null : i.key)}>
                      <td>
                        <span className={`gear-icon${i.saved.have ? "" : " missing"}${p ? ` rank-border-${p.rank}` : ""}`}>
                          {i.icon ? <img src={i.icon} alt="" loading="lazy" /> : <span className="letter">{i.letter ?? i.name[0]}</span>}
                          {i.saved.have && i.saved.stars > 0 && <span className="icon-stars">{i.saved.stars}★</span>}
                        </span>
                      </td>
                      <td>
                        <button type="button" className="link-btn" aria-expanded={open === i.key}>
                          {i.name}
                        </button>
                        {!i.saved.have && <span className="chip no">not yet</span>}
                      </td>
                      <td>{i.levelBox ? (i.saved.level ?? i.level) : i.level}</td>
                      <td>{starsText(i)}</td>
                      <td>
                        {i.ring ? (
                          ringText(i.saved.ring)
                        ) : p ? (
                          <span title={`${i.lines.lines} line(s) that count${i.lines.prime ? `, ${i.lines.prime} prime` : ""}`}>
                            <span className={`rank-${p.rank}`}>{p.rank[0]!.toUpperCase()}</span> <span className="dots">{p.dots.map((on, k) => <span key={k} className={on ? "" : "off"}>●</span>)}</span>
                          </span>
                        ) : (
                          DASH
                        )}
                      </td>
                      <td>{flameText(i)}</td>
                      <td>
                        {i.skills &&
                          (i.saved.skills ?? [null, null, null]).map((s, k) => (
                            <span key={k} className={`chip ${s && build.has(s) ? "ok" : "no"}`}>
                              {s ? skillShort(s) : DASH}
                            </span>
                          ))}
                      </td>
                      <td>{i.skills ? `${i.saved.jewels ?? 0} / 3` : ""}</td>
                      <td className="muted">{DASH}</td>
                    </tr>
                    {open === i.key && (
                      <tr className="q-edit-row">
                        <td colSpan={9}>
                          <Editor item={i} onClose={() => setOpen(null)} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function QuanahGearPage() {
  const q = useQuanah();
  const saveChar = useSaveQuanahCharacter();
  const del = useDeleteQuanahCharacter();
  const b = q.data;
  const c = b?.character ?? null;
  const toggle = (p: Partial<QuanahCharacterInput>) => c && saveChar.mutate({ name: c.name, job: c.job, level: c.level, build: c.build, arcane: c.arcane, dawn: c.dawn, wseBoss: c.wseBoss, ...p });
  return (
    <div className="q-stack">
      <h1 className="visually-hidden">Quanah Gear</h1>
      {q.isPending && <p className="notice block">Loading…</p>}
      {q.error && <p className="error block">{q.error.message}</p>}
      {b && !c && <CharacterForm start={NEW} saving={saveChar.isPending} error={saveChar.error?.message ?? null} onSave={(x) => saveChar.mutate(x)} />}
      {b && c && (
        <>
          <CharacterForm start={{ name: c.name, job: c.job, level: c.level, build: c.build, arcane: c.arcane, dawn: c.dawn, wseBoss: c.wseBoss }} saving={saveChar.isPending} error={saveChar.error?.message ?? null} onSave={(x) => saveChar.mutate(x)} onDelete={() => del.mutate()}>
            {b.build && (
              <p className="tiny muted q-buildline">
                {c.build} build: {b.build.have} / 18 lines ({b.build.lines.map((l) => `${skillShort(l.skill)} ${l.have}/${l.need}`).join(" · ")})
              </p>
            )}
          </CharacterForm>
          <div className="q-total" title="Not worked out by item yet: the Progress tab has the hours by section">
            Total to finish <Sums />
          </div>
          {b.sections.map((s) => (
            <section key={s.key} className="block q-sec" aria-label={s.title}>
              <div className="page-head">
                <div>
                  <h2>{s.title}</h2>
                  <div className="tiny muted">{SUB[s.key as keyof typeof SUB]}</div>
                </div>
                <Sums />
                <div className="q-toggles">
                  <span className="tiny muted">Show:</span>
                  {s.key === "in" ? (
                    <>
                      <button type="button" className="q-toggle" aria-pressed={c.dawn} onClick={() => toggle({ dawn: !c.dawn })}>
                        Dawn
                      </button>
                      <button type="button" className="q-toggle" aria-pressed={c.wseBoss} title="Weapon, secondary and emblem: count Boss Damage % lines too (ATT % only otherwise)" onClick={() => toggle({ wseBoss: !c.wseBoss })}>
                        Boss % counts
                      </button>
                    </>
                  ) : (
                    <button type="button" className="q-toggle" aria-pressed={c.arcane} onClick={() => toggle({ arcane: !c.arcane })}>
                      Arcane
                    </button>
                  )}
                </div>
              </div>
              <ItemTable board={b} section={s} />
            </section>
          ))}
        </>
      )}
    </div>
  );
}
