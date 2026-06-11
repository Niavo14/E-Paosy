import * as Crypto from "expo-crypto";
import { db } from "../database/db";
import {
  PaginatedTransactions,
  TransactionFilters,
  TransactionItem,
  TransactionPayload,
} from "../types/transaction";

function getTransactionLabels(transactionId: string) {
  return db.getAllSync(
    `
    SELECT l.id, l.name, l.color, l.iconRef
    FROM labels l
    JOIN transaction_labels tl ON tl.labelId = l.id
    WHERE tl.transactionId = ?
  `,
    [transactionId],
  ) as any[];
}

export const localTransactionService = {
  getTransactions(
    accountId: string,
    filters?: TransactionFilters,
  ): PaginatedTransactions {
    let query = "SELECT * FROM transactions WHERE accountId = ?";
    const params: any[] = [accountId];

    if (filters?.walletId) {
      query += " AND walletId = ?";
      params.push(filters.walletId);
    }
    if (filters?.type) {
      query += " AND type = ?";
      params.push(filters.type);
    }
    if (filters?.startingDate) {
      query += " AND date >= ?";
      params.push(filters.startingDate);
    }
    if (filters?.endingDate) {
      query += " AND date <= ?";
      params.push(filters.endingDate);
    }
    if (filters?.minAmount) {
      query += " AND amount >= ?";
      params.push(filters.minAmount);
    }
    if (filters?.maxAmount) {
      query += " AND amount <= ?";
      params.push(filters.maxAmount);
    }

    const sortBy = filters?.sortBy || "date";
    const sort = filters?.sort || "desc";
    query += ` ORDER BY ${sortBy} ${sort}`;

    const transactions = db.getAllSync(query, params) as any[];

    const data: TransactionItem[] = transactions.map((t) => ({
      ...t,
      labels: getTransactionLabels(t.id),
    }));

    // Filtre par label si nécessaire
    const filtered = filters?.label?.length
      ? data.filter((t) => t.labels.some((l) => filters.label!.includes(l.id)))
      : data;

    return { data: filtered, total: filtered.length };
  },

  createTransaction(
    accountId: string,
    walletId: string,
    payload: TransactionPayload,
  ): TransactionItem {
    const id = Crypto.randomUUID();

    db.runSync(
      `INSERT INTO transactions (id, date, amount, type, description, walletId, accountId, goalId)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        payload.date,
        payload.amount,
        payload.type,
        payload.description,
        walletId,
        accountId,
        payload.goalId || null,
      ],
    );

    // Associer les labels
    for (const label of payload.labels) {
      db.runSync(
        "INSERT OR IGNORE INTO transaction_labels (transactionId, labelId) VALUES (?, ?)",
        [id, label.id],
      );
    }

    // Mettre à jour le solde du wallet
    const delta = payload.type === "IN" ? payload.amount : -payload.amount;
    db.runSync("UPDATE wallets SET amount = amount + ? WHERE id = ?", [
      delta,
      walletId,
    ]);

    // Mettre à jour currentAmount du goal si lié
    if (payload.goalId) {
      db.runSync(
        "UPDATE goals SET currentAmount = currentAmount + ? WHERE id = ?",
        [payload.amount, payload.goalId],
      );
    }

    return {
      id,
      ...payload,
      labels: getTransactionLabels(id),
      createdAt: new Date().toISOString(),
    };
  },

  updateTransaction(
    accountId: string,
    walletId: string,
    transactionId: string,
    payload: TransactionPayload,
  ): TransactionItem {
    const old = db.getFirstSync(
      "SELECT * FROM transactions WHERE id = ? AND accountId = ?",
      [transactionId, accountId],
    ) as any;

    if (!old) throw new Error("Transaction introuvable");

    // Annuler l'ancien effet sur le wallet
    const oldDelta = old.type === "IN" ? -old.amount : old.amount;
    db.runSync("UPDATE wallets SET amount = amount + ? WHERE id = ?", [
      oldDelta,
      walletId,
    ]);

    // Annuler l'ancien effet sur le goal
    if (old.goalId) {
      db.runSync(
        "UPDATE goals SET currentAmount = currentAmount - ? WHERE id = ?",
        [old.amount, old.goalId],
      );
    }

    db.runSync(
      `UPDATE transactions SET date = ?, amount = ?, type = ?, description = ?, goalId = ?
       WHERE id = ? AND accountId = ?`,
      [
        payload.date,
        payload.amount,
        payload.type,
        payload.description,
        payload.goalId || null,
        transactionId,
        accountId,
      ],
    );

    // Mettre à jour les labels
    db.runSync("DELETE FROM transaction_labels WHERE transactionId = ?", [
      transactionId,
    ]);
    for (const label of payload.labels) {
      db.runSync(
        "INSERT OR IGNORE INTO transaction_labels (transactionId, labelId) VALUES (?, ?)",
        [transactionId, label.id],
      );
    }

    // Appliquer le nouvel effet sur le wallet
    const newDelta = payload.type === "IN" ? payload.amount : -payload.amount;
    db.runSync("UPDATE wallets SET amount = amount + ? WHERE id = ?", [
      newDelta,
      walletId,
    ]);

    // Appliquer le nouvel effet sur le goal
    if (payload.goalId) {
      db.runSync(
        "UPDATE goals SET currentAmount = currentAmount + ? WHERE id = ?",
        [payload.amount, payload.goalId],
      );
    }

    return {
      id: transactionId,
      ...payload,
      labels: getTransactionLabels(transactionId),
      createdAt: old.createdAt,
    };
  },

  deleteTransaction(
    accountId: string,
    walletId: string,
    transactionId: string,
  ): void {
    const transaction = db.getFirstSync(
      "SELECT * FROM transactions WHERE id = ? AND accountId = ?",
      [transactionId, accountId],
    ) as any;

    if (!transaction) throw new Error("Transaction introuvable");

    // Annuler l'effet sur le wallet
    const delta =
      transaction.type === "IN" ? -transaction.amount : transaction.amount;
    db.runSync("UPDATE wallets SET amount = amount + ? WHERE id = ?", [
      delta,
      walletId,
    ]);

    // Annuler l'effet sur le goal
    if (transaction.goalId) {
      db.runSync(
        "UPDATE goals SET currentAmount = currentAmount - ? WHERE id = ?",
        [transaction.amount, transaction.goalId],
      );
    }

    db.runSync("DELETE FROM transactions WHERE id = ? AND accountId = ?", [
      transactionId,
      accountId,
    ]);
  },
};
