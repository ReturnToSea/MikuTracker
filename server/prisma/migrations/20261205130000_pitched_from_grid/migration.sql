-- v5.0.0: a boss drop saved in the Pitched page's grid is logged too (the owner, 2026-12-05): which drops
-- and clears it made, so they follow it when it's unticked or changed.
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_PitchedClear" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "characterId" INTEGER NOT NULL,
    "week" TEXT NOT NULL,
    "boss" TEXT NOT NULL,
    "difficulty" TEXT NOT NULL,
    "day" TEXT,
    "fromGrid" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "PitchedClear_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_PitchedClear" ("boss", "characterId", "day", "difficulty", "id", "week") SELECT "boss", "characterId", "day", "difficulty", "id", "week" FROM "PitchedClear";
DROP TABLE "PitchedClear";
ALTER TABLE "new_PitchedClear" RENAME TO "PitchedClear";
CREATE UNIQUE INDEX "PitchedClear_characterId_week_boss_key" ON "PitchedClear"("characterId", "week", "boss");
CREATE TABLE "new_PitchedDrop" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "characterId" INTEGER NOT NULL,
    "week" TEXT NOT NULL,
    "boss" TEXT NOT NULL,
    "difficulty" TEXT NOT NULL,
    "item" TEXT NOT NULL,
    "fromGrid" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "PitchedDrop_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_PitchedDrop" ("boss", "characterId", "difficulty", "id", "item", "week") SELECT "boss", "characterId", "difficulty", "id", "item", "week" FROM "PitchedDrop";
DROP TABLE "PitchedDrop";
ALTER TABLE "new_PitchedDrop" RENAME TO "PitchedDrop";
CREATE UNIQUE INDEX "PitchedDrop_characterId_week_boss_item_key" ON "PitchedDrop"("characterId", "week", "boss", "item");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

