import { CLASSES, POTENTIAL_RANKS, QUANAH_LEVEL_MIN, QUANAH_MODE_FROM, QUANAH_SAFEST, type QuanahCharacterInput, type QuanahItemInput } from "@miku/shared";
import { Fragment, useEffect, useState } from "react";
import { useDeleteQuanahCharacter, useQuanah, useQuanahOptions, useQuanahProgress, useQuanahStarForce, useSaveQuanahCharacter, useSaveQuanahItem, useSaveQuanahProgress } from "../api/hooks";
import type { QuanahBoard, QuanahItemView, QuanahProgressBoard } from "../api/types";
import { Stars } from "../components/GearDetails";
import { Box } from "../components/QuanahBox";
import { lineChoices, rankName, toggleFlame, withRank } from "../lib/gearDetails";
import { copiesNeeded, copiesText, costText, countText, draftOf, fitPotential, flameText, groupCount, isDirty, needSum, potentialText, ringText, starsText, toFarmText, toSave, wayShort } from "../lib/quanah";
import { timeText } from "../lib/quanahProgress";

// Event World: Quanah's Gear tab (v6.0.0, event mode; layout B of five mockups, tempdata/v60/mockups/):
// the one Quanah character, then a table per section (In Quanah, Post Quanah), a row per item; a row
// opens its editor under it. v6.2.0: how each item is starred and its copies; what each one still takes over
// every stage (Crystals, the time upgrading), from the Progress page's plan.

const NEW: QuanahCharacterInput = { name: "", job: "Night Lord", level: QUANAH_LEVEL_MIN, arcane: false, dawn: false };
const SUB = {
  in: "Everything used while in Quanah. Libae's gear is lost at the leap; the rest leaves with you.",
  post: "For after the leap.",
} as const;
const DASH = "—";

type Needs = QuanahProgressBoard["items"];

// What items still take together, every stage's: the hours upgrading, the Crystals and the Mapae Fragments.
function Sums({ items, needs }: { items: QuanahItemView[]; needs: Needs | undefined }) {
  const s = needs && needSum(items.map((i) => i.key), needs);
  return (
    <span className="q-sum" title="Still to do: the time upgrading (the farming is on the Progress tab), and what it costs">
      <b>{s ? timeText(s.hours) : DASH}</b>
      <span>
        {s ? costText(s.crystals) : DASH} <span className="muted">Crystals</span>
      </span>
      <span>
        {s ? costText(s.mapae) : DASH} <span className="muted">Mapae Fragments</span>
      </span>
    </span>
  );
}

