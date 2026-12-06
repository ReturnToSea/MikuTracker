import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import { describe, expect, it } from "vitest";

// v5.0.0's migration: the Pitched page's tables, and the drop log starting when it runs for every owner
// already there. On a database of its own, in memory (as earlier migrations' tests do).
const SQL = readFileSync(path.join(import.meta.dirname, "../prisma/migrations/20261205120000_pitched/migration.sql"), "utf8").replace(/^\s*--.*$/gm, "");

function database() {
  const d = new DatabaseSync(":memory:");
  d.exec(`CREATE TABLE "Settings" ("ownerId" TEXT PRIMARY KEY)`);
  d.exec(`CREATE TABLE "Character" ("id" INTEGER PRIMARY KEY, "ownerId" TEXT NOT NULL)`);
  return d;
}

describe("v5.0.0's migration: the drop log starts now", () => {
  it("for each owner with settings or characters, once, at the moment it runs, written as Prisma writes dates", () => {
    const d = database();
    d.exec(`INSERT INTO "Settings" VALUES ('owner'), ('settings-only')`);
    d.exec(`INSERT INTO "Character" VALUES (1, 'owner'), (2, 'owner'), (3, 'characters-only')`);
    const before = Date.now();
    d.exec(SQL);
    const rows = d.prepare(`SELECT "ownerId", "startedAt" FROM "PitchedLog" ORDER BY "ownerId"`).all() as { ownerId: string; startedAt: string }[];
    expect(rows.map((r) => r.ownerId)).toEqual(["characters-only", "owner", "settings-only"]);
    for (const r of rows) {
      expect(r.startedAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}\+00:00$/);
      // within a few seconds of now (SQLite's clock is the real one: only Date is faked in tests)
      expect(Math.abs(new Date(r.startedAt).getTime() - before)).toBeLessThan(5000);
    }
  });

  it("an empty database: no owners, no rows", () => {
    const d = database();
    d.exec(SQL);
    expect(d.prepare(`SELECT COUNT(*) AS n FROM "PitchedLog"`).get()).toEqual({ n: 0 });
  });
});
