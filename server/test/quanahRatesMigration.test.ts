import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import { describe, expect, it } from "vitest";

// v6.1.1's migration: the saved Quanah Settings' 3-2 / 3-3 rates still exactly the old starting figures become
// the new ones. On a database of its own, in memory (as earlier migrations' tests do).
const SQL = readFileSync(path.join(import.meta.dirname, "../prisma/migrations/20261211120000_quanah_rates/migration.sql"), "utf8").replace(/^\s*--.*$/gm, "");

const row = (crystals: number | null, silver: number | null, mapae: number | null) => ({
  // (another activity with the same numbers: not 3-2 / 3-3's, so never touched)
  rates: { proving: { crystals: 3568, silver: 29, mapae: 59 }, advanced: { exp: 2e12, crystals, gold: 10, silver, mapae, hexa: 100 } },
  cube: 59,
});
function migrate(rows: Record<string, string>): Record<string, string> {
  const d = new DatabaseSync(":memory:");
  d.exec(`CREATE TABLE "QuanahSettings" ("ownerId" TEXT NOT NULL PRIMARY KEY, "data" TEXT NOT NULL)`);
  for (const [k, v] of Object.entries(rows)) d.prepare(`INSERT INTO "QuanahSettings" VALUES (?, ?)`).run(k, v);
  d.exec(SQL);
  return Object.fromEntries((d.prepare(`SELECT * FROM "QuanahSettings"`).all() as { ownerId: string; data: string }[]).map((r) => [r.ownerId, r.data]));
}

describe("v6.1.1's migration: 3-2 / 3-3's rates", () => {
  it("each one still the old figure changes, on its own; typed and emptied ones, and everything else, stay", () => {
    const out = migrate({ old: JSON.stringify(row(3568, 29, 59)), mixed: JSON.stringify(row(5000, 29, null)), typed: JSON.stringify(row(3569, 30, 5)) });
    expect(JSON.parse(out.old!)).toEqual(row(8000, 20, 4));
    expect(JSON.parse(out.mixed!)).toEqual(row(5000, 20, null));
    expect(JSON.parse(out.typed!)).toEqual(row(3569, 30, 5));
  });
  it("a row that isn't JSON doesn't stop the update, and no rows is fine", () => {
    expect(migrate({ broken: "not json", old: JSON.stringify(row(3568, 1, 1)) })).toEqual({ broken: "not json", old: JSON.stringify(row(8000, 1, 1)) });
    expect(migrate({})).toEqual({});
  });
});
