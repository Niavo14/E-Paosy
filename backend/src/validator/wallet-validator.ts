import { CreationWallet, UpdateWallet } from "@clients";
import z from "zod";

import { ApiError } from "@/errors";

const walletTypes = ["CASH", "MOBILE_MONEY", "BANK"];

const createWalletSchema = z
  .object({
    name: z.string().min(1),
    description: z.string().nullable(),
    type: z.string().refine((value) => walletTypes.includes(value as any), 'Type should be one of Cash: "CASH","MOBILE_MONEY","BANK"'),
    color: z.string().optional(),
    iconRef: z.string().optional(),
  })
  .optional();

const updateWalletSchema = z.object({
  name: z.string().min(1),
  description: z.string().nullable(),
  type: z.string().refine((value) => walletTypes.includes(value as any), 'Type should be one of Cash: "CASH","MOBILE_MONEY","BANK"'),
  color: z.string().optional(),
  iconRef: z.string().optional(),
  isActive: z.boolean(),
});

export class WalletValidator {
  public static create(createWallet: CreationWallet) {
    const result = createWalletSchema.safeParse(createWallet);
    if (!result.success) throw new ApiError(z.prettifyError(result.error), 400);
  }

  public static async update(accountId: string, walletId: string, createWallet: UpdateWallet) {
    // Note: Ownership is already verified by the security middleware and the service query
    // The service uses accountId in its findFirst query, so it only returns wallets belonging to the authenticated account

    const result = updateWalletSchema.safeParse(createWallet);

    if (!result.success) throw new ApiError(z.prettifyError(result.error), 400);
  }
}
