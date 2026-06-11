import { Transaction as PrismaTransaction } from "@prisma/client";
import { v4 } from "uuid";

import { CreationTransaction as RestCreationTransaction, Transaction as RestTransaction } from "../../clients";
import { LabelMapper } from "./label-mapper";

export class TransactionMapper {
  public static toRest(transaction: any) {
    const result = {
      accountId: transaction.accountId,
      amount: transaction.amount,
      date: transaction.date.toISOString(),
      description: transaction.description,
      id: transaction.id,
      type: String(transaction.type || "").toUpperCase(),
      walletId: transaction.walletId,
      goalId: (transaction.goalId as string | undefined) || null, // Include goalId for linking transactions to goals
      createdAt: transaction.createdAt ? transaction.createdAt.toISOString() : null,
      labels: transaction.labels && Array.isArray(transaction.labels) ? transaction.labels.map(LabelMapper.toRest) : [],
    };

    return result;
  }
  public static create(accountId: string, walletId: string, transaction: RestCreationTransaction): PrismaTransaction {
    const mapped: PrismaTransaction = {
      id: v4(),
      accountId,
      walletId,
      amount: transaction.amount || 0,
      date: transaction.date ? new Date(transaction.date) : new Date(),
      description: transaction.description || null,
      type: String(transaction.type || "").toUpperCase(),
      goalId: (transaction as any).goalId ?? null, // Include goalId if provided
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    return mapped as PrismaTransaction;
  }
  public static update(accountId: string, walletId: string, transaction: RestTransaction): PrismaTransaction {
    const mapped = {
      id: transaction.id,
      accountId,
      walletId,
      amount: transaction.amount || 0,
      date: transaction.date ? new Date(transaction.date) : new Date(),
      description: transaction.description,
      type: String(transaction.type || "").toUpperCase(),
      goalId: (transaction as any).goalId || null, // Include goalId if provided
    };
    return mapped as PrismaTransaction;
  }
}
