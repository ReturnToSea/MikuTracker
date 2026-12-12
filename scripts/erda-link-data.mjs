// node scripts/erda-link-data.mjs [page code file]: rebuilds server/src/gameFigures/erda-link.json, Erel Light's Erda
// Link (v6.3.0), by hand, after a patch that changes Erda Link. Its source: masonym.dev/hexa's Erda Link calculator,
// the game's own data datamined (every stone, the tree's nodes and what each needs first, the cost tables, the SHINE
// Stones' chances), which the page carries as one JSON.parse in one of its code chunks. Downloaded here (a page and its
// chunks, politely), or read from a chunk saved before (the file given). Checked against the owner's Discord sheet's
// tables (tempdata/v63/RESEARCH.md): every table agrees. Only Erel Light's tree is kept (Sia Astelle's: v6.5.0).
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const UA = { "User-Agent": "MikuTracker Erda Link figures (personal, by hand)" };
const SITE = "https://masonym.dev";
const OUT = path.join(import.meta.dirname, "..", "server", "src", "gameFigures", "erda-link.json");
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

// The chunk with the data: given, or the page's chunks, looked through one by one.
async function chunk() {
  if (process.argv[2]) return readFileSync(process.argv[2], "utf8");
  const page = await (await fetch(`${SITE}/hexa`, { headers: UA })).text();
  for (const src of new Set(page.match(/\/_next\/static\/chunks\/[\w.-]+\.js/g) ?? [])) {
    await pause(200);
    const code = await (await fetch(SITE + src, { headers: UA })).text();
    if (code.includes('"shineStones"') && code.includes("JSON.parse(")) return code;
  }
  throw new Error("No chunk with the Erda Link data: has masonym.dev changed?");
}
// The JSON.parse('…') literal, read as the string it is.
function data(code) {
  const at = code.indexOf("JSON.parse(") + "JSON.parse(".length;
  const quote = code[at];
  let end = at + 1;
  while (code[end] !== quote) end += code[end] === "\\" ? 2 : 1;
  // eslint-disable-next-line no-new-func
  return JSON.parse(new Function(`return ${code.slice(at, end + 1)}`)());
}

const all = data(await chunk());
const TREE = 18112; // Erel Light
const character = all.characters.find((c) => c.treeId === TREE);
if (!character) throw new Error("No Erel Light tree in the data");
// (a node whose stone the data doesn't have is the empty locked slot under the core: no stone yet, left out)
const ids = new Set(all.stones.filter((s) => s.treeId === TREE).map((s) => s.id));
const empty = character.nodes.filter((n) => n.sector !== "SHINE" && !ids.has(n.stoneId)).map((n) => n.nodeIndex);
const out = {
  generated: new Date().toISOString().slice(0, 10),
  source: "masonym.dev/hexa (Erda Link calculator: the game's data, datamined)",
  nodes: character.nodes.filter((n) => !empty.includes(n.nodeIndex)).map((n) => ({ index: n.nodeIndex, sector: n.sector, stone: n.stoneId, x: n.position?.x ?? null, y: n.position?.y ?? null, and: n.prereqAnd, or: n.prereqOr })),
  stones: all.stones.filter((s) => s.treeId === TREE).map((s) => ({ id: s.id, category: s.category, cost: s.costType ?? "default", max: s.maxLevel, name: s.name, desc: s.desc, passives: s.passives, icon: `${s.category}/${s.id}` })),
  costs: all.costs,
  shine: all.shineStones.filter((s) => s.treeId === TREE).sort((a, b) => a.order - b.order).map((s) => ({ id: s.id, order: s.order, max: s.maxLevel, conditions: s.conditions, chances: s.enforceProbs.map((p) => [p.successRate, p.failRate, p.downgradeRate]), passives: s.passives })),
};
// Sanity: every SHINE Stone level can be reached (its averages divide by the chance), every node's stone is known, and what
// a node needs first is another node.
for (const s of out.shine) if (s.chances.some(([p]) => !(p > 0))) throw new Error(`SHINE Stone ${s.order + 1}: a level with no chance to succeed`);
const indexes = new Set(out.nodes.map((n) => n.index));
for (const n of out.nodes) {
  if (n.sector !== "SHINE" && !out.stones.some((s) => s.id === n.stone)) throw new Error(`Node ${n.index}: unknown stone ${n.stone}`);
  for (const i of [...n.and, ...n.or]) if (!indexes.has(i) && !empty.includes(i)) throw new Error(`Node ${n.index} needs an unknown node ${i}`);
}
writeFileSync(OUT, `${JSON.stringify(out)}\n`);
console.log(`${empty.length} empty slot(s) left out; ${out.nodes.length} nodes, ${out.stones.length} stones, ${out.shine.length} SHINE Stones written to ${OUT}.`);
