/*
  Warnings:

  - Added the required column `name` to the `SystemPermission` table without a default value. This is not possible if the table is not empty.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_SystemPermission" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_SystemPermission" ("createdAt", "description", "id", "key", "updatedAt") SELECT "createdAt", "description", "id", "key", "updatedAt" FROM "SystemPermission";
DROP TABLE "SystemPermission";
ALTER TABLE "new_SystemPermission" RENAME TO "SystemPermission";
CREATE UNIQUE INDEX "SystemPermission_key_key" ON "SystemPermission"("key");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
