// node scripts/emblem-data.mjs: builds the class emblems list for the Quanah Gear tab
// (server/src/gameFigures/class-emblems.json) from the MapleStory Wiki (the GMS wiki), and downloads
// their pictures into the data folder's item-icons/ (<item id>.png, never in git), by hand, after a GMS
// patch that adds a class or an emblem. Never part of the app or its tests: the app only reads the file.
// Polite: one request at a time, with a pause. (v6.0.0, the owner: each class's Gold emblem, on the
// Quanah tab only; the normal Equipment page keeps gear-items.json's emblems.)
//
// Which emblems: the wiki's Emblem/Classes pages (one per faction: Explorers, Cygnus Knights, Heroes, …),
// each a tab per class (or one table for the whole faction) listing its emblems Silver then Gold: each
// class's top row is its emblem (Gold, or Kaiser's Dragon Emblem, Angelic Buster's Angel Emblem,
// Xenon's Hybrid Heart, Zero's Eternal Time Emblem), with its id, name, level, stats and picture as listed.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const OUT = path.resolve(import.meta.dirname, "../server/src/gameFigures/class-emblems.json");
const UA = { "User-Agent": "MikuTracker class emblems (personal, by hand)" };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const data = process.env.MIKU_DATA_DIR || path.join(os.homedir(), "Library", "Application Support", "MikuTracker");
const iconDir = path.join(data, "item-icons");
const { jobs } = JSON.parse(readFileSync(path.resolve(import.meta.dirname, "../server/src/gameFigures/gear-items.json"), "utf8"));
const JOBS = Object.keys(jobs);

async function wiki(params) {
  await pause(300);
  const url = `https://maplestorywiki.net/api.php?${new URLSearchParams({ ...params, format: "json", formatversion: "2" })}`;
  const res = await fetch(url, { headers: UA });
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return res.json();
}
const unlink = (s) => s.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1").replace(/'''/g, "").trim();

// A faction page's tabs ("|-|Aran=" …), or the whole page as one tab named after the faction.
function tabsOf(text, faction) {
  const parts = text.split(/^\|-\|([^=\n]+)=\s*$/m);
  if (parts.length === 1) return [[faction, text]];
  const out = [];
  for (let k = 1; k < parts.length; k += 2) out.push([parts[k].trim(), parts[k + 1]]);
  return out;
}
// A tab's emblem rows ({{Equipment Table Row |itemid= |itemimage= |itemname= |requirements= |effects= }}).
function rowsOf(text) {
  return [...text.matchAll(/\{\{Equipment Table Row([\s\S]*?)\}\}/g)].map((m) => {
    const f = (k) => new RegExp(`\\|${k}=([^\\n]*)`).exec(m[1])?.[1]?.trim() ?? "";
    return { id: Number(f("itemid")) || null, file: f("itemimage") || null, name: unlink(f("itemname")), level: Number(/(\d+)/.exec(f("requirements"))?.[1]) || null, effects: f("effects") };
  });
}
// "All Stats: +10<br />Weapon Attack: +2<br />Magic Attack: +2" as stats.
const STAT_KEYS = { "All Stats": ["str", "dex", "int", "luk"], STR: ["str"], DEX: ["dex"], INT: ["int"], LUK: ["luk"], "Max HP": ["hp"], "Max MP": ["mp"], "Weapon Attack": ["att"], "Magic Attack": ["matt"], Defense: ["def"] };
function statsOf(effects, report, name) {
  const out = {};
  for (const part of effects.split(/<br\s*\/?>/)) {
    const m = /^\s*([^:]+):\s*\+?([\d,]+)\s*$/.exec(unlink(part));
    const keys = m && STAT_KEYS[m[1].trim()];
    if (!keys) {
      if (part.trim()) report.push(`stat not read: ${name} "${part.trim()}"`);
      continue;
    }
    for (const k of keys) out[k] = Number(m[2].replace(/,/g, ""));
  }
  return out;
}

