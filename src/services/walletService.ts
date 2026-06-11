import {
  CreateWalletDto,
  UpdateWalletDto,
  Wallet,
  WalletResponse,
  WalletStatistics,
} from "../types/wallet";
import api from "./api";

export const localWalletService = {
  // GET : Récupérer tous les wallets
  getWallets: async (accountId: string): Promise<WalletResponse> => {
    const response = await api.get(`/account/${accountId}/wallet`);
    return response.data;
  },

  // GET : Récupérer un wallet spécifique
  getWalletById: async (
    accountId: string,
    walletId: string,
  ): Promise<Wallet> => {
    const response = await api.get(`/account/${accountId}/wallet/${walletId}`);
    return response.data;
  },

  // GET : Récupérer les statistiques d'un wallet
  getWalletStatistics: async (
    accountId: string,
    walletId: string,
  ): Promise<WalletStatistics> => {
    const response = await api.get(
      `/account/${accountId}/wallet/${walletId}/statistics`,
    );
    return response.data;
  },

  // POST : Création d'un nouveau wallet
  createWallet: async (
    accountId: string,
    walletData: CreateWalletDto,
  ): Promise<Wallet> => {
    const response = await api.post(`/account/${accountId}/wallet`, walletData);
    return response.data;
  },

  // PUT : Mise à jour des infos de base (name, type, description)
  updateWallet: async (
    accountId: string,
    walletId: string,
    walletData: UpdateWalletDto,
  ): Promise<Wallet> => {
    const response = await api.put(
      `/account/${accountId}/wallet/${walletId}`,
      walletData,
    );
    return response.data;
  },

  // DELETE : Supprimer un portefeuille
  deleteWallet: async (accountId: string, walletId: string): Promise<void> => {
    await api.delete(`/account/${accountId}/wallet/${walletId}`);
  },
};
