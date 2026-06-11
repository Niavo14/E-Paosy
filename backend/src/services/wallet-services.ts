import { CreationWallet, UpdateWallet, WalletStatistics } from "../../clients";
import { getPrismaClient } from "../configs";
import { ApiError } from "../errors";
import { WalletMapper } from "../mappers";
import { ListFilters, NameFilter, WalletFilter } from "../types";
import { filterIfNotNull } from "../utilities";

export class localWalletServices {
  static async create(accountId: string, wallet: CreationWallet) {
    const getWalletByName = await getPrismaClient().wallet.findFirst({ where: { name: wallet.name, accountId } });
    if (getWalletByName) throw new ApiError(`Wallet with name=${wallet.name} already exist`, 400);
    return await getPrismaClient().wallet.create({ data: WalletMapper.create(accountId, wallet) });
  }
  static async update(accountId: string, wallet: UpdateWallet) {
    const getWalletById = await getPrismaClient().wallet.findFirst({ where: { id: wallet.id, accountId } });
    if (!getWalletById) throw new ApiError(`Wallet with id=${wallet.id} not found`, 404);

    const getWalletByName = await getPrismaClient().wallet.findFirst({ where: { name: wallet.name, accountId, id: { not: wallet.id } } });
    if (getWalletByName) throw new ApiError(`Wallet with name=${wallet.name} already exist`, 400);

    return await getPrismaClient().wallet.update({ data: WalletMapper.update(accountId, wallet), where: { id: wallet.id, accountId } });
  }

  static async getOneById(accountId: string, id: string) {
    const getWalletById = await getPrismaClient().wallet.findFirst({ where: { id, accountId } });
    if (!getWalletById || getWalletById.isArchived) throw new ApiError(`Wallet with id=${id} not found`, 404);
    return getWalletById;
  }

  static async archiveOneById(accountId: string, id: string) {
    const getWalletById = await getPrismaClient().wallet.findFirst({ where: { id, accountId } });
    if (!getWalletById || getWalletById.isArchived) throw new ApiError(`Wallet with id=${id} not found`, 404);
    getWalletById.isArchived = true;
    return await getPrismaClient().wallet.update({ data: getWalletById, where: { accountId, id } });
  }

  static async getAll(accountId: string, query: ListFilters & NameFilter & WalletFilter) {
    const { page, pageSize, name, isActive, walletType } = query;

    const where = { accountId, name: { contains: name }, ...filterIfNotNull("isActive", isActive), ...filterIfNotNull("type", walletType), isArchived: false };

    const values = await getPrismaClient().wallet.findMany({
      take: pageSize,
      skip: pageSize * (page - 1),
      where,
      orderBy: { createdAt: "desc" },
    });

    const count = await getPrismaClient().wallet.count({ where });
    return { values, count };
  }

  static async deleteOneById(accountId: string, id: string) {
    const getWalletById = await getPrismaClient().wallet.findFirst({ where: { id, accountId } });
    if (!getWalletById) throw new ApiError(`Wallet with id=${id} not found`, 404);

    // Delete all transactions associated with this wallet first
    await getPrismaClient().transaction.deleteMany({ where: { walletId: id, accountId } });

    // Delete the wallet
    await getPrismaClient().wallet.delete({ where: { id, accountId } });
    return { success: true };
  }

  // Statistics
  static async getStatistics(accountId: string, walletId: string): Promise<WalletStatistics> {
    const wallet = await this.getOneById(accountId, walletId);

    // Get all transactions for this wallet
    const transactions = await getPrismaClient().transaction.findMany({
      where: {
        walletId,
        accountId,
      },
    });

    // Calculate statistics
    const totalIncome = transactions.filter((t) => t.type === "IN").reduce((sum, t) => sum + t.amount, 0);

    const totalExpense = transactions.filter((t) => t.type === "OUT").reduce((sum, t) => sum + t.amount, 0);

    const incomeCount = transactions.filter((t) => t.type === "IN").length;
    const expenseCount = transactions.filter((t) => t.type === "OUT").length;

    return {
      wallet: wallet as any,
      totalIncome,
      totalExpense,
      currentBalance: wallet.amount,
      transactionCount: transactions.length,
      incomeCount,
      expenseCount,
    };
  }
}
