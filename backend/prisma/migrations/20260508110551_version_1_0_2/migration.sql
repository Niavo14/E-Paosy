/*
  Warnings:

  - A unique constraint covering the columns `[googleProviderId]` on the table `Account` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Account" ADD COLUMN "googleEmail" TEXT;
ALTER TABLE "Account" ADD COLUMN "googleProviderId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Account_googleProviderId_key" ON "Account"("googleProviderId");
