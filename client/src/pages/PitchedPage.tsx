import { PITCHED_CRYSTALS_MAX, type PitchedHow, worldName } from "@miku/shared";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { keys, useAddPitchedClear, useAddPitchedDrop, usePitchedGrid, usePitchedLog, useRefreshStatus, useRemovePitchedClear, useRemovePitchedDrop, useSetPitchedCrystals, useSetPitchedItem, useSettings, useUntickPitched, useUpdateSettings } from "../api/hooks";
import type { PitchedColumn, PitchedGrid, PitchedLogView, PitchedRow, PitchedWeek } from "../api/types";
import { Avatar } from "../components/Avatar";
import { useResetClock } from "../components/useResetClock";
import { WorldSwitcher } from "../components/WorldSwitcher";
import { utcDay } from "../lib/countdown";
import { bossGroups, clearCount, clearName, dayLabel, daysOf, detailsSet, dropNames, dropOffers, dropSources, HOW_LABELS, howOptions, ownedText, weekLabel } from "../lib/pitched";

type View = "grid" | "log";
const today = () => utcDay(new Date());

// Closes on Escape (a popover, menu or dialog); not while `active` is false (a question asked over it
// takes the Escape).
function useEscape(onClose: () => void, active = true) {
  const close = useRef(onClose);
  close.current = onClose;
  const on = useRef(active);
  on.current = active;
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && on.current && close.current();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
}

// A box drawn over the page at a spot on screen (at the page's top level: lists that scroll, or a
// blurred section, would clip or shift it), while it's open: closed by Escape, by a click outside it
// (its own toggle buttons, marked data-floating, handle themselves), or by the page scrolling under it
// (not by scrolling inside it). `active` false: a question asked over it has these.
function useFloating(onClose: () => void, selector: string, active = true) {
  useEscape(onClose, active);
  const close = useRef(onClose);
  close.current = onClose;
  const on = useRef(active);
  on.current = active;
  useEffect(() => {
    const inside = (e: Event) => e.target instanceof Element && e.target.closest(`${selector}, [data-floating]`);
    const scrolled = (e: Event) => on.current && !(e.target instanceof Element && e.target.closest(selector)) && close.current();
    const pressed = (e: Event) => on.current && !inside(e) && close.current();
    window.addEventListener("scroll", scrolled, true);
    window.addEventListener("mousedown", pressed);
    return () => {
      window.removeEventListener("scroll", scrolled, true);
      window.removeEventListener("mousedown", pressed);
    };
  }, [selector]);
}
// The window's width without its scrollbar (fixed boxes are placed inside it).
const viewWidth = () => document.documentElement.clientWidth;

// A floating menu at a spot on screen (the log's + Drop and clear list).
function Floating({ at, label, role, onClose, children }: { at: { top: number; right: number }; label: string; role: "menu" | "list"; onClose: () => void; children: React.ReactNode }) {
  useFloating(onClose, ".pitched-menu");
  return createPortal(
    <div className="pitched-menu" style={at} role={role} aria-label={label}>
      {children}
    </div>,
    document.body,
  );
}

