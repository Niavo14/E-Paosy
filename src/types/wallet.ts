export type WalletType = "CASH" | "MOBILE_MONEY" | "BANK";

export interface Wallet {
  id: string;
  name: string;
  description: string;
  type: WalletType;
  amount: number;
  accountId: string;
  isActive: boolean;
  color?: string;
  iconRef?: string;
  createdAt?: string;
}

export interface CreateWalletDto {
  name: string;
  description?: string;
  type: WalletType;
  color?: string;
  iconRef?: string;
}

export interface UpdateWalletDto {
  name?: string;
  description?: string;
  type?: WalletType;
  color?: string;
  iconRef?: string;
  isActive?: boolean;
}

export interface WalletResponse {
  pagination: {
    totalPage: number;
    page: number;
    hasNext?: boolean;
    hasPrev?: boolean;
  };
  values: Wallet[];
}

export interface WalletStatistics {
  wallet?: Wallet;
  totalIncome: number;
  totalExpense: number;
  currentBalance: number;
  transactionCount: number;
  incomeCount: number;
  expenseCount: number;
}
