import { Wallet as PrismaWallet } from "@prisma/client";
import { v4 } from "uuid";

import { GetAllWallets200Response, Wallet as RestWallet, WalletStatistics as RestWalletStatistics, WalletTypeEnum } from "../../clients";
import { PrismaPaginationInfo } from "../types";
import { calculatePagination } from "../utilities";

export class WalletMapper {
  public static toRest(wallet: PrismaWallet) {
    const mapped: RestWallet = {
      id: wallet.id,
      name: wallet.name,
      amount: wallet.amount,
      isActive: wallet.isActive,
      accountId: wallet.accountId,
      description: wallet.description || undefined,
      type: wallet.type as WalletTypeEnum,
      color: wallet.color || undefined,
      iconRef: wallet.iconRef || undefined,
      createdAt: wallet.createdAt || undefined,
    };
    return mapped;
  }

  public static statisticsToRest(statistics: any): RestWalletStatistics {
    const mapped: RestWalletStatistics = {
      wallet: statistics.wallet ? this.toRest(statistics.wallet) : undefined,
      totalIncome: statistics.totalIncome || 0,
      totalExpense: statistics.totalExpense || 0,
      currentBalance: statistics.currentBalance || 0,
      transactionCount: statistics.transactionCount || 0,
      incomeCount: statistics.incomeCount || 0,
      expenseCount: statistics.expenseCount || 0,
    };
    return mapped;
  }

  public static toDomain(wallet: RestWallet): PrismaWallet {
    const mapped = {
      accountId: wallet.accountId || "",
      amount: wallet.amount || 0,
      description: wallet.description || "",
      id: wallet.id || "",
      name: wallet.name || "",
      isActive: !!wallet.isActive,
      type: wallet.type || "",
      color: wallet.color || "#00ff00",
      iconRef: wallet.iconRef || null,
    };
    return mapped as any as PrismaWallet;
  }

  public static create(accountId: string, wallet: RestWallet): PrismaWallet {
    const mapped = {
      accountId,
      amount: wallet.amount || 0,
      description: wallet.description || "",
      id: v4(),
      name: wallet.name || "",
      isActive: !!wallet.isActive,
      type: wallet.type || "",
      color: wallet.color || "#00ff00",
      iconRef: wallet.iconRef || null,
    };
    return mapped as any as PrismaWallet;
  }

  public static update(accountId: string, wallet: RestWallet): Partial<PrismaWallet> {
    const mapped = {
      name: wallet.name,
      description: wallet.description,
      type: wallet.type,
      color: wallet.color,
      iconRef: wallet.iconRef,
      isActive: wallet.isActive,
    };
    return mapped as any as Partial<PrismaWallet>;
  }

  public static toListResponse(wallets: PrismaWallet[], prismaPaginationInfo: PrismaPaginationInfo) {
    const mapped = wallets.map(this.toRest.bind(this));
    const listResponse: GetAllWallets200Response = {
      pagination: calculatePagination(prismaPaginationInfo),
      values: mapped,
    };

    return listResponse;
  }
}
