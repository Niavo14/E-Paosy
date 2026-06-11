-- AlterTable
ALTER TABLE "Wallet" ADD COLUMN "automaticIncomeMonth" INTEGER DEFAULT 1;
ALTER TABLE "Wallet" ADD COLUMN "automaticIncomeType" TEXT DEFAULT 'NOT_SPECIFIED';
ALTER TABLE "Wallet" ADD COLUMN "lastAutomaticIncomeDate" DATETIME;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Goal" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "createdAt" DATETIME DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "startingDate" DATETIME NOT NULL,
    "endingDate" DATETIME NOT NULL,
    "color" TEXT NOT NULL DEFAULT '#00ff00',
    "iconRef" TEXT,
    "isArchived" BOOLEAN NOT NULL DEFAULT false,
    "isCompleted" BOOLEAN NOT NULL DEFAULT false,
    "targetAmount" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "currentAmount" INTEGER NOT NULL DEFAULT 0,
    "accountId" TEXT NOT NULL,
    "walletId" TEXT,
    "labelId" TEXT,
    CONSTRAINT "Goal_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Goal_walletId_fkey" FOREIGN KEY ("walletId") REFERENCES "Wallet" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Goal_labelId_fkey" FOREIGN KEY ("labelId") REFERENCES "Label" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Goal" ("accountId", "color", "createdAt", "currentAmount", "endingDate", "iconRef", "id", "isArchived", "labelId", "name", "startingDate", "targetAmount", "type", "updatedAt", "walletId") SELECT "accountId", "color", "createdAt", "currentAmount", "endingDate", "iconRef", "id", "isArchived", "labelId", "name", "startingDate", "targetAmount", "type", "updatedAt", "walletId" FROM "Goal";
DROP TABLE "Goal";
ALTER TABLE "new_Goal" RENAME TO "Goal";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
