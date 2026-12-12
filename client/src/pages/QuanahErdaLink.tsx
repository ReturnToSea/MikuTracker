import { useState } from "react";
import { ApiError } from "../api/client";
import { useErdaLevel, useErdaOwned, useErdaWant, useQuanahErda, useQuanahSettings } from "../api/hooks";
import type { ErdaBoard, ErdaNodeView } from "../api/types";
import { Box } from "../components/QuanahBox";
import { at, BOARD, doneShare, hoursLeft, hoursText, kindText, letterOf, mesoText, multiLevel, nthOf, pictureOf, spendText, splitSums, stoneSize } from "../lib/erdaLink";
import { RATE_ROWS } from "../lib/quanahSettings";

// An Erel Light's Quanah HEXA tab (v6.3.0): its Erda Link as the tree, as in game (layout A of the owner's mockups,
// tempdata/v63/mockups/): the tree (its links are the background art's: the game's own, the owner) with the picked stone's panel beside it, the summary and fragment calculator, and the
// stones with more than one level listed. Leveling a stone brings in its path (the server's, the cheapest); lowering one
// others need asks first, here.
const SCALE = 0.58;
type Change = { node: number; field: "now" | "want"; level: number };

export function QuanahErdaLink() {
  const board = useQuanahErda(true);
  const settings = useQuanahSettings();
  const [picked, setPicked] = useState<number | null>(null);
  const [asking, setAsking] = useState<{ change: Change; message: string } | null>(null);
  // (asked about a stone: it's picked again, so the question shows with the stone it's about)
  const level = useErdaLevel(({ node, field, level: to }, message) => {
    setPicked(node);
    setAsking({ change: { node, field, level: to }, message });
  });
  const want = useErdaWant();
  const owned = useErdaOwned();
  const b = board.data;
  // each activity's fragments an hour (Settings), named as on the HEXA tab
  const rates = RATE_ROWS.flatMap(([a, name]) => (settings.data?.rates[a].hexa ? [{ name, hexa: settings.data.rates[a].hexa }] : []));
  const send = (change: Change, confirm = false) => {
    setAsking(null);
    level.mutate({ ...change, ...(confirm ? { confirm: true } : {}) });
  };
  const failed = (level.error && !(level.error instanceof ApiError && level.error.status === 409) ? level.error : null) ?? want.error ?? owned.error ?? board.error;
  if (!b) return board.isError ? <p className="error block" role="alert">{board.error.message}</p> : <p className="notice muted block">Loading…</p>;
  const sel = b.nodes.find((n) => n.index === picked) ?? b.nodes.find((n) => n.kind === "ultimate") ?? b.nodes[0]!;
  // (a question about lowering belongs to the stone it was asked for: another stone picked, it goes)
  // (a level's error belongs to the stone it was for too: the review)
  const pick = (i: number) => {
    setAsking(null);
    level.reset();
    setPicked(i);
  };
  // the boxes start again from what's saved after each load (a refused change reloads: what was typed isn't left showing)
  const stamp = board.dataUpdatedAt;
  return (
    <>
      {failed && (
        <p className="error block" role="alert">
          {failed.message}
        </p>
      )}
      <div className="el-a">
        <section className="block el-wrap" aria-label="Erda Link tree">
          <Tree b={b} sel={sel.index} onPick={pick} />
        </section>
        <Panel n={sel} b={b} asking={asking} stamp={stamp} busy={level.isPending} onSend={send} onCancel={() => setAsking(null)} />
      </div>
      <div className="el-a2">
        <Summary b={b} rates={rates} onWant={(w) => want.mutate(w)} onOwned={(v) => owned.mutate(v)} />
        <List b={b} sel={sel.index} onPick={pick} />
      </div>
    </>
  );
}