// How the item is starred (v6.2.0, the owner: a row a star, in the editor's own look): a way to tap at each star from
// 15★, with what it costs to 22★ and the copies its booms use up, worked out as they're picked.
function StarTable({ item, d, set }: { item: QuanahItemView; d: QuanahItemInput; set: (p: Partial<QuanahItemInput>) => void }) {
  const modes = d.modes ?? item.modes;
  const t = useQuanahStarForce(item.key, d.have ? d.stars : 0, modes);
  const run = t.data?.run;
  const all = (way: number) => set({ modes: modes.map(() => way) });
  const need = run ? copiesNeeded(d.have, run.booms) : null;
  return (
    <>
      <h4 className="q-sfh">
        <span>Star Force to 22★</span>
        <span className="row">
          <button type="button" className="q-small" onClick={() => all(QUANAH_SAFEST)}>
            Safest
          </button>
          <button type="button" className="q-small" onClick={() => all(0)}>
            No Safeguard
          </button>
        </span>
      </h4>
      {t.error && <p className="error small">{t.error.message}</p>}
      {t.data && (
        <>
          <table className="flames q-sft">
            <thead>
              <tr>
                <th />
                <th>Mode</th>
                <th>Success</th>
                <th>Boom</th>
                <th>{item.key === "mapae" ? "Fragments" : "Crystals"}</th>
              </tr>
            </thead>
            <tbody>
              {t.data.stars.map(({ star, ways }) => {
                const j = star - QUANAH_MODE_FROM;
                const w = ways[modes[j]!]!;
                return (
                  <tr key={star}>
                    <th scope="row">{star}★</th>
                    <td>
                      {ways.map((x, i) => (
                        <button key={x.name} type="button" className="flame" aria-pressed={modes[j] === i} aria-label={`${star}★: ${x.name}`} title={x.name} onClick={() => set({ modes: modes.map((m, k) => (k === j ? i : m)) })}>
                          {wayShort(x.name)}
                        </button>
                      ))}
                    </td>
                    <td>{(w.success * 100).toFixed(1)}%</td>
                    <td>{(w.boom * 100).toFixed(1)}%</td>
                    <td>{costText(w.cost)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {item.spares && (
            <label className="small q-copies">
              Copies
              <input className="text-input count" type="number" aria-label="Copies on hand" min={0} max={10_000} value={d.copies ?? 0} onChange={(e) => set({ copies: Math.max(0, Math.min(10_000, Math.floor(Number(e.target.value) || 0))) })} />{" "}
              <span className="muted">/ {need === null ? DASH : countText(need)}</span>
            </label>
          )}
          <div className="tiny muted" role="status">
            {run ? `${costText(run.cost)} ${item.key === "mapae" ? "Mapae Fragments" : "Crystals"} · ${run.booms.toFixed(1)} booms` : ""}
            {item.spares && need !== null && toFarmText(need, d.copies ?? 0) && ` · ${toFarmText(need, d.copies ?? 0)}`}
          </div>
        </>
      )}
    </>
  );
}

function CharacterForm({ start, onSave, saving, error, onDelete }: { start: QuanahCharacterInput; onSave: (c: QuanahCharacterInput) => void; saving: boolean; error: string | null; onDelete?: () => void }) {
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
            {item.bossBox && (
              <>
                <h4>Double prime</h4>
                <div className="row small">
                  <div className="segmented" role="group" aria-label="Double prime lines">
                    <button type="button" aria-pressed={!d.bossMax} onClick={() => set({ bossMax: 0 })}>
                      ATT only
                    </button>
                    <button type="button" aria-pressed={Boolean(d.bossMax)} onClick={() => set({ bossMax: d.bossMax || 1 })}>
                      ATT and Boss
                    </button>
                  </div>
                  {Boolean(d.bossMax) && (
                    <label>
                      at most{" "}
                      <select aria-label="Most Boss lines" value={d.bossMax} onChange={(e) => set({ bossMax: Number(e.target.value) })}>
                        {[1, 2, 3].map((n) => (
                          <option key={n}>{n}</option>
                        ))}
                      </select>{" "}
                      / 3 Boss
                    </label>
                  )}
                </div>
              </>
            )}
            {item.starMax > 0 && <StarTable item={item} d={d} set={set} />}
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

// The Eternal boxes on hand (v6.2.0), each any of its pieces: the normal one, and the rarer one (none of its pieces shown
// with Arcane on).
function Boxes({ items }: { items: QuanahItemView[] }) {
  const progress = useQuanahProgress(true);
  const save = useSaveQuanahProgress();
  const p = progress.data?.progress;
  if (!p) return null;
  const rare = items.some((i) => i.key === "eternal-gloves");
  const rule = { max: 10_000, whole: true };
  return (
    <span className="q-boxes">
      {" "}
      · boxes: hat / top / bottom / shoulder <Box value={p.boxes} label="Eternal boxes on hand: hat, top, bottom or shoulder" rule={rule} onCommit={(v) => save.change((p) => ({ ...p, boxes: v! }))} />
      {rare && (
        <>
          {" "}
          · gloves / cape / shoes <Box value={p.rareBoxes} label="Eternal boxes on hand: gloves, cape or shoes" rule={rule} onCommit={(v) => save.change((p) => ({ ...p, rareBoxes: v! }))} />
        </>
      )}
      {save.error && <span className="error"> {save.error.message}</span>}
    </span>
  );
}

function ItemTable({ section, needs }: { section: QuanahBoard["sections"][number]; needs: Needs | undefined }) {
  const [open, setOpen] = useState<string | null>(null);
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
            <th title="On hand / what starring it takes on average">Copies</th>
            <th>Crystals</th>
            <th title="The time upgrading it (the farming is on the Progress tab)">Upgrading</th>
          </tr>
        </thead>
        <tbody>
          {section.groups.map((g) => (
            <Fragment key={g.key}>
              <tr className="grp">
                <td colSpan={9}>
                  {g.title} {groupCount(g.key, g.items) && <span className="cnt">· {groupCount(g.key, g.items)}</span>}
                  {g.key === "wse" && <span className="tiny muted"> · weapon: Libae's (W)</span>}
                  {g.key === "eternal" && <Boxes items={g.items} />}
                </td>
              </tr>
              {g.items.map((i) => {
                const p = potentialText(i);
                const need = needs?.[i.key];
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
                      <td>{needs ? copiesText(i, need?.booms ?? 0) : DASH}</td>
                      <td>{need ? `${costText(need.cost)}${i.key === "mapae" ? " Frags" : ""}` : DASH}</td>
                      <td>{need ? timeText(need.hours) : needs && !i.ring && i.saved.have ? "done" : DASH}</td>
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
  const toggle = (p: Partial<QuanahCharacterInput>) => c && saveChar.mutate({ name: c.name, job: c.job, level: c.level, arcane: c.arcane, dawn: c.dawn, ...p });
  const needs = useQuanahProgress(c !== null).data?.items;
  return (
    <div className="q-stack">
      <h1 className="visually-hidden">Quanah Gear</h1>
      {q.isPending && <p className="notice block">Loading…</p>}
      {q.error && <p className="error block">{q.error.message}</p>}
      {b && !c && <CharacterForm start={NEW} saving={saveChar.isPending} error={saveChar.error?.message ?? null} onSave={(x) => saveChar.mutate(x)} />}
      {b && c && (
        <>
          <CharacterForm start={{ name: c.name, job: c.job, level: c.level, arcane: c.arcane, dawn: c.dawn }} saving={saveChar.isPending} error={saveChar.error?.message ?? null} onSave={(x) => saveChar.mutate(x)} onDelete={() => del.mutate()} />
          <div className="q-total">
            Total to upgrade <Sums items={b.sections.flatMap((s) => s.groups.flatMap((g) => g.items))} needs={needs} />
          </div>
          {b.sections.map((s) => (
            <section key={s.key} className="block q-sec" aria-label={s.title}>
              <div className="page-head">
                <div>
                  <h2>{s.title}</h2>
                  <div className="tiny muted">{SUB[s.key as keyof typeof SUB]}</div>
                </div>
                <Sums items={s.groups.flatMap((g) => g.items)} needs={needs} />
                <div className="q-toggles">
                  <span className="tiny muted">Show:</span>
                  {s.key === "in" ? (
                    <button type="button" className="q-toggle" aria-pressed={c.dawn} onClick={() => toggle({ dawn: !c.dawn })}>
                      Dawn
                    </button>
                  ) : (
                    <button type="button" className="q-toggle" aria-pressed={c.arcane} onClick={() => toggle({ arcane: !c.arcane })}>
                      Arcane
                    </button>
                  )}
                </div>
              </div>
              <ItemTable section={s} needs={needs} />
            </section>
          ))}
        </>
      )}
    </div>
  );
}
