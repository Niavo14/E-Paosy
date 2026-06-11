/*
  Warnings:

  - Made the column `walletId` on table `Goal` required. This step will fail if there are existing NULL values in that column.

*/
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
    "currentAmount" INTEGER NOT NULL DEFAULT 0,
    "type" TEXT NOT NULL,
    "walletId" TEXT NOT NULL,
    "labelId" TEXT,
    "accountId" TEXT NOT NULL,
    CONSTRAINT "Goal_walletId_fkey" FOREIGN KEY ("walletId") REFERENCES "Wallet" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Goal_labelId_fkey" FOREIGN KEY ("labelId") REFERENCES "Label" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Goal_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Goal" ("accountId", "color", "createdAt", "currentAmount", "endingDate", "iconRef", "id", "isArchived", "isCompleted", "labelId", "name", "startingDate", "targetAmount", "type", "updatedAt", "walletId") SELECT "accountId", "color", "createdAt", "currentAmount", "endingDate", "iconRef", "id", "isArchived", "isCompleted", "labelId", "name", "startingDate", "targetAmount", "type", "updatedAt", "walletId" FROM "Goal";
DROP TABLE "Goal";
ALTER TABLE "new_Goal" RENAME TO "Goal";
CREATE TABLE "new_Label" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "createdAt" DATETIME DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "color" TEXT NOT NULL DEFAULT '#00ff00',
    "iconRef" TEXT,
    "isArchived" BOOLEAN NOT NULL DEFAULT false,
    "accountId" TEXT NOT NULL,
    CONSTRAINT "Label_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Label" ("accountId", "color", "createdAt", "iconRef", "id", "isArchived", "name", "updatedAt") SELECT "accountId", "color", "createdAt", "iconRef", "id", "isArchived", "name", "updatedAt" FROM "Label";
DROP TABLE "Label";
ALTER TABLE "new_Label" RENAME TO "Label";
CREATE TABLE "new_Transaction" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "date" DATETIME NOT NULL,
    "type" TEXT NOT NULL,
    "description" TEXT,
    "amount" INTEGER NOT NULL,
    "createdAt" DATETIME DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME,
    "walletId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "goalId" TEXT,
    CONSTRAINT "Transaction_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Transaction_walletId_fkey" FOREIGN KEY ("walletId") REFERENCES "Wallet" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Transaction_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "Goal" ("id") ON DELETE SET NULL ON UPDATE SET NULL
);
INSERT INTO "new_Transaction" ("accountId", "amount", "createdAt", "date", "description", "goalId", "id", "type", "updatedAt", "walletId") SELECT "accountId", "amount", "createdAt", "date", "description", "goalId", "id", "type", "updatedAt", "walletId" FROM "Transaction";
DROP TABLE "Transaction";
ALTER TABLE "new_Transaction" RENAME TO "Transaction";
CREATE TABLE "new_Wallet" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "description" TEXT,
    "amount" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME DEFAULT CURRENT_TIMESTAMP,
    "haveAutomaticIncome" BOOLEAN DEFAULT false,
    "automaticIncomeAmount" INTEGER DEFAULT 0,
    "automaticIncomeDay" INTEGER DEFAULT 1,
    "automaticIncomeMonth" INTEGER DEFAULT 1,
    "automaticIncomeType" TEXT DEFAULT 'NOT_SPECIFIED',
    "lastAutomaticIncomeDate" DATETIME,
    "color" TEXT NOT NULL DEFAULT '#00ff00',
    "isArchived" BOOLEAN NOT NULL DEFAULT false,
    "iconRef" TEXT,
    "accountId" TEXT NOT NULL,
    CONSTRAINT "Wallet_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Wallet" ("accountId", "amount", "automaticIncomeAmount", "automaticIncomeDay", "automaticIncomeMonth", "automaticIncomeType", "color", "createdAt", "description", "haveAutomaticIncome", "iconRef", "id", "isActive", "isArchived", "lastAutomaticIncomeDate", "name", "type") SELECT "accountId", "amount", "automaticIncomeAmount", "automaticIncomeDay", "automaticIncomeMonth", "automaticIncomeType", "color", "createdAt", "description", "haveAutomaticIncome", "iconRef", "id", "isActive", "isArchived", "lastAutomaticIncomeDate", "name", "type" FROM "Wallet";
DROP TABLE "Wallet";
ALTER TABLE "new_Wallet" RENAME TO "Wallet";
CREATE UNIQUE INDEX "Wallet_name_key" ON "Wallet"("name");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
