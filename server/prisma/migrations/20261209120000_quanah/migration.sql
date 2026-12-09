-- CreateTable
CREATE TABLE "QuanahCharacter" (
    "ownerId" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "job" TEXT NOT NULL,
    "level" INTEGER NOT NULL,
    "build" TEXT NOT NULL,
    "arcane" BOOLEAN NOT NULL DEFAULT false,
    "dawn" BOOLEAN NOT NULL DEFAULT false,
    "wseBoss" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "QuanahItem" (
    "ownerId" TEXT NOT NULL,
    "item" TEXT NOT NULL,
    "data" TEXT NOT NULL,

    PRIMARY KEY ("ownerId", "item")
);