// The page's own "are you sure?" (not the browser's, which freezes the page): Escape, Cancel or a
// click outside it say no.
function Confirm({ title, text, yes, onYes, onClose }: { title: string; text: string; yes: string; onYes: () => void; onClose: () => void }) {
  useEscape(onClose);
  // drawn at the page's top level, so it darkens the whole page (the details box it's asked from too)
  // and sits over everything: inside that box, the box stayed on top of it
  return createPortal(
    <div className="modal-back pitched-ask" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="pitched-dialog" role="alertdialog" aria-label={title}>
        <h3>{title}</h3>
        <p className="small">{text}</p>
        <div className="pitched-row end">
          <button type="button" className="btn ghost" onClick={onClose} autoFocus>
            Cancel
          </button>
          <button type="button" className="btn" onClick={() => { onYes(); onClose(); }}>
            {yes}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

// A whole-number box that saves when you leave it or press Enter. An emptied box, a number past what
// can be saved, or one the server refuses is put back to the saved count.
function CrystalBox({ value, name, onCommit }: { value: number; name: string; onCommit: (n: number, revert: () => void) => void }) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  const revert = () => setText(String(value));
  const commit = () => {
    const n = Math.floor(Number(text));
    if (text.trim() !== "" && Number.isFinite(n) && n >= 0 && n <= PITCHED_CRYSTALS_MAX && n !== value) onCommit(n, revert);
    else revert();
  };
  return (
    <label className="pitched-cry">
      <input type="number" min={0} max={PITCHED_CRYSTALS_MAX} className="text-input count" aria-label={`${name}'s Pitched Whisper Crystals`} value={text} onChange={(e) => setText(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()} />
      <span className="muted small">Crystals</span>
    </label>
  );
}

// A ticked item's details: the day it was got, how, and for a drop which boss. Untick asks first
// when details were set by hand.
function Details({ row, col, at, onClose }: { row: PitchedRow; col: PitchedColumn; at: { top: number; left: number }; onClose: () => void }) {
  const cell = row.items[col.id]!;
  const o = cell.owned!;
  const sources = dropSources(col);
  const [day, setDay] = useState(o.day);
  const [how, setHow] = useState<PitchedHow | "">(o.how ?? "");
  const [source, setSource] = useState(o.difficulty ? `${o.boss}:${o.difficulty}` : `${sources[0]!.boss}:${sources[0]!.difficulty}`);
  const save = useSetPitchedItem();
  const untick = useUntickPitched();
  const [asking, setAsking] = useState(false);
  // over the page where the box was (the table scrolls sideways, which would clip it); while its
  // question is open, the question has Escape, clicks and scrolling
  useFloating(onClose, ".pitched-pop, .pitched-ask", !asking);
  const [boss, difficulty] = source.split(":") as [string, PitchedColumn["difficulties"][number]];
  const onSave = () =>
    save.mutate({ id: row.id, item: col.id, details: how === "drop" ? { day, how, boss, difficulty } : { day, how: how || null } }, { onSuccess: onClose });
  const doUntick = () => untick.mutate({ id: row.id, item: col.id }, { onSuccess: onClose });
  // details set by hand would be lost: ask first
  const onUntick = () => (o.byHand ? setAsking(true) : doUntick());
  return createPortal(
    <div className="pitched-pop" role="dialog" aria-label={`${cell.version.name}: details`} style={at}>
      <h3>
        {cell.version.icon && <img className="item-icon" src={cell.version.icon} alt="" />}
        {cell.version.name}
      </h3>
      <span className="muted small">{row.name}</span>
      <label className="pitched-field">
        Got it on
        <input type="date" className="text-input" value={day} max={today()} onChange={(e) => setDay(e.target.value)} />
      </label>
      <label className="pitched-field">
        How
        <select className="text-input" value={how} onChange={(e) => setHow(e.target.value as PitchedHow | "")}>
          <option value="">Not said</option>
          {howOptions(row.byHand).map((h) => (
            <option key={h} value={h}>
              {HOW_LABELS[h]}
            </option>
          ))}
        </select>
      </label>
      {how === "drop" && (
        <label className="pitched-field">
          Which boss
          <select className="text-input" value={source} onChange={(e) => setSource(e.target.value)}>
            {sources.map((s) => (
              <option key={s.label} value={`${s.boss}:${s.difficulty}`}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      )}
      {how === "drop" && <p className="tiny muted">Also logged as that week's drop in the Log (with the clear, if the Bosses page doesn't have it).</p>}
      {(save.error ?? untick.error) && <p className="error small">{(save.error ?? untick.error)!.message}</p>}
      <div className="pitched-row end">
        <button type="button" className="pitched-danger" onClick={onUntick} disabled={untick.isPending}>
          Untick
        </button>
        <button type="button" className="btn ghost" onClick={onClose}>
          Cancel
        </button>
        <button type="button" className="btn" onClick={onSave} disabled={save.isPending || !day}>
          Save
        </button>
      </div>
      {asking && <Confirm title={`Remove ${cell.version.name}?`} text={`${row.name}'s tick and the details you set (the day, how, which boss) go.`} yes="Remove" onYes={doUntick} onClose={() => setAsking(false)} />}
    </div>,
    document.body,
  );
}

// The grid (layout C): characters down the side, the 10 items across under their bosses, a box each.
function Grid({ g }: { g: PitchedGrid }) {
  const tick = useSetPitchedItem();
  const crystals = useSetPitchedCrystals();
  const [open, setOpen] = useState<{ id: number; item: string; at: { top: number; left: number } } | null>(null);
  return (
    <section className="block">
      {(tick.error ?? crystals.error) && (
        <p className="error" role="alert">
          {(tick.error ?? crystals.error)!.message}
        </p>
      )}
      <div className="table-scroll">
        <table className="pitched-grid">
          <thead>
            <tr className="pitched-bosses">
              <th />
              {bossGroups(g.columns).map((b, i) => (
                <th key={b.boss + i} colSpan={b.span}>
                  <span>{b.name}</span>
                </th>
              ))}
              <th />
              <th />
            </tr>
            <tr>
              <th className="pitched-who" />
              {g.columns.map((c) => (
                <th key={c.id} scope="col">
                  <div className="pitched-col">
                    {c.icon ? <img className="item-icon" src={c.icon} alt="" /> : <span className="no-icon small">no icon</span>}
                    <span className="nm">{c.name}</span>
                    <span className="bs">{c.difficulties.join(" / ")}</span>
                    <span className="pitched-cost">{c.cost} Crystals</span>
                  </div>
                </th>
              ))}
              <th scope="col">Has</th>
              <th scope="col">Crystals</th>
            </tr>
          </thead>
          <tbody>
            {g.characters.map((r) => (
              <tr key={r.id}>
                <th scope="row" className="pitched-who">
                  <div className="pitched-who-in">
                    <Avatar src={r.avatar} size={36} name={r.name} />
                    <span>
                      <b>{r.name}</b>
                      <small>
                        Lv. {r.level} · {r.job}
                      </small>
                    </span>
                  </div>
                </th>
                {g.columns.map((c) => {
                  const cell = r.items[c.id]!;
                  const o = cell.owned;
                  const isOpen = open?.id === r.id && open.item === c.id;
                  return (
                    <td key={c.id} className="pitched-cell-td">
                      <button
                        type="button"
                        className={`pitched-box${o ? (detailsSet(o) ? " has" : " partial") : ""}`}
                        data-floating
                        aria-pressed={Boolean(o)}
                        aria-label={`${r.name}: ${cell.version.name}`}
                        title={o ? (detailsSet(o) ? `${ownedText(cell.version.name, o, c.bossName)}. Click for details.` : `${ownedText(cell.version.name, o, c.bossName)}. Click to set how and when you got it.`) : `${cell.version.name}: not yet. Click to tick.`}
                        onClick={(e) => {
                          if (!o) {
                            setOpen(null);
                            return tick.mutate({ id: r.id, item: c.id, details: {} });
                          }
                          const box = e.currentTarget.getBoundingClientRect();
                          setOpen(isOpen ? null : { id: r.id, item: c.id, at: { top: box.bottom + 4, left: Math.max(8, Math.min(box.left, viewWidth() - 310)) } });
                        }}
                      >
                        {o ? (detailsSet(o) ? "✓" : "~") : ""}
                      </button>
                      {isOpen && o && <Details row={r} col={c} at={open.at} onClose={() => setOpen(null)} />}
                    </td>
                  );
                })}
                <td className="pitched-count">
                  {r.has}
                  <small>/{g.columns.length}</small>
                </td>
                <td>
                  <CrystalBox value={r.crystals} name={r.name} onCommit={(count, revert) => crystals.mutate({ id: r.id, count }, { onError: revert })} />
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" className="pitched-who muted small">
                Characters with it
              </th>
              {g.columns.map((c) => (
                <td key={c.id} className="muted small">
                  {g.counts[c.id]} of {g.characters.length}
                </td>
              ))}
              <td />
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="tiny muted">
        Click an empty box to tick it (saved with today's date); click a ticked one for the day it was got, how, and which boss. Orange (~): ticked, how and when you got it not set yet; green (✓): set. A boss drop is logged in that week's Log too. Each item's cost is in Pitched Whisper
        Crystals (crafted at Fabian). Cursed Spellbook and Mitra's Rage count in any version. Drops and costs as of GMS {g.patch}.
      </p>
    </section>
  );
}

// "Tick it in the grid too?", before a drop of an item the character doesn't have is logged.
function AskTick({ name, from, who, onAnswer, onClose }: { name: string; from: string; who: string; onAnswer: (tick: boolean) => void; onClose: () => void }) {
  useEscape(onClose);
  return (
    <div className="modal-back" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="pitched-dialog" role="dialog" aria-label={`Tick ${name} in the grid?`}>
        <h3>Tick {name} in the grid?</h3>
        <p className="small">
          {who} doesn't have it ticked yet. Ticking it saves it as got on the day of the clear, a boss drop from {from}.
        </p>
        <div className="pitched-row end">
          <button type="button" className="btn ghost" onClick={() => onAnswer(false)}>
            Only log the drop
          </button>
          <button type="button" className="btn" onClick={() => onAnswer(true)}>
            Tick it too
          </button>
        </div>
      </div>
    </div>
  );
}

// Adding a clear the Bosses page doesn't have (a week you forgot): kept on this page only.
function AddClear({ id, log, onClose }: { id: number; log: PitchedLogView; onClose: () => void }) {
  const add = useAddPitchedClear();
  const [week, setWeek] = useState(log.weeks[0]!.week);
  const [choice, setChoice] = useState(`${log.choices[0]!.boss}:${log.choices[0]!.difficulty}`);
  const [day, setDay] = useState("");
  useEscape(onClose);
  const days = daysOf(week, today());
  const [boss, difficulty] = choice.split(":") as [string, PitchedLogView["choices"][number]["difficulty"]];
  return (
    <div className="modal-back" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="pitched-dialog" role="dialog" aria-label="Add a clear">
        <h3>Add a clear</h3>
        <p className="small muted">For a clear not ticked on the Bosses page. It's kept on this page only: the Bosses page doesn't change.</p>
        <label className="pitched-field">
          Week
          <select className="text-input" value={week} onChange={(e) => { setWeek(e.target.value); setDay(""); }}>
            {log.weeks.map((w) => (
              <option key={w.week} value={w.week}>
                {weekLabel(w.week)}
              </option>
            ))}
          </select>
        </label>
        <label className="pitched-field">
          Boss
          <select className="text-input" value={choice} onChange={(e) => setChoice(e.target.value)}>
            {log.choices.map((c) => (
              <option key={`${c.boss}:${c.difficulty}`} value={`${c.boss}:${c.difficulty}`}>
                {clearName(log.bosses, c.boss, c.difficulty)}
              </option>
            ))}
          </select>
        </label>
        <label className="pitched-field">
          Day
          <select className="text-input" value={day} onChange={(e) => setDay(e.target.value)}>
            <option value="">Not known</option>
            {days.map((d) => (
              <option key={d} value={d}>
                {dayLabel(d)}
              </option>
            ))}
          </select>
        </label>
        {add.error && (
          <p className="error small" role="alert">
            {add.error.message}
          </p>
        )}
        <div className="pitched-row end">
          <button type="button" className="btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn" disabled={add.isPending} onClick={() => add.mutate({ id, clear: { week, boss, difficulty, day: day || null } }, { onSuccess: onClose })}>
            Add
          </button>
        </div>
      </div>
    </div>
  );
}

// One week's line (layout G): the week, its drops by name (× takes one off), its clear count (a
// list of the clears, an added one with its ×) and + Drop.
type Menu = { kind: "drops" | "clears"; at: { top: number; right: number } };
function WeekLine({ id, row, week, log, current, menu, setMenu, onAskTick }: { id: number; row: PitchedRow; week: PitchedWeek; log: PitchedLogView; current: boolean; menu: Menu | null; setMenu: (m: Menu | null) => void; onAskTick: (o: ReturnType<typeof dropOffers>[number]) => void }) {
  const removeDrop = useRemovePitchedDrop();
  const removeClear = useRemovePitchedClear();
  const addDrop = useAddPitchedDrop();
  const [asking, setAsking] = useState<{ boss: string; name: string; drops: string[] } | null>(null);
  // opens under its button, over the page (the week list scrolls, which would clip it)
  const toggle = (kind: "drops" | "clears", button: HTMLElement) => {
    const r = button.getBoundingClientRect();
    setMenu(menu?.kind === kind ? null : { kind, at: { top: r.bottom + 4, right: Math.max(8, viewWidth() - r.right) } });
  };
  const offers = dropOffers(week, log, (item) => Boolean(row.items[item]?.owned));
  const drops = dropNames(week, log);
  const pick = (o: (typeof offers)[number]) => {
    setMenu(null);
    if (o.has) addDrop.mutate({ id, drop: { week: week.week, boss: o.boss, item: o.item, tick: false } });
    else onAskTick(o);
  };
  // drops logged on it would go too: ask first
  const unclear = (boss: string, difficulty: string) => {
    const on = drops.filter((d) => d.boss === boss).map((d) => d.name);
    setMenu(null);
    if (on.length) setAsking({ boss, name: clearName(log.bosses, boss, difficulty), drops: on });
    else removeClear.mutate({ id, week: week.week, boss });
  };
  const error = removeDrop.error ?? removeClear.error ?? addDrop.error;
  return (
    <div className="pitched-week" role="listitem" aria-label={weekLabel(week.week)}>
      <span className="wk">
        {weekLabel(week.week)}
        {current && <span className="muted small"> this week</span>}
      </span>
      <span className="dr">
        {drops.length === 0 ? (
          <span className="muted">{week.clears.length ? "no drops" : "—"}</span>
        ) : (
          drops.map((d) => (
            <span key={d.boss + d.item} className="pitched-drop" title={`${d.from}`}>
              {d.name}
              <button type="button" aria-label={`Remove ${d.name} from ${weekLabel(week.week)}`} onClick={() => removeDrop.mutate({ id, week: week.week, boss: d.boss, item: d.item })}>
                ×
              </button>
            </span>
          ))
        )}
        {error && <span className="error small">{error.message}</span>}
      </span>
      <span className="pitched-menu-at">
        <button type="button" className="pitched-clears" data-floating aria-expanded={menu?.kind === "clears"} onClick={(e) => toggle("clears", e.currentTarget)} disabled={week.clears.length === 0}>
          {clearCount(week.clears.length)}
        </button>
        {menu?.kind === "clears" && (
          <Floating at={menu.at} role="list" label={`Clears of ${weekLabel(week.week)}`} onClose={() => setMenu(null)}>
            {week.clears.map((c) => (
              <div key={c.boss} className="pitched-menu-row" role="listitem">
                <span>{clearName(log.bosses, c.boss, c.difficulty)}</span>
                <small>
                  {c.day ? dayLabel(c.day) : "day not given"} · {c.source === "bosses" ? "Bosses page" : "added here"}
                </small>
                {c.source === "log" && (
                  <button type="button" aria-label={`Remove the ${clearName(log.bosses, c.boss, c.difficulty)} clear`} onClick={() => unclear(c.boss, c.difficulty)}>
                    ×
                  </button>
                )}
              </div>
            ))}
          </Floating>
        )}
      </span>
      <span className="pitched-menu-at">
        {offers.length > 0 && (
          <button type="button" className="pitched-add" data-floating aria-expanded={menu?.kind === "drops"} onClick={(e) => toggle("drops", e.currentTarget)}>
            + Drop
          </button>
        )}
        {menu?.kind === "drops" && (
          <Floating at={menu.at} role="menu" label={`Drops for ${weekLabel(week.week)}`} onClose={() => setMenu(null)}>
            {offers.map((o) => (
              <button key={o.boss + o.item} type="button" role="menuitem" onClick={() => pick(o)}>
                {o.name}
                <small>
                  {o.from}
                  {o.has && " · has it"}
                </small>
              </button>
            ))}
          </Floating>
        )}
      </span>
      {asking && (
        <Confirm
          title={`Remove the ${asking.name} clear?`}
          text={`It was added here, and its drop${asking.drops.length > 1 ? "s" : ""} (${asking.drops.join(", ")}) go${asking.drops.length > 1 ? "" : "es"} with it.`}
          yes="Remove"
          onYes={() => removeClear.mutate({ id, week: week.week, boss: asking.boss })}
          onClose={() => setAsking(null)}
        />
      )}
    </div>
  );
}

// The log (layout G): one character's weeks, one line each, newest first, and its totals.
function Log({ row }: { row: PitchedRow }) {
  const log = usePitchedLog(row.id);
  const addDrop = useAddPitchedDrop();
  const [adding, setAdding] = useState(false);
  const [ask, setAsk] = useState<{ week: string; offer: ReturnType<typeof dropOffers>[number] } | null>(null);
  // one menu open at a time, across the weeks
  const [menu, setMenu] = useState<(Menu & { week: string }) | null>(null);
  const l = log.data;
  useResetClock(keys.pitchedLog(row.id), l ? [new Date(l.resetsAt)] : []);
  if (log.isError)
    return (
      <p className="error block" role="alert">
        Couldn't load the drop log: {log.error.message}
      </p>
    );
  if (!l) return <p className="notice muted block">Loading…</p>;
  return (
    <div className="pitched-log">
      <section className="block">
        <div className="section-head">
          <h2>{row.name}'s pitched drops</h2>
          <button type="button" className="btn quiet" onClick={() => setAdding(true)}>
            Add a clear…
          </button>
        </div>
        {addDrop.error && (
          <p className="error" role="alert">
            {addDrop.error.message}
          </p>
        )}
        <div className="pitched-weeks" role="list" aria-label="Weeks">
          {l.weeks.map((w, i) => (
            <WeekLine
              key={w.week}
              id={row.id}
              row={row}
              week={w}
              log={l}
              current={i === 0}
              menu={menu?.week === w.week ? menu : null}
              setMenu={(m) => setMenu(m && { ...m, week: w.week })}
              onAskTick={(offer) => setAsk({ week: w.week, offer })}
            />
          ))}
        </div>
        <p className="tiny muted">
          Newest week first, back to when the log started ({weekLabel(l.start)}). The clears are the Bosses page's ticks of the bosses that drop pitched items, made since then (read only: nothing here
          changes the Bosses page), and the ones added here. + Drop lists what that week's clears could have dropped; no drop logged means nothing dropped.
        </p>
      </section>
      <aside className="block pitched-side" aria-label="Totals">
        <h2>Totals</h2>
        <p className="tiny muted">Since the log started: clears of each boss and what they dropped.</p>
        {l.totals.length === 0 ? (
          <p className="muted small">No pitched clears yet.</p>
        ) : (
          <table className="pitched-totals">
            <tbody>
              {l.totals.map((t) => (
                <tr key={t.boss + t.difficulty}>
                  <td>{clearName(l.bosses, t.boss, t.difficulty)}</td>
                  <td className="num">{clearCount(t.clears)}</td>
                  <td>{t.drops.length ? t.drops.map((d) => l.items[d]?.name ?? d).join(", ") : <span className="muted">no drop yet</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </aside>
      {adding && <AddClear id={row.id} log={l} onClose={() => setAdding(false)} />}
      {ask && (
        <AskTick
          name={ask.offer.name}
          from={ask.offer.from}
          who={row.name}
          onClose={() => setAsk(null)}
          onAnswer={(tick) => {
            addDrop.mutate({ id: row.id, drop: { week: ask.week, boss: ask.offer.boss, item: ask.offer.item, tick } });
            setAsk(null);
          }}
        />
      )}
    </div>
  );
}

// The Pitched tab (v5.0.0): the Pitched Boss items each character has (Grid), and each character's
// weekly drop log (Log).
export function PitchedPage() {
  const settings = useSettings();
  const world = settings.data?.worldId ?? 45;
  const saveSettings = useUpdateSettings();
  const grid = usePitchedGrid(world);
  useRefreshStatus(); // after each check of Nexon, levels, jobs and avatars load again
  const [view, setView] = useState<View>("grid");
  const [picked, setPicked] = useState<number | null>(null);
  const g = grid.data;
  const row = g?.characters.find((c) => c.id === picked) ?? g?.characters[0];

  return (
    <div className="pitched-page">
      <h1 className="visually-hidden">Pitched</h1>
      <section className="block top">
        <div className="page-head">
          <WorldSwitcher world={world} onChange={(w) => saveSettings.mutate({ worldId: w })} />
          <div className="segmented" role="group" aria-label="View">
            <button type="button" aria-pressed={view === "grid"} onClick={() => setView("grid")}>
              Grid
            </button>
            <button type="button" aria-pressed={view === "log"} onClick={() => setView("log")}>
              Log
            </button>
          </div>
        </div>
        {view === "log" && g && g.characters.length > 0 && (
          <div className="strip" role="tablist" aria-label="Characters">
            {g.characters.map((c) => (
              <button key={c.id} type="button" role="tab" className="ctab" aria-selected={c.id === row?.id} onClick={() => setPicked(c.id)}>
                <Avatar src={c.avatar} size={36} name={c.name} />
                <span>
                  <b>{c.name}</b>
                  <small>
                    {c.has}/{g.columns.length} pitched
                  </small>
                </span>
              </button>
            ))}
          </div>
        )}
      </section>
      {grid.isError && (
        <p className="error block" role="alert">
          Couldn't load the Pitched page: {grid.error.message}
        </p>
      )}
      {grid.isPending && <p className="notice muted block">Loading…</p>}
      {g?.characters.length === 0 && (
        <section className="block">
          <p className="notice muted">No characters on {worldName(world)} yet. Add them on Home first.</p>
        </section>
      )}
      {g && g.characters.length > 0 && (view === "grid" ? <Grid g={g} /> : row && <Log key={row.id} row={row} />)}
    </div>
  );
}
