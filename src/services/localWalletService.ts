import * as Crypto from "expo-crypto";
import { db } from "../database/db";
import {
  CreateWalletDto,
  UpdateWalletDto,
  Wallet,
  WalletResponse,
  WalletStatistics,
} from "../types/wallet";

export const localWalletService = {
  getWallets(accountId: string): WalletResponse {
    const wallets = db.getAllSync(
      "SELECT * FROM wallets WHERE accountId = ? AND isActive = 1 ORDER BY createdAt DESC",
      [accountId],
    ) as any[];

    return {
      pagination: { totalPage: 1, page: 1, hasNext: false, hasPrev: false },
      values: wallets.map((w) => ({ ...w, isActive: w.isActive === 1 })),
    };
  },

  getWalletById(accountId: string, walletId: string): Wallet {
    const wallet = db.getFirstSync(
      "SELECT * FROM wallets WHERE id = ? AND accountId = ?",
      [walletId, accountId],
    ) as any;

    if (!wallet) throw new Error("Wallet introuvable");
    return { ...wallet, isActive: wallet.isActive === 1 };
  },

  getWalletStatistics(accountId: string, walletId: string): WalletStatistics {
    const wallet = this.getWalletById(accountId, walletId);

    const stats = db.getFirstSync(
      `
      SELECT
        COALESCE(SUM(CASE WHEN type = 'IN' THEN amount ELSE 0 END), 0) as totalIncome,
        COALESCE(SUM(CASE WHEN type = 'OUT' THEN amount ELSE 0 END), 0) as totalExpense,
        COUNT(*) as transactionCount,
        SUM(CASE WHEN type = 'IN' THEN 1 ELSE 0 END) as incomeCount,
        SUM(CASE WHEN type = 'OUT' THEN 1 ELSE 0 END) as expenseCount
      FROM transactions WHERE walletId = ? AND accountId = ?
    `,
      [walletId, accountId],
    ) as any;

    return {
      wallet,
      totalIncome: stats.totalIncome,
      totalExpense: stats.totalExpense,
      currentBalance: stats.totalIncome - stats.totalExpense,
      transactionCount: stats.transactionCount,
      incomeCount: stats.incomeCount,
      expenseCount: stats.expenseCount,
    };
  },

  createWallet(accountId: string, data: CreateWalletDto): Wallet {
    const id = Crypto.randomUUID();
    db.runSync(
      `INSERT INTO wallets (id, name, description, type, amount, accountId, color, iconRef)
       VALUES (?, ?, ?, ?, 0, ?, ?, ?)`,
      [
        id,
        data.name,
        data.description || "",
        data.type,
        accountId,
        data.color || null,
        data.iconRef || null,
      ],
    );
    return this.getWalletById(accountId, id);
  },

  updateWallet(
    accountId: string,
    walletId: string,
    data: UpdateWalletDto,
  ): Wallet {
    const wallet = this.getWalletById(accountId, walletId);
    const updated = { ...wallet, ...data };

    db.runSync(
      `UPDATE wallets SET name = ?, description = ?, type = ?, color = ?, iconRef = ?, isActive = ?
       WHERE id = ? AND accountId = ?`,
      [
        updated.name,
        updated.description,
        updated.type,
        updated.color || null,
        updated.iconRef || null,
        updated.isActive ? 1 : 0,
        walletId,
        accountId,
      ],
    );

    return this.getWalletById(accountId, walletId);
  },

  deleteWallet(accountId: string, walletId: string): void {
    db.runSync("DELETE FROM wallets WHERE id = ? AND accountId = ?", [
      walletId,
      accountId,
    ]);
  },
};
