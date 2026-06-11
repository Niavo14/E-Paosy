import { Transaction as PrismaTransaction } from "@prisma/client";

import { Label } from "../../clients";
import { getPrismaClient } from "../configs";
import { ApiError } from "../errors";
import { TransactionFilters } from "../types";
import { filterIfNotNull, filterIfNotNullDate, filterIfNotNullNumber } from "../utilities";
import { LabelValidator } from "../validator";

export class localTransactionServices {
  static async create(accountId: string, walletId: string, transaction: PrismaTransaction, labels: Label[]) {
    const prisma = getPrismaClient();
    const mappedLabelsIds = await LabelValidator.list(accountId, labels);

    return await prisma.$transaction(async (tx) => {
      // 1. Update wallet amount
      if (new Date(transaction.date).getTime() <= new Date().getTime()) {
        const amountChange = transaction.type === "IN" ? transaction.amount : -transaction.amount;
        await tx.wallet.update({
          where: { id: walletId, accountId },
          data: { amount: { increment: amountChange } },
        });
      }

      // 2. Update goal amount if linked to an income transaction
      if (transaction.goalId && transaction.type === "IN") {
        await tx.goal.update({
          where: { id: transaction.goalId, accountId },
          data: { currentAmount: { increment: transaction.amount } },
        });
      }

      // 3. Create the transaction
      const createdTransaction = await tx.transaction.create({
        data: {
          ...transaction,
          transactionLabels: { createMany: { data: mappedLabelsIds.map(({ id }) => ({ labelId: id })) } },
        },
        include: { transactionLabels: true },
      });

      return createdTransaction as PrismaTransaction;
    });
  }

  static async update(accountId: string, walletId: string, transactionId: string, transaction: PrismaTransaction, labels: Label[]) {
    const prisma = getPrismaClient();
    const mappedLabelsIds = await LabelValidator.list(accountId, labels);

    return await prisma.$transaction(async (tx) => {
      // 1. Get the original transaction
      const originalTx = await tx.transaction.findFirst({ where: { id: transactionId, accountId } });
      if (!originalTx) throw new ApiError(`Transaction with id=${transactionId} not found`, 404);

      const newTxData = { ...transaction, walletId }; // The incoming data for the update

      // --- Atomically adjust wallet and goal amounts ---

      // 2. Revert amounts from the original transaction state
      if (new Date(originalTx.date).getTime() <= new Date().getTime()) {
        const revertAmount = originalTx.type === "IN" ? -originalTx.amount : originalTx.amount;
        await tx.wallet.update({
          where: { id: originalTx.walletId, accountId },
          data: { amount: { increment: revertAmount } },
        });
      }
      if (originalTx.goalId && originalTx.type === "IN") {
        await tx.goal.update({
          where: { id: originalTx.goalId, accountId },
          data: { currentAmount: { decrement: originalTx.amount } },
        });
      }

      // 3. Apply amounts for the new transaction state
      if (new Date(newTxData.date).getTime() <= new Date().getTime()) {
        const applyAmount = newTxData.type === "IN" ? newTxData.amount : -newTxData.amount;
        await tx.wallet.update({
          where: { id: newTxData.walletId, accountId },
          data: { amount: { increment: applyAmount } },
        });
      }
      if (newTxData.goalId && newTxData.type === "IN") {
        await tx.goal.update({
          where: { id: newTxData.goalId, accountId },
          data: { currentAmount: { increment: newTxData.amount } },
        });
      }

      // 4. Finally, update the transaction itself
      return await tx.transaction.update({
        where: { id: transactionId, accountId },
        data: {
          ...newTxData,
          transactionLabels: { deleteMany: {}, createMany: { data: mappedLabelsIds.map(({ id }) => ({ labelId: id })) } },
        },
        include: { transactionLabels: true },
      });
    });
  }

  static async getOneById(accountId: string, walletId: string, transactionId: string) {
    const getTransactionById = await getPrismaClient().transaction.findFirst({ where: { id: transactionId, walletId, accountId }, include: { transactionLabels: true } });
    if (!getTransactionById) throw new ApiError(`Transaction with id=${transactionId} not found`, 404);
    return getTransactionById;
  }

  static async deleteOneById(accountId: string, walletId: string, transactionId: string) {
    const prisma = getPrismaClient();
    const getTransactionById = await prisma.transaction.findFirst({
      where: { id: transactionId, walletId, accountId },
      include: { transactionLabels: true },
    });
    if (!getTransactionById) throw new ApiError(`Transaction with id=${transactionId} not found`, 404);

    await prisma.$transaction(async (tx) => {
      // 1. Revert wallet amount
      if (new Date(getTransactionById.date).getTime() <= new Date().getTime()) {
        const amountChange = getTransactionById.type === "IN" ? -getTransactionById.amount : getTransactionById.amount;
        await tx.wallet.update({
          where: { id: getTransactionById.walletId, accountId },
          data: { amount: { increment: amountChange } },
        });
      }

      // 2. Revert goal amount if it was an income transaction
      if (getTransactionById.goalId && getTransactionById.type === "IN") {
        await tx.goal.update({
          where: { id: getTransactionById.goalId, accountId },
          data: { currentAmount: { decrement: getTransactionById.amount } },
        });
      }

      // 3. Delete the transaction
      await tx.transaction.delete({
        where: { id: transactionId, accountId },
      });
    });

    return getTransactionById;
  }

  static async getAll(accountId: string, query: TransactionFilters) {
    const { page, pageSize, walletId, endingDate, label, maxAmount, minAmount, sort = "desc", sortBy = "createdAt", startingDate, type } = query;

    const where = {
      accountId,
      ...filterIfNotNull("walletId", walletId),
      ...filterIfNotNull("type", type),
      ...filterIfNotNull("label", label, () => ({ transactionLabels: { some: { labelId: { in: label } } } })),
      amount: { ...filterIfNotNullNumber("gte", minAmount), ...filterIfNotNullNumber("lte", maxAmount) },
      date: { ...filterIfNotNullDate("gte", startingDate), ...filterIfNotNullDate("lte", endingDate) },
    };

    // Get total count for pagination
    const total = await getPrismaClient().transaction.count({ where });

    // Get paginated data
    const data = await getPrismaClient().transaction.findMany({
      take: pageSize,
      skip: pageSize * (page - 1),
      where,
      orderBy: {
        [sortBy]: sort,
      },
      include: { transactionLabels: true },
    });

    return { data, total };
  }
}