function Tree({ b, sel, onPick }: { b: ErdaBoard; sel: number; onPick: (i: number) => void }) {
  const w = BOARD.w * SCALE;
  const h = BOARD.h * SCALE;
  const placed = b.nodes.filter((n) => n.x !== null);
  const shines = b.nodes.filter((n) => n.kind === "shine");
  const stone = (n: ErdaNodeView, style: React.CSSProperties) => {
    const pic = pictureOf(n);
    const label = `${n.name}${nthOf(n, b.nodes)}: ${n.playable ? `${n.now} / ${n.max}` : "not in the game yet"}`;
    return (
      <button key={n.index} type="button" className={`el-node ${n.kind}${n.now > 0 ? " lit" : ""}${n.want > n.now ? " want" : ""}${n.index === sel ? " sel" : ""}`} style={style} aria-label={label} title={label} aria-pressed={n.index === sel} disabled={!n.playable} onClick={() => onPick(n.index)}>
        {pic ? <img src={pic} alt="" /> : <span className="el-letter">{letterOf(n.name)}</span>}
        {n.kind === "shine" && <span className="el-shn">{n.name.replace("SHINE Stone ", "")}</span>}
        <span className="el-lv">{n.playable ? `${n.now}/${n.max}` : "—"}</span>
      </button>
    );
  };
  return (
    <div className="el-tree" style={{ width: w, height: h + 76 }}>
      <div className="el-bg" style={{ width: w, height: h, ...(b.background ? { backgroundImage: `url(${b.background})`, backgroundSize: `${BOARD.full.w * SCALE}px ${BOARD.full.h * SCALE}px`, backgroundPosition: `${-BOARD.x * SCALE}px ${-BOARD.y * SCALE}px` } : {}) }} />
      {placed.map((n) => {
        const p = at(n, SCALE);
        const s = stoneSize(n.kind);
        return stone(n, { left: p.left, top: p.top, width: s, height: s });
      })}
      <div className="el-shrow" style={{ top: h + 6 }}>
        SHINE Stones
      </div>
      {shines.map((n, i) => stone(n, { left: w / 2 + (i - 2.5) * 54, top: h + 40, width: 40, height: 40 }))}
    </div>
  );
}

function Panel({ n, b, asking, stamp, busy, onSend, onCancel }: { n: ErdaNodeView; b: ErdaBoard; asking: { change: Change; message: string } | null; stamp: number; busy: boolean; onSend: (c: Change, confirm?: boolean) => void; onCancel: () => void }) {
  const pic = pictureOf(n);
  const control = (field: "now" | "want") => {
    const v = n[field];
    const label = field === "now" ? "Level now" : "Level wanted";
    if (n.max === 1)
      return (
        <button type="button" className={`btn tight${v ? "" : " ghost"}`} aria-label={label} aria-pressed={v > 0} disabled={field === "want" && n.now > 0} onClick={() => onSend({ node: n.index, field, level: v ? 0 : 1 })}>
          {v ? (field === "now" ? "Have it" : "Want it") : field === "now" ? "Not yet" : "Not wanted"}
        </button>
      );
    return (
      <span className="el-num">
        <button type="button" aria-label={`${label}: one less`} disabled={busy || v <= (field === "want" ? n.now : n.min)} onClick={() => onSend({ node: n.index, field, level: v - 1 })}>
          −
        </button>
        <Box key={`${n.index}-${field}-${v}-${stamp}`} value={v} label={label} rule={{ min: field === "want" ? n.now : n.min, max: n.max, whole: true }} onCommit={(x) => x !== null && onSend({ node: n.index, field, level: x })} />
        <button type="button" aria-label={`${label}: one more`} disabled={busy || v >= n.max} onClick={() => onSend({ node: n.index, field, level: v + 1 })}>
          +
        </button>
        <span className="muted"> / {n.max}</span>
      </span>
    );
  };
  return (
    <section className="block el-panel" aria-label="Stone">
      <div className="el-ph">
        {pic ? <img src={pic} alt="" /> : <span className="el-letter big">{letterOf(n.name)}</span>}
        <div>
          <b>
            {n.name}
            {nthOf(n, b.nodes)}
          </b>
          <div className="tiny muted">{kindText(n.kind)}</div>
        </div>
      </div>
      {n.playable ? (
        <>
          <div className="el-rows">
            <div>
              <span className="lbl">Now</span>
              {control("now")}
            </div>
            <div>
              <span className="lbl">Wanted</span>
              {control("want")}
            </div>
          </div>
          {asking && (
            <div className="el-ask" role="alertdialog" aria-label="Lower the stones that need it?">
              <p className="small">{asking.message}.</p>
              <div className="row">
                <button type="button" className="btn tight" onClick={() => onSend(asking.change, true)}>
                  Lower them too
                </button>
                <button type="button" className="btn tight ghost" onClick={onCancel}>
                  Cancel
                </button>
              </div>
            </div>
          )}
          {n.gives.now && (
            <p className="small">
              <span className="lbl">Gives</span> {n.gives.now}
            </p>
          )}
          {n.want > n.now && n.kind === "shine" && (
            <p className="small">
              <span className="lbl">At wanted</span> {n.gives.want}
            </p>
          )}
          <p className="small">
            <span className="lbl">To wanted</span> {spendText(n.left)}
            {n.kind === "shine" && n.want > n.now && <span className="muted"> (on average)</span>}
          </p>
        </>
      ) : (
        <p className="small muted">Not in the game yet.</p>
      )}
      <p className="small">
        <span className="lbl">Needs</span> {n.needs.text} {n.now > 0 || n.unlocked ? <span className="good">✓</span> : <span className="warn">locked</span>}
      </p>
    </section>
  );
}

