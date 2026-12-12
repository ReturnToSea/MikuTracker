// node scripts/erda-link-icons.mjs: downloads the Erda Link tab's pictures (Nexon's art) into the data folder's
// item-icons/erda/, by hand (v6.3.0). Each stone's picture and its locked one, and the tree's background, from
// masonym.dev's own copies (its Erda Link calculator); the SHINE Stones' runestone art by tier (locked, from Lv. 1, 10 and
// 15) from haku.network, as mapledoro draws them (masonym has none). Never in git, and the app itself never contacts
// either: it only serves what's in the folder. Pictures already there are skipped. MIKU_DATA_DIR picks another data folder.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const UA = { "User-Agent": "MikuTracker Erda Link icons (personal, by hand)" };
const MASON = "https://masonym.dev/erda-link";
const data = process.env.MIKU_DATA_DIR || path.join(os.homedir(), "Library", "Application Support", "MikuTracker");
const dir = path.join(data, "item-icons", "erda");
mkdirSync(dir, { recursive: true });
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const figures = JSON.parse(readFileSync(path.join(import.meta.dirname, "..", "server", "src", "gameFigures", "erda-link.json"), "utf8"));

// file name → where it comes from (the stones as the server names them: <category>-<id>.png, -off for the locked one)
const wanted = new Map([["background.png", `${MASON}/erdalink-background.png`]]);
for (const s of figures.stones) {
  wanted.set(`${s.category}-${s.id}.png`, `${MASON}/stones/18112/${s.category}/${s.id}/icon.png`);
  wanted.set(`${s.category}-${s.id}-off.png`, `${MASON}/stones/18112/${s.category}/${s.id}/iconDisabled.png`);
}
for (const tier of [0, 1, 2, 3]) wanted.set(`runestone-${tier}.png`, `https://haku.network/api/img/ui/erdalink/runestone/${tier}/icon.png`);

let got = 0;
const missing = [];
for (const [name, url] of wanted) {
  if (existsSync(path.join(dir, name))) continue;
  await pause(150);
  const res = await fetch(url, { headers: UA }).catch(() => null);
  const bytes = res?.ok ? Buffer.from(await res.arrayBuffer()) : null;
  // Only real PNG pictures (they start with the PNG signature).
  if (!bytes || bytes.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") {
    missing.push(`${name} ${url}`);
    continue;
  }
  writeFileSync(path.join(dir, name), bytes);
  got += 1;
}
console.log(`${got} pictures downloaded into ${dir}; ${wanted.size - missing.length} of ${wanted.size} present.`);
if (missing.length) console.log(`Missing (a letter shows instead):\n${missing.join("\n")}`);
