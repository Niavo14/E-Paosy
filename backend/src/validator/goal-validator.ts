import { Goal as GoalPrisma } from "@prisma/client";
import z from "zod";

import { Goal as GoalRest } from "../../clients";
import { ApiError, BadRequestError } from "../errors";
import { localGoalServices, localWalletServices } from "../services";

const createGoalSchema = z
  .object({
    name: z.string().min(1),
    amount: z.number().min(1),
    startingDate: z.custom((value: unknown) => new Date(value as string).toString() !== "Invalid Date", "Starting Date invalid").transform((v: unknown) => new Date(v as string)),
    endingDate: z.custom((value: unknown) => new Date(value as string).toString() !== "Invalid Date", "Ending Date invalid").transform((v: unknown) => new Date(v as string)),
  })
  .refine(({ startingDate, endingDate }) => startingDate.getTime() <= endingDate.getTime(), "Starting date must be before ending date");

const filterSchema = z
  .object({
    name: z.string().optional(),
    walletId: z.string().optional(),
    startingDateBeginning: z.custom((value: unknown) => !value || new Date(value as string).toString() !== "Invalid Date", "Starting Date invalid"),
    startingDateEnding: z.custom((value: unknown) => !value || new Date(value as string).toString() !== "Invalid Date", "Starting Date invalid"),
    endingDateBeginning: z.custom((value: unknown) => !value || new Date(value as string).toString() !== "Invalid Date", "Ending Date invalid"),
    endingDateEnding: z.custom((value: unknown) => !value || new Date(value as string).toString() !== "Invalid Date", "Ending Date invalid"),
    minAmount: z.custom((value) => !value || /^-?\d+(\.\d+)?$/.test(String(value)), "Min amount must be a valid number"),
    maxAmount: z.custom((value) => !value || /^-?\d+(\.\d+)?$/.test(String(value)), "Max amount must be a valid number"),
    sortBy: z.refine(
      (sortBy: unknown) => !sortBy || (typeof sortBy === "string" && ["startingDate", "endingDate", "amount", "createdAt", "name"].includes(sortBy)),
      "SortBy should be one of : startingDate, endingDate, amount, createdAt",
    ),
    sort: z.refine((sort: unknown) => !sort || (typeof sort === "string" && ["asc", "desc"].includes(sort)), "SortBy should be one of : asc, desc"),
  })
  .refine(
    ({ startingDateBeginning, startingDateEnding }: any) =>
      !startingDateBeginning || !startingDateEnding || new Date(startingDateBeginning).getTime() <= new Date(startingDateEnding).getTime(),
    "In Starting date, beginning must be before ending",
  )
  .refine(
    ({ endingDateBeginning, endingDateEnding }: any) =>
      !endingDateBeginning || !endingDateEnding || new Date(endingDateBeginning).getTime() <= new Date(endingDateEnding).getTime(),
    "In Ending date, beginning must be before ending",
  )
  .refine(({ minAmount, maxAmount }) => !minAmount || !maxAmount || +minAmount <= +maxAmount, "Min amount must be lower than max amount");

export class GoalValidator {
  public static async create(accountId: string, walletId: string, createGoal: GoalRest) {
    console.log("[GoalValidator] Validating goal creation:", { accountId, walletId, createGoal });

    const wallet = await localWalletServices.getOneById(accountId, walletId);
    console.log("[GoalValidator] Wallet found:", wallet ? wallet.id : null);

    if (!wallet) throw new BadRequestError(`Wallet with id=${walletId} not found`);

    if (walletId !== createGoal.walletId) throw new BadRequestError("Wallet id does not match");

    const result = createGoalSchema.safeParse(createGoal);
    console.log("[GoalValidator] Validation result:", result.success ? "passed" : result.error);

    if (!result.success) throw new BadRequestError(z.prettifyError(result.error));
  }

  public static update(accountId: string, createGoal: GoalPrisma) {
    if (createGoal.accountId !== accountId) throw new ApiError("Your account is not able to make change on this element", 403);
    const result = createGoalSchema.safeParse(createGoal);
    if (!result.success) throw new BadRequestError(z.prettifyError(result.error));
  }

  public static async list(accountId: string, goals: GoalRest[]) {
    const errors: string[] = [];
    const prismaGoalPromises = goals.map(async ({ id: goalId }) => {
      return localGoalServices.getOneById(accountId, goalId as string).then((goal) => ({ goal, goalId }));
    });
    const prismaGoal = await Promise.all(prismaGoalPromises);
    prismaGoal.forEach(({ goal, goalId }) => {
      if (!goal) errors.push(`Goal with id=${goalId} not found.`);
    });
    if (errors.length !== 0) throw new BadRequestError(errors.join(" "));
    return prismaGoal.map((l) => ({ id: l.goal.id }));
  }

  public static filters(filters: Record<string, any>) {
    const result = filterSchema.safeParse(filters);
    if (!result.success) throw new BadRequestError(z.prettifyError(result.error));
  }
}
