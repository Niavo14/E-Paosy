import { Goal as PrismaGoal } from "@prisma/client";
import { v4 } from "uuid";

import { GetAllGoals200Response, Goal as RestGoal } from "../../clients";
import { PrismaPaginationInfo } from "../types";
import { DEFAULT_COLOR, calculatePagination } from "../utilities";

export class GoalMapper {
  public static toRest(goal: PrismaGoal) {
    const goalAny = goal as any;
    const mapped: RestGoal = {
      id: goal.id,
      name: goal.name,
      amount: goalAny.targetAmount || goalAny.amount || 0, // Map Prisma targetAmount to frontend amount
      currentAmount: goalAny.currentAmount || 0, // Include currentAmount for progress tracking
      isCompleted: goalAny.isCompleted || false, // Include isCompleted status
      endingDate: goal.endingDate,
      startingDate: goal.startingDate,
      walletId: goal.walletId,
      accountId: goal.accountId,
      color: goal.color || DEFAULT_COLOR,
      iconRef: goal.iconRef || undefined,
      createdAt: goal.createdAt || undefined,
    };
    return mapped;
  }

  public static update(accountId: string, goal: RestGoal) {
    const mapped = {
      accountId,
      targetAmount: goal.amount || 0, // Map frontend 'amount' to Prisma 'targetAmount'
      currentAmount: goal.currentAmount || 0, // Also include currentAmount if provided
      color: goal.color || DEFAULT_COLOR,
      endingDate: goal.endingDate ? new Date(goal.endingDate) : new Date(),
      startingDate: goal.startingDate ? new Date(goal.startingDate) : new Date(),
      id: goal.id,
      name: goal.name || "",
      walletId: goal.walletId,
      iconRef: goal.iconRef || null,
      isArchived: false,
    };

    return mapped as PrismaGoal;
  }

  public static create(accountId: string, goal: RestGoal) {
    const created = this.update(accountId, { ...goal, id: v4() });
    // Add required type field for Prisma
    (created as any).type = "savings";
    return created;
  }

  public static toListResponse(goals: PrismaGoal[], prismaPaginationInfo: PrismaPaginationInfo) {
    const mapped = goals.map(this.toRest.bind(this));

    const listResponse: GetAllGoals200Response = {
      pagination: calculatePagination(prismaPaginationInfo),
      values: mapped,
    };

    return listResponse;
  }
}
