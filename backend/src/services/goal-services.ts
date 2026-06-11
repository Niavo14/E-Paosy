import { Goal as GoalPrisma } from "@prisma/client";

import { Goal as RestGoal } from "../../clients";
import { getPrismaClient } from "../configs";
import { ApiError } from "../errors";
import { GoalMapper } from "../mappers";
import { GoalFilters } from "../types";
import { filterIfNotNull } from "../utilities";

export class localGoalServices {
  static async create(accountId: string, walletId: string, goal: GoalPrisma) {
    const getGoalByName = await getPrismaClient().goal.findFirst({ where: { name: goal.name, accountId, isArchived: false, walletId } });
    if (getGoalByName) throw new ApiError(`Goal with name=${goal.name} already exist`, 400);
    return await getPrismaClient().goal.create({ data: goal });
  }
  static async update(accountId: string, walletId: string, goal: RestGoal) {
    const prisma = getPrismaClient();

    // The walletId in params can be the old one, we need to find the goal by its own ID
    const originalGoal = await prisma.goal.findFirst({ where: { id: goal.id, accountId, isArchived: false } });
    if (!originalGoal) throw new ApiError(`Goal with id=${goal.id} not found`, 404);

    const getGoalByName = await prisma.goal.findFirst({ where: { name: goal.name, accountId, id: { not: goal.id }, isArchived: false } });
    if (getGoalByName) throw new ApiError(`A different goal with name=${goal.name} already exists`, 400);

    const hasWalletChanged = goal.walletId && originalGoal.walletId !== goal.walletId;

    if (hasWalletChanged) {
      // Wallet has changed, reset progress
      return await prisma.$transaction(async (tx) => {
        // 1. Unlink all transactions from this goal
        await tx.transaction.updateMany({
          where: { goalId: goal.id },
          data: { goalId: null },
        });

        // 2. Update the goal with new details and reset amount
        const updatedGoal = await tx.goal.update({
          where: { id: goal.id, accountId },
          data: {
            name: goal.name,
            targetAmount: goal.amount,
            currentAmount: 0, // Reset progress
            isCompleted: false, // Reset completion status
            color: goal.color,
            startingDate: goal.startingDate ? new Date(goal.startingDate) : undefined,
            endingDate: goal.endingDate ? new Date(goal.endingDate) : undefined,
            walletId: goal.walletId, // The new walletId
            iconRef: goal.iconRef,
          },
        });
        return updatedGoal;
      });
    } else {
      // Wallet has not changed, just update other details
      // Note: We do NOT update currentAmount here. It's only changed by transactions or reset by wallet change.
      return await prisma.goal.update({
        where: { id: goal.id, accountId },
        data: {
          name: goal.name,
          targetAmount: goal.amount,
          color: goal.color,
          startingDate: goal.startingDate ? new Date(goal.startingDate) : undefined,
          endingDate: goal.endingDate ? new Date(goal.endingDate) : undefined,
          iconRef: goal.iconRef,
          // walletId remains originalGoal.walletId
        },
      });
    }
  }

  static async getOneById(accountId: string, id: string) {
    const getGoalById = await getPrismaClient().goal.findFirst({ where: { id, accountId } });
    if (!getGoalById || getGoalById.isArchived) throw new ApiError(`Goal with id=${id} not found`, 404);
    return getGoalById;
  }
  static async archiveOneById(accountId: string, id: string) {
    const getGoalById = await getPrismaClient().goal.findFirst({ where: { id, accountId } });
    if (!getGoalById) throw new ApiError(`Goal with id=${id} not found`, 404);
    getGoalById.isArchived = true;
    return await getPrismaClient().goal.update({ data: getGoalById, where: { id, accountId } });
  }

  static async deleteOneById(accountId: string, id: string) {
    const getGoalById = await getPrismaClient().goal.findFirst({ where: { id, accountId } });
    if (!getGoalById) throw new ApiError(`Goal with id=${id} not found`, 404);

    return await getPrismaClient().goal.delete({
      where: { id, accountId },
    });
  }

  static async getAll(accountId: string, query: GoalFilters) {
    const { walletId, status } = query;
    const prisma = getPrismaClient();
    const now = new Date();

    const whereClause: any = {
      accountId,
      isArchived: false,
      ...filterIfNotNull("walletId", walletId),
    };

    // 1. Fetch all relevant goals from the database
    const allGoals = await prisma.goal.findMany({
      where: whereClause,
      orderBy: { createdAt: "desc" },
    });

    // 2. Asynchronously update goals that have met their target but are not yet marked as completed.
    // This is a "fire-and-forget" operation for efficiency; the main response doesn't wait for it.
    const goalsToComplete = allGoals.filter((goal) => !goal.isCompleted && goal.currentAmount >= goal.targetAmount && goal.targetAmount > 0);
    if (goalsToComplete.length > 0) {
      prisma.goal
        .updateMany({
          where: { id: { in: goalsToComplete.map((g) => g.id) } },
          data: { isCompleted: true },
        })
        .catch(console.error); // Log errors, but don't block
    }

    // 3. Apply status filtering in memory
    let filteredGoals = allGoals;
    if (status) {
      filteredGoals = allGoals.filter((goal) => {
        const isCompleted = goal.isCompleted || (goal.currentAmount >= goal.targetAmount && goal.targetAmount > 0);
        const isExpired = new Date(goal.endingDate) < now && !isCompleted;

        if (status === "completed") {
          return isCompleted;
        } else if (status === "expired") {
          return isExpired;
        } else if (status === "in_progress") {
          return !isCompleted && !isExpired;
        }
        return true; // Should not happen with the given status enum
      });
    }

    // 4. Map to REST format
    const mappedGoals = filteredGoals.map(GoalMapper.toRest);

    return {
      values: mappedGoals,
    };
  }
}