function Summary({ b, rates, onWant, onOwned }: { b: ErdaBoard; rates: { name: string; hexa: number }[]; onWant: (w: "everything" | "now") => void; onOwned: (v: number) => void }) {
  const share = doneShare(b.spent, b.left);
  return (
    <section className="block el-sum" aria-label="Summary">
      <div className="el-sumrow">
        <div>
          <span className="p-big">{Math.round(share * 100)}%</span> <span className="muted">complete</span>
        </div>
        <div className="p-stat">
          <b>Spent</b>
          <span>{spendText(b.spent, "nothing yet")}</span>
        </div>
        <div className="p-stat">
          <b>Left</b>
          <span>
            {spendText(b.left)}
            {b.left.meso >= 0.5 && <span className="muted"> (the meso: SHINE Stones)</span>}
          </span>
        </div>
        <div className="row">
          <button type="button" className="btn tight" onClick={() => onWant("everything")}>
            Want everything
          </button>
          <button type="button" className="btn tight ghost" onClick={() => onWant("now")}>
            Want as now
          </button>
        </div>
      </div>
      <div className="p-bar" role="img" aria-label={`${Math.round(share * 100)}% complete`}>
        <i style={{ width: `${share * 100}%` }} />
      </div>
      <div className="el-calc">
        <label className="small">
          Owned <Box value={b.owned} label="Fragments owned" rule={{ min: 0, max: 10_000_000, whole: true }} onCommit={(v) => v !== null && onOwned(v)} />
        </label>
        <span className="small">{Math.max(0, Math.round(b.left.frags - b.owned)).toLocaleString("en-US")} still needed:</span>
        {hoursLeft(b.left, b.owned, rates).map((r) => (
          <span key={r.name} className="small">
            <b>{hoursText(r.hours)}</b> <span className="muted">{r.name}</span>
          </span>
        ))}
        {b.left.meso >= 0.5 && <span className="small muted">and {mesoText(b.left.meso)} meso</span>}
      </div>
    </section>
  );
}

function List({ b, sel, onPick }: { b: ErdaBoard; sel: number; onPick: (i: number) => void }) {
  return (
    <section className="block el-list" aria-label="Multi-level stones">
      <h2 className="p-h2">Multi-level stones</h2>
      {multiLevel(b.nodes).map((g) => (
        <div key={g.title}>
          <h3>{g.title}</h3>
          {g.nodes.map((n) => {
            const pic = pictureOf(n);
            return (
              <button key={n.index} type="button" className={`el-row${n.index === sel ? " sel" : ""}`} disabled={!n.playable} onClick={() => onPick(n.index)}>
                {pic ? <img src={pic} alt="" /> : <span className="el-letter">{letterOf(n.name)}</span>}
                <span>
                  {n.name}
                  {nthOf(n, b.nodes)}
                </span>
                <span className={n.want > n.now ? "" : "good"}>{n.playable ? `${n.now} → ${n.want}` : "—"}</span>
                <span className="muted">/ {n.max}</span>
              </button>
            );
          })}
          {g.title.startsWith("Split") &&
            splitSums(b.nodes).map((s) => (
              <div key={s.name} className="el-pair tiny muted">
                {s.name}: {s.now} → {s.want} / 30
              </div>
            ))}
        </div>
      ))}
    </section>
  );
}
