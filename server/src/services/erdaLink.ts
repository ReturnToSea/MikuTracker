import { type ErdaLevelChange, erdaLinkInput, type ErdaLinkInput } from "@miku/shared";
import { between, cascade, connected, type ErdaNode, erdaTree, type Levels, setLevel, shineDraw, type Spend, startLevels, totals, type Tree, unlocked, wantEverything } from "../calc/erdaLink";
import { db } from "../db";
import { erdaFigures, hasErdaLink, SHINE_WANT } from "../gameFigures/erdaLink";
import { HttpError } from "../http";
import { iconFiles } from "./icons";
import { parseSaved } from "./saved";

// The Quanah HEXA tab for an Erel Light (v6.3.0): its Erda Link, as typed (saved in the Quanah HEXA row, in its own
// shape), worked out for the page, and what Progress needs from it.

let kept: Tree | undefined;
export const erdaLinkTree = (): Tree => (kept ??= erdaTree(erdaFigures()));

// What's saved, read into today's tree: each stone within its range (a node the tree no longer has dropped), wanted never
// below now; nothing saved: every stone at its minimum, everything wanted.
export interface ErdaState {
  now: Levels;
  want: Levels;
  owned: number;
}
export function readErda(t: Tree, saved: ErdaLinkInput | null, charLevel: number): ErdaState {
  const typed = startLevels(t);
  for (const n of t.nodes) if (n.playable && saved?.now[n.index] !== undefined) typed[n.index] = Math.max(n.min, Math.min(n.max, saved.now[n.index]!));
  // (a stone saved that no longer links back to the core at the character's level, as v6.3.0's first build could leave one,
  // or a SHINE Stone past a level the character went back under: back to its minimum)
  const now = cascade(t, typed, charLevel).levels;
  const want = saved ? { ...now } : wantEverything(t, now, SHINE_WANT);
  if (saved) for (const n of t.nodes) if (n.playable && saved.want[n.index] !== undefined) want[n.index] = Math.max(now[n.index]!, Math.min(n.max, saved.want[n.index]!));
  return { now, want, owned: saved?.owned ?? 0 };
}
const toSaved = (s: ErdaState): ErdaLinkInput => ({ now: s.now, want: s.want, owned: s.owned });

async function character(ownerId: string) {
  const c = await db().quanahCharacter.findUnique({ where: { ownerId } });
  if (!c) throw new HttpError(404, "Make your Quanah character first");
  // (400, not 409: the page reads a 409 as "lowering this lowers others too")
  if (!hasErdaLink(c.job)) throw new HttpError(400, `${c.job} has the HEXA Matrix, not Erda Link`);
  return c;
}
export async function erdaState(ownerId: string, charLevel: number): Promise<ErdaState> {
  const row = await db().quanahHexa.findUnique({ where: { ownerId } });
  return readErda(erdaLinkTree(), parseSaved(row?.data, erdaLinkInput), charLevel);
}
async function save(ownerId: string, s: ErdaState) {
  const data = JSON.stringify(toSaved(s));
  await db().quanahHexa.upsert({ where: { ownerId }, create: { ownerId, data }, update: { data } });
}

