import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { localWalletService } from "../services/localWalletService";
import { useAuthStore } from "../store/useAuthStore";
import { CreateWalletDto, UpdateWalletDto } from "../types/wallet";

export const useWallets = () => {
  const accountId = useAuthStore((state) => state.accountId);
  const queryClient = useQueryClient();

  // 1. La Query : Pour récupérer la liste (GET)
  const query = useQuery({
    queryKey: ["wallets", accountId],
    queryFn: () => localWalletService.getWallets(accountId!),
    enabled: !!accountId,
  });

  // 2. Mutation : Créer un wallet (POST)
  const createMutation = useMutation({
    mutationFn: async (newWallet: CreateWalletDto) =>
      Promise.resolve(localWalletService.createWallet(accountId!, newWallet)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wallets", accountId] });
    },
  });

  // 3. Mutation : Mettre à jour les infos de base (PUT /wallet/{id})
  const updateMutation = useMutation({
    mutationFn: ({
      walletId,
      data,
    }: {
      walletId: string;
      data: UpdateWalletDto;
    }) =>
      Promise.resolve(
        localWalletService.updateWallet(accountId!, walletId, data),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wallets", accountId] });
    },
  });

  // 4. Mutation : Supprimer un wallet (DELETE /wallet/{id})
  const deleteMutation = useMutation({
    mutationFn: async (walletId: string) =>
      Promise.resolve(localWalletService.deleteWallet(accountId!, walletId)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wallets", accountId] });
    },
  });

  return {
    ...query,
    // 🟢 On extrait les données ici pour éviter l'erreur .map() dans les composants
    wallets: query.data?.values || [],

    // Actions
    createWallet: createMutation.mutate,
    updateWallet: updateMutation.mutate,
    deleteWallet: deleteMutation.mutate,

    // États de chargement
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,

    // Erreurs
    createError: createMutation.error,
    updateError: updateMutation.error,
    deleteError: deleteMutation.error,
  };
};

// Séparé : Hook pour les statistiques d'un wallet
export const useWalletStatistics = (walletId: string) => {
  const accountId = useAuthStore((state) => state.accountId);

  return useQuery({
    queryKey: ["walletStatistics", accountId, walletId],
    queryFn: () => localWalletService.getWalletStatistics(accountId!, walletId),
    enabled: !!accountId && !!walletId,
  });
};
