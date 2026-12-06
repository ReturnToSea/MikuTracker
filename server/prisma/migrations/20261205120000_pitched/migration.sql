-- v5.0.0: the Pitched page's tables. The drop log starts now (when v5.0.0 is installed) for every
-- owner already here: only Bosses-page ticks made from this moment on count as its clears. (Dates are
-- written the way Prisma writes them: 2026-12-05T10:00:00.000+00:00.)
-- CreateTable
CREATE TABLE "PitchedLog" (
    "ownerId" TEXT NOT NULL PRIMARY KEY,
    "startedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "PitchedItem" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "characterId" INTEGER NOT NULL,
    "item" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "how" TEXT,
    "boss" TEXT,
    "difficulty" TEXT,
    "byHand" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "PitchedItem_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PitchedCrystals" (
    "characterId" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "count" INTEGER NOT NULL,
    CONSTRAINT "PitchedCrystals_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PitchedClear" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "characterId" INTEGER NOT NULL,
    "week" TEXT NOT NULL,
    "boss" TEXT NOT NULL,
    "difficulty" TEXT NOT NULL,
    "day" TEXT,
    CONSTRAINT "PitchedClear_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PitchedDrop" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "characterId" INTEGER NOT NULL,
    "week" TEXT NOT NULL,
    "boss" TEXT NOT NULL,
    "difficulty" TEXT NOT NULL,
    "item" TEXT NOT NULL,
    CONSTRAINT "PitchedDrop_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "PitchedItem_characterId_item_key" ON "PitchedItem"("characterId", "item");

-- CreateIndex
CREATE UNIQUE INDEX "PitchedClear_characterId_week_boss_key" ON "PitchedClear"("characterId", "week", "boss");

-- CreateIndex
CREATE UNIQUE INDEX "PitchedDrop_characterId_week_boss_item_key" ON "PitchedDrop"("characterId", "week", "boss", "item");


-- The drop log starts now for the owners already here.
INSERT INTO "PitchedLog" ("ownerId", "startedAt")
SELECT "ownerId", strftime('%Y-%m-%dT%H:%M:%f+00:00', 'now') FROM "Settings"
UNION SELECT DISTINCT "ownerId", strftime('%Y-%m-%dT%H:%M:%f+00:00', 'now') FROM "Character";