// ── what a stone gives, as the page says it ──
const STAT: Record<string, string> = { bdR: "Boss Damage", ignoreMobpdpR: "Ignore Defense", damR: "Damage", incCrDam: "Critical Damage", strFX: "STR", dexFX: "DEX", padX: "ATT" };
// (the SHINE Stones' percentages are stored in hundredths, their STR and ATT as they are: the owner's sheet agrees)
const shineStat = (k: string, v: number) => (/R$|Dam$/.test(k) ? `${STAT[k] ?? k} +${v / 100}%` : `${STAT[k] ?? k} +${v}`);
// A stone's own description (the game's text, its colour codes taken out), or a SHINE Stone's stats at a level.
export function givesText(n: ErdaNode, level: number): string {
  if (n.kind === "shine") {
    if (!n.shine || level <= 0) return "";
    return n.shine.passives.flatMap((t) => Object.entries(t[String(level)] ?? {}).map(([k, v]) => shineStat(k, v))).join(", ");
  }
  // (the game's line breaks: "\n" and "&#xD;&#xA;"; its colour codes: "#c … #")
  return n.stone!.desc.replace(/\\n|\n|&#xD;|&#xA;/g, " ").replace(/#c|#/g, "").replace(/\s+/g, " ").trim();
}

// ── the board ──
export interface ErdaNodeView {
  index: number;
  kind: ErdaNode["kind"];
  name: string;
  x: number | null;
  y: number | null;
  links: number[]; // the tree's links to draw (its "one of" nodes)
  needs: { all: string[]; one: string[]; text: string }; // what it needs first, as said
  min: number;
  max: number;
  now: number;
  want: number;
  playable: boolean;
  unlocked: boolean; // with the levels now (or leveled already)
  icon: string | null; // its picture (null: not downloaded: a letter)
  iconOff: string | null; // its locked picture
  gives: { now: string; want: string };
  left: Spend; // now → wanted (a SHINE Stone's on average)
}
export interface ErdaBoard {
  level: number; // the character's (a SHINE Stone can need one)
  nodes: ErdaNodeView[];
  spent: Spend;
  left: Spend;
  owned: number;
  background: string | null;
}
const conditionText = (c: NonNullable<ErdaNode["shine"]>["conditions"][number]) => (c.type === "level" ? `Lv. ${c.level}` : c.type === "stonelevel" ? `a SHINE Stone at Lv. ${c.lv}` : `${c.count} ${c.stoneType} stone${(c.count ?? 0) > 1 ? "s" : ""}`);
export function erdaBoard(t: Tree, s: ErdaState, charLevel: number): ErdaBoard {
  const icons = iconFiles("erda");
  const pic = (file: string) => (icons.has(file) ? `/item-icons/erda/${file}` : null);
  const nameOf = (i: number) => t.by.get(i)!.name;
  const on = connected(t, s.now, charLevel);
  const nodes = t.nodes.map((n): ErdaNodeView => {
    const all = n.and.map(nameOf);
    const one = n.or.map(nameOf);
    const text = n.kind === "shine" ? (n.shine ? n.shine.conditions.map(conditionText).join(" · ") : "not in the game yet") : n.kind === "ultimate" ? "the light system (not tracked)" : [all.length ? `all of ${all.join(", ")}` : "", one.length ? `${one.length > 1 ? "one of" : "next to"} ${one.join(", ")}` : ""].filter(Boolean).join(" · ") || "the core";
    const now = s.now[n.index] ?? n.min;
    const want = s.want[n.index] ?? now;
    const file = n.kind === "shine" ? null : `${n.stone!.category}-${n.stone!.id}`;
    return {
      index: n.index,
      kind: n.kind,
      name: n.name,
      x: n.x,
      y: n.y,
      links: n.or,
      needs: { all, one, text },
      min: n.min,
      max: n.max,
      now,
      want,
      playable: n.playable,
      unlocked: now > 0 || unlocked(t, n, s.now, charLevel, on),
      // (a SHINE Stone's picture is the runestone's tier: locked, then from Lv. 1, 10 and 15)
      icon: file ? pic(`${file}.png`) : pic(`runestone-${now >= 15 ? 3 : now >= 10 ? 2 : now >= 1 ? 1 : 0}.png`),
      iconOff: file ? pic(`${file}-off.png`) : pic("runestone-0.png"),
      gives: { now: givesText(n, now), want: givesText(n, want) },
      left: n.playable ? between(t, n, now, want) : { erda: 0, frags: 0, meso: 0 },
    };
  });
  const { spent, left } = totals(t, s.now, s.want);
  return { level: charLevel, nodes, spent, left, owned: s.owned, background: pic("background.png") };
}
// (each activity's fragments an hour come from Settings on the page, as the HEXA tab's do)
export async function quanahErdaBoard(ownerId: string): Promise<ErdaBoard> {
  const c = await character(ownerId);
  return erdaBoard(erdaLinkTree(), await erdaState(ownerId, c.level), c.level);
}

// A stone's level changed. Raising one from nothing brings in its path (now: what the character can reach; wanted: any,
// the character's level not asked); wanted is never below now (raising now raises wanted with it). Lowering one others
// need lowers those too, once asked: 409 with their names until `confirm`.
export async function changeErdaLevel(ownerId: string, change: ErdaLevelChange): Promise<void> {
  const c = await character(ownerId);
  const t = erdaLinkTree();
  const n = t.by.get(change.node);
  if (!n) throw new HttpError(404, "Unknown stone");
  if (!n.playable) throw new HttpError(400, `${n.name} isn't in the game yet`);
  const s = await erdaState(ownerId, c.level);
  const level = change.field === "want" ? Math.max(change.level, s.now[n.index]!) : change.level;
  const r = setLevel(t, s[change.field], n, level, change.field === "now" ? c.level : 300);
  // (short text, the owner's rule)
  if (!r) throw new HttpError(400, `Needs ${n.shine?.conditions.map(conditionText).join(", ") ?? "its path"}`);
  if (r.lowered.length > 0 && !change.confirm) throw new HttpError(409, `Also lowers: ${r.lowered.map((x) => x.name).join(", ")}`);
  s[change.field] = r.levels;
  if (change.field === "now") for (const x of t.nodes) s.want[x.index] = Math.max(s.want[x.index] ?? 0, s.now[x.index] ?? 0);
  await save(ownerId, s);
}
export async function erdaWantAll(ownerId: string, want: "everything" | "now"): Promise<void> {
  const c = await character(ownerId);
  const t = erdaLinkTree();
  const s = await erdaState(ownerId, c.level);
  s.want = want === "now" ? { ...s.now } : wantEverything(t, s.now, SHINE_WANT);
  await save(ownerId, s);
}
export async function saveErdaOwned(ownerId: string, owned: number): Promise<void> {
  const c = await character(ownerId);
  const s = await erdaState(ownerId, c.level);
  await save(ownerId, { ...s, owned });
}

// ── what Progress needs (services/quanahProgress.ts): Sol Janus's and Sol Hecate's levels and fragments to 20, the rest of
// what's wanted, and the fragments owned; from nothing too (the hours from the start) ──
export interface ErdaForPlan {
  janus: number;
  hecate: number;
  janusFrags: number;
  hecateFrags: number;
  janusAll: number; // their fragments to 20 from nothing (the hours from the start)
  hecateAll: number;
  restFrags: number; // everything wanted but Janus's and Hecate's levels up to 20 (or what's wanted of them, if less)
  restAll: number; // the same from nothing
  owned: number;
  restDraw: (rnd: () => number) => number; // a simulated player's rest: its SHINE Stones drawn (they can fail)
}
export function erdaForPlan(t: Tree, s: ErdaState): ErdaForPlan {
  const byName = (name: string) => t.nodes.find((n) => n.stone?.name === name)!;
  const janus = byName("Sol Janus");
  const hecate = byName("Sol Hecate");
  const to20 = (n: ErdaNode, from: number) => between(t, n, from, 20).frags;
  // the part of a stone's wanted levels that's a stage 2 / 3 goal: up to 20
  const goal = (n: ErdaNode, from: number, want: number) => between(t, n, from, Math.min(20, want)).frags;
  const rest = (now: Levels, want: Levels) => Math.max(0, totals(t, now, want).left.frags - goal(janus, now[janus.index]!, want[janus.index]!) - goal(hecate, now[hecate.index]!, want[hecate.index]!));
  // (worked out once: each simulated player starts from it)
  const left = rest(s.now, s.want);
  return {
    janus: s.now[janus.index]!,
    hecate: s.now[hecate.index]!,
    janusFrags: to20(janus, s.now[janus.index]!),
    hecateFrags: to20(hecate, s.now[hecate.index]!),
    janusAll: to20(janus, 0),
    hecateAll: to20(hecate, 0),
    restFrags: left,
    restAll: rest(startLevels(t), s.want),
    owned: s.owned,
    restDraw: (rnd) => {
      // the rest less the SHINE Stones' average, and each of theirs drawn
      let frags = left;
      for (const n of t.nodes) {
        if (n.kind !== "shine" || !n.shine) continue;
        const [a, b] = [s.now[n.index]!, s.want[n.index]!];
        if (b > a) frags += shineDraw(t, n.shine, a, b, rnd).frags - between(t, n, a, b).frags;
      }
      return Math.max(0, frags);
    },
  };
}
