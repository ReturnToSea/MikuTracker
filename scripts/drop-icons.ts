// npx tsx scripts/drop-icons.ts: downloads the pictures of the boss drops MapleScouter's captures don't
// have (GMS-only items: the Arcane Umbra and AbsoLab boxes, the Green Jade ring box, the Whisper Crystals…;
// gameFigures/bossDrops.ts's WIKI_PICS) from the GMS wiki into the data folder's item-icons/drops/
// (<name>.png), by hand (v5.1.0). Run after `node scripts/maplescouter-icons.mjs <captures>`. Never in git
// (Nexon's art); the app never contacts the wiki. Pictures already there are skipped; each item's file
// names are tried in order. MIKU_DATA_DIR picks another data folder.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { WIKI_PICS } from "../server/src/gameFigures/bossDrops";

const UA = { "User-Agent": "MikuTracker boss drop icons (personal, by hand)" };
const data = process.env.MIKU_DATA_DIR || path.join(os.homedir(), "Library", "Application Support", "MikuTracker");
const dir = path.join(data, "item-icons", "drops");
mkdirSync(dir, { recursive: true });
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
const todo = Object.entries(WIKI_PICS).filter(([pic]) => !existsSync(path.join(dir, `${pic}.png`)));

// Every file name's address, in one request.
const names = todo.flatMap(([, files]) => files.map((f) => `File:${f}`));
const urls = new Map<string, string>();
if (names.length) {
  const info = (await (await fetch(`https://maplestorywiki.net/api.php?${new URLSearchParams({ action: "query", titles: names.join("|"), prop: "imageinfo", iiprop: "url", format: "json", formatversion: "2" })}`, { headers: UA })).json()) as {
    query: { normalized?: { from: string; to: string }[]; pages: { title: string; imageinfo?: { url: string }[] }[] };
  };
  const named = new Map((info.query.normalized ?? []).map((n) => [n.to, n.from]));
  for (const p of info.query.pages) if (p.imageinfo?.[0]?.url) urls.set(named.get(p.title) ?? p.title, p.imageinfo[0].url);
}
let got = 0;
const missing: string[] = [];
for (const [pic, files] of todo) {
  const url = files.map((f) => urls.get(`File:${f}`)).find(Boolean);
  await pause(200);
  const res = url ? await fetch(url, { headers: UA }).catch(() => null) : null;
  const bytes = res?.ok ? Buffer.from(await res.arrayBuffer()) : null;
  // Only real PNG pictures.
  if (!bytes || bytes.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") {
    missing.push(`${pic} (tried ${files.join(", ")})`);
    continue;
  }
  writeFileSync(path.join(dir, `${pic}.png`), bytes);
  got += 1;
}
console.log(`${got} pictures downloaded into ${dir}; ${Object.keys(WIKI_PICS).length - missing.length} of ${Object.keys(WIKI_PICS).length} present.`);
if (missing.length) console.log(`Not found (add the wiki's file name to WIKI_PICS):\n- ${missing.join("\n- ")}`);
