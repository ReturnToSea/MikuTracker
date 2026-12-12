import type { ErdaBoard, ErdaNodeView } from "../api/types";

// The Erda Link tab's display logic (v6.3.0, an Erel Light's Quanah HEXA tab), as plain functions.

type Spend = ErdaBoard["left"];
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
// Meso short: "16M", "1.1B", "22.8B".
export const mesoText = (n: number): string => (n >= 1e9 ? `${(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `${Math.round(n / 1e6)}M` : fmt(n));
// What something costs: "2,007 fragments · 78 Sol Erda", the meso after it when there is some (SHINE Stones'); `none` for
// nothing ("done" for what's left, "nothing yet" for what's spent).
export function spendText(s: Spend, none = "done"): string {
  if (s.frags < 0.5 && s.erda < 0.5 && s.meso < 0.5) return none;
  return [`${fmt(s.frags)} fragments`, `${fmt(s.erda)} Sol Erda`, ...(s.meso >= 0.5 ? [`${mesoText(s.meso)} meso`] : [])].join(" · ");
}
// % complete by fragments (spent of spent and left); everything when there's nothing either way.
export const doneShare = (spent: Spend, left: Spend): number => (spent.frags + left.frags > 0 ? spent.frags / (spent.frags + left.frags) : 1);
// The hours of the fragments still needed (less those owned) at each activity's rate.
export const hoursLeft = (left: Spend, owned: number, rates: readonly { name: string; hexa: number }[]): { name: string; hours: number }[] => rates.map((r) => ({ name: r.name, hours: Math.max(0, left.frags - owned) / r.hexa }));
export const hoursText = (h: number): string => (h < 0.05 ? "0 h" : h < 9.95 ? `${h.toFixed(1)} h` : `${fmt(h)} h`);

// ── the tree: the board is 1,800 × 1,440; the stones sit inside 120…1,680 × 120…1,320 ──
export const BOARD = { x: 120, y: 120, w: 1560, h: 1200, full: { w: 1800, h: 1440 } } as const;
export const at = (n: Pick<ErdaNodeView, "x" | "y">, scale: number): { left: number; top: number } => ({ left: ((n.x ?? 0) - BOARD.x) * scale, top: ((n.y ?? 0) - BOARD.y) * scale });
// A stone's size on the tree: skill stones and Ultimates bigger, boost stones a little; Origin and Ascent just around their
// picture (they sit close by the core).
export const stoneSize = (kind: ErdaNodeView["kind"]): number => (kind === "origin" ? 31 : kind === "skill" || kind === "ultimate" || kind === "half" ? 44 : kind === "boost" ? 38 : kind === "shine" ? 40 : 32);
// Its picture: leveled or not (a SHINE Stone's is its tier's either way); null: a letter.
export const pictureOf = (n: Pick<ErdaNodeView, "icon" | "iconOff" | "now" | "kind">): string | null => (n.kind === "shine" || n.now > 0 ? n.icon : n.iconOff);
export const letterOf = (name: string): string => name.replace(/^SHINE /, "").replace(/[^A-Za-z0-9 ]/g, "").split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");

// ── the list beside the tree: the stones with more than one level, by group; a split skill's two halves added ──
export interface ListGroup {
  title: string;
  nodes: ErdaNodeView[];
}
export function multiLevel(nodes: ErdaNodeView[]): ListGroup[] {
  const of = (kinds: ErdaNodeView["kind"][]) => nodes.filter((n) => kinds.includes(n.kind));
  return [
    { title: "Skill stones", nodes: of(["origin", "skill"]) },
    { title: "Ultimates", nodes: of(["ultimate"]) },
    { title: "Split skills (two stones of 15)", nodes: of(["half"]).sort((a, b) => a.name.localeCompare(b.name) || a.index - b.index) },
    { title: "SHINE Stones", nodes: of(["shine"]) },
  ];
}
// A split skill's level: its two stones added ("Eternal Guardian: 4 → 30 / 30").
export function splitSums(nodes: ErdaNodeView[]): { name: string; now: number; want: number }[] {
  const out = new Map<string, { name: string; now: number; want: number }>();
  for (const n of nodes.filter((x) => x.kind === "half")) {
    const s = out.get(n.name) ?? { name: n.name, now: 0, want: 0 };
    out.set(n.name, { name: n.name, now: s.now + n.now, want: s.want + n.want });
  }
  return [...out.values()];
}
// Which of two stones of the same name this is ("(1)", "(2)"), "" for a one-of-a-kind name.
export function nthOf(n: ErdaNodeView, nodes: ErdaNodeView[]): string {
  const same = nodes.filter((x) => x.name === n.name);
  return same.length > 1 ? ` (${same.indexOf(n) + 1})` : "";
}
const KIND_TEXT: Record<ErdaNodeView["kind"], string> = { origin: "skill stone", skill: "skill stone", half: "split skill stone · one of two (15 each)", ultimate: "Ultimate stone", rush: "stat stone", rushEnd: "stat stone", boost: "boost stone", shine: "SHINE Stone · can fail" };
export const kindText = (k: ErdaNodeView["kind"]): string => KIND_TEXT[k];
