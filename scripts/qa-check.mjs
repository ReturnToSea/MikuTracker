// npm run qa:check: clicks through every button and edge case of the production build, in a real
// browser (Chrome), on a QA copy started empty with the fake Nexon. Nothing here touches your data
// or the internet, and nothing depends on your characters: it adds made-up ones, writes a known
// history into the copy, and makes the fake Nexon level one up and lose another. Run before each
// version (CLAUDE.md). Screenshots go to the folder it prints. Exit status 1 if anything failed.
//   CHROME=/path/to/chrome  if Chrome isn't in /Applications
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import Database from "better-sqlite3";
import { chromium } from "playwright-core";
import { API_PORT, FAKE_NEXON, repo, startQa } from "./qa.mjs";

const BASE = `http://127.0.0.1:${API_PORT}`;
const SHOTS = mkdtempSync(path.join(os.tmpdir(), "miku-qa-check-"));
const results = [];
const check = (area, what, ok, detail = "") => {
  results.push({ area, what, ok: Boolean(ok), detail });
  console.log(`${ok ? "PASS" : "FAIL"}  [${area}] ${what}${!ok && detail ? `  (${detail})` : ""}`);
};

const qa = await startQa({ empty: true, fakeNexon: true, devPage: false, onEnd: () => process.exit(1) });
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && !m.text().includes("Failed to load resource") && errors.push(`console: ${m.text()}`));
  const shot = (name) => page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true });
  const text = (sel) => page.locator(sel).first().innerText().catch(() => null);
  const count = (sel) => page.locator(sel).count();
  const tabNames = () => page.locator(".ctab b").allInnerTexts();
  const go = async (where = "/") => {
    await page.goto(BASE + where);
    await page.waitForLoadState("networkidle");
  };
  const settle = (ms = 400) => page.waitForTimeout(ms);
  const api = async (method, where, body) => {
    const r = await page.request.fetch(`${BASE}/api${where}`, { method, data: body, failOnStatusCode: false });
    return { status: r.status(), json: await r.json().catch(() => null) };
  };
  const nexon = (action, body) => fetch(`${FAKE_NEXON}/control/${action}`, { method: "POST", body: JSON.stringify(body) });
  const refresh = () => execFileSync("npx", ["tsx", "scripts/refresh.ts"], { cwd: path.join(repo, "server"), env: qa.env, encoding: "utf8" });
  const theme = () => page.evaluate(() => document.documentElement.dataset.theme);

  // ---------- the rail and pages ----------
  await go("/");
  for (const [label, where, heading] of [["EXP table", "/exp-table", "EXP table (GMS)"], ["Themes", "/themes", "Themes"], ["Gear", "/gear", null], ["Bosses", "/bosses", null], ["Pitched", "/pitched", null], ["Checklist", "/checklist", null], ["Symbols", "/symbols", null], ["Home", "/", null]]) {
    await page.locator(".rail a", { hasText: label }).first().click();
    await page.waitForFunction((l) => document.querySelector(".rail a.active")?.textContent?.includes(l), label, { timeout: 3000 }).catch(() => {});
    const url = new URL(page.url()).pathname;
    check("Rail", `"${label}" opens ${where} and is highlighted`, url === where && (await text(".rail a.active"))?.includes(label) && (!heading || (await text("h1.page-title")) === heading), url);
  }
  check("Rail", "no TBD tab left: after Bosses come Pitched (v5.0.0), Checklist, Symbols, HEXA (v3.0.0), Familiars (v3.2.0), Stats (v4.0.0) and Gear", (await page.locator(".rail a", { hasText: "TBD" }).count()) === 0 && (await page.locator(".rail a").nth(2).innerText()).includes("Pitched") && (await page.locator(".rail a").nth(3).innerText()).includes("Checklist") && (await page.locator(".rail a").nth(4).innerText()).includes("Symbols") && (await page.locator(".rail a").nth(5).innerText()).includes("HEXA") && (await page.locator(".rail a").nth(6).innerText()).includes("Familiars") && (await page.locator(".rail a").nth(7).innerText()).includes("Stats") && (await page.locator(".rail a").nth(8).innerText()).includes("Gear"));
  for (let n = 1; n <= 4; n++) {
    await go(`/tbd/${n}`);
    check("TBD", `/tbd/${n} shows the placeholder`, (await text(".notice")) === "A feature still to be decided.");
  }
  await go("/no-such-page");
  check("Rail", "an unknown address goes to Home", new URL(page.url()).pathname === "/");
  await go("/themes");
  check("Rail", "reloading on a page stays on it", (await text("h1.page-title")) === "Themes");

  // ---------- an empty start ----------
  await go("/");
  check("Home", "no characters yet: says so", (await text(".notice")) === "No characters on Kronos yet. Use + to add one.");
  check("Home", "not checked yet: says so", /Not checked yet/.test((await text(".updated")) ?? ""));

  // ---------- the + box ----------
  const plus = page.locator(".add-tab");
  const search = async (name, wait = true) => {
    await page.locator('input[aria-label="Character name"]').fill(name);
    await page.locator(".popover button[type=submit]").click();
    if (wait) await page.waitForFunction(() => !document.querySelector(".popover button[type=submit]")?.disabled, null, { timeout: 30000 });
    await settle(200);
  };
  await plus.click();
  check("Add box", "+ opens the box, titled with the world", (await text(".popover h3")) === "Add a character on Kronos");
  check("Add box", "the name field has focus", await page.locator('input[aria-label="Character name"]').evaluate((el) => el === document.activeElement));
  const plusBox = await plus.boundingBox();
  const popBox = await page.locator(".popover").boundingBox();
  check("Add box", "it opens just below the +, left edges lined up", Math.abs(popBox.x - plusBox.x) < 2 && popBox.y >= plusBox.y + plusBox.height - 4);
  await page.keyboard.press("Escape");
  check("Add box", "Escape closes it", (await count(".popover")) === 0);
  await plus.click();
  await page.mouse.click(700, 800);
  check("Add box", "a click outside closes it", (await count(".popover")) === 0);
  await plus.click();
  await plus.click();
  check("Add box", "clicking + again closes it", (await count(".popover")) === 0);
  await plus.click();
  for (const [typed, why] of [["", "empty"], ["a b", "a space"], ["Miku!", "a symbol"], ["ABCDEFGHIJKLM", "13 characters"], ["ミク", "non-Latin letters"]]) {
    await search(typed, false);
    check("Add box", `refuses a name with ${why} before asking Nexon`, (await text(".popover .error")) === "Names are 1–12 letters and numbers");
  }
  await search("Nobody1");
  check("Add box", "a name nobody has: not found", /No character named Nobody1/.test((await text(".popover .error")) ?? ""));
  await search("SakuraRin");
  check("Add box", "a character on the other world says which", (await text(".popover .error")) === "SakuraRin is on Hyperion, not Kronos.");
  await nexon("set", { name: "Broken", worldID: 45, level: 200, exp: 5_000_000_000, jobName: "Hero", worldRank: 5, overallRank: 5 }); // more EXP than level 200 has
  await search("Broken");
  check("Add box", "numbers that don't fit the EXP table are refused, saying why", /doesn't fit the EXP table/.test((await text(".popover .error")) ?? ""));
  await search("mikubeam");
  const found = (await text(".found")) ?? "";
  check("Add box", "the preview: Nexon's spelling, job, level, ranks, Legion", /MikuBeam/.test(found) && /Kanna/.test(found) && /285/.test(found) && /#6,390/.test(found) && /#19,172/.test(found) && /5,804/.test(found), found.replace(/\n/g, " | "));
  const img = await page.locator(".found img").evaluate((i) => [i.naturalWidth, i.getBoundingClientRect().width]);
  check("Add box", "the avatar arrives (from the server) and shows at 2×", img[0] === 96 && img[1] === 192, String(img));
  const pop2 = await page.locator(".popover").boundingBox();
  const top = await page.locator(".block.top").boundingBox();
  check("Add box", "with a result it still fits inside its section", pop2.x >= top.x - 1 && pop2.x + pop2.width <= top.x + top.width + 1);
  await shot("01-add-preview");
  const t0 = Date.now();
  await page.locator(".found-add").click();
  await page.waitForFunction(() => [...document.querySelectorAll(".ctab b")].some((b) => b.textContent === "MikuBeam"), null, { timeout: 10000 });
  check("Add", "Add is instant after a search (remembered)", Date.now() - t0 < 1000, `${Date.now() - t0} ms`);
  check("Add", "the box closes and the new character is selected", (await count(".popover")) === 0 && (await text('.ctab[aria-selected="true"] b')) === "MikuBeam");
  const addOne = async (name) => {
    await plus.click();
    await search(name);
    await page.locator(".found-add").click();
    await page.waitForFunction((n) => [...document.querySelectorAll(".ctab b")].some((b) => b.textContent === n), name, { timeout: 15000 });
    await settle();
  };
  await addOne("LeekSpin");
  check("Legion", "a world's Legion shows on its other characters, from whoever it's listed under", /listed under MikuBeam/.test((await text("main")) ?? ""));
  await addOne("MaxedOut");
  const maxed = (await text("main")) ?? "";
  check("Level 300", "the summary says it's the highest level", /Level 300: the highest level\./.test(maxed));
  check("Level 300", "Time to level: nothing left to reach", /Level 300: nothing left to reach\./.test(maxed));
  check("New character", "the chart says there's no history yet", /No EXP history yet/.test(maxed));
  check("New character", "the range boxes show dashes", (await page.locator(".range-avg").allInnerTexts()).every((t) => t.startsWith("—")));
  await plus.click();
  await search("MikuBeam");
  check("Add box", "an added character shows 'Added', disabled", (await text(".found-add")) === "Added" && (await page.locator(".found-add").isDisabled()));
  await page.keyboard.press("Escape");
  check("API", "adding a duplicate directly is refused (409)", (await api("POST", "/characters", { world: 45, name: "mikubeam" })).status === 409);
  await shot("02-level-300");

  // ---------- Hyperion ----------
  await page.locator("button", { hasText: "Hyperion" }).first().click();
  await settle(600);
  check("Worlds", "Hyperion starts empty, and says so", (await text(".notice")) === "No characters on Hyperion yet. Use + to add one.");
  await addOne("NewHere");
  check("Legion", "N/A until the world's Legion character is added", /N\/A/.test((await text("main")) ?? ""));
  await addOne("SakuraRin");
  await page.locator(".ctab", { hasText: "NewHere" }).click();
  await settle();
  check("Legion", "…then shown on the world's others", /4,200/.test((await text("main")) ?? "") && /listed under SakuraRin/.test((await text("main")) ?? ""));
  await go("/");
  check("Worlds", "the world choice is saved", (await text('[aria-label="World"] [aria-pressed="true"]')) === "Hyperion");
  await page.locator("button", { hasText: "Kronos" }).first().click();
  await settle(600);
  check("Worlds", "each world keeps its own characters", (await tabNames()).join(",") === "MikuBeam,LeekSpin,MaxedOut", (await tabNames()).join(","));

  // ---------- selecting, reordering, deleting ----------
  await page.locator(".ctab", { hasText: "LeekSpin" }).click();
  await settle();
  await go("/");
  check("Select", "the selection is saved", (await text('.ctab[aria-selected="true"] b')) === "LeekSpin");
  await page.locator(".ctab", { hasText: "MaxedOut" }).focus();
  await page.keyboard.press("Alt+ArrowLeft");
  await settle(600);
  check("Reorder", "Alt+← moves a tab left", (await tabNames()).join(",") === "MikuBeam,MaxedOut,LeekSpin", (await tabNames()).join(","));
  await page.keyboard.press("Alt+ArrowLeft");
  await page.keyboard.press("Alt+ArrowLeft"); // already first
  await settle(600);
  check("Reorder", "Alt+← at the start stays first", (await tabNames()).join(",") === "MaxedOut,MikuBeam,LeekSpin", (await tabNames()).join(","));
  await page.locator(".ctab", { hasText: "MaxedOut" }).dragTo(page.locator(".ctab", { hasText: "LeekSpin" }));
  await settle(800);
  check("Reorder", "dragging a tab onto another moves it there", (await tabNames()).join(",") === "MikuBeam,LeekSpin,MaxedOut", (await tabNames()).join(","));
  await go("/");
  check("Reorder", "the order is saved", (await tabNames()).join(",") === "MikuBeam,LeekSpin,MaxedOut");
  await page.locator(".ctab", { hasText: "MaxedOut" }).click();
  // (the delete link is the picked character's: wait until the tab is picked)
  await page.locator(".ctab[aria-selected='true']", { hasText: "MaxedOut" }).waitFor({ timeout: 5000 });
  await page.keyboard.press("Alt+ArrowRight"); // already last: a move that goes nowhere
  let asked = "";
  page.once("dialog", (d) => ((asked = d.message()), d.dismiss()));
  await page.locator(".danger-link").click();
  await settle();
  check("Delete", "asks first, warning that history goes too", asked === "Delete MaxedOut? This also deletes all of its saved history.", asked);
  check("Delete", "Cancel keeps it", (await tabNames()).includes("MaxedOut"));
  page.once("dialog", (d) => d.accept());
  await page.locator(".danger-link").click();
  await page.waitForFunction(() => ![...document.querySelectorAll(".ctab b")].some((b) => b.textContent === "MaxedOut"), null, { timeout: 10000 }).catch(() => {});
  check("Delete", "OK deletes it (even right after a move that went nowhere), the rest stay in order", (await tabNames()).join(",") === "MikuBeam,LeekSpin");
  check("API", "deleting an unknown character: 404", (await api("DELETE", "/characters/99999")).status === 404);

  // ---------- a known history: 90 days for MikuBeam ----------
  // 1T a day, except: 3 days ago 0, 6 days ago not checked (so 5 days ago covers 2 days, 2T), and today 0.4T so far.
  const db = new Database(path.join(qa.dir, "miku.db"));
  const miku = db.prepare("SELECT id, level, exp FROM Character WHERE name = 'MikuBeam'").get();
  const T = 1e12;
  const day = (back) => new Date(Date.now() - back * 864e5).toISOString().slice(0, 10);
  const gains = Array.from({ length: 100 }, (_, i) => {
    const back = 99 - i;
    return back === 6 ? null : back === 3 ? 0 : back === 5 ? 2 * T : back === 0 ? 0.4 * T : back === 99 ? 0 : T;
  });
  const now = db.prepare("SELECT totalExp FROM Snapshot WHERE characterId = ?").get(miku.id).totalExp;
  db.prepare("DELETE FROM Snapshot WHERE characterId = ?").run(miku.id);
  let total = Number(now) - gains.reduce((s, g) => s + (g ?? 0), 0);
  const insert = db.prepare("INSERT INTO Snapshot (characterId, capturedAt, day, level, exp, totalExp, gained, worldRank) VALUES (?, ?, ?, 285, 0, ?, ?, 6390)");
  gains.forEach((g, i) => {
    if (g === null) return;
    total += g;
    insert.run(miku.id, new Date().toISOString(), day(99 - i), BigInt(total), BigInt(g));
  });
  db.close();
  await page.locator(".ctab", { hasText: "MikuBeam" }).click();
  await go("/");
  const boxes = await page.locator(".range-box").allInnerTexts();
  // By hand: 7 days = today .4 + 1 + 1 + 0 + 1 + 2 (2 days) + … the 7th day back is the missed one, so it starts from the end of day 7 back:
  // 0.4 + 1 + 1 + 0 + 1 + 2 = 5.4T over 7 days (6 back had no snapshot: from the end of 7 back, 7 days to today).
  check("Ranges", "7 days: 5.4T total, 771B a day, by hand", /771B/.test(boxes[0]) && /5\.40T/.test(boxes[0]), boxes[0].replace(/\n/g, " "));
  // 14 days: 5.4 + 7 more 1T days = 12.4T over 14 days.
  check("Ranges", "14 days: 12.4T total, 886B a day, by hand", /886B/.test(boxes[1]) && /12\.4T/.test(boxes[1]), boxes[1].replace(/\n/g, " "));
  // 90 days: 12.4 + 76 more 1T days = 88.4T over 90 days.
  check("Ranges", "90 days: 88.4T total, 982B a day, by hand", /982B/.test(boxes[3]) && /88\.4T/.test(boxes[3]), boxes[3].replace(/\n/g, " "));
  for (const d of [7, 14, 30, 90]) {
    await page.locator('section[aria-label="EXP"] [aria-label="Days shown"] button', { hasText: `${d} days` }).click();
    await settle(200);
    check("Ranges", `the "${d} days" button shows ${d} bars and highlights its box`, (await count(".bar-col")) === d && (await text(".range-box.on .range-name"))?.toLowerCase() === `${d} days`);
  }
  await page.locator(".range-box").nth(0).click();
  await settle(200);
  check("Ranges", "clicking a box picks its range (the buttons follow)", (await count(".bar-col")) === 7 && (await text('section[aria-label="EXP"] [aria-label="Days shown"] [aria-pressed="true"]')) === "7 days");
  const labels = await page.locator(".bar-label").allInnerTexts();
  check("Chart", "7 bars: amounts, the 0 day, the missed day empty, '2 days', today so far", labels.map((l) => l.replace(/\n/g, " ")).join("|") === "|2.00T 2 days|1.00T|0|1.00T|1.00T|400B", labels.join("|"));
  check("Chart", "the last bar is today, dated 'Today'", (await page.locator(".xaxis span").last().innerText()) === "Today" && /\(today\)/.test((await page.locator(".bar-col").last().getAttribute("title")) ?? ""));
  check("Chart", "the missed day says so in its tooltip", /no data/.test((await page.locator(".bar-col").first().getAttribute("title")) ?? ""));
  check("Chart", "the countdown to 00:00 UTC is shown", /New day in \d+h \d\dm \d\ds/.test((await text(".countdown")) ?? ""));
  const ttl = (await text('section[aria-label="Time to level"]')) ?? "";
  check("Time to level", "follows the chosen range (7 days)", /7-day average of 771B/.test(ttl), ttl.replace(/\n/g, " | ").slice(0, 120));
  await shot("03-history");

  // ---------- the Level view (v1.1.0) ----------
  // The same history as levels: MikuBeam ends at 285 and 86.92% (86.5T of 99.5T); 88.4T earlier it was
  // just below 285, so the line crosses into 285 near the start of the 90 days.
  await page.locator(".chart-view button", { hasText: "Level" }).click();
  await settle(300);
  check("Level", "'Level' swaps the bars for the level line (7 days: 7 columns)", (await count(".bar-col")) === 0 && (await count(".level-col")) === 7 && (await count(".level-line polyline")) === 1);
  check("Level", "today's tooltip: Lv. 285 · 86.92%", /Lv\. 285 · 86\.92%/.test((await page.locator(".level-col").last().getAttribute("title")) ?? ""), await page.locator(".level-col").last().getAttribute("title"));
  check("Level", "the missed day has no point, and says so", /no data/.test((await page.locator(".level-col").first().getAttribute("title")) ?? "") && (await count(".level-dot")) === 6);
  await page.locator('section[aria-label="EXP"] [aria-label="Days shown"] button', { hasText: "90 days" }).click();
  await settle(300);
  check("Level", "90 days: the level-up into 285 is marked", (await count(".level-dot.up")) === 1 && /reached 285/.test((await page.locator(".level-col").evaluateAll((cols) => cols.map((c) => c.title).join("|")))), "");
  check("Level", "the scale labels levels", (await page.locator(".yaxis span").allInnerTexts()).some((t) => t === "285"));
  await shot("03b-level");
  await page.locator(".chart-view button", { hasText: "EXP per day" }).click();
  await page.locator('section[aria-label="EXP"] [aria-label="Days shown"] button', { hasText: "7 days" }).click();
  await settle(300);

  // ---------- Challenger (v4.2.0): characters added and changed by hand ----------
  await page.locator("button", { hasText: "Challenger" }).first().click();
  await settle(600);
  check("Challenger", "the third world starts empty, and says so", (await text(".notice")) === "No characters on Challenger yet. Use + to add one.");
  await plus.click();
  check("Challenger", "+ opens the by-hand box: name, class, level; no Nexon search", (await text(".popover h3")) === "Add a character on Challenger" && (await count('input[aria-label="Character name"]')) === 0 && (await count(".class-picker")) === 1);
  await page.locator(".popover label", { hasText: "Name" }).locator("input").fill("Hatsune");
  await page.locator('.class-picker input[role="combobox"]').fill("le");
  await settle(100);
  const offered = await page.locator('.class-list [role="option"]').allInnerTexts();
  check("Challenger", "typing filters the classes, those starting with it first (Lethe offered)", offered.join(",") === "Lethe,Adele,Battle Mage,Mihile,Sia Astelle", offered.join(","));
  await page.locator('.class-list [role="option"]', { hasText: "Lethe" }).click();
  await page.locator(".popover label", { hasText: "Level" }).locator("input").fill("200");
  await shot("03c-challenger-add");
  await page.locator(".popover button[type=submit]").click();
  await page.waitForFunction(() => [...document.querySelectorAll(".ctab b")].some((b) => b.textContent === "Hatsune"), null, { timeout: 10000 }).catch(() => {});
  await settle(300);
  const hero = (await text(".hero")) ?? "";
  check("Challenger", "added and selected: Lethe · Challenger, level 200, a blank picture, no EXP bar", /Lethe · Challenger/.test(hero) && (await text(".level")) === "200" && (await count(".hero .avatar-blank")) === 1 && (await count(".hero .expbar")) === 0, hero.replace(/\n/g, " | "));
  check("Challenger", "no ranks, Legion or time to level; the note and the typed level graph instead", (await count(".stats")) === 0 && (await count('section[aria-label="Time to level"]')) === 0 && /Added by hand/.test((await text("main")) ?? "") && (await count(".level-dot")) === 1);
  await page.locator(".level-box .link-button").click();
  await page.locator('input[aria-label="New level"]').fill("190");
  check("Challenger", "a lower level asks first (Save anyway)", /lower than 200/.test((await text(".level-edit")) ?? "") && (await text('.level-edit button[type="submit"]')) === "Save anyway");
  await page.locator('input[aria-label="New level"]').fill("214");
  await page.locator('.level-edit button[type="submit"]').click();
  await page.waitForFunction(() => document.querySelector(".level")?.textContent === "214", null, { timeout: 10000 }).catch(() => {});
  check("Challenger", "Change level saves today's level (tab and card)", (await text(".level")) === "214" && (await text('.ctab[aria-selected="true"] small'))?.startsWith("Lv. 214"));
  await page.locator(".page-foot .link-button", { hasText: "Rename" }).click();
  await page.locator('input[aria-label="New name"]').fill("Mikurin");
  await page.locator('.rename button[type="submit"]').click();
  await page.waitForFunction(() => [...document.querySelectorAll(".ctab b")].some((b) => b.textContent === "Mikurin"), null, { timeout: 10000 }).catch(() => {});
  check("Challenger", "Rename… renames it", (await text(".hero h2")) === "Mikurin");
  const letheId = (await api("GET", "/characters?world=900")).json.characters[0].id;
  const letheHexa = (await api("GET", `/hexa/${letheId}`)).json;
  check("HEXA", "Lethe (v4.3.0): worked out from MapleScouter's figures, her next upgrade adding final damage", letheHexa.known === true && /^MapleScouter's figures/.test(letheHexa.source) && letheHexa.priority[0]?.fd > 0, `${letheHexa.source} · ${letheHexa.priority[0]?.fd}`);
  await shot("03d-challenger");
  check("API", "searching Nexon on Challenger is refused (400)", (await api("GET", "/search?world=900&name=MikuBeam")).status === 400);
  const kronosId = (await api("GET", "/characters?world=45")).json.characters[0].id;
  check("API", "a Kronos character can't be changed by hand (400)", (await api("PATCH", `/characters/${kronosId}`, { level: 290 })).status === 400);
  await page.locator("button", { hasText: "Kronos" }).first().click();
  await settle(600);

  // ---------- a refresh: a level-up, and a character that disappears ----------
  await nexon("set", { name: "MikuBeam", level: 286, exp: 1_000 });
  await nexon("remove", { name: "LeekSpin" });
  const out = refresh();
  check("Refresh", "the run checks Kronos and Hyperion, never Challenger: 3 updated, 1 not found", /Checked 4: 3 updated, 1 not found, 0 failed/.test(out), out.trim());
  await go("/");
  check("Refresh", "the level-up shows (286) in the tab and summary", (await text('.ctab[aria-selected="true"] small'))?.startsWith("Lv. 286") && /286/.test((await text(".hero")) ?? ""));
  check("Refresh", "today's bar grew by the EXP to the level-up", (await page.locator(".bar-label").last().innerText()) !== "400B");
  check("Refresh", "the last check shows at the top", /Checked Nexon/.test((await text(".updated")) ?? ""));
  await page.locator(".ctab", { hasText: "LeekSpin" }).click();
  await settle();
  check("Refresh", "a character Nexon no longer has is marked, keeping its numbers", /Not found in Nexon's rankings since/.test((await text("main")) ?? ""));
  await nexon("reset", {});

  // ---------- the Bosses tab (v1.2.0) ----------
  // Kronos has MikuBeam and LeekSpin now; Hyperion has NewHere and SakuraRin.
  const card = (name) => page.locator("article.boss-card", { has: page.locator("h2", { hasText: name }) });
  const dialog = page.getByRole("dialog");
  const planCard = (name) => dialog.getByRole("group", { name, exact: true });
  await go("/bosses");
  check("Bosses", "a card for each of the world's characters, in tab order", (await page.locator("article.boss-card h2").allInnerTexts()).join(",") === "MikuBeam,LeekSpin");
  check("Bosses", "nothing planned yet: each card says so", (await page.locator(".boss-empty").count()) === 2);
  check("Bosses", "the weekly reset countdown and the price patch show", /Weekly reset in (\d+d \d+h|\d+h \d+m|\d+m) · \w{3} \d+:\d\d [AP]M your time/.test((await text(".countdown")) ?? "") && /v\.272/.test((await text(".page-head")) ?? ""), await text(".countdown"));
  await card("MikuBeam").getByRole("button", { name: "Plan bosses…" }).click();
  check("Planner", "opens for that character, with focus inside", (await dialog.getByRole("heading").first().innerText()) === "Plan bosses · MikuBeam" && (await dialog.evaluate((d) => d === document.activeElement)));
  check("Planner", "lists every boss once: 25 weekly, then Black Mage", (await dialog.getByRole("group").filter({ has: page.locator(".plan-pick") }).count()) === 26 && (await dialog.locator(".plan-grid").last().locator(".plan-card").count()) === 1);
  check("Planner", "v.272's daily bosses aren't offered (Hilla, Pink Bean, Cygnus)", (await planCard("Hilla").count()) + (await planCard("Pink Bean").count()) + (await planCard("Cygnus").count()) === 0 && (await planCard("Verus Hilla").count()) === 1);
  check("Planner", "a boss not in the plan has its controls off", (await planCard("Magnus").getByRole("button", { name: "Hard" }).isDisabled()) && (await planCard("Magnus").getByRole("button", { name: "More people" }).isDisabled()));
  if (existsSync(path.join(qa.dir, "boss-art"))) {
    const art = await planCard("Lucid").locator("img").evaluate((i) => [i.naturalWidth, i.getBoundingClientRect().width, getComputedStyle(i).imageRendering]);
    check("Planner", "banners show at 2× with sharp pixels", art[0] === 135 && art[1] === 270 && art[2] === "pixelated", String(art));
  }
  const fifteen = ["Zakum", "Papulatus", "Vellum", "Akechi Mitsuhide", "Lotus", "Damien", "Guardian Angel Slime", "Lucid", "Will", "Gloom", "Verus Hilla", "Darknell", "Chosen Seren", "Kalos the Guardian", "First Adversary"];
  for (const n of fifteen) await dialog.getByRole("checkbox", { name: `Plan ${n}` }).click();
  await planCard("Lotus").getByRole("button", { name: "Extreme" }).click();
  const more = planCard("Lotus").getByRole("button", { name: "More people" });
  await more.click();
  check("Planner", "Extreme Lotus: a party of 2 at most, and the meso per person halves", (await planCard("Lotus").locator(".plan-party").innerText()).includes("party of 2") && (await more.isDisabled()) && (await planCard("Lotus").locator(".plan-meso").innerText()) === "699M");
  check("Planner", "15 weekly bosses: warns that the least valuable won't count", /15 weekly bosses · 1 over the 14-crystal limit/.test(await dialog.locator(".modal-head").innerText()));
  await dialog.getByRole("checkbox", { name: "Plan Black Mage" }).click();
  check("Planner", "Black Mage adds a monthly amount", /4\.50B a month/.test(await dialog.locator(".modal-head").innerText()));
  await shot("06-planner");
  await page.keyboard.press("Escape");
  check("Planner", "Escape closes it without saving", (await dialog.count()) === 0 && (await page.locator(".boss-empty").count()) === 2);
  await card("MikuBeam").getByRole("button", { name: "Plan bosses…" }).click();
  check("Planner", "opening again starts from the saved plan", !(await dialog.getByRole("checkbox", { name: "Plan Zakum" }).isChecked()));
  for (const n of [...fifteen, "Black Mage"]) await dialog.getByRole("checkbox", { name: `Plan ${n}` }).click();
  await dialog.getByRole("button", { name: "Save" }).click();
  await dialog.waitFor({ state: "detached" });
  const mikuCard = card("MikuBeam");
  check("Bosses", "the saved plan shows in game order", (await mikuCard.locator(".boss-row input").evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")))).join(",") === [...fifteen, "Black Mage"].map((n) => `${n} cleared`).join(","));
  check("Bosses", "the cheapest weekly crystal (Zakum) isn't counted, with a warning", (await mikuCard.locator(".boss-row.over input").evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")))).join() === "Zakum cleared" && /1 over the 14-crystal limit/.test(await mikuCard.innerText()));
  await mikuCard.getByRole("checkbox", { name: "Lucid cleared" }).click();
  await mikuCard.getByRole("checkbox", { name: "Black Mage cleared" }).click();
  await settle();
  await go("/bosses");
  check("Bosses", "ticks are saved: still ticked after reloading", (await mikuCard.getByRole("checkbox", { name: "Lucid cleared" }).isChecked()) && (await mikuCard.getByRole("checkbox", { name: "Black Mage cleared" }).isChecked()));
  check("Bosses", "the totals count the tick: 1 / 15 cleared", /1 \/ 15/.test(await page.locator(".boss-stats").innerText()) && (await mikuCard.locator(".boss-card-sum").innerText()).startsWith("1 / 15 cleared"));
  await shot("07-bosses");
  // A week and a month go by: the ticks are moved into the past (the server keeps them as last week's).
  const bossDb = new Database(path.join(qa.dir, "miku.db"));
  bossDb.prepare("UPDATE BossClear SET period = '2000-01-06' WHERE boss = 'lucid'").run();
  await go("/bosses");
  check("Bosses", "after the weekly reset: unticked, the plan kept", !(await mikuCard.getByRole("checkbox", { name: "Lucid cleared" }).isChecked()) && (await mikuCard.locator(".boss-row").count()) === 16);
  check("Bosses", "the monthly tick stays through the weekly reset", await mikuCard.getByRole("checkbox", { name: "Black Mage cleared" }).isChecked());
  bossDb.prepare("UPDATE BossClear SET period = '2000-01' WHERE boss = 'black_mage'").run();
  bossDb.close();
  await go("/bosses");
  check("Bosses", "after the monthly reset: Black Mage unticked", !(await mikuCard.getByRole("checkbox", { name: "Black Mage cleared" }).isChecked()));
  await page.getByRole("button", { name: "Hyperion" }).click();
  await settle();
  const hyperion = (await page.locator("article.boss-card h2").allInnerTexts()).join(",");
  check("Bosses", "the world switch shows Hyperion's characters", hyperion === "NewHere,SakuraRin", hyperion);
  await page.getByRole("button", { name: "Kronos" }).click();
  await settle();
  for (const [what, method, where, body, status] of [
    ["bosses: bad world", "GET", "/bosses?world=3", undefined, 400],
    ["plan: unknown boss", "PUT", `/bosses/${miku.id}/plan`, { plan: [{ boss: "nobody", difficulty: "Hard", partySize: 1 }] }, 400],
    ["plan: a party too big", "PUT", `/bosses/${miku.id}/plan`, { plan: [{ boss: "limbo", difficulty: "Hard", partySize: 4 }] }, 400],
    ["tick: a boss not planned", "PUT", `/bosses/${miku.id}/clears/magnus`, { cleared: true }, 409],
    ["tick: unknown character", "PUT", "/bosses/99999/clears/zakum", { cleared: true }, 404],
  ]) {
    const r = await api(method, where, body);
    check("API", `${what}: ${status}`, r.status === status, `${r.status} ${JSON.stringify(r.json)}`);
  }

  // ---------- the Pitched page (v5.0.0) ----------
  // Kronos: MikuBeam (a Kanna) and LeekSpin (a Bishop), both Magicians: the Blue Spellbook and
  // Mitra's Rage: Magician. This copy started empty, so its migration started no owner's drop log: it
  // starts when the first character was added (the review's fix), so the Bosses checks' Hard Black Mage
  // tick above counts (its period was moved into the past there, the day it was made wasn't).
  const bossWeekOf = (d) => { const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())); x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() - 4 + 7) % 7)); return x; };
  const weekText = (start) => {
    const end = new Date(start.getTime() + 6 * 864e5);
    const m = (d) => d.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
    return start.getUTCMonth() === end.getUTCMonth() ? `${m(start)} ${start.getUTCDate()} – ${end.getUTCDate()}` : `${m(start)} ${start.getUTCDate()} – ${m(end)} ${end.getUTCDate()}`;
  };
  const thisWeek = bossWeekOf(new Date());
  const weekIso = thisWeek.toISOString().slice(0, 10);
  const leek = await api("GET", "/characters?world=45").then((r) => r.json.characters.find((c) => c.name === "LeekSpin"));
  const pBox = (who, item) => page.getByRole("button", { name: `${who}: ${item}`, exact: true });
  await go("/pitched");
  check("Rail", '"Pitched" opens /pitched, after Bosses, and is highlighted', (await page.locator(".rail a").nth(2).innerText()).includes("Pitched") && (await text(".rail a.active"))?.includes("Pitched"));
  await page.locator("table.pitched-grid").waitFor();
  const gridRows = await page.locator("table.pitched-grid tbody th").allInnerTexts();
  check("Pitched", "the grid: Kronos's characters in tab order", gridRows.map((r) => r.split("\n")[0]).join(",") === "MikuBeam,LeekSpin", gridRows.join(" | "));
  const groups = await page.locator(".pitched-bosses th span").allInnerTexts();
  check("Pitched", "10 items under their bosses in game order (Lotus over two)", groups.join(",") === "Lotus,Damien,Lucid,Will,Gloom,Verus Hilla,Darknell,Chosen Seren,Black Mage" && (await page.locator(".pitched-bosses th").nth(1).getAttribute("colspan")) === "2" && (await page.locator(".pitched-col").count()) === 10, groups.join(","));
  check("Pitched", "each column's difficulties and cost (Total Control: Extreme, 480 Crystals; Genesis Badge 390)", /Total Control\s*Extreme\s*480 Crystals/.test(await page.locator(".pitched-col").nth(1).innerText()) && /390 Crystals/.test(await page.locator(".pitched-col").nth(9).innerText()));
  check("Pitched", "each character's own version: a Kanna's Mitra's Rage is the Magician one, its Spellbook the Blue", (await pBox("MikuBeam", "Mitra's Rage: Magician").count()) === 1 && (await pBox("MikuBeam", "Cursed Blue Spellbook").count()) === 1);
  check("Pitched", "nothing ticked yet: 0/10 and 0 of 2", (await page.locator(".pitched-box.has").count()) === 0 && /0\/10/.test(await page.locator("table.pitched-grid tbody tr").first().innerText()) && (await page.locator("table.pitched-grid tfoot td").first().innerText()) === "0 of 2");
  await pBox("MikuBeam", "Dreamy Belt").click();
  await pBox("LeekSpin", "Dreamy Belt").click();
  await settle();
  await go("/pitched");
  check("Pitched", "an empty box ticks at once and stays ticked after reloading (1/10, 2 of 2)", (await pBox("MikuBeam", "Dreamy Belt").getAttribute("aria-pressed")) === "true" && /1\/10/.test(await page.locator("table.pitched-grid tbody tr").first().innerText()) && (await page.locator("table.pitched-grid tfoot td").nth(3).innerText()) === "2 of 2");
  check("Pitched", "a tick with nothing set yet is orange with a ~", (await pBox("MikuBeam", "Dreamy Belt").innerText()) === "~" && /partial/.test((await pBox("MikuBeam", "Dreamy Belt").getAttribute("class")) ?? "") && (await page.evaluate(() => getComputedStyle(document.querySelector(".pitched-box.partial")).backgroundColor)) === (await page.evaluate(() => { const d = document.createElement("div"); d.style.color = "var(--warning)"; document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return c; })));
  await pBox("MikuBeam", "Dreamy Belt").click();
  const pDetails = page.getByRole("dialog", { name: "Dreamy Belt: details" });
  check("Pitched", "a ticked box opens its details: today's date, how not said", (await pDetails.getByLabel("Got it on").inputValue()) === new Date().toISOString().slice(0, 10) && (await pDetails.getByLabel("How").inputValue()) === "");
  await pDetails.getByLabel("How").selectOption("drop");
  check("Pitched", "a boss drop asks which boss: only Hard Lucid drops it; it says it's logged too", (await pDetails.getByLabel("Which boss").locator("option").allInnerTexts()).join() === "Hard Lucid" && /Also logged as that week's drop/.test(await pDetails.innerText()));
  check("Pitched", "a Challenger box isn't offered off Challenger", (await pDetails.getByLabel("How").locator("option").allInnerTexts()).join() === "Not said,Boss drop,Crafted (Whisper Crystals),Mystic Frontier box");
  await pDetails.getByLabel("Got it on").fill("2026-09-01");
  await shot("50-pitched-details");
  await pDetails.getByRole("button", { name: "Save" }).click();
  await pDetails.waitFor({ state: "detached" });
  await settle();
  check("Pitched", "saved details: green with a ✓, and the hover says when and how", (await pBox("MikuBeam", "Dreamy Belt").innerText()) === "✓" && /\bhas\b/.test((await pBox("MikuBeam", "Dreamy Belt").getAttribute("class")) ?? "") && /got Tue, Sep 1 · Boss drop \(Hard Lucid\)/.test((await pBox("MikuBeam", "Dreamy Belt").getAttribute("title")) ?? ""));
  // (the browser's own confirm must never show: any would be noted here)
  let browserAsked = null;
  const noBrowserAsk = (d) => ((browserAsked = d.message()), d.dismiss());
  page.on("dialog", noBrowserAsk);
  await pBox("MikuBeam", "Dreamy Belt").click();
  await pDetails.getByRole("button", { name: "Untick" }).click();
  const pAsk = page.getByRole("alertdialog", { name: "Remove Dreamy Belt?" });
  check("Pitched", "unticking details you set asks first, in the page (not the browser's pop-up)", (await pAsk.count()) === 1 && /MikuBeam's tick and the details you set/.test(await pAsk.innerText()));
  await shot("50b-pitched-untick-ask");
  await pAsk.getByRole("button", { name: "Cancel" }).click();
  await settle();
  check("Pitched", "Cancel keeps it (the details box stays open)", (await pBox("MikuBeam", "Dreamy Belt").getAttribute("aria-pressed")) === "true" && (await pDetails.count()) === 1);
  await page.keyboard.press("Escape");
  await pBox("LeekSpin", "Dreamy Belt").click();
  await page.getByRole("dialog", { name: "Dreamy Belt: details" }).getByRole("button", { name: "Untick" }).click();
  await settle();
  check("Pitched", "a plain tick unticks at once, without asking", (await page.getByRole("alertdialog").count()) === 0 && (await pBox("LeekSpin", "Dreamy Belt").getAttribute("aria-pressed")) === "false");
  page.off("dialog", noBrowserAsk);
  check("Pitched", "no browser pop-up was ever shown", browserAsked === null, browserAsked);
  const cry = page.getByRole("spinbutton", { name: "MikuBeam's Pitched Whisper Crystals" });
  await cry.fill("130");
  await cry.press("Enter");
  await settle();
  await go("/pitched");
  check("Pitched", "the crystals box saves (130 after reloading)", (await page.getByRole("spinbutton", { name: "MikuBeam's Pitched Whisper Crystals" }).inputValue()) === "130");
  await shot("51-pitched-grid");

  // the log: Bosses ticks of a pitched boss, from the log's start on (it starts with this first read)
  await page.getByRole("button", { name: "Log", exact: true }).click();
  await page.getByRole("heading", { name: "MikuBeam's pitched drops" }).waitFor();
  const weekRow = (label) => page.getByRole("listitem", { name: label, exact: true });
  check("Pitched", "the log: one character at a time; one line, this week; the log started with the first character, so the Bosses checks' Hard Black Mage tick counts (Easy Lucid, no pitched drops, doesn't)", (await page.getByRole("tab").allInnerTexts()).map((t) => t.split("\n")[0]).join() === "MikuBeam,LeekSpin" && (await weekRow(weekText(thisWeek)).count()) === 1 && /1 clear\b/.test(await weekRow(weekText(thisWeek)).innerText()) && /Hard Black Mage\s*1 clear/.test(await page.getByRole("complementary", { name: "Totals" }).innerText()), await weekRow(weekText(thisWeek)).innerText());
  const plan = [{ boss: "lotus", difficulty: "Extreme", partySize: 1 }, { boss: "chosen_seren", difficulty: "Hard", partySize: 1 }, { boss: "lucid", difficulty: "Normal", partySize: 1 }];
  check("Pitched", "(setup) plan Extreme Lotus, Hard Seren and Normal Lucid for MikuBeam", (await api("PUT", `/bosses/${miku.id}/plan`, { plan })).status === 204);
  await go("/bosses");
  await card("MikuBeam").getByRole("checkbox", { name: "Lotus cleared" }).click();
  await card("MikuBeam").getByRole("checkbox", { name: "Lucid cleared" }).click();
  await settle();
  await go("/pitched");
  await page.getByRole("button", { name: "Log", exact: true }).click();
  await page.getByRole("heading", { name: "MikuBeam's pitched drops" }).waitFor();
  check("Pitched", "a Bosses tick of Extreme Lotus shows as this week's clear; Normal Lucid (no pitched drops) doesn't", /2 clears/.test(await weekRow(weekText(thisWeek)).innerText()) && /Extreme Lotus\s*1 clear/.test(await page.getByRole("complementary", { name: "Totals" }).innerText()), await weekRow(weekText(thisWeek)).innerText());
  await weekRow(weekText(thisWeek)).getByRole("button", { name: "+ Drop" }).click();
  const dropMenu = await page.getByRole("menuitem").allInnerTexts();
  check("Pitched", "+ Drop offers what the week's clears drop, in game order: Berserked and Total Control (Extreme Lotus), Genesis Badge (Hard Black Mage)", dropMenu.map((o) => o.split("\n")[0]).join() === "Berserked,Total Control,Genesis Badge", dropMenu.join(" | "));
  await page.getByRole("menuitem", { name: /Total Control/ }).click();
  const askTick = page.getByRole("dialog", { name: "Tick Total Control in the grid?" });
  await askTick.waitFor();
  await shot("52-pitched-ask");
  await askTick.getByRole("button", { name: "Tick it too" }).click();
  await settle();
  check("Pitched", "the drop shows by name on its week, and in the totals", /Total Control/.test(await weekRow(weekText(thisWeek)).innerText()) && /Extreme Lotus\s*1 clear\s*Total Control/.test(await page.getByRole("complementary", { name: "Totals" }).innerText()));
  await page.getByRole("button", { name: "Add a clear…" }).click();
  const addBox = page.getByRole("dialog", { name: "Add a clear" });
  await addBox.getByLabel("Boss").selectOption({ label: "Extreme Lotus" });
  await addBox.getByRole("button", { name: "Add", exact: true }).click();
  check("Pitched", "adding a clear the Bosses page already has is refused, saying why", /Lotus is already cleared that week \(once a week\)/.test(await addBox.getByRole("alert").innerText()));
  await addBox.getByLabel("Boss").selectOption({ label: "Hard Chosen Seren" });
  await addBox.getByRole("button", { name: "Add", exact: true }).click();
  await addBox.waitFor({ state: "detached" });
  await settle();
  check("Pitched", "an added clear counts: 3 clears", /3 clears/.test(await weekRow(weekText(thisWeek)).innerText()));
  await weekRow(weekText(thisWeek)).getByRole("button", { name: "3 clears" }).click();
  const clearList = await page.getByRole("list", { name: `Clears of ${weekText(thisWeek)}` }).innerText();
  check("Pitched", "the clear count lists the week's clears: the Bosses page's, and the added one with its ×", /Extreme Lotus[\s\S]*Bosses page/.test(clearList) && /Hard Chosen Seren[\s\S]*day not given · added here/.test(clearList) && (await page.getByRole("button", { name: "Remove the Hard Chosen Seren clear" }).count()) === 1, clearList);
  await shot("53-pitched-log");
  await page.getByRole("button", { name: "Remove the Hard Chosen Seren clear" }).click();
  await settle();
  check("Pitched", "× removes the added clear (no drop on it: no question)", /2 clears/.test(await weekRow(weekText(thisWeek)).innerText()));
  await page.getByRole("button", { name: "Grid", exact: true }).click();
  check("Pitched", "Tick it too ticked Total Control in the grid, as a drop: green with a ✓ (the drop says how and which boss)", (await pBox("MikuBeam", "Total Control").getAttribute("aria-pressed")) === "true" && (await pBox("MikuBeam", "Total Control").innerText()) === "✓" && /Boss drop \(Extreme Lotus\)/.test((await pBox("MikuBeam", "Total Control").getAttribute("title")) ?? ""));
  // the Bosses page untick: the log never changes it, and its drop stays
  await go("/bosses");
  await card("MikuBeam").getByRole("checkbox", { name: "Lotus cleared" }).click();
  await settle();
  await go("/pitched");
  await page.getByRole("button", { name: "Log", exact: true }).click();
  await page.getByRole("heading", { name: "MikuBeam's pitched drops" }).waitFor();
  check("Pitched", "unticking Lotus on the Bosses page: its drop stays, the clear goes", /Total Control/.test(await weekRow(weekText(thisWeek)).innerText()) && /1 clear\b/.test(await weekRow(weekText(thisWeek)).innerText()));
  // two weeks go by (the log's start moved back): a line per week, newest first
  const pDb = new Database(path.join(qa.dir, "miku.db"));
  pDb.prepare("UPDATE PitchedLog SET startedAt = ?").run(new Date(thisWeek.getTime() - 14 * 864e5 + 3_600_000).toISOString().replace("Z", "+00:00"));
  pDb.close();
  await go("/pitched");
  await page.getByRole("button", { name: "Log", exact: true }).click();
  await page.getByRole("heading", { name: "MikuBeam's pitched drops" }).waitFor();
  const lines = await page.getByRole("list", { name: "Weeks" }).getByRole("listitem").evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")));
  const expectWeeks = [0, 7, 14].map((back) => weekText(new Date(thisWeek.getTime() - back * 864e5)));
  check("Pitched", "a line per week since the log started, newest first", lines.join(" | ") === expectWeeks.join(" | "), lines.join(" | "));
  await page.getByRole("tab", { name: /LeekSpin/ }).click();
  await page.getByRole("heading", { name: "LeekSpin's pitched drops" }).waitFor();
  check("Pitched", "another character's log: its own (nothing)", /No pitched clears yet/.test(await page.getByRole("complementary", { name: "Totals" }).innerText()));
  // a boss drop saved in the grid is logged too, with its clear (the owner, 2026-12-05)
  await page.getByRole("button", { name: "Grid", exact: true }).click();
  await pBox("LeekSpin", "Dreamy Belt").click();
  await settle();
  await pBox("LeekSpin", "Dreamy Belt").click();
  await page.getByRole("dialog", { name: "Dreamy Belt: details" }).getByLabel("How").selectOption("drop");
  await page.getByRole("dialog", { name: "Dreamy Belt: details" }).getByRole("button", { name: "Save" }).click();
  await settle();
  await page.getByRole("button", { name: "Log", exact: true }).click();
  await page.getByRole("tab", { name: /LeekSpin/ }).click();
  await page.getByRole("heading", { name: "LeekSpin's pitched drops" }).waitFor();
  check("Pitched", "a boss drop saved in the grid shows in the log: its week's drop, with the clear added", /Dreamy Belt/.test(await weekRow(weekText(thisWeek)).innerText()) && /1 clear\b/.test(await weekRow(weekText(thisWeek)).innerText()), await weekRow(weekText(thisWeek)).innerText());
  await page.getByRole("button", { name: "Grid", exact: true }).click();
  await pBox("LeekSpin", "Dreamy Belt").click();
  await page.getByRole("dialog", { name: "Dreamy Belt: details" }).getByRole("button", { name: "Untick" }).click();
  await page.getByRole("alertdialog", { name: "Remove Dreamy Belt?" }).getByRole("button", { name: "Remove" }).click();
  await settle();
  await page.getByRole("button", { name: "Log", exact: true }).click();
  await page.getByRole("tab", { name: /LeekSpin/ }).click();
  await page.getByRole("heading", { name: "LeekSpin's pitched drops" }).waitFor();
  check("Pitched", "unticking it in the grid takes the drop and its added clear back out of the log", /0 clears/.test(await weekRow(weekText(thisWeek)).innerText()) && !/Dreamy Belt/.test(await weekRow(weekText(thisWeek)).innerText()));
  await page.getByRole("button", { name: "Hyperion" }).click();
  await settle();
  check("Pitched", "the world switch shows Hyperion's characters", (await page.getByRole("tab").allInnerTexts()).map((t) => t.split("\n")[0]).join() === "NewHere,SakuraRin");
  await page.getByRole("button", { name: "Kronos" }).click();
  await settle();
  check("Pitched", "(setup) put MikuBeam's boss plan back as the Bosses checks left it", (await api("PUT", `/bosses/${miku.id}/plan`, { plan: [] })).status === 204);
  for (const [what, method, where, body, status] of [
    ["pitched: bad world", "GET", "/pitched?world=3", undefined, 400],
    ["tick: unknown item", "PUT", `/pitched/${miku.id}/items/black_heart`, {}, 404],
    ["tick: a boss that doesn't drop it", "PUT", `/pitched/${miku.id}/items/total_control`, { how: "drop", boss: "lotus", difficulty: "Hard" }, 400],
    ["tick: a Challenger box off Challenger", "PUT", `/pitched/${miku.id}/items/berserked`, { how: "challengerBox" }, 400],
    ["tick: someone else's character", "PUT", "/pitched/99999/items/berserked", {}, 404],
    ["crystals: negative", "PUT", `/pitched/${miku.id}/crystals`, { count: -1 }, 400],
    ["drop: no clear that week", "POST", `/pitched/${leek.id}/drops`, { week: weekIso, boss: "lucid", item: "dreamy_belt", tick: false }, 409],
    ["drop: not a boss week", "POST", `/pitched/${leek.id}/drops`, { week: new Date(thisWeek.getTime() + 864e5).toISOString().slice(0, 10), boss: "lucid", item: "dreamy_belt", tick: false }, 400],
    ["clear: a difficulty with no pitched drops", "POST", `/pitched/${leek.id}/clears`, { week: weekIso, boss: "lotus", difficulty: "Normal", day: null }, 400],
    ["clear: removing one that isn't there", "DELETE", `/pitched/${leek.id}/clears/${weekIso}/lucid`, undefined, 404],
  ]) {
    const res = await api(method, where, body);
    check("API", `${what}: ${status}`, res.status === status, `${res.status} ${JSON.stringify(res.json)}`);
  }

  // ---------- the Checklist tab (v1.3.0) ----------
  // Kronos: MikuBeam and LeekSpin; Hyperion: NewHere and SakuraRin.
  const col = (name) => page.getByRole("region", { name });
  const box = (name) => page.getByRole("checkbox", { name, exact: true });
  const planTasks = async (who, tasks) => {
    await page.getByRole("tab", { name: new RegExp(who) }).click();
    await page.getByRole("button", { name: "Plan tasks…" }).click();
    for (const t of tasks) await page.getByRole("dialog").getByRole("checkbox", { name: `Plan ${t}`, exact: true }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
    await page.getByRole("dialog").waitFor({ state: "detached" });
  };
  await go("/checklist");
  check("Checklist", "a tab for each of the world's characters", (await page.getByRole("tab").allInnerTexts()).map((t) => t.split("\n")[0]).join(",") === "MikuBeam,LeekSpin");
  check("Checklist", "nothing planned yet: both columns say so", (await page.getByText("Nothing planned.").count()) === 2);
  check("Checklist", "the countdowns: daily and weekly resets in your time", /Daily reset in .+your time/s.test(await page.locator(".checklist-side").innerText()) && /Weekly reset in .+your time/s.test(await page.locator(".checklist-side").innerText()));
  await page.getByRole("button", { name: "Plan tasks…" }).click();
  const menu = page.getByRole("dialog");
  const menuHeads = (await menu.getByRole("heading", { level: 3 }).allInnerTexts()).join("|");
  check("Planner", "the checklist menu lists every preset (29) by reset", (await menu.getByRole("checkbox").count()) === 29 && /^daily · 00:00 utc\|weekly$/i.test(menuHeads), `${await menu.getByRole("checkbox").count()} boxes; ${menuHeads}`);
  check("Planner", "a level above the character's is flagged (Geardock 295 vs MikuBeam 286)", (await menu.getByText("295+ (above Lv. 286)").count()) === 1);
  check("Planner", "v.272: Extreme Monster Parker offered, Monster Park Extreme gone", (await menu.getByRole("checkbox", { name: "Plan Extreme Monster Parker", exact: true }).count()) === 1 && (await menu.getByRole("checkbox", { name: "Plan Monster Park Extreme", exact: true }).count()) === 0);
  await page.keyboard.press("Escape");
  await planTasks("MikuBeam", ["Cernium", "Monster Park", "Ursus", "Erda Spectrum", "Epic Dungeon"]);
  check("Checklist", "the plan shows by category: Sacred and Other daily, Arcane and Other weekly", (await col("Daily").getByRole("heading", { level: 3 }).allInnerTexts()).join("|").toLowerCase() === "sacred symbols|other" && (await col("Weekly").getByRole("heading", { level: 3 }).allInnerTexts()).join("|").toLowerCase() === "arcane symbols|other");
  await box("Cernium done").click();
  await box("Ursus done").click();
  await box("Monster Park done").click();
  await settle();
  await go("/checklist");
  check("Checklist", "ticks are saved: still done after reloading, counted in the tab", (await box("Cernium done").isChecked()) && (await page.getByRole("tab", { name: /MikuBeam/ }).innerText()).includes("D 3/3"));
  await planTasks("LeekSpin", ["Ursus", "Monster Park"]);
  check("Checklist", "Ursus (once per account) done by MikuBeam: greyed out on LeekSpin, saying who", (await box("Ursus done").isDisabled()) && (await col("Daily").getByText("done by MikuBeam").count()) === 1);
  await box("Monster Park done").click();
  await settle();
  check("Checklist", "Monster Park: the second character of the world can still do it", await box("Monster Park done").isChecked());
  check("Checklist", "the side panel shows who used each limit", /Monster Park\s+2\/2 per world · MikuBeam, LeekSpin/.test(await page.locator(".limits").innerText()) && /Ursus\s+1\/1 per account · MikuBeam/.test(await page.locator(".limits").innerText()));
  await page.getByRole("button", { name: "Hyperion" }).click();
  await settle();
  await planTasks("NewHere", ["Ursus", "Monster Park"]);
  check("Checklist", "per account reaches the other world (Ursus blocked on Hyperion); per world doesn't (Monster Park free)", (await box("Ursus done").isDisabled()) && !(await box("Monster Park done").isDisabled()));
  await page.getByRole("button", { name: "Kronos" }).click();
  await settle();
  // your own task: weekly on Monday, on Kronos only
  await page.getByRole("button", { name: "New task…" }).click();
  const tform = page.getByRole("dialog", { name: "New task" });
  await tform.getByLabel("Name").fill("Mondays");
  await tform.getByRole("button", { name: "Weekly" }).click();
  await tform.getByRole("combobox", { name: "Reset day" }).selectOption({ label: "Monday" });
  const worldsOn = async () => (await tform.getByRole("group", { name: "Worlds" }).locator('[aria-pressed="true"]').allInnerTexts()).join(",");
  check("Custom tasks", "the worlds start as the one shown; several can be on; the last one on stays", (await worldsOn()) === "Kronos" && (await tform.getByRole("group", { name: "Worlds" }).getByRole("button").count()) === 3);
  await tform.getByRole("button", { name: "Challenger" }).click();
  const twoOn = await worldsOn();
  await tform.getByRole("button", { name: "Challenger" }).click();
  await tform.getByRole("button", { name: "Kronos" }).click();
  check("Custom tasks", "…(Kronos and Challenger on together; Kronos alone can't be turned off)", twoOn === "Kronos,Challenger" && (await worldsOn()) === "Kronos", twoOn);
  await tform.getByRole("button", { name: "Add task" }).click();
  await tform.waitFor({ state: "detached" });
  await planTasks("MikuBeam", ["Mondays"]);
  check("Custom tasks", "a new weekly task (Monday) is planned and shown with its day and a custom badge", (await col("Weekly").getByText("resets Mon").count()) === 1 && (await col("Weekly").getByText("custom").count()) === 1);
  await box("Mondays done").click();
  await settle();
  // a day and a week go by: the ticks move into the past
  const clDb = new Database(path.join(qa.dir, "miku.db"));
  clDb.prepare("UPDATE ChecklistTick SET period = '2000-01-03' WHERE task = 'cernium'").run();
  await go("/checklist");
  check("Checklist", "after the daily reset: Cernium unticked, Ursus still ticked (its own tick moved nothing)", !(await box("Cernium done").isChecked()) && (await box("Ursus done").isChecked()));
  clDb.prepare("UPDATE ChecklistTick SET period = '2000-01-06' WHERE task = 'ursus'").run();
  clDb.close();
  await go("/checklist");
  await page.getByRole("tab", { name: /LeekSpin/ }).click();
  check("Checklist", "once Ursus's tick is in the past, LeekSpin can do it", !(await box("Ursus done").isDisabled()));
  await shot("08-checklist");
  // delete the custom task from the planning menu
  page.once("dialog", (d) => d.accept());
  await page.getByRole("tab", { name: /MikuBeam/ }).click();
  await page.getByRole("button", { name: "Plan tasks…" }).click();
  await page.getByRole("button", { name: "Change Mondays" }).click();
  await page.getByRole("dialog", { name: "Change Mondays" }).getByRole("button", { name: "Delete" }).click();
  await page.getByRole("dialog", { name: "Change Mondays" }).waitFor({ state: "detached" });
  await page.keyboard.press("Escape");
  await settle();
  check("Custom tasks", "deleted: off MikuBeam's checklist", (await page.getByText("Mondays").count()) === 0);
  for (const [what, method, where, body, status] of [
    ["checklist: bad world", "GET", "/checklist?world=3", undefined, 400],
    ["checklist plan: unknown task", "PUT", `/checklist/${miku.id}/plan`, { tasks: ["nobody"] }, 400],
    ["checklist tick: a task not planned", "PUT", `/checklist/${miku.id}/ticks/geardock`, { done: true }, 409],
    ["custom task: no name", "POST", "/checklist/tasks", { name: " ", category: "other", reset: "daily", weekday: null, worlds: [45, 70], limitScope: "character", limitCount: 1 }, 400],
  ]) {
    const r = await api(method, where, body);
    check("API", `${what}: ${status}`, r.status === status, `${r.status} ${JSON.stringify(r.json)}`);
  }

  // ---------- the Symbols tab (v1.4.0) ----------
  const symCard = (name) => page.getByRole("group", { name, exact: true });
  const typeIn = async (label, value) => {
    const box = page.getByRole("spinbutton", { name: label, exact: true });
    await box.fill(String(value));
    await box.press("Enter");
    await settle(300);
  };
  await go("/symbols");
  check("Symbols", "a tab per character; every Arcane symbol starts not unlocked", (await page.getByRole("tab").count()) === 2 && (await page.getByText("not unlocked", { exact: true }).count()) === 6);
  await typeIn("Esfera level", 17);
  await typeIn("Esfera symbols held", 40);
  await typeIn("Arcana level", 19);
  await typeIn("Arcana symbols held", 200);
  // (clicked, not check(): the box is ticked by the saved state a moment later, which check() doesn't wait for)
  await page.getByRole("checkbox", { name: "Arcana weekly quest" }).click();
  await settle();
  check("Symbols", "the Arcane weekly quest is a tick box: ticked once clicked", await page.getByRole("checkbox", { name: "Arcana weekly quest" }).isChecked());
  await shot("09a-symbols-arcane");
  // Arcana: 372 − 200 = 172 left at (7 × 40 + the weekly quest's 240) / 7 ≈ 74.3 a day → 2.3 days; Esfera: 300 + 335 + 372 − 40 = 967 at 40 a day → 24.2 days
  const ttmText = await page.getByRole("region", { name: "Time to max" }).innerText();
  check("Symbols", "time to max worked out by hand: Arcana ≈ 2.3 days, Esfera ≈ 24.2 days (all maxed)", /Arcana\s+2\.3 days/.test(ttmText) && /Esfera\s+24\.2 days/.test(ttmText) && /All maxed\s+24\.2 days/.test(ttmText), ttmText.replace(/\n/g, " | "));
  check("Symbols", "Force: Arcana 210 + Esfera 190 = 400 of 1,320", /400\s*\/ 1320/.test(ttmText));
  // meso: Arcana 19→20 = 10,000 × floor(372 × 15.9) = 59,140,000; Esfera 17→20 = 59,100,000 + 66,330,000 + 74,020,000
  check("Symbols", "meso to go worked out by hand: 258.59M (≈ 259M)", /259M meso to go/.test(ttmText), ttmText.replace(/\n/g, " | "));
  await page.getByRole("spinbutton", { name: "Selector coupons" }).fill("300");
  const advice = await page.getByRole("region", { name: "Selector coupons" }).innerText();
  check("Symbols", "300 coupons: maxed soonest puts them all into Esfera; most Force first finishes Arcana (172)", /Everything maxed soonest\s+Esfera\s+300/.test(advice) && /Most Force soonest\s+Arcana\s+172/.test(advice), advice.replace(/\n/g, " | "));
  check("Symbols", "the forecast graph is drawn", (await page.locator("svg.force-graph path.graph-line").count()) === 1);
  await go("/symbols");
  check("Symbols", "what was typed is saved: still there after reloading", (await page.getByRole("spinbutton", { name: "Esfera level", exact: true }).inputValue()) === "17" && (await page.getByRole("checkbox", { name: "Arcana weekly quest" }).isChecked()));
  await page.getByRole("button", { name: "Sacred", exact: true }).click();
  check("Symbols", "Sacred: 8 symbols, Tallahart and Geardock marked Grand, Geardock without a selector, no weekly quest", (await page.getByRole("group").filter({ has: page.locator(".symbol-top") }).count()) === 8 && (await symCard("Geardock").getByText("no selector").count()) === 1 && (await symCard("Tallahart").getByText("Grand").count()) === 1 && (await page.getByRole("checkbox", { name: /weekly quest/ }).count()) === 0);
  await shot("09-symbols");
  for (const [what, method, where, body, status] of [
    ["symbols: bad world", "GET", "/symbols?world=3", undefined, 400],
    ["symbol: above its top level", "PUT", `/symbols/${miku.id}/cernium`, { level: 12, held: 0, days: 7, weekly: 0 }, 400],
    ["symbol: more held than the level takes", "PUT", `/symbols/${miku.id}/cernium`, { level: 9, held: 909, days: 7, weekly: 0 }, 400],
    ["symbol: the weekly quest on a Sacred symbol", "PUT", `/symbols/${miku.id}/cernium`, { level: 1, held: 0, days: 7, weekly: 1 }, 400],
    ["symbol: the weekly quest more than once (once a week since v.272)", "PUT", `/symbols/${miku.id}/arcana`, { level: 1, held: 0, days: 7, weekly: 2 }, 400],
    ["symbol: unknown", "PUT", `/symbols/${miku.id}/nowhere`, { level: 1, held: 0, days: 7, weekly: 0 }, 404],
  ]) {
    const r = await api(method, where, body);
    check("API", `${what}: ${status}`, r.status === status, `${r.status} ${JSON.stringify(r.json)}`);
  }

  // ---------- the Gear tab (v1.5.0) ----------
  const slotBtn = (name) => page.getByRole("region", { name: "Equipment window" }).getByRole("button", { name });
  const listBtn = (name) => page.getByRole("region", { name: / slot$/ }).getByRole("button", { name });
  const setsText = () => page.getByLabel("Sets").innerText();
  await go("/gear");
  check("Gear", "a tab per character, MikuBeam (Kanna) first, every slot empty", (await page.getByRole("tab").count()) === 2 && (await text('.ctab[aria-selected="true"] b')) === "MikuBeam" && (await page.locator(".gear-slot").count()) === 28 && (await page.locator('.gear-slot[aria-label$=": empty"]').count()) === 28);
  check("Gear", "the hat list is the Magician's: Mage Crown, no Bandit Cap", (await listBtn(/AbsoLab Mage Crown/).count()) === 1 && (await listBtn(/AbsoLab Bandit Cap/).count()) === 0);
  await listBtn(/AbsoLab Mage Crown/).click();
  await settle();
  check("Gear", "picking an item puts it in the slot", (await slotBtn(/^Hat: AbsoLab Mage Crown/).count()) === 1);
  const iconOk = await slotBtn(/^Hat:/).locator("img").evaluate((img) => img.complete && img.naturalWidth > 0).catch(() => null);
  check("Gear", "its icon loads from the data folder (when the icons were downloaded)", iconOk !== false, String(iconOk));
  await slotBtn(/^Weapon:/).click();
  const weapons = await page.getByRole("region", { name: "Weapon slot" }).locator(".gear-item b").allInnerTexts();
  check("Gear", "Kanna's weapons: the six fans (Fafnir, AbsoLab, Arcane Umbra, Genesis, Destiny ×2)", weapons.length === 6 && weapons.every((w) => /Fan/.test(w)), weapons.join(", "));
  await slotBtn(/^Secondary:/).click();
  const secondaries = (await page.getByRole("region", { name: "Secondary slot" }).locator(".gear-item b").allInnerTexts()).sort().join(", ");
  check("Gear", "Kanna's four secondaries: shop, Frozen, Princess No, Astra", secondaries === "Astra Talisman, Frozen Talisman, Princess No's Talisman, Shikigami Talisman", secondaries);
  // AbsoLab hat, overall, shoes, plus a bottom that the overall covers
  await slotBtn(/^Bottom:/).click();
  await listBtn(/Eternal Mage Pants/).click();
  await slotBtn(/^Top:/).click();
  await listBtn(/AbsoLab Mage Suit/).click();
  await slotBtn(/^Shoes:/).click();
  await listBtn(/AbsoLab Mage Shoes/).click();
  await settle();
  const covered = slotBtn(/^Bottom: Eternal Mage Pants \(not counted/);
  check("Gear", "an overall greys out the saved bottom, which stays saved", (await covered.count()) === 1 && /covered/.test((await covered.getAttribute("class")) ?? ""));
  await covered.click();
  check("Gear", "the covered bottom can still be picked (to empty it), and says it isn't counted", (await text(".gear-panel h2")) === "Bottom" && /overall covers the bottom/.test((await text(".gear-panel p")) ?? ""));
  let sets = await setsText();
  check("Gear", "set counts: AbsoLab 3, the covered Eternal bottom not counted", /AbsoLab\s+3/.test(sets) && !/Eternal/.test(sets), sets.replace(/\n/g, " | "));
  await slotBtn(/^Weapon:/).click();
  await listBtn(/Genesis Spirit Walker Fan/).click();
  await settle();
  sets = await setsText();
  check("Gear", "a Genesis weapon adds +1 lucky to AbsoLab (3 pieces → 4)", /AbsoLab \+1 lucky \(Genesis Spirit Walker Fan\)\s+4/.test(sets), sets.replace(/\n/g, " | "));
  // the special skill rings
  await slotBtn(/^Ring: empty/).first().click();
  await listBtn(/Ring of Restraint Lv\. 4/).click();
  await settle();
  check("Gear", "a Lv. 4 Ring of Restraint shows the + for the passive ring slot", (await slotBtn("Passive ring: empty").count()) === 1);
  await slotBtn("Passive ring: empty").click();
  const passives = await page.getByRole("region", { name: "Passive ring slot" }).locator(".gear-item b").allInnerTexts();
  check("Gear", "the passive slot lists the Weapon Jump rings and the Continuous Ring, not Restraint", passives.some((p) => /Weapon Jump I Ring Lv\. 4/.test(p)) && passives.some((p) => /Continuous Ring/.test(p)) && !passives.some((p) => /Restraint/.test(p)), passives.join(", "));
  await listBtn(/Weapon Jump I Ring Lv\. 4/).click();
  await settle();
  await slotBtn(/^Ring: empty/).first().click();
  check("Gear", "the other ring slots have the special skill rings off", await listBtn(/Continuous Ring Lv\. 5/).isDisabled());
  await slotBtn(/^Ring: Ring of Restraint/).click();
  await listBtn("None").first().click();
  await settle();
  check("Gear", "taking the opener off keeps the passive ring, faded", (await slotBtn(/^Passive ring, kept but not counted: Weapon Jump I Ring Lv\. 4/).count()) === 1);
  await slotBtn(/^Pocket:/).click();
  await page.getByRole("textbox", { name: "Other item" }).fill("Pink Holy Cup (event)");
  await page.getByRole("button", { name: "Use", exact: true }).click();
  await settle();
  check("Gear", "an unlisted item by its typed name", (await slotBtn(/^Pocket: Pink Holy Cup \(event\)/).count()) === 1);
  await go("/gear");
  check("Gear", "everything is saved: still there after reloading", (await slotBtn(/^Hat: AbsoLab Mage Crown/).count()) === 1 && (await slotBtn(/^Pocket: Pink Holy Cup/).count()) === 1 && (await slotBtn(/^Passive ring, kept/).count()) === 1);
  await shot("10-gear");
  await page.locator(".ctab", { hasText: "LeekSpin" }).click();
  await settle();
  check("Gear", "LeekSpin (Bishop) has nothing on, and the Magician's list", (await slotBtn(/^Hat: empty/).count()) === 1 && (await listBtn(/AbsoLab Mage Crown/).count()) === 1);
  for (const [what, method, where, body, status] of [
    ["gear: bad world", "GET", "/gear?world=3", undefined, 400],
    ["gear: unknown slot", "PUT", `/gear/${miku.id}/tail`, { item: "1122447" }, 404],
    ["gear: another class's item", "PUT", `/gear/${miku.id}/hat`, { item: "1003800" }, 400],
    ["gear: an item in the wrong slot", "PUT", `/gear/${miku.id}/hat`, { item: "1122447" }, 400],
    ["gear: the passive ring slot while closed", "PUT", `/gear/${miku.id}/ringP`, { item: "1113116-4" }, 409],
    ["gear: an item and a typed name at once", "PUT", `/gear/${miku.id}/hat`, { item: "1122447", other: "x" }, 400],
  ]) {
    const r = await api(method, where, body);
    check("API", `${what}: ${status}`, r.status === status, `${r.status} ${JSON.stringify(r.json)}`);
  }

  // ---------- gear details (v2.0.0) ----------
  await go("/gear");
  // the Gear pages remember the picked character (LeekSpin, just above), even after reloading
  check("Gear", "the picked character is remembered after reloading", (await text('.ctab[aria-selected="true"] b')) === "LeekSpin");
  await page.locator(".ctab", { hasText: "MikuBeam" }).click();
  const details = () => page.getByRole("region", { name: /details$/ });
  const pickIcon = (name) => page.getByRole("group", { name: "Equipped items" }).getByRole("button", { name, exact: true }).click();
  check("Gear details", "every equipped item has an icon to edit", (await page.getByRole("group", { name: "Equipped items" }).getByRole("button").count()) >= 5);
  await pickIcon("AbsoLab Mage Crown");
  await details().getByRole("button", { name: "30 stars" }).waitFor();
  check("Gear details", "the Lv. 160 hat takes 30 stars, laid out 15 + 15", (await details().getByRole("button", { name: /^\d+ stars$/ }).count()) === 30 && (await page.locator(".details .star-row").count()) === 2);
  await details().getByRole("button", { name: "22 stars" }).click();
  await details().getByRole("button", { name: "INT tier 7: 63" }).click();
  const tipText = async () => (await page.getByLabel("Item summary").innerText()).replace(/\n/g, " | ");
  // by hand: INT 45 + 131 (40 + 7 × 13) + 63 (9 × 7) = 239; LUK 45 + 131 = 176; Magic ATT 3 + 92 = 95
  let tipNow = await tipText();
  check("Gear details", "22★ and an INT T7 flame worked out by hand: INT 239, LUK 176, Magic ATT 95", /INT \+239/.test(tipNow) && /LUK \+176/.test(tipNow) && /Magic ATT \+95/.test(tipNow), tipNow);
  check("Gear details", "boss item: flame tiers 1–2 can't be picked", (await details().getByRole("button", { name: /^INT tier [12]:/ }).count()) === 0);
  await details().getByRole("combobox", { name: "Potential rank" }).selectOption("legendary");
  const line1 = await details().getByRole("combobox", { name: "Potential line 1" }).locator("option").allInnerTexts();
  check("Gear details", "a Lv. 160 hat's Legendary first line can be INT +13% (GMS's 151+ step), and Skill Cooldown", line1.includes("INT +13%") && line1.some((l) => /Skill Cooldown -2 sec/.test(l)) && !line1.includes("INT +12%"), line1.slice(0, 6).join(", "));
  await details().getByRole("combobox", { name: "Potential line 1" }).selectOption("INT +13%");
  check("Gear details", "unsaved changes are marked", (await details().getByText("Unsaved changes").count()) === 1);
  await details().getByRole("button", { name: "Save", exact: true }).click();
  await settle();
  await go("/gear");
  await pickIcon("AbsoLab Mage Crown");
  await details().getByRole("button", { name: "22 stars" }).waitFor();
  tipNow = await tipText();
  check("Gear details", "saved: still there after reloading (22★, the flame, the potential line)", /INT \+239/.test(tipNow) && /Legendary potential/.test(tipNow) && /INT \+13%/.test(tipNow), tipNow);
  await pickIcon("Genesis Spirit Walker Fan");
  const fixedShown = await details().getByText(/22★, fixed/).waitFor({ timeout: 5000 }).then(() => true, () => false);
  check("Gear details", "the Genesis weapon shows its fixed 22★", fixedShown, (await details().innerText().catch(() => "")).slice(0, 200).replace(/\n/g, " | "));
  await pickIcon("AbsoLab Mage Suit");
  await details().getByRole("combobox", { name: "Potential rank" }).selectOption("legendary");
  const suitLine = await details().getByRole("combobox", { name: "Potential line 1" }).locator("option").allInnerTexts();
  check("Gear details", "the Lv. 160 overall gets GMS's 13% too (Korea has no Lv. 201+ overalls)", suitLine.includes("INT +13%") && !suitLine.includes("INT +12%"), suitLine.slice(0, 6).join(", "));
  await pickIcon("AbsoLab Mage Crown");
  await details().getByRole("button", { name: "25 stars" }).click();
  await pickIcon("AbsoLab Mage Suit");
  await pickIcon("AbsoLab Mage Crown");
  check("Gear details", "switching items drops unsaved changes, without asking", (await details().getByText("Saved", { exact: true }).count()) === 1 && /\(\+22★\)/.test(await tipText()));
  const values = page.getByRole("group", { name: "Stat values" });
  await values.getByRole("spinbutton", { name: "1 Magic ATT =" }).fill("2.6");
  await values.getByRole("spinbutton", { name: "1 Magic ATT =" }).press("Enter");
  await settle();
  await go("/gear");
  // (v4.1.0: no Stats page yet, nothing typed: each box empty, the default greyed in it)
  check("Gear details", "stat values: the defaults, a change saved", (await page.getByRole("group", { name: "Stat values" }).getByRole("spinbutton", { name: "1 Magic ATT =" }).inputValue()) === "2.6" && (await page.getByRole("group", { name: "Stat values" }).getByRole("spinbutton", { name: "1% All Stat =" }).inputValue()) === "" && (await page.getByRole("group", { name: "Stat values" }).getByRole("spinbutton", { name: "1% All Stat =" }).getAttribute("placeholder")) === "14.65");
  await pickIcon("AbsoLab Mage Crown");
  await details().getByRole("button", { name: "22 stars" }).waitFor();
  await shot("11-gear-details");
  for (const [what, method, where, body, status] of [
    ["details: too many stars", "PUT", `/gear/${miku.id}/hat/details`, { stars: 31, flames: {}, potential: null, hammers: 0 }, 400],
    ["details: a flame tier a boss item can't roll", "PUT", `/gear/${miku.id}/hat/details`, { stars: 0, flames: { INT: 1 }, potential: null, hammers: 0 }, 400],
    ["details: a potential line it can't have", "PUT", `/gear/${miku.id}/hat/details`, { stars: 0, flames: {}, potential: { rank: "legendary", lines: ["Boss Damage +40%", null, null] }, hammers: 0 }, 400],
    ["details: an empty slot", "PUT", `/gear/${miku.id}/android/details`, { stars: 0, flames: {}, potential: null, hammers: 0 }, 404],
    ["options: an unknown item", "GET", "/gear/options?item=1234567", undefined, 404],
    ["stat values: negative", "PUT", `/gear/${miku.id}/stat-values`, { att: -1, allStat: 14.65, secRatio: 0.125, bossDmg: 12, fdPer100: 0.785, strPct: null, dexPct: null, intPct: null, lukPct: null, hpPct: null, attPct: 53.82, mainFlat: 0.29, critDmg: 42.38, ied300: 15.6, ied380: 20.52, bossDef: 380, cd2: null, cd3: null, cd4: null, cd5: null, cd6: null, cdMin: 0 }, 400],
  ]) {
    const r = await api(method, where, body);
    check("API", `${what}: ${status}`, r.status === status, `${r.status} ${JSON.stringify(r.json)}`);
  }

  // ---------- the Flames page (v2.1.0) ----------
  await go("/gear");
  await page.locator(".rail-group").getByRole("link", { name: "Flames" }).click();
  await page.getByRole("group", { name: /Items, cheapest/ }).waitFor();
  check("Flames", "the Gear group lists its pages; Flames opens from it", (await text("h1")) === "Flames" && (await page.locator(".rail-page").allInnerTexts()).join(",") === "Equipment,Flames,Star Force,Potential,Upgrades" && (await page.locator(".rail-page.active").innerText()) === "Flames");
  const flameBoard = async () => (await api("GET", `/gear/${miku.id}/flames?budget=10000000000`)).json;
  let fb = await flameBoard();
  const rowNames = await page.getByRole("group", { name: /Items, cheapest/ }).getByRole("button").evaluateAll((bs) => bs.map((b) => b.getAttribute("aria-label")));
  const costs = fb.items.map((i) => i.metrics.mesoPerFd ?? Infinity);
  check("Flames", "only the flameable items, cheapest per 1% final damage first", rowNames.join("|") === fb.items.map((i) => i.name).join("|") && costs.every((c, i) => i === 0 || costs[i - 1] <= c) && !rowNames.some((n) => /Ring|Medal|Emblem|Badge|Talisman/.test(n)), rowNames.join(", "));
  await page.getByRole("group", { name: /Items, cheapest/ }).getByRole("button", { name: "AbsoLab Mage Crown" }).click();
  const crown = page.getByRole("region", { name: "AbsoLab Mage Crown flames" });
  // by hand (a Kanna: INT main, LUK secondary, Magic ATT; 1% all stat = 14.65 from v2.3.0): INT T7 63; the best: all stats T7 7 × 14.65 = 102.55 + INT 63 + INT+LUK 35 × 1.125 = 39.38 + INT+STR 35 = 239.93
  check("Flames", "the crown's score worked out by hand: 63 of a best of 239.9", /^63 \/ 239\.9 best/.test(await crown.locator(".flame-tile.wide .big").first().innerText()), await crown.locator(".flame-tile.wide .big").first().innerText());
  await crown.getByRole("button", { name: "All Stats % tier 7: 7" }).click();
  check("Flames", "a click is unsaved: the numbers stay until Save", (await crown.getByText(/Unsaved changes/).count()) === 1 && /^63 /.test(await crown.locator(".flame-tile.wide .big").first().innerText()));
  await crown.getByRole("button", { name: "Save", exact: true }).click();
  await settle(800);
  // 63 + all stats T7 7 × 14.65 = 165.55
  check("Flames", "saved: the score is 63 + 102.55 = 165.55, and the row is sorted again", /^165\.6 /.test(await page.getByRole("region", { name: "AbsoLab Mage Crown flames" }).locator(".flame-tile.wide .big").first().innerText()));
  fb = await flameBoard();
  check("Flames", "the same flames as the Equipment page (one saved set)", JSON.stringify(fb.items.find((i) => i.slot === "hat").flames) === JSON.stringify({ INT: 7, "All Stats %": 7 }));
  const graph = page.getByRole("region", { name: "One flame's score" });
  await graph.getByRole("img", { name: "Distribution" }).waitFor();
  const scores = await graph.getByText(/of them\)/).innerText();
  check("Flames", "the graph plots every score a flame can give", /\((\d{1,3}(,\d{3})+|\d{3,}) of them\)/.test(scores), scores);
  await graph.getByRole("button", { name: "Cost curve (+1 score)" }).click();
  check("Flames", "the graph switches to the cost curve", (await graph.getByRole("img", { name: "Cost curve (+1 score)" }).count()) === 1);
  await shot("12-flames");
  const before = fb.items.find((i) => i.slot === "hat").metrics.mesoToBetter;
  await page.getByRole("spinbutton", { name: /Black Flame price/ }).fill("6");
  await page.getByRole("spinbutton", { name: /Black Flame price/ }).press("Enter");
  await settle(600);
  fb = await flameBoard();
  check("Flames", "the Black Flame price (6m) doubles the meso to a better roll", fb.price === 6_000_000 && Math.abs(fb.items.find((i) => i.slot === "hat").metrics.mesoToBetter / before - 2) < 1e-9, `${before} → ${fb.items.find((i) => i.slot === "hat").metrics.mesoToBetter}`);
  await page.getByRole("button", { name: "Targets", exact: true }).click();
  const targets = page.getByRole("region", { name: "Targets" });
  await targets.getByRole("button", { name: "2.5B" }).click();
  await settle(600);
  check("Flames", "Targets: a stop score for every item, for the chosen budget", (await targets.locator("tbody tr").count()) === fb.items.length && (await targets.getByRole("button", { name: "2.5B" }).getAttribute("aria-pressed")) === "true");
  await shot("13-flame-targets");
  await api("PUT", "/settings", { blackFlamePrice: 3_000_000 });
  await go("/gear");
  await page.getByRole("group", { name: "Equipped items" }).getByRole("button", { name: "AbsoLab Mage Crown", exact: true }).waitFor();
  const crownScore = await page.getByRole("group", { name: "Equipped items" }).getByRole("button", { name: "AbsoLab Mage Crown", exact: true }).locator("xpath=..").locator(".icon-score").innerText().catch(() => null);
  check("Flames", "the Equipment page shows the crown's score (165.55, rounded: 166) under its icon", crownScore === "166", String(crownScore));
  for (const [what, method, where, body, status] of [
    ["flames: no budget", "GET", `/gear/${miku.id}/flames`, undefined, 400],
    ["flames: a slot without a flameable item", "GET", `/gear/${miku.id}/flames/ring1`, undefined, 404],
    ["flames: an unknown character", "GET", "/gear/99999/flames?budget=1", undefined, 404],
    ["settings: a negative Black Flame price", "PUT", "/settings", { blackFlamePrice: -1 }, 400],
  ]) {
    const r = await api(method, where, body);
    check("API", `${what}: ${status}`, r.status === status, `${r.status} ${JSON.stringify(r.json)}`);
  }

  // ---------- the Star Force page (v2.2.0) ----------
  await api("PUT", "/settings", { mvp: "none" });
  await go("/gear");
  await page.locator(".rail-group").getByRole("link", { name: "Star Force" }).click();
  const sfRow = page.getByRole("group", { name: /Items, cheapest/ });
  await sfRow.waitFor();
  const sfNames = await sfRow.getByRole("button").evaluateAll((bs) => bs.map((b) => b.getAttribute("aria-label")));
  check("Star Force", "the Gear group's third page; the fixed-star Genesis fan isn't listed, the crown is", (await text("h1")) === "Star Force" && (await page.locator(".rail-page.active").innerText()) === "Star Force" && !sfNames.some((n) => /Genesis/.test(n)) && sfNames.includes("AbsoLab Mage Crown"), sfNames.join(", "));
  await sfRow.getByRole("button", { name: "AbsoLab Mage Crown" }).click();
  const crownSf = page.getByRole("region", { name: "AbsoLab Mage Crown Star Force" });
  await crownSf.getByRole("group", { name: "Summary" }).waitFor();
  const firstRow = async () => (await crownSf.locator("tbody tr").first().innerText()).replace(/\s+/g, " ");
  check("Star Force", "the crown at 22★: its first row 22→23★ at 15.75% / 16.85% (the rates unrounded)", /^22→23★ — 15\.75% 16\.85%/.test(await firstRow()), await firstRow());
  await crownSf.getByRole("group", { name: "Star Force" }).getByRole("button", { name: "17 stars" }).click();
  check("Star Force", "picking stars is unsaved until Save", (await crownSf.getByText(/Unsaved/).count()) === 1);
  await crownSf.getByRole("button", { name: "Save", exact: true }).click();
  await settle(900);
  const savedStars = (await api("GET", "/gear?world=45")).json.characters.find((c) => c.name === "MikuBeam").details.hat.stars;
  check("Star Force", "saved: the crown is at 17★ here and on the Equipment page", savedStars === 17 && /^17→18★ Mode 1 15\.75% 6\.74%/.test(await (async () => (await page.getByRole("region", { name: "AbsoLab Mage Crown Star Force" }).locator("tbody tr").first().innerText()).replace(/\s+/g, " "))()), String(savedStars));
  const crown2 = page.getByRole("region", { name: "AbsoLab Mage Crown Star Force" });
  const tapAt17 = async () => Number((await crown2.locator("tbody tr").first().locator("td").nth(4).innerText()).replace("m", "")) * 1e6;
  const plainTap = await tapAt17();
  await page.getByRole("checkbox", { name: "30% off" }).check();
  await settle(900);
  const offTap = await tapAt17();
  check("Star Force", "30% off: the 17→18★ tap costs 70% (to the shown million)", Math.abs(offTap / plainTap - 0.7) < 0.02, `${plainTap} → ${offTap}`);
  await page.getByRole("checkbox", { name: "30% off" }).uncheck();
  const boomBox = crown2.getByRole("spinbutton", { name: "Boom cost (meso)" });
  await boomBox.fill("500000000");
  await boomBox.press("Enter");
  await settle(700);
  await page.getByRole("region", { name: "AbsoLab Mage Crown Star Force" }).getByRole("checkbox", { name: "Modes 4 4 4 4" }).check();
  await settle(900);
  const hatDetails = (await api("GET", "/gear?world=45")).json.characters.find((c) => c.name === "MikuBeam").details.hat;
  const pick17 = (await page.getByRole("region", { name: "AbsoLab Mage Crown Star Force" }).locator("tbody tr").first().innerText()).replace(/\s+/g, " ");
  check("Star Force", "the boom cost (500m) and Modes 4 4 4 4 are saved with the crown, and 17→18★ is Safeguarded", hatDetails.boomCost === 500_000_000 && hatDetails.safety === "4444" && /Safeguard/.test(pick17), `${JSON.stringify({ boomCost: hatDetails.boomCost, safety: hatDetails.safety })} ${pick17}`);
  await page.getByRole("combobox", { name: "MVP" }).selectOption("gold");
  await settle(600);
  check("Star Force", "the MVP tier is a saved setting", (await api("GET", "/settings")).json.mvp === "gold");
  const sfGraph = page.getByRole("region", { name: "Star Force graph" });
  const sfStart = Date.now();
  await page.getByRole("region", { name: "AbsoLab Mage Crown Star Force" }).getByRole("button", { name: "29→30★" }).click();
  await page.waitForFunction(() => document.body.innerText.includes("17★ → 30★"), null, { timeout: 20000 });
  await sfGraph.getByRole("button", { name: "Booms on the way" }).click();
  check("Star Force", "planning to 30★ is quick, and its booms come in ranges", Date.now() - sfStart < 8000 && (await sfGraph.getByRole("img", { name: "Booms on the way" }).count()) === 1, `${Date.now() - sfStart} ms`);
  await sfGraph.getByRole("button", { name: "Cost per star" }).click();
  check("Star Force", "the cost per star graph, up to the target", (await sfGraph.getByRole("heading").innerText()) === "Each next star, up to 30★");
  await shot("15-star-force");
  await page.getByRole("button", { name: "Targets", exact: true }).click();
  const sfTargets = page.getByRole("region", { name: "Targets" });
  await sfTargets.waitFor();
  check("Star Force", "Targets: a stop star for every listed item", (await sfTargets.locator("tbody tr").count()) === sfNames.length);
  await shot("16-star-force-targets");
  await api("PUT", "/settings", { mvp: "none" });
  for (const [what, method, where, body, status] of [
    ["star force: an event it doesn't know", "GET", `/gear/${miku.id}/starforce?events=halfOff&budget=1`, undefined, 400],
    ["star force: the fixed-star weapon", "GET", `/gear/${miku.id}/starforce/weapon?target=23`, undefined, 404],
    ["details: boxes it doesn't know", "PUT", `/gear/${miku.id}/hat/details`, { stars: 17, flames: {}, potential: null, hammers: 0, safety: "4441" }, 400],
    ["settings: an MVP tier it doesn't know", "PUT", "/settings", { mvp: "red" }, 400],
  ]) {
    const r = await api(method, where, body);
    check("API", `${what}: ${status}`, r.status === status, `${r.status} ${JSON.stringify(r.json)}`);
  }

  // ---------- the Potential page (v2.3.0) ----------
  await go("/gear");
  await page.locator(".rail-group").getByRole("link", { name: "Potential" }).click();
  await page.getByRole("group", { name: /Items, cheapest/ }).waitFor();
  const potBoard = async (events = "") => (await api("GET", `/gear/${miku.id}/potential?events=${events}&budget=10000000000`)).json;
  let pb = await potBoard();
  const potNames = await page.getByRole("group", { name: /Items, cheapest/ }).getByRole("button").evaluateAll((bs) => bs.map((b) => b.getAttribute("aria-label")));
  const potCosts = pb.items.map((i) => (i.cheaper ? i.cubes[i.cheaper].mesoPerFd : Infinity));
  check("Potential", "the Gear group's fourth page: the items that can have potential, cheapest per 1% final damage first", (await text("h1")) === "Potential" && (await page.locator(".rail-page.active").innerText()) === "Potential" && potNames.join("|") === pb.items.map((i) => i.name).join("|") && potNames.includes("AbsoLab Mage Crown") && potCosts.every((c, i) => i === 0 || potCosts[i - 1] <= c), potNames.join(", "));
  await page.getByRole("group", { name: /Items, cheapest/ }).getByRole("button", { name: "AbsoLab Mage Crown" }).click();
  const crownPot = () => page.getByRole("region", { name: "AbsoLab Mage Crown potential" });
  // by hand (a Kanna, INT main): the line saved on the Equipment page, INT +13% × 12.97 = 168.61
  check("Potential", "the crown's saved line (from the Equipment page) scored by hand: INT +13% × 12.97 = 168.6", /Score 168\.6 /.test(await crownPot().locator(".page-head").innerText()), await crownPot().locator(".page-head").innerText());
  const chanceTile = async () => (await crownPot().locator(".flame-tile", { hasText: "Chance per cube of better" }).innerText()).replace(/\n/g, " ");
  const cheaperCube = pb.items.find((i) => i.slot === "hat").cheaper;
  const better = pb.items.find((i) => i.slot === "hat").cubes[cheaperCube].better;
  check("Potential", "the chance per cube as 1 in X cubes, from the cheaper cube", (await chanceTile()).includes(`1 in ${Math.round(1 / better).toLocaleString("en-US")}`), await chanceTile());
  await crownPot().getByRole("combobox", { name: "Potential line 2" }).selectOption("INT +10%");
  check("Potential", "a line picked is unsaved: 168.61 + INT +10% × 12.97 = 298.3", (await crownPot().getByText(/Unsaved: 298\.3 score/).count()) === 1 && /Score 168\.6 /.test(await crownPot().locator(".page-head").innerText()));
  const gearBefore = (await api("GET", "/gear?world=45")).json.characters.find((c) => c.id === miku.id).details.hat;
  await crownPot().getByRole("button", { name: "Save", exact: true }).click();
  await settle(800);
  await page.getByRole("group", { name: /Items, cheapest/ }).getByRole("button", { name: "AbsoLab Mage Crown" }).click();
  const gearAfter = (await api("GET", "/gear?world=45")).json.characters.find((c) => c.id === miku.id).details.hat;
  check("Potential", "saved: 298.3 here, and the same lines on the Equipment page (one saved set, the stars and flames kept)", /Score 298\.3 /.test(await crownPot().locator(".page-head").innerText()) && JSON.stringify(gearAfter.potential) === JSON.stringify({ rank: "legendary", lines: ["INT +13%", "INT +10%", null] }) && gearAfter.stars === gearBefore.stars && JSON.stringify(gearAfter.flames) === JSON.stringify(gearBefore.flames), JSON.stringify(gearAfter));
  const otherCube = cheaperCube === "glowing" ? "Bright" : "Glowing";
  await crownPot().getByRole("group", { name: "Cube" }).getByRole("button", { name: otherCube, exact: true }).click();
  pb = await potBoard();
  const otherKey = otherCube.toLowerCase();
  const mesoTile = async () => (await crownPot().locator(".flame-tile", { hasText: "Meso / 1% FD" }).innerText()).replace(/\n/g, " ");
  check("Potential", "switching cubes shows the other cube's figures", (await crownPot().getByRole("group", { name: "Cube" }).getByRole("button", { name: otherCube, exact: true }).getAttribute("aria-pressed")) === "true" && (await mesoTile()).length > 0 && (await page.getByRole("region", { name: "One cube's result" }).getByRole("heading").innerText()).includes(otherCube), `${otherKey}: ${await mesoTile()}`);
  await page.getByRole("checkbox", { name: "Cube sale (25% off)" }).check();
  await settle(600);
  check("Potential", "a cube sale: Glowing 9m and Bright 16.5m a cube", /Glowing 9m · Bright 16\.5m a cube/.test(await page.locator("section.block").first().innerText()) || /Glowing 9m · Bright 16\.5m a cube/.test(await page.locator("main").innerText()), (await potBoard("sale")).prices && JSON.stringify((await potBoard("sale")).prices));
  await page.getByRole("checkbox", { name: "Cube sale (25% off)" }).uncheck();
  const unsaved = pb.items.find((i) => i.rank === null);
  if (unsaved) {
    await page.getByRole("checkbox", { name: "Double Miracle Time" }).check();
    await settle(600);
    await page.getByRole("group", { name: /Items, cheapest/ }).getByRole("button", { name: unsaved.name, exact: true }).click();
    const tile = (await page.getByRole("region", { name: `${unsaved.name} potential` }).locator(".flame-tile", { hasText: "Chance per cube of better" }).innerText()).replace(/\n/g, " ");
    check("Potential", "an item with no potential counts as Rare; Double Miracle Time doubles its rank-up chance (14% → 28% with Glowing)", /rank-up (28|34)% a cube/.test(tile) && /No potential saved/.test(await page.getByRole("region", { name: `${unsaved.name} potential` }).innerText()), tile);
    await page.getByRole("checkbox", { name: "Double Miracle Time" }).uncheck();
    await page.getByRole("group", { name: /Items, cheapest/ }).getByRole("button", { name: "AbsoLab Mage Crown" }).click();
  } else check("Potential", "an item with no potential to show the rank-up on", false, "every item has potential saved");
  const potGraph = page.getByRole("region", { name: "One cube's result" });
  await potGraph.getByRole("img", { name: "Distribution" }).waitFor();
  // (the graph is below the window: scroll to it, or the mouse lands outside the page)
  await potGraph.locator("svg rect[fill='transparent']").scrollIntoViewIfNeeded();
  const plot = await potGraph.locator("svg rect[fill='transparent']").boundingBox();
  await page.mouse.move(plot.x + plot.width * 0.9, plot.y + plot.height * 0.6);
  await page.mouse.click(plot.x + plot.width * 0.9, plot.y + plot.height * 0.6);
  const targetTile = crownPot().getByLabel("Target");
  const targetShown = await targetTile.waitFor({ timeout: 5000 }).then(() => true, () => false);
  check("Potential", "clicking the distribution, even between its points, shows what reaching that score costs with each cube", targetShown && /Glowing[\s\S]*Bright/.test(await targetTile.innerText().catch(() => "")), (await targetTile.innerText().catch(() => "")).replace(/\n/g, " "));
  await shot("17-potential");
  await targetTile.getByRole("button", { name: "Clear" }).click().catch(() => {});
  await page.getByRole("button", { name: "Targets", exact: true }).click();
  const potTargets = page.getByRole("region", { name: "Targets" });
  await potTargets.waitFor();
  check("Potential", "Targets: a stop score for every item", (await potTargets.locator("tbody tr").count()) === pb.items.length);
  await shot("18-potential-targets");
  const values2 = page.getByRole("group", { name: "Stat values" });
  await values2.getByRole("spinbutton", { name: "1% INT =" }).fill("10");
  await values2.getByRole("spinbutton", { name: "1% INT =" }).press("Enter");
  await settle(800);
  pb = await potBoard();
  check("Stat values", "only the boxes a Kanna needs, in its own stats: INT and LUK, Magic ATT", (await values2.getByRole("spinbutton", { name: "1% LUK =" }).count()) === 1 && (await values2.getByRole("spinbutton", { name: "1% STR =" }).count()) === 0 && (await values2.getByRole("spinbutton", { name: "1% Magic ATT =" }).count()) === 1 && (await values2.getByRole("spinbutton", { name: "1% ATT =" }).count()) === 0);
  // INT +13% and +10% at 10 a percent = 230
  check("Potential", "the stat values change the scores: 1% main stat = 10 makes the crown 230", pb.items.find((i) => i.slot === "hat").score === 230, String(pb.items.find((i) => i.slot === "hat").score));
  await values2.getByRole("spinbutton", { name: "1% INT =" }).fill("12.97");
  await values2.getByRole("spinbutton", { name: "1% INT =" }).press("Enter");
  await settle(600);
  // skill cooldown as a table and a hat's minimum (v2.4.1)
  const cdBox = (n) => values2.getByRole("spinbutton", { name: `${n} s skill cooldown =` });
  check("Stat values", "skill cooldown: a box for each total from 2 to 6 s (none for 1 s), all empty to start", (await Promise.all([2, 3, 4, 5, 6].map((n) => cdBox(n).inputValue()))).every((v) => v === "") && (await values2.getByRole("spinbutton", { name: "1 s skill cooldown =" }).count()) === 0);
  for (const [n, v] of [[2, "1.37"], [4, "3.34"]]) {
    await cdBox(n).fill(v);
    await cdBox(n).press("Enter");
    await settle(500);
  }
  check("Stat values", "an empty cooldown box shows what it counts as: 3 s takes 2 s's 1.37, 6 s takes 4 s's 3.34", (await cdBox(3).getAttribute("placeholder")) === "1.37" && (await cdBox(6).getAttribute("placeholder")) === "3.34", `${await cdBox(3).getAttribute("placeholder")} / ${await cdBox(6).getAttribute("placeholder")}`);
  const hatMin = values2.getByRole("group", { name: "Hat's minimum cooldown" });
  await hatMin.getByRole("button", { name: "4 s", exact: true }).click();
  await settle(800);
  pb = await potBoard();
  const crownCd = pb.items.find((i) => i.slot === "hat");
  // the crown has no cooldown line: any roll keeping 4 s beats it; Legendary hats roll at least 4 s 0.062523% of the time with Bright, 0.026487% with Glowing (brendonmay's engine agrees)
  check("Potential", "a hat must keep 4 s: the crown (0 s) takes any roll that keeps it, at brendonmay's odds", crownCd.cooldown?.sec === 0 && crownCd.cooldown?.min === 4 && Math.abs(crownCd.cubes.bright.better - 0.00062523) < 1e-8 && Math.abs(crownCd.cubes.glowing.better - 0.00026487) < 1e-8, JSON.stringify([crownCd.cooldown?.sec, crownCd.cooldown?.min, crownCd.cubes.bright.better, crownCd.cubes.glowing.better]));
  check("Potential", "Targets: the crown under its 4 s minimum hasn't reached its stop score", (await page.getByRole("region", { name: "Targets" }).getByRole("row", { name: /AbsoLab Mage Crown/ }).innerText()).includes("reached") === false, await page.getByRole("region", { name: "Targets" }).getByRole("row", { name: /AbsoLab Mage Crown/ }).innerText());
  await page.getByRole("button", { name: "Upgrade", exact: true }).click();
  await page.getByRole("group", { name: /Items, cheapest/ }).getByRole("button", { name: "AbsoLab Mage Crown" }).click();
  await settle(400);
  check("Potential", "the crown says it's under the 4 s it must keep", (await crownPot().getByText(/under the 4 s it must keep/).count()) === 1);
  const ubCd = (await api("GET", `/gear/${miku.id}/upgrades?sf=&cubes=`)).json;
  const crownStep = ubCd.steps.find((x) => x.system === "potential" && x.slot === "hat");
  check("Upgrades", "the crown's cube there too, with its cooldown and the minimum", crownStep && crownStep.chance === crownCd.cubes[crownCd.cheaper].better && crownStep.now.cooldown?.min === 4, JSON.stringify(crownStep?.now));
  await shot("18b-potential-cooldown");
  // back to none and empty boxes, for the checks after
  await hatMin.getByRole("button", { name: "none", exact: true }).click();
  await settle(400);
  for (const n of [2, 4]) {
    await cdBox(n).fill("");
    await cdBox(n).press("Enter");
    await settle(400);
  }
  pb = await potBoard();
  check("Stat values", "back to no minimum and empty cooldown boxes: the crown as before", pb.items.find((i) => i.slot === "hat").cooldown?.min === 0 && (await cdBox(4).inputValue()) === "");
  for (const [what, method, where, body, status] of [
    ["stat values: a hat minimum the game can't have (7 s)", "PUT", `/gear/${miku.id}/stat-values`, { att: 4, allStat: 14.65, secRatio: 0.125, bossDmg: 12, fdPer100: 0.785, strPct: null, dexPct: null, intPct: null, lukPct: null, hpPct: null, attPct: 53.82, mainFlat: 0.29, critDmg: 42.38, ied300: 15.6, ied380: 20.52, bossDef: 380, cd2: null, cd3: null, cd4: null, cd5: null, cd6: null, cdMin: 7 }, 400],
    ["potential: no budget", "GET", `/gear/${miku.id}/potential`, undefined, 400],
    ["potential: an event it doesn't know", "GET", `/gear/${miku.id}/potential?events=free&budget=1`, undefined, 400],
    ["potential: a slot without an item that can have potential", "GET", `/gear/${miku.id}/potential/android`, undefined, 404],
    ["potential: a negative target", "GET", `/gear/${miku.id}/potential/hat?target=-1`, undefined, 400],
    ["stat values: a bosses' defense it doesn't know", "PUT", `/gear/${miku.id}/stat-values`, { att: 4, allStat: 14.65, secRatio: 0.125, bossDmg: 12, fdPer100: 0.785, strPct: null, dexPct: null, intPct: null, lukPct: null, hpPct: null, attPct: 53.82, mainFlat: 0.29, critDmg: 42.38, ied300: 15.6, ied380: 20.52, bossDef: 350, cd2: null, cd3: null, cd4: null, cd5: null, cd6: null, cdMin: 0 }, 400],
  ]) {
    const r = await api(method, where, body);
    check("API", `${what}: ${status}`, r.status === status, `${r.status} ${JSON.stringify(r.json)}`);
  }

  // ---------- the Upgrades page (v2.4.0) ----------
  await go("/gear");
  await page.locator(".rail-group").getByRole("link", { name: "Upgrades" }).click();
  const allSteps = page.getByRole("region", { name: "All steps" });
  await allSteps.waitFor();
  const ub = (await api("GET", `/gear/${miku.id}/upgrades?sf=&cubes=`)).json;
  const stepRows = allSteps.locator("tbody tr");
  const perFds = ub.steps.map((x) => x.perFd);
  check("Upgrades", "the Gear group's fifth page: every step from Flames, Star Force and Potential, cheapest per 1% final damage first", (await text("h1")) === "Upgrades" && (await stepRows.count()) === ub.steps.length && ub.steps.length > 0 && perFds.every((v, i) => i === 0 || perFds[i - 1] <= v) && new Set(ub.steps.map((x) => x.system)).size === 3, `${ub.steps.length} steps, systems ${[...new Set(ub.steps.map((x) => x.system))].join(", ")}`);
  const flameStep = ub.steps.find((x) => x.system === "flames");
  check("Upgrades", "a flame step costs the whole step (price ÷ the chance of better), not one 3m flame", flameStep.cost > 3_000_000 && Math.abs(flameStep.cost - 3_000_000 / flameStep.chance) < 1, `${flameStep.name}: ${flameStep.cost} at ${flameStep.chance}`);
  const potGb = (await api("GET", `/gear/${miku.id}/potential?events=&budget=0`)).json.items.find((x) => x.slot === "hat");
  const potStep = ub.steps.find((x) => x.system === "potential" && x.slot === "hat");
  check("Upgrades", "a potential step is the Potential page's own figure (the cheaper cube to any better roll)", potStep && potStep.perFd === potGb.cubes[potGb.cheaper].mesoPerFd && potStep.cost === potGb.cubes[potGb.cheaper].mesoToBetter, JSON.stringify(potStep));
  await shot("20-upgrades");
  const firstFlames = ub.steps.findIndex((x) => x.system === "flames");
  await stepRows.nth(firstFlames).click();
  await page.getByRole("region", { name: `${ub.steps[firstFlames].name} flames` }).waitFor({ timeout: 5000 }).catch(() => {});
  check("Upgrades", "a row opens that system's page with the item picked", (await text("h1")) === "Flames" && (await page.getByRole("region", { name: `${ub.steps[firstFlames].name} flames` }).count()) === 1, page.url());
  // picking another item there moves the address with it (a reload keeps it)
  const otherFlame = fb.items.find((i) => i.slot !== ub.steps[firstFlames].slot);
  await page.getByRole("group", { name: /Items, cheapest/ }).getByRole("button", { name: otherFlame.name }).click();
  await settle(300);
  check("Upgrades", "the address follows the item picked on the page a row opened", new URL(page.url()).searchParams.get("item") === otherFlame.slot, page.url());
  await page.reload();
  await page.getByRole("region", { name: `${otherFlame.name} flames` }).waitFor({ timeout: 5000 }).catch(() => {});
  check("Upgrades", "reloading keeps that item", (await page.getByRole("region", { name: `${otherFlame.name} flames` }).count()) === 1);
  await go("/gear/upgrades");
  await allSteps.waitFor();
  await page.getByRole("button", { name: "Chart", exact: true }).click();
  const chartBox = page.getByRole("region", { name: "Cost against gain" });
  await chartBox.waitFor();
  check("Upgrades", "Chart: a dot per step, the cheapest picked to start", (await chartBox.locator("svg circle").count()) === ub.steps.length && (await chartBox.getByText(/#1 on the list/).count()) === 1);
  await chartBox.locator("svg circle").nth(ub.steps.length - 1).click();
  check("Upgrades", "clicking a dot picks that step", (await chartBox.getByText(new RegExp(`#${ub.steps.length} on the list`)).count()) === 1);
  await shot("21-upgrades-chart");
  await page.getByRole("button", { name: "List", exact: true }).click();
  await page.getByRole("checkbox", { name: "Cube sale (25% off)" }).check();
  await settle(800);
  const sale = (await api("GET", `/gear/${miku.id}/upgrades?sf=&cubes=sale`)).json;
  check("Upgrades", "a cube sale: the potential steps cost 25% less", sale.steps.filter((x) => x.system === "potential").every((x) => Math.abs(x.cost - ub.steps.find((y) => y.system === "potential" && y.slot === x.slot).cost * 0.75) < 1));
  for (const [what, method, where, body, status] of [
    ["upgrades: an event it doesn't know", "GET", `/gear/${miku.id}/upgrades?sf=halfOff`, undefined, 400],
    ["upgrades: an unknown character", "GET", "/gear/99999/upgrades", undefined, 404],
  ]) {
    const r = await api(method, where, body);
    check("API", `${what}: ${status}`, r.status === status, `${r.status} ${JSON.stringify(r.json)}`);
  }

  // ---------- HEXA (v3.0.0) ----------
  // a Ren, added for these checks and removed after (the checks after count Kronos's characters)
  const plum = await api("POST", "/characters", { world: 45, name: "PlumBlade" });
  check("HEXA", "a Ren to check with (added through the API)", plum.status === 201, `${plum.status} ${JSON.stringify(plum.json)}`);
  const plumId = plum.json?.id;
  await go("/hexa");
  check("HEXA", "in the rail, after Symbols; the page's tabs are the world's characters", (await page.locator(".rail .tab", { hasText: "HEXA" }).count()) >= 1 && (await page.getByRole("tab", { name: /PlumBlade/ }).count()) === 1);
  await page.getByRole("tab", { name: /MikuBeam/ }).click();
  await page.getByRole("region", { name: "Current progress" }).waitFor({ timeout: 10000 });
  const kanna = (await page.getByRole("region", { name: "Current progress" }).innerText()).replace(/\s+/g, " ");
  check("HEXA", "every job works (v3.1.0): a Kanna gets its own nodes (the wiki's names: Summon Oni, Twilight Bloom)", /Summon Oni/.test(kanna) && /Twilight Bloom/.test(kanna), kanna.slice(0, 200));
  const kannaPrio = page.getByRole("region", { name: "Upgrade priority" });
  const kannaNote = (await kannaPrio.innerText()).replace(/\s+/g, " ");
  const kannaBoard = (await api("GET", `/hexa/${(await api("GET", "/hexa?world=45")).json.characters.find((c) => c.name === "MikuBeam").id}`)).json;
  const attRow = (await kannaPrio.locator("tbody tr", { hasText: kannaBoard.attNode }).first().innerText()).replace(/\s+/g, " ");
  check("HEXA", "a Kanna's 3rd Common node also gives flat ATT (v3.2.0): named under the priority, its rows' damage ≈", kannaBoard.attNode !== null && kannaNote.includes(`${kannaBoard.attNode}'s flat ATT counted from your 1 ATT value`) && /≈ \+\d/.test(attRow), `${kannaBoard.attNode} | ${attRow}`);
  await page.getByRole("tab", { name: /PlumBlade/ }).click();
  const hexaSum = page.getByRole("region", { name: "HEXA summary" });
  await hexaSum.waitFor({ timeout: 10000 });
  // (Sol Erda and the fragments are pictures, or their names when not downloaded: read as just the numbers)
  const bare = (t) => t.replace(/Sol Erda|Fragments/g, "").replace(/\s+/g, " ");
  const sumText = async () => bare(await hexaSum.innerText());
  // a new Ren: nothing invested; left, by hand (Sol Janus not counted): the nodes, Origin 4,400 + Ascent 4,500 + 4 × 2,252 +
  // 4 × 3,383 + Sol Hecate 6,268 + Lotus 4,035 = 41,743 (1,464 Sol Erda), and the HEXA Stat nodes: unlocks 560 (30 Sol Erda) and
  // 3 × 323.1 rank-ups on average (checked by simulation in the tests) = 43,272
  check("HEXA", "a new Ren: 0 invested; ≈ 1,494 Sol Erda and ≈ 43,272 fragments left (by hand), 0% complete", /Invested 0 0/i.test(await sumText()) && /Left to complete ≈ 1,494 ≈ 43,272/i.test(await sumText()) && /Complete 0%/i.test(await sumText()), await sumText());
  const hexaIcons = await page.locator(".hexa-page img[src^='/item-icons/hexa/']").count();
  check("HEXA", "the skills' pictures and Sol Erda's and the fragments' show when downloaded (the QA copy has the data folder's), else names", hexaIcons === 0 || (await page.locator(".hexa-page img[src='/item-icons/hexa/Len_8.png']").first().evaluate((i) => i.naturalWidth > 0)), `${hexaIcons} pictures`);
  const prio = page.getByRole("region", { name: "Upgrade priority" });
  const nextText = async () => bare(await prio.getByRole("group", { name: "Next upgrade" }).innerText());
  check("HEXA", "the next upgrade is MapleScouter's first step: Wish Unending 0 → 1, 3 Sol Erda, 50 fragments, +5.33%", /Wish Unending → 1 \+5\.33% Lv\. 0 → 1 · ready — 3 50/.test(await nextText()), await nextText());
  const wish = page.getByRole("spinbutton", { name: "Wish Unending level now" });
  await wish.fill("1");
  await wish.press("Enter");
  await settle(800);
  check("HEXA", "typing Wish Unending 1: 3 / 50 invested, and its first step leaves the priority", /Invested 3 50 /i.test(await sumText()) && !/Wish Unending → 1 /.test(await nextText()), `${await sumText()} | ${await nextText()}`);
  // (a tick shows once the save has updated the page: click, then wait)
  await hexaSum.getByRole("checkbox", { name: /Sol Janus/ }).click();
  await settle(800);
  check("HEXA", "counting Sol Janus adds its 208 Sol Erda and 6,268 fragments to what's left", /Left to complete ≈ 1,699 ≈ 49,490/i.test(await sumText()), await sumText());
  await hexaSum.getByRole("checkbox", { name: /Sol Janus/ }).click();
  await settle(800);
  const hexaCalc = page.getByRole("region", { name: "Fragment calculator" });
  await hexaCalc.getByRole("spinbutton", { name: "Fragments a day from farming" }).fill("10");
  await hexaCalc.getByRole("spinbutton", { name: "Fragments a day from farming" }).press("Enter");
  await hexaCalc.getByRole("checkbox", { name: "Erda's Request" }).click();
  await settle(500);
  await hexaCalc.getByRole("combobox", { name: "Epic Dungeon" }).selectOption("nightmareParadise");
  await settle(800);
  const hexaCalcText = (await hexaCalc.innerText()).replace(/\s+/g, " ");
  check("HEXA", "fragments coming in: 10 a day × 7 + Erda's Request 90 + Nightmare Paradise 80 = 240 a week, and a time to everything wanted", /Coming in 240 a week/.test(hexaCalcText) && /Everything wanted: [\d,]+ days \(/.test(hexaCalcText), hexaCalcText);
  const firstReady = (await prio.locator("tbody tr").first().locator("td").last().innerText()).trim();
  check("HEXA", "the priority's rows say when they're ready, as a date", /^[A-Z][a-z]{2} \d{1,2}(, \d{4})?$/.test(firstReady), firstReady);
  const stat2 = page.getByRole("group", { name: "HEXA Stat II", exact: true });
  await stat2.getByRole("combobox", { name: "HEXA Stat II Main line stat" }).selectOption("bossDmg");
  await settle(500);
  await stat2.getByRole("spinbutton", { name: "HEXA Stat II Main line level" }).fill("2");
  await stat2.getByRole("spinbutton", { name: "HEXA Stat II Main line level" }).press("Enter");
  await settle(800);
  const stat1Main = await page.getByRole("combobox", { name: "HEXA Stat I Main line stat" }).locator("option").allInnerTexts();
  check("HEXA", "HEXA Stat: a line's stat and level saved, the node unlocked with its rank; Boss DMG not offered for another node's main line", /Rank 2 \/ 20/.test(await stat2.innerText()) && (await stat2.getByRole("checkbox").isChecked()) && !stat1Main.includes("Boss DMG"), `${await stat2.innerText()} | ${stat1Main}`);
  const hb = (await api("GET", `/hexa/${plumId}`)).json;
  check("HEXA", "the input was saved (the API agrees)", hb.input.current.mastery3 === 1 && hb.input.perDay === 10 && hb.input.erdaRequest === true && hb.input.dungeon === "nightmareParadise" && hb.input.janus === false && hb.input.stats[1].lines[0].stat === "bossDmg" && hb.input.stats[1].lines[0].level === 2, JSON.stringify(hb.input));
  // HEXA Stat II at main line 2: its unlock (10 / 200) and two rank-ups at 10 each, exactly: invested 3 + 10 = 13 Sol Erda, 50 + 220 = 270
  check("HEXA", "HEXA Stat II's spending counts: 13 Sol Erda and 270 fragments invested, exact", /Invested 13 270 /i.test(await sumText()), await sumText());
  const stat2Text = (await stat2.innerText()).replace(/\s+/g, " ");
  check("HEXA", "HEXA Stat's damage (v3.1.0): what rank 20 adds on average, its other lines' best stats assumed", /≈ \+\d+\.\d+% to rank 20/.test(stat2Text) && /best stats assumed/.test(stat2Text), stat2Text);
  const statRow = (await prio.locator("tbody tr", { hasText: "HEXA Stat" }).first().innerText()).replace(/\s+/g, " ");
  check("HEXA", "a HEXA Stat row in the priority has its final damage (≈)", /≈ \+\d+\.\d+%/.test(statRow), statRow);
  await shot("23-hexa");
  await page.getByRole("button", { name: "Full order" }).click();
  const fullOrder = page.getByRole("region", { name: "Full upgrade order" });
  await fullOrder.waitFor({ timeout: 5000 });
  const steps = fullOrder.getByRole("listitem");
  // the built order (the same skill several in a row joined, the three HEXA Stat nodes in it): as many steps as the API's;
  // Wish Unending 0 → 1 done, Plum Blossom next
  const orderLength = (await api("GET", `/hexa/${plumId}`)).json.order.length;
  check("HEXA", "the full order: every step, the first done, the second next", (await steps.count()) === orderLength && orderLength > 150 && /done/.test(await steps.nth(0).getAttribute("class")) && /next/.test(await steps.nth(1).getAttribute("class")), `${await steps.count()} of ${orderLength}`);
  await steps.nth(1).hover();
  const tip = bare(await steps.nth(1).getByRole("tooltip").innerText());
  check("HEXA", "hovering a step shows its levels, cost and gain", (await steps.nth(1).getByRole("tooltip").isVisible()) && /2\. Plum Blossom Sword: Storm Lv\. 0 → 1 3 50 \+2\.06%/.test(tip), tip);
  await steps.nth(1).click();
  await settle(400);
  check("HEXA", "clicking a step changes nothing", (await api("GET", `/hexa/${plumId}`)).json.input.current.mastery1 === 0);
  await fullOrder.getByRole("checkbox", { name: /Hide done/ }).check();
  check("HEXA", "hiding what's done leaves one fewer", (await steps.count()) === orderLength - 1);
  await shot("23b-hexa-order");
  await page.getByRole("tab", { name: /MikuBeam/ }).click();
  await settle(800);
  const orderKept = await page.getByRole("button", { name: "Full order" }).getAttribute("aria-pressed");
  await page.getByRole("tab", { name: /PlumBlade/ }).click();
  await fullOrder.waitFor({ timeout: 10000 });
  check("HEXA", "Full order stays picked when switching characters (v6.1.1)", orderKept === "true" && (await fullOrder.count()) === 1, String(orderKept));
  await page.getByRole("button", { name: "Tracker" }).click();
  await page.setViewportSize({ width: 900, height: 900 });
  await settle(400);
  check("Layout", "the HEXA page at 900 px wide: no sideways scrolling", (await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0);
  await page.setViewportSize({ width: 1400, height: 900 });
  for (const [what, method, where, body, status] of [
    ["hexa: Origin below 1", "PUT", `/hexa/${plumId}`, { ...hb.input, current: { ...hb.input.current, origin: 0 } }, 400],
    ["hexa: a character that doesn't exist", "GET", "/hexa/999999", undefined, 404],
    ["hexa: a world it doesn't know", "GET", "/hexa?world=1", undefined, 400],
  ]) {
    const r = await api(method, where, body);
    check("API", `${what}: ${status}`, r.status === status, `${r.status} ${JSON.stringify(r.json)}`);
  }
  check("HEXA", "the Ren removed again", (await api("DELETE", `/characters/${plumId}`)).status === 204);

  // ---------- Familiars (v3.2.0) ----------
  await go("/familiars");
  const famBox = page.getByRole("region", { name: "Familiars" });
  await famBox.waitFor({ timeout: 10000 });
  check("Familiars", "in the rail after HEXA; the world's characters as tabs, MikuBeam first; three Common familiars, no lines, no totals", (await page.getByRole("tab", { name: /MikuBeam/ }).getAttribute("aria-selected")) === "true" && (await famBox.getByRole("group").count()) === 3 && /Nothing entered yet/.test(await page.getByRole("region", { name: "Totals" }).innerText()));
  const famPick = async (label, value) => {
    await famBox.getByRole("combobox", { name: label, exact: true }).selectOption(value);
    await settle(250);
  };
  const line2Groups = async (n) => famBox.getByRole("combobox", { name: `Familiar ${n} line 2`, exact: true }).locator("optgroup").evaluateAll((gs) => gs.map((g) => g.label));
  await famPick("Familiar 1 rank", "unique");
  check("Familiars", "a Unique's 2nd line: Epic (usual) or Unique (rare); its Boss DMG line is 40% only", JSON.stringify(await line2Groups(1)) === JSON.stringify(["Epic (usual)", "Unique (rare)"]) && (await famBox.getByRole("combobox", { name: "Familiar 1 line 1", exact: true }).locator("option", { hasText: "Boss DMG" }).allInnerTexts()).join() === "Boss DMG +40%");
  await famPick("Familiar 1 rank", "legendary");
  await famPick("Familiar 1 line 1", "bossDmg:50");
  await famPick("Familiar 1 line 2", "attPct:6");
  await famPick("Familiar 2 rank", "unique");
  await famPick("Familiar 2 line 1", "bossDmg:40");
  await famPick("Familiar 2 line 2", "ied:30");
  await famPick("Familiar 3 rank", "unique");
  await famPick("Familiar 3 line 1", "bossDmg:40");
  await famPick("Familiar 3 line 2", "critRate:4");
  const badgeBox = page.getByRole("region", { name: "Badges" });
  check("Familiars", "the wiki's 48 badges, each with what it gives", (await badgeBox.getByRole("checkbox", { name: /Badge|^[A-Z]/ }).count()) >= 48 && /Critical Damage: \+1%/.test(await badgeBox.locator("label.fam-badge", { hasText: "Crucible" }).innerText()));
  for (const name of ["Labyrinth", "Ocean", "Holy", "Crucible", "Swamp", "Apocalypse", "Showa", "Cloud"]) {
    // (a click: the box shows its tick once the change is made, a moment after, which check() doesn't wait for)
    await badgeBox.locator("label.fam-badge", { hasText: name }).first().getByRole("checkbox").click();
    await settle(150);
  }
  await settle(500);
  check("Familiars", "8 badges equipped: the rest can't be ticked", /8 \/ 8/.test(await badgeBox.innerText()) && (await badgeBox.locator("label.fam-badge", { hasText: "Rebel" }).getByRole("checkbox").isDisabled()));
  const totRows = async () => (await page.getByRole("region", { name: "Totals" }).locator("tbody tr").allInnerTexts()).map((r) => r.replace(/\s+/g, " ").trim());
  const tr = await totRows();
  // by hand: Boss 50 + 40 + 40 = 130, 120 counts; ATT 6 + badges (Apocalypse 1, Holy 1) = 8; IED: familiars 30, badges Crucible 3 and Cloud 3:
  // 1 − 0.97² = 5.91%, all of them 1 − 0.7 × 0.97² = 34.14%; Crit DMG: Crucible 1; Damage: Labyrinth, Ocean, Showa 3; Crit Rate 4 + Ocean, Holy 2 = 6
  check("Familiars", "the totals, by hand: Boss 130% → 120%, ATT 8%, IED 34.14% (combined), Crit DMG 1%, Damage 3%, Crit Rate 6%", tr[0] === "Boss DMG % 130% – 120% 130% → 120%" && tr[1] === "ATT % 6% 2% 8%" && tr[2] === "IED % 30% 5.91% 34.14%" && tr[3] === "Crit DMG % – 1% 1%" && tr[4] === "Damage % – 3% 3%" && tr[5] === "Crit Rate % 4% 2% 6%", tr.join(" | "));
  const mikuId = (await api("GET", "/characters?world=45")).json.characters.find((c) => c.name === "MikuBeam").id;
  const famSaved = (await api("GET", `/familiars/${mikuId}`)).json;
  check("Familiars", "what's typed was saved (the API agrees)", famSaved.input.familiars[0].rank === "legendary" && famSaved.input.familiars[0].lines[0].value === 50 && famSaved.input.familiars[2].lines[1].stat === "critRate" && famSaved.input.badges.length === 8, JSON.stringify(famSaved.input));
  await shot("23c-familiars");
  await badgeBox.getByRole("checkbox", { name: "Damage badges only" }).click();
  check("Familiars", "damage badges only hides the ones that give none (Starter)", (await badgeBox.locator("label.fam-badge", { hasText: "Starter" }).count()) === 0);
  await badgeBox.getByRole("checkbox", { name: "Damage badges only" }).click();
  await famPick("Familiar 2 rank", "epic");
  check("Familiars", "a lower rank clears the line it can't have (Boss 40) and keeps the one it can (IED 30)", (await famBox.getByRole("combobox", { name: "Familiar 2 line 1", exact: true }).inputValue()) === "" && (await famBox.getByRole("combobox", { name: "Familiar 2 line 2", exact: true }).inputValue()) === "ied:30");
  await badgeBox.getByRole("button", { name: "Untick all" }).click();
  await settle(500);
  check("Familiars", "untick all: no badges", /0 \/ 8/.test(await badgeBox.innerText()) && (await api("GET", `/familiars/${mikuId}`)).json.input.badges.length === 0);
  await page.setViewportSize({ width: 900, height: 900 });
  await settle(400);
  check("Layout", "the Familiars page at 900 px wide: no sideways scrolling", (await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0);
  await page.setViewportSize({ width: 1400, height: 900 });
  const famLine = (stat, value) => ({ stat, value });
  for (const [what, body, status] of [
    ["familiars: a Unique with Boss 35% (not since v.264)", { familiars: [{ rank: "unique", lines: [famLine("bossDmg", 35), null] }, ...famSaved.input.familiars.slice(1)], badges: [] }, 400],
    ["familiars: a badge that doesn't exist", { ...famSaved.input, badges: ["nope"] }, 400],
    ["familiars: 9 badges", { ...famSaved.input, badges: famSaved.input.badges.concat(["rebel"]) }, 400],
  ]) {
    const r = await api("PUT", `/familiars/${mikuId}`, body);
    check("API", `${what}: ${status}`, r.status === status, `${r.status} ${JSON.stringify(r.json)}`);
  }
  check("API", "familiars: a character that doesn't exist: 404", (await api("GET", "/familiars/999999")).status === 404);
  // (back to nothing, for the checks after)
  check("Familiars", "cleared again", (await api("PUT", `/familiars/${mikuId}`, { familiars: [0, 1, 2].map(() => ({ rank: "common", lines: [null, null] })), badges: [] })).status === 204);

  // ---------- Stats (v4.0.0) ----------
  await go("/stats");
  const statsWin = page.getByRole("region", { name: "Character Stats" });
  await statsWin.waitFor({ timeout: 10000 });
  check("Stats", "in the rail after Familiars; MikuBeam (a Kanna): INT, LUK and Magic ATT rows, a Heroic world", (await page.getByRole("tab", { name: /MikuBeam/ }).getAttribute("aria-selected")) === "true" && (await statsWin.getByRole("textbox", { name: "INT base" }).count()) === 1 && (await statsWin.getByRole("textbox", { name: "LUK base" }).count()) === 1 && (await statsWin.getByRole("textbox", { name: "Magic ATT base" }).count()) === 1 && /Heroic/.test(await statsWin.getByRole("group", { name: "World" }).innerText()));
  const typeStat = async (name, value) => {
    const box = statsWin.getByRole("textbox", { name, exact: true });
    await box.fill(String(value));
    await box.press("Enter");
    await settle(250);
  };
  await typeStat("INT base", 10000);
  await typeStat("INT %", 100);
  await typeStat("LUK base", 2000);
  await typeStat("Magic ATT base", 2000);
  await typeStat("Magic ATT %", 100);
  await typeStat("Damage", 100);
  await settle(800);
  const statShown = async (name) => (await statsWin.getByRole("group", { name, exact: true }).innerText()).replace(/\s+/g, " ");
  // by hand (Kanna: weapon multiplier 1.35, no always-on Final Damage; Heroic at Lv. 250+: +45%): INT 20,000, LUK 2,000, Magic ATT 4,000;
  // round(1.35 × (4 × 20,000 + 2,000) × 4,000 / 100) = 4,428,000 × (1 + 100%) × 1.45 = 12,841,200
  check("Stats", "worked out, by hand: Final Damage 45.00 (Heroic), Magic ATT 4,000, General Range 12,841,200", (await statShown("Final Damage")).endsWith("45.00") && (await statShown("Attack")).endsWith("4,000") && (await statShown("General Range")).endsWith("12,841,200"), `${await statShown("Final Damage")} | ${await statShown("General Range")}`);
  const statScore = async () => Number((await page.getByRole("region", { name: "Score" }).locator("b").first().innerText()).replace(/,/g, ""));
  const scoreBefore = await statScore();
  check("Stats", "a score at 380% and 300%", scoreBefore > 0 && !/—/.test(await page.getByRole("region", { name: "Score" }).innerText()), String(scoreBefore));
  const buffsBox = page.getByRole("region", { name: "Buffs" });
  await buffsBox.getByRole("button", { name: "Sayram's Elixir" }).click();
  await settle(1000);
  check("Stats", "ticking Sayram's Elixir (ATT, damage, crit damage, ATT %) raises the score", (await statScore()) > scoreBefore, `${scoreBefore} → ${await statScore()}`);
  check("Stats", "a Kanna (Magic ATT) gets the Magic ATT foods, not the ATT ones", (await buffsBox.getByRole("button", { name: "Advanced Magic Potion V" }).count()) === 1 && (await buffsBox.getByRole("button", { name: "Advanced Attack Potion V" }).count()) === 0);
  await buffsBox.getByRole("checkbox", { name: "On" }).click();
  await settle(500);
  check("Stats", "the event stats switched off: their buffs can't be ticked", await buffsBox.getByRole("button", { name: "Gourmand Power" }).isDisabled());
  await buffsBox.getByRole("checkbox", { name: "On" }).click();
  const statsRest = page.getByRole("region", { name: "HEXA, Artifact, Inner Ability and Oz Rings" });
  // (in MapleScouter's order from v4.1.0: Mastery 1–4, then Origin)
  check("Stats", "HEXA levels shown from the HEXA page, not typed here (Origin 1)", (await statsRest.locator(".stp-tile").nth(4).innerText()).includes("1") && (await statsRest.getByRole("textbox").count()) === 4);
  // v4.4.0: Cooldown Not Applied (the game's name), at most 27.5 (MapleScouter's), saying so when lowered
  await typeStat("Cooldown Not Applied", 30);
  check("Stats", "Cooldown Not Applied typed past 27.5: kept to 27.5, with a note under the box", (await statsWin.getByRole("textbox", { name: "Cooldown Not Applied" }).inputValue()) === "27.5" && /At most 27\.5/.test(await statsWin.getByRole("status").innerText()));
  const beamId = (await api("GET", "/characters?world=45")).json.characters.find((c) => c.name === "MikuBeam").id;
  const beamInput = (await api("GET", `/stats/${beamId}`)).json.input;
  check("API", "Cooldown Not Applied saved as 27.5; over it: 400", beamInput.stats.cdSkip === 27.5 && (await api("PUT", `/stats/${beamId}`, { ...beamInput, stats: { ...beamInput.stats, cdSkip: 27.6 } })).status === 400, String(beamInput.stats.cdSkip));
  await shot("23d-stats");
  const statsId = (await api("GET", "/characters?world=45")).json.characters.find((c) => c.name === "MikuBeam").id;
  const sb = (await api("GET", `/stats/${statsId}`)).json;
  check("Stats", "what's typed was saved (the API agrees)", sb.input.stats.main.base === 10000 && sb.input.stats.atk.per === 100 && sb.input.buffs.sayramElixir === true && sb.input.eventOn === true && sb.out.generalRange === 12_841_200, JSON.stringify(sb.out));
  // v4.1.0: MapleScouter's order, the event Force boxes, the views, test mode, worked-out stat values
  check("Stats", "MapleScouter's order: the stat potion first, the guild skills Boss Slayers, Undeterred, For the Guild!, Hard Hitter, the Oz rings Restraint, Weapon Jump, Continuous", (await buffsBox.getByRole("button").first().getAttribute("aria-label")) === "Advanced Stat Potion X" && JSON.stringify(await buffsBox.getByRole("textbox").evaluateAll((xs) => xs.map((x) => x.getAttribute("aria-label")).filter((n) => ["Boss Slayers", "Undeterred", "For the Guild!", "Hard Hitter"].includes(n)))) === JSON.stringify(["Boss Slayers", "Undeterred", "For the Guild!", "Hard Hitter"]) && JSON.stringify(await statsRest.getByRole("textbox").evaluateAll((xs) => xs.map((x) => x.getAttribute("aria-label")).filter((n) => /Ring/.test(n)))) === JSON.stringify(["Ring of Restraint", "Weapon Jump Ring", "Continuous Ring"]));
  check("Stats", "Arctic Friends and Baby Dragon Food shown (counting nothing yet); the Event Arcane and Sacred Power boxes", (await buffsBox.getByRole("button", { name: "Arctic Friends" }).count()) === 1 && (await buffsBox.getByRole("button", { name: "Baby Dragon Food" }).count()) === 1 && (await buffsBox.getByRole("textbox", { name: "Event Arcane Power" }).count()) === 1 && (await buffsBox.getByRole("textbox", { name: "Event Sacred Power" }).count()) === 1);
  check("Stats", "the score with every HEXA core at 30 beside it, higher", /every core at 30: [\d,]+/.test(await page.getByRole("region", { name: "Score" }).innerText()) && sb.out.normal380 > sb.out.score380, `${sb.out.normal380} / ${sb.out.score380}`);
  const viewBtn = (name) => page.getByRole("group", { name: "View" }).getByRole("button", { name, exact: true });
  await viewBtn("Boss clear").click();
  const bossBox = page.getByRole("region", { name: "Boss clear" });
  await bossBox.waitFor();
  const allBosses = bossBox.getByRole("checkbox", { name: /Show all/ });
  await allBosses.check();
  await settle(300);
  check("Boss clear", "every boss MapleScouter covers: 55 tiles with Show all, in its order (Hard Jupiter first)", (await bossBox.locator(".bc-tile").count()) === 55 && (await bossBox.locator(".bc-tile").first().getAttribute("aria-label")) === "Hard Jupiter" && sb.bosses.length === 55);
  // MikuBeam (the fake Nexon) is below Hard Jupiter's Lv. 295: its tile has "Lvl"
  check("Boss clear", "below a boss's level: the Lvl badge, saying the level for full damage", (await bossBox.locator(".bc-tile").first().locator(".bc-badge", { hasText: "Lvl" }).count()) === 1 && /For full damage: Level \d+ \/ 300/.test((await bossBox.locator(".bc-tile").first().locator(".bc-badge", { hasText: "Lvl" }).getAttribute("title")) ?? ""));
  // (v4.5.0: the figures' sources at the very bottom of the page, under every view)
  const sources = page.locator(".stp-sources");
  const curveWords = { measured: "measured against MapleScouter", fitted: "mapledoro's, the low end fitted to MapleScouter's answers", mapledoro: "mapledoro's, the low end from MapleScouter's shared shape" };
  const classWords = { measured: "measured against MapleScouter", mapledoro: "mapledoro's" };
  const sourceLines = await sources.locator("p").allInnerTexts();
  check(
    "Stats",
    "at the very bottom: where the class figures (v4.6.0) and the score curve come from, and the boss figures (GMS v.272), each with its day (the API's)",
    sb.classFigures !== null && sourceLines[0] === `Class figures: ${classWords[sb.classFigures.source]}, as of ${sb.classFigures.date}` &&
      sb.curveFigures !== null && sourceLines[1] === `Score curve: ${curveWords[sb.curveFigures.source]}, as of ${sb.curveFigures.date}` && sourceLines[2] === `Boss figures: GMS v.272, as of ${sb.bossFigures.date}` && sb.bossFigures.patch === "v.272",
    sourceLines.join(" | "),
  );
  const below = async () => (await sources.boundingBox()).y > (await page.locator(".bc-wrap").boundingBox()).y + (await page.locator(".bc-wrap").boundingBox()).height - 1;
  check("Stats", "the sources block sits below the boss clears, and no figures line is left under the tiles", (await below()) && (await bossBox.locator(".bc-asof").count()) === 0);
  check("Boss clear", "not on Challenger: no Mayrin (Challenger's own)", !sb.bosses.some((x) => x.boss === "maerin") && (await bossBox.locator(".bc-tile", { hasText: "Mayrin" }).count()) === 0);
  const shownApi = sb.bosses.filter((x) => (x.partyOnly ? x.rate / x.partyLimit <= 10 && x.rate >= 0.85 / x.partyLimit : x.rate <= 10 && x.rate >= 0.15)).length;
  await allBosses.uncheck();
  await settle(300);
  check("Boss clear", "Show all off: only MapleScouter's 15–1,000% (as the API's rates say)", (await bossBox.locator(".bc-tile").count()) === shownApi, `${await bossBox.locator(".bc-tile").count()} / ${shownApi}`);
  await allBosses.check();
  await bossBox.getByRole("button", { name: "Normal Kalos" }).click();
  const bossPanel = page.getByRole("region", { name: "Boss details" });
  check("Boss clear", "a tile picked: its details, its HP by phase (Normal Kalos: 224.4T, then four 120.2T bars) and the damage lost", (await bossPanel.getByRole("heading", { name: "Normal Kalos" }).count()) === 1 && /224\.4T/.test(await bossPanel.innerText()) && (await bossPanel.locator(".bc-bar").nth(1).locator("i").count()) === 4 && /Combined/.test(await bossPanel.innerText()));
  // v5.1.0: each boss's GMS drops at the bottom of its details; the crystal's meso under the rate
  const dropTiles = bossPanel.getByRole("list", { name: "Drops" }).getByRole("listitem");
  const dropNames = (await dropTiles.evaluateAll((els) => els.map((e) => e.getAttribute("data-tip")))).map((t) => t.split("\n")[0]);
  check("Drops", "Normal Kalos's GMS drops at the bottom of its details, in order, after Damage lost", dropNames.join(" | ") === "Intense Power Crystal | White Jade Boss Ring Box | Grindstone of Life | Kalos's Residual Determination (Fragment) ×2 | Sol Erda Energy ×250" && (await bossPanel.innerText()).indexOf("Drops") > (await bossPanel.innerText()).indexOf("Combined"), dropNames.join(" | "));
  check("Drops", "the corners: a count (2, 250) and a dot for personal; no words beside the pictures", (await dropTiles.locator(".bc-drop-count").allInnerTexts()).join() === "2,250" && (await dropTiles.locator(".bc-drop-pers").count()) === 5 && (await dropTiles.evaluateAll((els) => els.every((e) => !e.querySelector("img") || e.innerText.trim() === "" || /^\d+$/.test(e.innerText.trim())))));
  check("Drops", "the crystal: its meso on hover and under the rate (Normal Kalos 260M × 5 = 1.30B solo)", /1\.30B solo/.test((await dropTiles.first().getAttribute("data-tip")) ?? "") && /Crystal 1\.30B solo/.test(await bossPanel.innerText()));
  if (existsSync(path.join(qa.dir, "item-icons", "drops"))) check("Drops", "the pictures load (MapleScouter's and the wiki's, from the data folder)", (await dropTiles.locator("img").evaluateAll((imgs) => imgs.every((i) => i.naturalWidth > 0))) && (await dropTiles.locator("img").count()) === 5);
  await bossBox.getByRole("button", { name: "Champion Seren" }).click();
  check("Drops", "a Champion mode: its base difficulty's drops (Hard Seren's), saying so", /Champion Mode: Hard Seren's drops, the difficulty it's built on \(assumed/.test(await bossPanel.innerText()) && (await bossPanel.getByRole("list", { name: "Drops" }).getByRole("listitem").count()) === 8 && /Crystal 1\.10B solo \(Hard Seren's\)/.test(await bossPanel.innerText()));
  await bossBox.getByRole("button", { name: "Normal Kalos" }).click();
  await shot("23e-boss-clear");
  await viewBtn("Efficiency").click();
  const effBox = page.getByRole("region", { name: "Stat efficiency" });
  await effBox.waitFor();
  await effBox.getByRole("textbox", { name: "Amount of Boss Damage / Damage %" }).fill("30");
  check("Efficiency", "each stat in INT; an amount worked out (30% boss = 30 × its value)", (await effBox.getByRole("row", { name: /Boss Damage/ }).innerText()).includes((30 * sb.efficiency.bossDmg).toFixed(2)), await effBox.getByRole("row", { name: /Boss Damage/ }).innerText());
  await shot("23f-efficiency");
  await viewBtn("Stats sheet").click();
  // test mode: nothing saved
  await page.getByRole("region", { name: "Score" }).getByRole("checkbox", { name: "Testing" }).check();
  await settle(800);
  check("Test mode", "Testing: the bar says nothing is saved; Level and the HEXA levels become boxes", /nothing is saved/.test(await page.getByRole("status").innerText()) && (await statsWin.getByRole("textbox", { name: "Level" }).count()) === 1 && (await statsRest.getByRole("textbox").count()) > 4);
  await typeStat("INT base", 20000);
  await settle(1200);
  check("Test mode", "a changed box: outlined, the score's change from the saved one shown", (await statsWin.getByRole("textbox", { name: "INT base", exact: true }).getAttribute("class")).includes("stp-changed") && /→ [\d,]+ \(\+\d+\.\d+%\)/.test(await page.getByLabel("Change from saved").innerText()), await page.getByRole("region", { name: "Score" }).innerText());
  await shot("23g-test-mode");
  check("Test mode", "nothing saved (the API agrees)", (await api("GET", `/stats/${statsId}`)).json.input.stats.main.base === 10000);
  await page.reload();
  await statsWin.waitFor();
  await settle(800);
  check("Test mode", "kept in this browser: after a reload, still testing what was typed", (await statsWin.getByRole("textbox", { name: "INT base", exact: true }).inputValue()) === "20000" && (await page.getByRole("status").count()) === 1);
  await page.getByRole("region", { name: "Score" }).getByRole("checkbox", { name: "Testing" }).uncheck();
  await settle(500);
  check("Test mode", "unticked: the saved sheet again", (await statsWin.getByRole("textbox", { name: "INT base", exact: true }).inputValue()) === "10000" && (await page.getByRole("status").count()) === 0);
  // the gear pages' stat values, worked out from this sheet now
  await go("/gear/flames");
  const flameValues = page.getByRole("group", { name: "Stat values" });
  await flameValues.waitFor({ timeout: 10000 });
  const gearChar = (await api("GET", "/gear?world=45")).json.characters.find((c) => c.name === "MikuBeam");
  check("Stat values", "worked out from the Stats page (v4.1.0): the Flames page's 5 boxes, the worked-out 1 Magic ATT greyed in its box", (await flameValues.getByRole("spinbutton").count()) === 5 && (await flameValues.getByRole("spinbutton", { name: "1 Magic ATT =" }).getAttribute("placeholder")) === String(Math.round(gearChar.statValues.worked.att * 100) / 100) && (await flameValues.getByRole("button", { name: "Use worked out" }).count()) === 1, JSON.stringify(gearChar.statValues.worked));
  await shot("23h-flames-worked-out");
  await go("/stats");
  await statsWin.waitFor();
  await page.setViewportSize({ width: 900, height: 900 });
  await settle(400);
  check("Layout", "the Stats page at 900 px wide: no sideways scrolling", (await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0);
  await page.setViewportSize({ width: 1400, height: 900 });
  for (const [what, body, status] of [
    ["stats: a link past its level", { ...sb.input, links: { ...sb.input.links, kain: 4 } }, 400],
    ["stats: IED over 100%", { ...sb.input, stats: { ...sb.input.stats, ied: 101 } }, 400],
  ]) {
    const r = await api("PUT", `/stats/${statsId}`, body);
    check("API", `${what}: ${status}`, r.status === status, `${r.status} ${JSON.stringify(r.json)}`);
  }
  check("API", "stats: a character that doesn't exist: 404", (await api("GET", "/stats/999999")).status === 404);

  // ---------- EXP table ----------
  await go("/exp-table");
  check("EXP table", "says which patch it's current as of", /v\.271/.test((await text(".section-head")) ?? ""));
  for (const label of await page.locator(".segmented button").allInnerTexts()) {
    await page.locator(".segmented button", { hasText: label }).click();
    await settle(150);
    check("EXP table", `"${label}" is chosen and lists levels`, (await text('.segmented button[aria-pressed="true"]')) === label && (await count(".exp-table tbody tr")) > 0);
  }
  const jump = async (v) => {
    await page.locator('input[aria-label="Jump to level"]').fill(v);
    await page.locator("form.search button").click();
    await settle(250);
  };
  for (const [v, want] of [["250", "250"], ["15", "15"], [" 42 ", "42"], ["299", "299"]]) {
    await jump(v);
    check("EXP table", `jump to "${v}" highlights level ${want}`, (await text('tr[aria-current="true"] b')) === want);
  }
  for (const bad of ["0", "300", "abc", "", "-5", "2.5"]) {
    await jump(bad);
    check("EXP table", `jump to "${bad}" is refused with a message`, (await text('[role="alert"]')) === "Enter a level from 1 to 299.");
  }

  // ---------- themes, and the Ren sky after switching ----------
  const redPetals = () =>
    page.evaluate(() => {
      const c = document.querySelector("canvas.sky");
      if (!c) return 0;
      const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      for (let i = 0; i < d.length; i += 16) if (d[i + 3] > 0 && d[i] > 150 && d[i + 1] < 120) n++;
      return n;
    });
  await go("/themes");
  check("Themes", "Ren draws its sky with red petals and blossoms", (await redPetals()) > 50);
  await page.locator(".theme-card", { hasText: "Pochacco" }).click();
  await settle(800);
  check("Themes", "Pochacco: in use, the page switches, no sky", (await theme()) === "pochacco" && (await count("canvas.sky")) === 0 && /In use/.test((await text('.theme-card[aria-pressed="true"]')) ?? ""));
  await go("/");
  check("Themes", "the theme is saved", (await theme()) === "pochacco");
  await page.locator(".ctab", { hasText: "MikuBeam" }).click();
  await settle(500);
  await page.locator(".chart-view button", { hasText: "Level" }).click();
  await page.locator('section[aria-label="EXP"] [aria-label="Days shown"] button', { hasText: "30 days" }).click();
  await settle(300);
  await shot("04a-pochacco-level");
  await go("/pitched");
  await page.locator("table.pitched-grid").waitFor();
  await shot("54-pitched-grid-pochacco");
  await page.getByRole("button", { name: "Log", exact: true }).click();
  await page.getByRole("heading", { name: "MikuBeam's pitched drops" }).waitFor();
  await shot("55-pitched-log-pochacco");
  await go("/stats");
  await page.getByRole("button", { name: "Boss clear", exact: true }).click();
  await page.getByRole("region", { name: "Boss details" }).waitFor();
  await shot("56-boss-drops-pochacco");
  await go("/themes");
  await page.locator(".theme-card", { hasText: "Ren" }).click();
  await settle(1200);
  check("Themes", "back to Ren: the sky is red again, not black (v1.0.0's bug)", (await theme()) === "ren" && (await redPetals()) > 50);
  await shot("04-ren-after-switch");

  // ---------- when things go wrong (answers faked in this browser only) ----------
  const failing = async (pattern, where, expectText, what) => {
    await page.route(pattern, (r) => r.fulfill({ status: 500, json: { error: "Server error" } }));
    await go(where);
    await settle(500);
    const alerts = (await page.locator('[role="alert"]').allInnerTexts()).join(" | ");
    check("Errors", what, alerts.includes(expectText), alerts);
    await page.unroute(pattern);
  };
  await failing("**/api/characters?*", "/", "Couldn't load the characters: Server error", "the character list can't load: says so");
  await failing("**/api/characters/*/progress", "/", "Couldn't load the EXP history: Server error", "the EXP history can't load: says so");
  await failing("**/api/exp-table", "/exp-table", "Couldn't load the EXP table: Server error", "the EXP table can't load: says so");
  await failing("**/api/refresh", "/", "", "the refresh status can't load");
  check("Errors", "…and Home still works", (await count(".ctab")) === 2);
  await go("/themes");
  await page.route("**/api/settings", (r) => (r.request().method() === "PUT" ? r.fulfill({ status: 500, json: { error: "Server error" } }) : r.continue()));
  await page.locator(".theme-card", { hasText: "Pochacco" }).click();
  await settle(500);
  check("Errors", "a theme that can't be saved says so", (await text('[role="alert"]')) === "Couldn't save the theme: Server error");
  await page.unroute("**/api/settings");
  await go("/");
  await page.route("**/api/search?*", (r) => r.abort());
  await plus.click();
  await search("MikuBeam");
  check("Errors", "a search with the server unreachable says so plainly", (await text(".popover .error")) === "Couldn't reach MikuTracker's server. Is it running?");
  await page.unroute("**/api/search?*");
  await page.keyboard.press("Escape");
  await page.route("**/api/characters/order", (r) => r.fulfill({ status: 500, json: { error: "Couldn't save the order" } }));
  await page.locator(".ctab", { hasText: "MikuBeam" }).focus();
  await page.keyboard.press("Alt+ArrowRight");
  await settle(600);
  check("Errors", "a move that can't be saved goes back, and says so", (await tabNames()).join(",") === "MikuBeam,LeekSpin" && /Couldn't save the order/.test((await page.locator('[role="alert"]').allInnerTexts()).join(" ")));
  await page.unroute("**/api/characters/order");

  // ---------- the server refusing bad requests ----------
  for (const [what, method, where, body, status] of [
    ["search: bad world", "GET", "/search?world=1&name=MikuBeam", undefined, 400],
    ["search: bad name", "GET", "/search?world=45&name=a%20b", undefined, 400],
    ["search: extra field", "GET", "/search?world=45&name=MikuBeam&x=1", undefined, 400],
    ["search: no name", "GET", "/search?world=45", undefined, 400],
    ["add: bad world", "POST", "/characters", { world: 99, name: "MikuBeam" }, 400],
    ["list: bad world", "GET", "/characters?world=12", undefined, 400],
    ["reorder: not the world's characters", "PUT", "/characters/order", { world: 45, ids: [99999] }, 400],
    ["select: unknown", "POST", "/characters/99999/select", undefined, 404],
    ["progress: unknown", "GET", "/characters/99999/progress", undefined, 404],
    ["progress: not a number", "GET", "/characters/abc/progress", undefined, 400],
    ["settings: unknown theme", "PUT", "/settings", { theme: "nope" }, 400],
    ["settings: bad world", "PUT", "/settings", { worldId: 3 }, 400],
  ]) {
    const r = await api(method, where, body);
    check("API", `${what}: ${status}`, r.status === status, `${r.status} ${JSON.stringify(r.json)}`);
  }

  // ---------- event mode: Quanah's Gear tab (v6.0.0) ----------
  await go("/");
  const railTabs = await page.locator(".rail > a.tab").allInnerTexts();
  check("Event", "the Event tab sits in the rail's bottom group, above the EXP table", railTabs.map((t) => t.trim()).slice(-3).join() === "Event,EXP table,Themes", railTabs.join());
  await page.locator(".rail a", { hasText: "Event" }).first().click();
  await page.waitForURL("**/event/quanah/progress");
  await settle();
  const evRail = page.getByRole("navigation", { name: "Event" });
  check("Event", "Event opens Quanah's Progress tab, and the rail swaps: Quanah (Progress, Gear, HEXA, Rates, Settings), Themes, Back; the normal tabs gone", (await evRail.locator("a").allInnerTexts()).map((t) => t.replace("▾", "").trim()).join() === "Quanah,Progress,Gear,HEXA,Rates,Settings,Themes,Back" && (await page.getByRole("navigation", { name: "Features" }).count()) === 0 && (await text("h1")) === "Quanah Progress");
  check("Quanah", "Progress with no character yet: says to make it on the Gear tab (v6.1.0)", /Make your Quanah character on the Gear tab first/.test(await page.locator("main").innerText()));
  const boxBg = () => page.locator("main .block").first().evaluate((e) => getComputedStyle(e).backgroundColor);
  const seeThrough = (bg) => /rgba\([^)]*,\s*0?\.\d+\)/.test(bg);
  check("Event", "event mode's boxes are solid; the normal pages' still see-through (v6.1.0)", !seeThrough(await boxBg()), await boxBg());
  await evRail.getByRole("link", { name: "Gear", exact: true }).click();
  await page.waitForURL("**/event/quanah/gear");
  await settle();
  const qBox = async (label, value) => {
    const b = page.getByLabel(label, { exact: true });
    await b.fill(value);
    await b.press("Enter");
    await settle(400);
  };
  const make = page.getByRole("button", { name: "Make my Quanah character" });
  check("Quanah", "no character yet: a form to make one, its button off until a name is typed", (await make.isDisabled()) && (await page.getByLabel("Level").inputValue()) === "260");
  await page.getByLabel("Name").fill("QuanahLeek");
  await page.getByLabel("Class").selectOption("Night Lord");
  await page.getByLabel("Level").fill("276");
  await make.click();
  await page.getByRole("region", { name: "In Quanah" }).waitFor();
  await settle();
  const grp = (title) => page.locator("tr.grp").filter({ hasText: new RegExp(`^\\s*${title}`) });
  const rowOf = (name) => page.locator("tr.item", { has: page.getByRole("button", { name, exact: true }) });
  const rowsIn = (section) => page.getByRole("region", { name: section }).locator("tr.item");
  const inNames = await rowsIn("In Quanah").locator(".link-btn").allInnerTexts();
  check("Quanah", "In Quanah lists Libae's 8, the class's Princess No secondary and Gold emblem, the 10 Pitched in its versions, the Mapae and the 2 rings", inNames.length === 8 + 2 + 10 + 1 + 2 && inNames.includes("Princess No's Charm") && inNames.includes("Gold Maple Leaf Emblem") && inNames.includes("Cursed Yellow Spellbook") && inNames.includes("Mitra's Rage: Thief") && inNames.includes("Inspector's Mapae"), inNames.join(", "));
  const postNames = await rowsIn("Post Quanah").locator(".link-btn").allInnerTexts();
  check("Quanah", "Post Quanah lists the 7 Eternal pieces and an Arcane claw", postNames.join() === "Eternal Thief Bandana,Eternal Thief Shirt,Eternal Thief Pants,Eternal Thief Shoulder,Eternal Thief Gloves,Eternal Thief Cape,Eternal Thief Shoes,Arcane Umbra Guards", postNames.join(", "));
  await page.waitForFunction(() => /\d h/.test(document.querySelector(".q-total")?.textContent ?? "")).catch(() => {});
  check("Quanah", "what's still to upgrade: the time, Crystals and Mapae Fragments, in all and by item (v6.2.0)", /Total to upgrade\s*[\d.,]+ h\s*[\d,]{6,} Crystals\s*[\d,]{4,} Mapae Fragments/.test(await text(".q-total")) && /^\d+ min$/.test((await rowOf("Libae's Supercharged Hat").locator("td").last().innerText()).trim()), `${await text(".q-total")} · ${await rowOf("Libae's Supercharged Hat").innerText()}`);
  check("Quanah", "the counts start at nothing (0 / 8 at 22★ 3L, 0 / 10 obtained); no build (v6.2.0)", /0 \/ 8 at 22★ 3L/.test(await grp("Libae").innerText()) && /0 \/ 10 obtained/.test(await grp("Pitched").innerText()) && (await page.getByRole("group", { name: "Build" }).count()) === 0);
  // how an item is starred (v6.2.0)
  await page.getByRole("button", { name: "Berserked", exact: true }).click();
  const star = page.locator(".q-ed");
  await star.getByRole("button", { name: "15★: Safeguard" }).waitFor();
  const note = () => star.getByRole("status").innerText();
  check("Quanah", "a Pitched item starts the safest way: Safeguard, then Mode 4, no booms, one copy to farm (v6.2.0)", (await star.getByRole("button", { name: "15★: Safeguard" }).getAttribute("aria-pressed")) === "true" && (await star.getByRole("button", { name: "21★: Mode 4" }).getAttribute("aria-pressed")) === "true" && /· 0\.0 booms · 1 more to farm/.test(await note()), await note());
  await star.getByRole("button", { name: "No Safeguard" }).click();
  await page.waitForFunction(() => /7\.4 booms/.test(document.querySelector(".q-ed [role=status]")?.textContent ?? "")).catch(() => {});
  check("Quanah", "No Safeguard: 7.4 booms on average, 8.4 copies (v6.2.0)", /7\.4 booms · 8\.4 more to farm/.test(await note()), await note());
  await star.getByLabel("Copies on hand").fill("2");
  await star.getByLabel("Copies on hand").press("Enter");
  await shot("quanah-gear-stars");
  await star.getByRole("button", { name: "Save" }).click();
  await page.waitForFunction(() => [...document.querySelectorAll("tr.item")].some((r) => /Berserked/.test(r.textContent) && /2 \/ 8\.4/.test(r.textContent))).catch(() => {});
  check("Quanah", "its copies in the table: 2 / 8.4", /2 \/ 8\.4/.test(await rowOf("Berserked").innerText()), await rowOf("Berserked").innerText());
  await api("PUT", "/quanah/items/pitched-berserked", { have: false, stars: 0, flames: {}, potential: null });
  await go("/event/quanah/gear");
  await page.getByRole("region", { name: "In Quanah" }).waitFor();
  await qBox("Eternal boxes on hand: gloves, cape or shoes", "1");
  check("Quanah", "the Eternal boxes on hand, saved with Progress's figures (v6.2.0)", (await api("GET", "/quanah/progress")).json?.progress?.rareBoxes === 1);
  await qBox("Eternal boxes on hand: gloves, cape or shoes", "0");
  await page.getByRole("button", { name: "Libae's Supercharged Hat", exact: true }).click();
  const ed = page.locator(".q-ed");
  await ed.getByLabel("Line 1", { exact: true }).waitFor().catch(() => {});
  await ed.getByLabel("Obtained").check();
  await ed.getByRole("button", { name: "22 stars", exact: true }).click();
  const optionsOf = async (label) => (await ed.getByLabel(label, { exact: true }).locator("option").allInnerTexts()).map((t) => t.trim()).join(" | ");
  check("Quanah", "the potential picker: None, Unique and Legendary only (v6.2.2)", (await optionsOf("Rank")) === "None | Unique | Legendary", await optionsOf("Rank"));
  await ed.getByLabel("Rank").selectOption("legendary");
  check("Quanah", "a hat's line 1 offers only what matters, each stat together, the higher value first: LUK, all stats, the cooldowns (v6.2.2)", (await optionsOf("Line 1")) === "— | LUK +13% | All Stats +10% | Skill Cooldown -2 sec | Skill Cooldown -1 sec", await optionsOf("Line 1"));
  await ed.getByLabel("Line 1", { exact: true }).selectOption("LUK +13%");
  await ed.getByLabel("Line 2", { exact: true }).selectOption("LUK +10%");
  await ed.getByLabel("Line 3", { exact: true }).selectOption("Skill Cooldown -2 sec");
  await ed.getByRole("button", { name: "LUK tier 6", exact: true }).click();
  check("Quanah", "the editor marks unsaved changes", /Unsaved changes/.test(await ed.innerText()));
  await ed.getByRole("button", { name: "Save" }).click();
  await settle(800);
  await go("/event/quanah/gear");
  await page.getByRole("region", { name: "In Quanah" }).waitFor();
  const hatRow = (await rowOf("Libae's Supercharged Hat").innerText()).replace(/\s+/g, " ");
  check("Quanah", "saved and kept after reloading: 22 / 30, three lines that count (a hat's cooldown line too), flame score 54 / 240", /22 \/ 30/.test(hatRow) && (await rowOf("Libae's Supercharged Hat").locator(".dots span:not(.off)").count()) === 3 && /54 \/ 240/.test(hatRow), hatRow);
  check("Quanah", "the count follows: 1 / 8 at 22★ 3L", /1 \/ 8 at 22★ 3L/.test(await grp("Libae").innerText()));
  // the gloves (v6.2.2): Crit Damage counts and is their only prime; a Crit Damage line and another reach "22★ 3L"
  await api("PUT", "/quanah/items/libae-gloves", { have: true, stars: 22, flames: {}, potential: { rank: "legendary", lines: ["Critical Damage +8%", "LUK +10%", null] } });
  await go("/event/quanah/gear");
  await page.getByRole("region", { name: "In Quanah" }).waitFor();
  check("Quanah", "the gloves: a Crit Damage line and a LUK line count (2 dots), enough for their 22★ 3L: 2 / 8 (v6.2.2)", (await rowOf("Libae's Supercharged Gloves").locator(".dots span:not(.off)").count()) === 2 && /2 \/ 8 at 22★ 3L/.test(await grp("Libae").innerText()), await grp("Libae").innerText());
  await page.getByRole("button", { name: "Libae's Supercharged Gloves", exact: true }).click();
  const gloveLines = (await page.locator(".q-ed").getByLabel("Line 2", { exact: true }).locator("option").allInnerTexts()).map((t) => t.trim()).join(" | ");
  check("Quanah", "the gloves' lines 2–3: LUK, all stats, Crit Damage (v6.2.2)", gloveLines === "— | LUK +13% | LUK +10% | All Stats +10% | All Stats +7% | Critical Damage +8%", gloveLines);
  await page.locator(".q-ed").getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: "Ring of Restraint", exact: true }).click();
  await page.getByRole("group", { name: "Ring level" }).getByRole("button", { name: "Lv. 5" }).click();
  await page.locator(".q-ed").getByRole("button", { name: "Save" }).click();
  await settle(800);
  check("Quanah", "a ring: just its level (Lv. 5: 1 / 2 at Lv. 5)", /1 \/ 2 at Lv\. 5/.test(await grp("Rings").innerText()) && /Lv\. 5/.test(await rowOf("Ring of Restraint").innerText()));
  await page.getByRole("button", { name: "Inspector's Mapae", exact: true }).click();
  check("Quanah", "the Mapae: Lv. 160, no item level box, nothing unconfirmed (v6.2.2)", (await page.locator(".q-ed").getByLabel("Item level").count()) === 0 && /Lv\. 160/.test(await page.locator(".q-ed").innerText()) && !/unconfirmed/.test(await page.locator(".q-ed").innerText()));
  // double prime (v6.1.1): done only with all three lines right
  const mapaeWith = async (third) => {
    await api("PUT", "/quanah/items/mapae", { have: true, stars: 0, flames: {}, potential: { rank: "legendary", lines: ["LUK +13%", "LUK +13%", third] } });
    await go("/event/quanah/gear");
    await page.getByRole("region", { name: "In Quanah" }).waitFor();
    return grp("Inspector's Mapae").innerText();
  };
  check("Quanah", "the Mapae's goal, double prime, done or not (v6.1.1): not with all stats as its third line, done with LUK", /double prime: not yet/i.test(await mapaeWith("All Stats +10%")) && /double prime: done/i.test(await mapaeWith("LUK +10%")), await grp("Inspector's Mapae").innerText());
  await api("PUT", "/quanah/items/mapae", { have: false, stars: 0, flames: {}, potential: null });
  await go("/event/quanah/gear");
  await page.getByRole("region", { name: "In Quanah" }).waitFor();
  await page.getByRole("button", { name: "Inspector's Mapae", exact: true }).click();
  await page.locator(".q-ed").getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: "Dawn", exact: true }).click();
  await page.getByRole("button", { name: "Arcane", exact: true }).click();
  await settle(800);
  await go("/event/quanah/gear");
  await page.getByRole("region", { name: "In Quanah" }).waitFor();
  check("Quanah", "Dawn adds its 4 pieces; Arcane makes it Eternal hat, top, bottom, shoulder and Arcane gloves, cape, shoes (kept after reloading)", (await grp("Dawn").count()) === 1 && (await rowsIn("In Quanah").locator(".link-btn").allInnerTexts()).includes("Daybreak Pendant") && (await rowsIn("Post Quanah").locator(".link-btn").allInnerTexts()).join() === "Eternal Thief Bandana,Eternal Thief Shirt,Eternal Thief Pants,Eternal Thief Shoulder,Arcane Umbra Thief Gloves,Arcane Umbra Thief Cape,Arcane Umbra Thief Shoes,Arcane Umbra Guards");
  const tooMany = await api("PUT", "/quanah/items/eternal-hat", { have: true, stars: 23, flames: {}, potential: null });
  check("Quanah", "gear that leaves Quanah stops at 22★ (refused, saying why)", tooMany.status === 400 && tooMany.json?.error === "Stars go up to 22 on this item", JSON.stringify(tooMany.json));
  await shot("quanah-gear");

  // ---------- event mode: Quanah's Settings, Progress and HEXA (v6.1.0) ----------
  const qType = async (label, value) => {
    const b = page.getByLabel(label, { exact: true });
    await b.fill(value);
    await b.press("Enter");
    await settle(150);
  };
  await evRail.getByRole("link", { name: "Settings" }).click();
  await page.getByRole("region", { name: "Farm rates" }).waitFor();
  await qType("Levelling Battlesim: hours a level", "2.5");
  await qType("Levelling Battlesim: Crystals an hour", "3000");
  await qType("3-3 (party): EXP an hour", "500B");
  await qType("3-3 (party): Grindstones an hour", "4");
  const BOSSES = ["Normal Malefic Star", "Hard Lotus", "Hard Damien", "Chaos Guardian Angel Slime", "Hard Lucid", "Hard Will", "Chaos Gloom", "Hard Verus Hilla", "Hard Darknell", "Extreme Kalos", "Extreme Lotus", "Extreme Black Mage", "Chosen Seren"];
  for (const b of BOSSES) await qType(`${b}: time a run (m:ss)`, "2:00");
  await qType("Hard Lucid: time a run (m:ss)", "2:40");
  await settle();
  // each box back to its starting value (v6.2.0)
  const back = page.getByRole("button", { name: "Hard Lotus: runs per drop: back to its starting value" });
  const wasSame = await back.isDisabled();
  await qType("Hard Lotus: runs per drop", "150");
  await settle();
  await shot("quanah-settings");
  await back.click();
  await settle();
  check("Quanah", "Settings: a changed box goes back to its starting value with its button (v6.2.0)", wasSame && (await page.getByLabel("Hard Lotus: runs per drop", { exact: true }).inputValue()) === "200" && (await back.isDisabled()));
  await page.getByRole("button", { name: "Costs" }).click();
  await qType("Lv. 160: 0→1★", "25");
  await page.getByText(/Lv\. 160: \d+ · Lv\. 200: \d+ · Lv\. 250: \d+/).waitFor().catch(() => {});
  const goalText = (await page.getByRole("region", { name: "Costs" }).innerText()).replace(/\s+/g, " ");
  check("Quanah", "Settings, Costs: the flame goals' scores beside the flames (stage 4: 171 on Lv. 160, 188 on 200, 200 on 250: v6.2.0)", /Lv\. 160: 171 · Lv\. 200: 188 · Lv\. 250: 200/.test(goalText), goalText.slice(-400));
  await shot("quanah-settings-costs");
  await go("/event/quanah/settings");
  await page.getByRole("region", { name: "Bosses" }).waitFor();
  check("Quanah", "Settings: rates and run times (m:ss) saved and kept after reloading", (await page.getByLabel("Levelling Battlesim: hours a level", { exact: true }).inputValue()) === "2.5" && (await page.getByLabel("3-3 (party): EXP an hour", { exact: true }).inputValue()) === "500B" && (await page.getByLabel("Hard Lucid: time a run (m:ss)", { exact: true }).inputValue()) === "2:40");
  const saved = (await api("GET", "/quanah/settings")).json;
  check("Quanah", "Settings: 3-3's starting rates: 8,000 Crystals, 20 Silver, 4 Mapae Fragments an hour; 3-2's 20% less (v6.2.0)", saved?.rates?.a33?.crystals === 8000 && saved?.rates?.a33?.silver === 20 && saved?.rates?.a33?.mapae === 4 && saved?.rates?.a32?.crystals === 6400 && saved?.rates?.a32?.mapae === 3, JSON.stringify(saved?.rates));
  await qType("Hard Lucid: runs per drop", "0");
  const runsBack = await page.getByLabel("Hard Lucid: runs per drop", { exact: true }).inputValue();
  await qType("Hard Lucid: tickets a run", "");
  check("Quanah", "Settings: a box that must have a number goes back to the saved one (v6.1.1)", runsBack === "200" && (await page.getByLabel("Hard Lucid: tickets a run", { exact: true }).inputValue()) === "2", runsBack);
  // a rate emptied stays empty; three boxes typed one after another all count
  await qType("Fragment-focused Battlesim: HEXA fragments an hour", "");
  for (const [l, v] of [["Fragment-focused Battlesim: Silver tickets an hour", "1"], ["Fragment-focused Battlesim: Crystals an hour", "2"], ["Fragment-focused Battlesim: Gold tickets an hour", "3"]]) {
    await page.getByLabel(l, { exact: true }).fill(v);
    await page.getByLabel(l, { exact: true }).press("Enter");
  }
  await settle(800);
  await go("/event/quanah/settings");
  await page.getByRole("region", { name: "Farm rates" }).waitFor();
  const frag = (await api("GET", "/quanah/settings")).json.rates.fragSim;
  check("Quanah", "Settings: an emptied rate stays empty after reloading, and quick edits all count (v6.1.1)", (await page.getByLabel("Fragment-focused Battlesim: HEXA fragments an hour", { exact: true }).inputValue()) === "" && frag.hexa === null && frag.silver === 1 && frag.crystals === 2 && frag.gold === 3, JSON.stringify(frag));
  await qType("Fragment-focused Battlesim: HEXA fragments an hour", "900");
  await settle();
  check("Quanah", "Settings: a Star Force cost typed in the Costs tab (Lv. 160, 0→1★: 25)", saved?.sf?.["160"]?.[0]?.[0] === 25, JSON.stringify(saved?.sf?.["160"]?.slice(0, 3)));
  await go("/event/quanah/progress");
  await page.getByRole("region", { name: "Overall" }).waitFor();
  await settle();
  check("Quanah", "section 1: all of 18/18's 14 h until it's 18 / 18 (v6.2.0)", /14 h left/.test(await page.getByRole("group", { name: "Sections" }).getByRole("button").first().innerText()));
  await qType("Hours a day", "8");
  await settle(800);
  const overall = await page.getByRole("region", { name: "Overall" }).innerText();
  check("Quanah", "Progress with everything typed: % complete, the hours left and the 90%, the event's days and hours a day, the day it's done at your own (v6.2.0)", /\d+%\s*complete/.test(overall) && !/—/.test(overall) && /\d+ days\s*[\d.]+ h a day/.test(overall) && /done [A-Z][a-z]{2} \d+/.test(overall) && (await page.getByLabel("Level", { exact: true }).inputValue()) === "276", overall.replace(/\s+/g, " "));
  check("Quanah", "it opens on the first section not done (18/18)", (await page.getByRole("group", { name: "Sections" }).getByRole("button").first().getAttribute("aria-pressed")) === "true" && (await page.getByRole("region", { name: "1. 18/18" }).count()) === 1);
  await page.getByRole("group", { name: "Sections" }).getByRole("button", { name: /3\. 3-2/ }).click();
  const s3 = page.getByRole("region", { name: "3. 3-2 / 3-3 farming" });
  check("Quanah", "section 3: Farming, Bossing and Upgrading (no Battlesim), its bosses named (Normal Malefic Star, Extreme Lotus; no Extreme Kalos with Arcane on), the longest farming need marked", /Normal Malefic Star/.test(await s3.innerText()) && /Extreme Lotus/.test(await s3.innerText()) && !/Extreme Kalos/.test(await s3.innerText()) && (await s3.locator(".a-row.longest").count()) === 1 && (await s3.locator(".p-sum3 > div").count()) === 3, (await s3.innerText()).replace(/\s+/g, " "));
  const s3Row = async (name) => (await s3.locator(".a-row", { hasText: name }).first().innerText()).replace(/\s+/g, " ");
  check("Quanah", "Sol Hecate by its level and fragments (owned / all needed to here), a farming line of section 3, linked to the HEXA tab (v6.2.2)", /^Sol Hecate Lv\. 0 \/ 20 · [\d,]+ \/ [\d,]+ frags /.test(await s3Row("Sol Hecate")) && (await s3.getByRole("link", { name: "Sol Hecate" }).count()) === 1, await s3Row("Sol Hecate"));
  const onHand = (await page.getByLabel("Crystals on hand", { exact: true }).inputValue()).replace(/,/g, "");
  check("Quanah", "a resource's line: what's on hand (as typed) / all needed to the end of the section, what its bosses drop after it (v6.2.2)", new RegExp(`^Quanah Crystals ${Number(onHand).toLocaleString("en-US")} / [\\d,]+ · from bosses ~[\\d,]+ `).test(await s3Row("Quanah Crystals")), `${onHand}: ${await s3Row("Quanah Crystals")}`);
  check("Quanah", "the Pitched items: Normal Malefic Star first, the last ones on its line (no \"Their own bosses, later\": v6.2.2)", /^Normal Malefic Star 1 Gold · \d \/ 7 Pitched · ~[\d,]+ runs/.test(await s3Row("Normal Malefic Star")) && !/later/.test(await s3.innerText()), await s3Row("Normal Malefic Star"));
  check("Quanah", "a Dawn ring starred with no Safeguard: its copies farmed from Chaos Guardian Angel Slime (v6.2.0)", /Dawn Guardian Angel Ring · ~1,\d{3} runs/.test(await s3Row("Chaos Guardian Angel Slime")), await s3Row("Chaos Guardian Angel Slime"));
  await s3.getByRole("button", { name: /Star Force/ }).click();
  const todo = (await s3.getByRole("group", { name: "Star Force" }).innerText()).replace(/\s+/g, " ");
  check("Quanah", "Upgrading opens item by item, the same ones joined (Libae × 6 from 21★ to 22★; the hat and gloves are done), with taps, Crystals and time (v6.2.0)", /Libae × 6 21 → 22★ ~[\d,]+ taps [\d,]+ Crystals/.test(todo) && /Mapae Frags/.test(todo), todo);
  check("Quanah", "the boss lines' tickets from Settings (Extreme Black Mage: 2 Gold)", /2 Gold · Genesis Badge/.test(await s3Row("Extreme Black Mage")), await s3Row("Extreme Black Mage"));
  // ✓ only once nothing's needed (v6.2.2): both rings at Lv. 5, so no Grindstones left to need
  check("Quanah", "a line still needing something has no ✓", !/✓/.test(await s3Row("Grindstones")), await s3Row("Grindstones"));
  await api("PUT", "/quanah/items/ring-continuous", { have: true, stars: 0, flames: {}, potential: null, ring: 5 });
  await go("/event/quanah/progress");
  await page.getByRole("region", { name: "Overall" }).waitFor();
  await page.getByRole("group", { name: "Sections" }).getByRole("button", { name: /3\. 3-2/ }).click();
  check("Quanah", "both rings at Lv. 5: Grindstones on hand / 0 ✓ (v6.2.2)", /^Grindstones [\d,]+ \/ 0 ✓/.test(await s3Row("Grindstones")), await s3Row("Grindstones"));
  await api("PUT", "/quanah/items/ring-continuous", { have: false, stars: 0, flames: {}, potential: null, ring: 0 });
  await go("/event/quanah/progress");
  await page.getByRole("region", { name: "Overall" }).waitFor();
  await page.getByRole("group", { name: "Sections" }).getByRole("button", { name: /3\. 3-2/ }).click();
  await shot("quanah-progress");
  await page.getByRole("group", { name: "Sections" }).getByRole("button", { name: /4\. Post-endgame/ }).click();
  const s4Text = (await page.getByRole("region", { name: "4. Post-endgame" }).innerText()).replace(/\s+/g, " ");
  check("Quanah", "section 4: double prime the Mapae, its Fragments used typed, to the average first (~6,385: 1 roll in 3,193, 2 a roll)", /\/ 6,38\d Mapae Frags used · 1 Gold · ~[\d,]+ runs/.test(s4Text) && /h · average/.test(s4Text), s4Text);
  await qType("Mapae Fragments used", "7800");
  await page.waitForFunction(() => /75th percentile/.test(document.querySelector("main")?.textContent ?? "")).catch(() => {});
  check("Quanah", "past the average and the 70th percentile (7,687): the 75th, 8,85x (v6.2.0)", /\/ 8,85\d Mapae Frags used/.test((await page.getByRole("region", { name: "4. Post-endgame" }).innerText()).replace(/\s+/g, " ")));
  await shot("quanah-progress-post");
  // "never": a rate of 0 with nothing else to give it
  const noExp = structuredClone((await api("GET", "/quanah/settings")).json);
  await api("PUT", "/quanah/settings", { ...noExp, rates: { ...noExp.rates, levelSim: { ...noExp.rates.levelSim, crystals: 0 } } });
  await go("/event/quanah/progress");
  await page.getByRole("region", { name: "Overall" }).waitFor();
  await settle();
  const neverText = (await page.getByRole("region", { name: "Overall" }).innerText()).replace(/\s+/g, " ");
  check("Quanah", "a rate of 0: never, not — (v6.1.1)", /never complete/.test(neverText) && !/—|NaN|Infinity|of never/.test(neverText), neverText);
  await shot("quanah-progress-never");
  await api("PUT", "/quanah/settings", noExp);
  // (the same pages in the other theme, for the eye)
  await api("PUT", "/settings", { theme: "pochacco" });
  for (const tab of ["progress", "gear", "rates", "settings", "hexa"]) {
    await go(`/event/quanah/${tab}`);
    await settle(800);
    if (tab === "progress") await page.getByRole("group", { name: "Sections" }).getByRole("button", { name: /3\. 3-2/ }).click();
    await shot(`quanah-${tab}-pochacco`);
  }
  await api("PUT", "/settings", { theme: "ren" });
  await go("/event/quanah/progress");
  await page.getByRole("region", { name: "Overall" }).waitFor();
  await qType("Gold on hand", "5");
  await qType("% into the level", "42.5");
  await qType("Level", "277");
  await page.getByRole("group", { name: "Sections" }).getByRole("button", { name: /2\. Lv\. 281/ }).click();
  await qType("Orbs", "4");
  await qType("Jewels at max level", "9");
  await qType("ATT% level", "4");
  await go("/event/quanah/progress");
  await page.getByRole("region", { name: "Overall" }).waitFor();
  await page.getByRole("group", { name: "Sections" }).getByRole("button", { name: /2\. Lv\. 281/ }).click();
  const typedIn = async (...labels) => (await Promise.all(labels.map((l) => page.getByLabel(l, { exact: true }).inputValue()))).join();
  check("Quanah", "Progress: the level and %, what's on hand, jewels, orbs and a Dimensional Skill kept after reloading", (await typedIn("Level", "% into the level", "Gold on hand", "Jewels at max level", "Orbs", "ATT% level")) === "277,42.5,5,9,4,4", await typedIn("Level", "% into the level", "Gold on hand", "Jewels at max level", "Orbs", "ATT% level"));
  await page.getByRole("group", { name: "Sections" }).getByRole("button", { name: /3\. 3-2/ }).click();
  const atParty = await s3Row("Level");
  await page.getByRole("group", { name: "Where" }).getByRole("button", { name: "3-2" }).click();
  await settle(1200);
  check("Quanah", "3-2 in place of 3-3: its own EXP an hour (v6.2.0)", (await s3Row("Level")) !== atParty && (await api("GET", "/quanah/progress")).json?.progress?.field === "a32", `${atParty} → ${await s3Row("Level")}`);
  await page.getByRole("group", { name: "Where" }).getByRole("button", { name: "3-3" }).click();
  await settle(800);
  await page.getByRole("group", { name: "Sections" }).getByRole("button", { name: /2\. Lv\. 281/ }).click();
  await shot("quanah-progress-2");
  await page.getByRole("region", { name: "2. Lv. 281" }).getByRole("link", { name: "Sol Janus" }).click();
  await page.waitForURL("**/event/quanah/hexa");
  const calc = page.getByRole("region", { name: "Fragment calculator" });
  await calc.waitFor();
  check("Quanah", "Sol Janus links to the HEXA tab: the hours for what's left at each activity's rate, no farming box (v6.2.0)", /more/.test(await calc.innerText()) && /Fragment-focused Battlesim\s*900\s*[\d.]+ h/.test(await calc.innerText()) && (await calc.getByRole("checkbox", { name: "Erda's Request" }).count()) === 0 && (await calc.locator("input").count()) === 1, await calc.innerText());
  await shot("quanah-hexa");
  // ---------- event mode: Quanah's Rates (v6.2.0) ----------
  await evRail.getByRole("link", { name: "Rates" }).click();
  await page.waitForURL("**/event/quanah/rates");
  await page.getByRole("navigation", { name: "Places" }).waitFor();
  const addLog = async (values) => {
    for (const [l, v] of Object.entries(values)) await page.getByLabel(l, { exact: true }).first().fill(v);
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await settle();
  };
  const sheetRow = async (n) => (await page.locator(".r-sheet tbody tr").nth(n).innerText()).replace(/\s+/g, " ").trim();
  await addLog({ Hours: "1", Crystals: "8,000", Gold: "10" });
  await addLog({ Hours: "3", Crystals: "12000", Gold: "30", EXP: "1500000000000" });
  check("Quanah", "Rates: 3-3's from all its logs together: 20,000 Crystals in 4 h are 5,000 an hour (v6.2.0)", /^An hour 500B 5,000 10 /.test(await sheetRow(0)) && /^Settings 500B 8,000 10 /.test(await sheetRow(1)), `${await sheetRow(0)} | ${await sheetRow(1)}`);
  await shot("quanah-rates");
  await page.getByRole("checkbox", { name: "Count this log" }).first().click();
  await settle();
  check("Quanah", "Rates: a log not counted changes the rate (8,000 an hour from the other)", /^An hour — 8,000 10 /.test(await sheetRow(0)), await sheetRow(0));
  await page.getByRole("button", { name: "Edit", exact: true }).last().click();
  await page.getByLabel("Crystals", { exact: true }).last().fill("9000");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await settle();
  check("Quanah", "Rates: a log edited", /^An hour — 9,000 10 /.test(await sheetRow(0)), await sheetRow(0));
  await page.getByRole("navigation", { name: "Places" }).getByRole("button", { name: /Normal Malefic Star/ }).click();
  await page.getByLabel("Minutes", { exact: true }).fill("50");
  check("Quanah", "Rates: a boss's log needs its runs, its button off until then", (await page.getByRole("button", { name: "Add", exact: true }).isDisabled()) && (await page.getByText("A boss's log needs its runs").count()) === 1);
  await addLog({ Runs: "20", "Mapae Frags": "60", "Eternal box": "1" });
  check("Quanah", "Rates: a boss: 20 runs in 50 min are 2:30 each, 3 Fragments a run, an Eternal box in 20 runs (1 so far)", /^A run 2:30 — 3 — — — 20 runs 1 so far$/.test(await sheetRow(0)), await sheetRow(0));
  await shot("quanah-rates-boss");
  await page.getByRole("button", { name: "All rates" }).click();
  check("Quanah", "All rates: a card for the two places logged, the 15 others named", (await page.locator(".r-card").count()) === 2 && (await page.getByRole("group", { name: "No logs yet" }).getByRole("button").count()) === 15);
  await shot("quanah-rates-all");
  await page.getByRole("button", { name: "Normal Malefic Star" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("button", { name: "Delete it" }).click();
  await settle();
  check("Quanah", "Rates: a log deleted, asked first; Settings never changed by any of it", (await page.getByRole("checkbox", { name: "Count this log" }).count()) === 0 && (await api("GET", "/quanah/settings")).json?.rates?.a33?.crystals === 8000);
  await evRail.getByRole("link", { name: "Themes" }).click();
  await settle();
  check("Event", "Themes opens in event mode (the event rail stays)", (await text("h1")) === "Themes" && (await page.getByRole("navigation", { name: "Event" }).count()) === 1);
  await page.getByRole("navigation", { name: "Event" }).getByRole("link", { name: "Back" }).click();
  await settle();
  check("Event", "Back goes home, to the normal rail", new URL(page.url()).pathname === "/" && (await page.getByRole("navigation", { name: "Features" }).count()) === 1);
  check("Event", "the normal pages' boxes stay see-through (v6.1.0: solid in event mode only)", seeThrough(await boxBg()), await boxBg());
  check("Event", "the Quanah character never shows on the normal pages", !/QuanahLeek/.test(await page.locator("main").innerText()));
  await go("/event/quanah/gear");
  await page.getByRole("button", { name: "Delete…" }).click();
  const qAsk = page.getByRole("group", { name: "Delete the Quanah character?" });
  check("Quanah", "deleting asks first, in the page", /Delete QuanahLeek and all of its gear\?/.test(await qAsk.innerText()));
  await qAsk.getByRole("button", { name: "Keep" }).click();
  check("Quanah", "Keep keeps it", (await page.getByRole("region", { name: "In Quanah" }).count()) === 1);
  await page.getByRole("button", { name: "Delete…" }).click();
  await page.getByRole("group", { name: "Delete the Quanah character?" }).getByRole("button", { name: "Delete" }).click();
  await make.waitFor();
  check("Quanah", "Delete takes it and its gear: the form again", (await make.count()) === 1 && (await api("GET", "/quanah")).json?.character === null);
  // ---------- event mode: an Erel Light's HEXA tab is its Erda Link (v6.3.0) ----------
  await api("PUT", "/quanah/character", { name: "QuanahErel", job: "Erel Light", level: 281, arcane: false, dawn: false });
  await go("/event/quanah/hexa");
  const elTree = page.getByRole("region", { name: "Erda Link tree" });
  await elTree.waitFor();
  const elSum = page.getByRole("region", { name: "Summary" });
  check("Erda Link", "an Erel Light's HEXA tab is the tree: 80 slots, SHINE Stones 5 and 6 not selectable, nothing spent, everything wanted", (await elTree.getByRole("button").count()) === 80 && (await elTree.getByRole("button", { name: "SHINE Stone 5: not in the game yet" }).isDisabled()) && /Spent\s*nothing yet/.test(await elSum.innerText()) && /0%/.test(await elSum.innerText()), await elSum.innerText());
  await elTree.getByRole("button", { name: /^Eternal Guardian \(1\): 0 \/ 15/ }).click();
  const elPanel = page.getByRole("region", { name: "Stone", exact: true });
  check("Erda Link", "a stone's panel: what it needs (Eternal Guardian: all of three IED stones), locked until leveled", /all of Ignore Defense, Ignore Defense, Ignore Defense/.test(await elPanel.innerText()) && /locked/.test(await elPanel.innerText()), await elPanel.innerText());
  await elPanel.getByRole("button", { name: "Level now: one more" }).click();
  await elTree.getByRole("button", { name: /^Eternal Guardian \(1\): 1 \/ 15/ }).waitFor();
  const lit = async () => (await api("GET", "/quanah/erda-link")).json.nodes.filter((n) => n.now > n.min).map((n) => n.name);
  check("Erda Link", "leveling it brings in its path, the cheapest: the IED stone it hangs off and the three it needs", JSON.stringify(await lit()) === JSON.stringify(["Ignore Defense", "Ignore Defense", "Ignore Defense", "Ignore Defense", "Eternal Guardian"]), JSON.stringify(await lit()));
  await elTree.getByRole("button", { name: "Ignore Defense (2): 1 / 1" }).click();
  await elPanel.getByRole("button", { name: "Level now" }).click();
  const elAsk = elPanel.getByRole("alertdialog");
  await elAsk.waitFor();
  check("Erda Link", "lowering a stone others need asks first, in the panel (naming them)", /Also lowers: Eternal Guardian/.test(await elAsk.innerText()), await elAsk.innerText());
  await elAsk.getByRole("button", { name: "Lower them too" }).click();
  await elTree.getByRole("button", { name: /^Eternal Guardian \(1\): 0 \/ 15/ }).waitFor();
  check("Erda Link", "Lower them too: Eternal Guardian goes back to 0 with it", !(await lit()).includes("Eternal Guardian"), JSON.stringify(await lit()));
  // the owner's case: Sentinel Rise (2) leveled, then the DEX stone lowered: everything past it goes, the ring too
  // (from the page: a stone needs every stone linked to it on the core's side, both All Stats for Damage Percentile (3): the owner)
  await elTree.getByRole("button", { name: /^Sentinel Rise \(2\): 0 \/ 15/ }).click();
  await elPanel.getByRole("button", { name: "Level now: one more" }).click();
  await elTree.getByRole("button", { name: /^Sentinel Rise \(2\): 1 \/ 15/ }).waitFor();
  const meet = await Promise.all(["All Stats (2): 1 / 1", "All Stats (3): 1 / 1", "Damage Percentile (3): 1 / 1"].map((name) => elTree.getByRole("button", { name }).count()));
  check("Erda Link", "leveling Sentinel Rise (2) brings both All Stats (2) and (3) in for Damage Percentile (3), where its two paths meet", meet.every((c) => c === 1), JSON.stringify(meet));
  const dexOff = await api("PUT", "/quanah/erda-link/level", { node: 400, field: "now", level: 0, confirm: true });
  check("Erda Link", "lowering the DEX stone takes down everything that no longer links back to the core, the ring past Sentinel Rise too", dexOff.status === 204 && !(await lit()).some((n) => /^(DEX|STR|All Stats|Sentinel Rise|Damage Percentile|Attack Power)$/.test(n)), JSON.stringify(await lit()));
  check("Erda Link", "no lines of our own on the tree (the background has the game's)", (await elTree.locator("svg").count()) === 0);
  await go("/event/quanah/hexa");
  await elTree.waitFor();
  await elSum.getByRole("button", { name: "Want as now" }).click();
  await settle(800);
  check("Erda Link", "Want as now: nothing left, the hours 0", /Left\s*done/.test(await elSum.innerText()), await elSum.innerText());
  await elSum.getByRole("button", { name: "Want everything" }).click();
  await settle(800);
  await shot("quanah-erda-link");
  await go("/event/quanah/progress");
  await page.getByRole("region", { name: "Overall" }).waitFor();
  await page.getByRole("group", { name: "Sections" }).getByRole("button", { name: /2\. Lv\. 281/ }).click();
  const elJanus = (await page.getByRole("region", { name: "2. Lv. 281" }).locator(".a-row", { hasText: "Sol Janus" }).first().innerText()).replace(/\s+/g, " ");
  check("Erda Link", "Progress counts an Erel Light's HEXA now: Sol Janus Lv. 0 / 20 and its 2,916 fragments", /^Sol Janus Lv\. 0 \/ 20 · 0 \/ 2,916 frags/.test(elJanus), elJanus);
  await page.getByRole("group", { name: "Sections" }).getByRole("button", { name: /4\. Post-endgame/ }).click();
  const elRest = (await page.getByRole("region", { name: "4. Post-endgame" }).locator(".a-row", { hasText: "HEXA to the wanted levels" }).first().innerText()).replace(/\s+/g, " ");
  check("Erda Link", "stage 4: the rest of Erda Link wanted, in fragments and hours (not 0 h)", /\/ [\d,]{6,} fragments/.test(elRest) && !/ 0 h$/.test(elRest) && !/✓/.test(elRest), elRest);
  await api("DELETE", "/quanah/character");
  await go("/event/quanah/gear");
  await make.waitFor();
  // (back, made again, for the narrow window's check)
  await page.getByLabel("Name").fill("QuanahLeek");
  await page.getByLabel("Class").selectOption("Night Lord");
  await make.click();
  await page.getByRole("region", { name: "In Quanah" }).waitFor();

  // ---------- a narrower window ----------
  await page.setViewportSize({ width: 900, height: 900 });
  await go("/");
  check("Layout", "at 900 px wide, no sideways scrolling", (await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0);
  await page.locator(".ctab", { hasText: "MikuBeam" }).click();
  await settle(400);
  await page.locator(".chart-view button", { hasText: "Level" }).click();
  await page.locator('section[aria-label="EXP"] [aria-label="Days shown"] button', { hasText: "90 days" }).click();
  // (long enough for the layout to settle: at 300 ms the dot was once measured 6.7 px off, v4.4.0)
  await settle(1000);
  check("Layout", "the Level view at 90 days, 900 px wide: no sideways scrolling", (await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0);
  // each point sits over its own day's column: today's dot over the last column's middle
  const lined = await page.evaluate(() => {
    const dot = document.querySelector(".level-dot.latest").getBoundingClientRect();
    const col = [...document.querySelectorAll(".level-col")].at(-1).getBoundingClientRect();
    return Math.abs(dot.left + dot.width / 2 - (col.left + col.width / 2));
  });
  check("Layout", "the Level view's points line up with their days' columns", lined < 1.5, `${lined.toFixed(2)} px off`);
  await shot("05-narrow");
  await go("/symbols");
  check("Layout", "the Symbols tab at 900 px wide: no sideways scrolling", (await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0);
  await go("/gear");
  check("Layout", "the Gear tab at 900 px wide: no sideways scrolling", (await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0);
  // (narrow windows, not phones: the app is for desktop browsers, PLAN.md "Not for phones for now"; the
  // phone-width checks added from v2.1.0 were dropped in v2.4.1, the owner's call)
  await go("/gear/flames");
  await page.getByRole("group", { name: /Items, cheapest/ }).waitFor();
  check("Layout", "the Flames page at 900 px wide: no sideways scrolling", (await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0);
  await go("/gear/starforce");
  await page.getByRole("group", { name: /Items, cheapest/ }).waitFor();
  check("Layout", "the Star Force page at 900 px wide: no sideways scrolling", (await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0);
  await go("/gear/potential");
  await page.getByRole("group", { name: /Items, cheapest/ }).waitFor();
  check("Layout", "the Potential page at 900 px wide: no sideways scrolling", (await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0);
  await go("/gear/upgrades");
  await page.getByRole("region", { name: "All steps" }).waitFor();
  check("Layout", "the Upgrades page at 900 px wide: no sideways scrolling", (await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0);
  await go("/checklist");
  check("Layout", "the Checklist tab at 900 px wide: no sideways scrolling", (await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0);
  await go("/pitched");
  check("Layout", "the Pitched tab at 900 px wide: no sideways page scrolling (the grid scrolls on its own)", (await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0);
  await go("/bosses");
  check("Layout", "the Bosses tab at 900 px wide: no sideways page scrolling (the cards scroll on their own)", (await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0);
  await go("/event/quanah/gear");
  await page.getByRole("region", { name: "In Quanah" }).waitFor();
  check("Layout", "Quanah's Gear tab at 900 px wide: no sideways page scrolling (the tables scroll on their own)", (await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0);
  // v6.0.0's review and the owner: a picked flame keeps its colour under the pointer (both Gear editors' flame grids)
  await page.getByRole("button", { name: "Libae's Supercharged Hat", exact: true }).click();
  const picked = page.locator(".q-ed").getByRole("button", { name: "LUK tier 6", exact: true });
  await picked.click();
  await picked.hover();
  const [hoverBg, accentBg] = await picked.evaluate((b) => { const d = document.createElement("div"); d.style.background = "var(--accent)"; document.body.append(d); const a = getComputedStyle(d).backgroundColor; d.remove(); return [getComputedStyle(b).backgroundColor, a]; });
  check("Quanah", "a picked flame keeps its red under the pointer", hoverBg === accentBg, `${hoverBg} vs ${accentBg}`);
  await page.locator(".q-ed").getByRole("button", { name: "Close" }).click();
  for (const tab of ["progress", "rates", "settings"]) {
    await go(`/event/quanah/${tab}`);
    await settle();
    check("Layout", `Quanah's ${tab} tab at 900 px wide: no sideways page scrolling (v6.1.0)`, (await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0);
    await shot(`quanah-${tab}-900`);
  }
  // the owner: with the Event tab the normal rail is longer than a short window: it scrolls to its last tab
  await page.setViewportSize({ width: 1200, height: 560 });
  await go("/");
  const themesTab = page.getByRole("navigation", { name: "Features" }).getByRole("link", { name: "Themes" });
  await themesTab.scrollIntoViewIfNeeded();
  check("Layout", "a short window: the rail scrolls, and its last tab (Themes) can be reached and clicked", (await page.locator(".rail").evaluate((r) => r.scrollHeight > r.clientHeight && getComputedStyle(r).overflowY === "auto")) && (await themesTab.isVisible()));
  await themesTab.click();
  check("Layout", "…and clicking it opens Themes", new URL(page.url()).pathname === "/themes");
  // a narrow window: event mode's pages pop up from the bottom bar as Gear's do, not inside the bar
  await page.setViewportSize({ width: 700, height: 900 });
  await go("/event/quanah/gear");
  await page.getByRole("region", { name: "In Quanah" }).waitFor();
  check("Layout", "a narrow window: event mode's Gear page isn't listed inside the bottom bar", !(await page.getByRole("navigation", { name: "Event" }).getByRole("group", { name: "Quanah pages" }).isVisible()));
  await page.setViewportSize({ width: 900, height: 900 });

  check("Page errors", "no errors in the page or its console", errors.length === 0, errors.slice(0, 5).join(" || "));
} catch (error) {
  check("Run", "the click-through ran to the end", false, error instanceof Error ? error.stack : String(error));
} finally {
  await browser.close();
  await qa.stop();
}
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed. Screenshots: ${SHOTS}`);
for (const f of failed) console.log(`FAILED: [${f.area}] ${f.what}${f.detail ? ` (${f.detail})` : ""}`);
process.exit(failed.length ? 1 : 0);
