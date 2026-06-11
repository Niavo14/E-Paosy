import { z } from "zod";

/**
 * Schéma pour la création et la mise à jour globale du Wallet
 * (POST /account/{id}/wallet et PUT /account/{id}/wallet/{id})
 */
export const walletSchema = z.object({
  name: z
    .string()
    .min(3, "Le nom doit contenir au moins 3 caractères")
    .max(20, "Le nom est trop long"),
  description: z
    .string()
    .max(50, "La description est trop longue")
    .optional()
    .or(z.literal("")),
  type: z.enum(["CASH", "MOBILE_MONEY", "BANK"]),
  color: z.string().startsWith("#", "Couleur invalide").optional(),
  iconRef: z.string().min(1, "L'icône est requise").optional(),
  isActive: z.boolean().optional(),
});

// Génération des types TypeScript à partir des schémas
export type WalletFormData = z.infer<typeof walletSchema>;
