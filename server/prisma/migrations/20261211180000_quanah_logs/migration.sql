-- CreateTable
CREATE TABLE "QuanahLog" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "ownerId" TEXT NOT NULL,
    "place" TEXT NOT NULL,
    "minutes" INTEGER NOT NULL,
    "counted" BOOLEAN NOT NULL DEFAULT true,
    "got" TEXT NOT NULL
);

-- CreateIndex
CREATE INDEX "QuanahLog_ownerId_idx" ON "QuanahLog"("ownerId");