// A tab's name as Nexon's job names: a job, or a faction or family.
const FACTION = {
  Explorers: ["Hero", "Paladin", "Dark Knight", "Arch Mage Fire/Poison", "Arch Mage Ice/Lightning", "Bishop", "Bow Master", "Marksman", "Pathfinder", "Night Lord", "Shadower", "Dual Blade", "Buccaneer", "Corsair", "Cannoneer"],
  "Cygnus Knights": ["Dawn Warrior", "Blaze Wizard", "Wind Archer", "Night Walker", "Thunder Breaker", "Mihile"],
  Resistance: ["Blaster", "Battle Mage", "Wild Hunter", "Mechanic"],
  "Demon Slayer / Demon Avenger": ["Demon Slayer", "Demon Avenger"],
};
const ALIAS = { Bowmaster: "Bow Master", Normal: "Resistance", Demon: "Demon Slayer / Demon Avenger", Demons: "Demon Slayer / Demon Avenger" };
const jobsOf = (tab) => {
  const name = ALIAS[tab] ?? tab;
  return JOBS.includes(name) ? [name] : (FACTION[name] ?? []);
};

const FACTIONS = [["Explorer", "Explorers"], ["Cygnus Knight", "Cygnus Knights"], ["Hero", "Heroes"], ["Resistance", "Resistance"], ["Transcendent", "Transcendents"], ["Friends World", "Friends World"], ["Nova", "Nova"], ["Flora", "Flora"], ["Anima", "Anima"], ["Sengoku", "Sengoku"], ["Jianghu", "Jianghu"], ["Shine", "Shine"], ["Demon", "Demon"]];
const report = [];
const d = await wiki({ action: "query", prop: "revisions", rvprop: "content", rvslots: "main", redirects: "1", titles: FACTIONS.map(([t]) => `Emblem/Classes/${t}`).join("|") });
const text = new Map(d.query.pages.map((p) => [p.title, p.missing ? null : (p.revisions?.[0]?.slots?.main?.content ?? "")]));
const emblems = [];
for (const [page, faction] of FACTIONS) {
  const t = text.get(`Emblem/Classes/${page}`);
  if (!t) {
    report.push(`missing page: Emblem/Classes/${page}`);
    continue;
  }
  for (const [tab, body] of tabsOf(t, faction)) {
    const top = rowsOf(body).at(-1);
    const forJobs = jobsOf(tab);
    if (!top?.id) report.push(`no emblem row: ${page} / ${tab}`);
    else if (forJobs.length === 0) report.push(`tab not a job or faction: ${page} / ${tab} (${top.name})`);
    else emblems.push({ id: top.id, name: top.name, level: top.level, jobs: forJobs, stats: statsOf(top.effects, report, top.name), file: top.file });
  }
}
emblems.sort((a, b) => a.name.localeCompare(b.name));
const covered = new Set(emblems.flatMap((e) => e.jobs));
for (const j of JOBS) if (!covered.has(j)) report.push(`no class emblem for ${j}`);
for (const j of JOBS) {
  const mine = emblems.filter((e) => e.jobs.includes(j));
  if (mine.length > 1) report.push(`more than one class emblem for ${j}: ${mine.map((e) => e.name).join(", ")}`);
}
writeFileSync(OUT, `${JSON.stringify({ generated: new Date().toISOString().slice(0, 10), sources: "MapleStory Wiki (the GMS wiki): the Emblem/Classes pages, each class's top emblem", emblems }, null, 1)}\n`);
console.log(`${emblems.length} class emblems written to ${OUT}`);

// The pictures (Nexon's art), as scripts/gear-icons.mjs does; those already there are skipped.
mkdirSync(iconDir, { recursive: true });
const todo = emblems.filter((e) => e.file && !existsSync(path.join(iconDir, `${e.id}.png`)));
if (todo.length) {
  const info = await wiki({ action: "query", titles: todo.map((e) => `File:${e.file}`).join("|"), prop: "imageinfo", iiprop: "url" });
  const named = new Map((info.query.normalized ?? []).map((n) => [n.to, n.from]));
  const urls = new Map(info.query.pages.filter((p) => p.imageinfo?.[0]?.url).map((p) => [named.get(p.title) ?? p.title, p.imageinfo[0].url]));
  for (const e of todo) {
    await pause(150);
    const url = urls.get(`File:${e.file}`);
    const res = url ? await fetch(url, { headers: UA }).catch(() => null) : null;
    const bytes = res?.ok ? Buffer.from(await res.arrayBuffer()) : null;
    if (!bytes || bytes.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") report.push(`no picture: ${e.name} (${e.file})`);
    else writeFileSync(path.join(iconDir, `${e.id}.png`), bytes);
  }
}
console.log(report.length ? `Report:\n- ${report.join("\n- ")}` : "Nothing to report.");
