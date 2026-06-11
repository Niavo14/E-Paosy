import * as Crypto from "expo-crypto";
import { db } from "../database/db";
import {
  GoalFilters,
  GoalItem,
  GoalPayload,
  GoalResponse,
} from "../types/goal";

export const localGoalService = {
  getGoals(accountId: string, filters?: GoalFilters): GoalResponse {
    let query = "SELECT * FROM goals WHERE accountId = ? AND isArchived = 0";
    const params: any[] = [accountId];

    if (filters?.walletId) {
      query += " AND walletId = ?";
      params.push(filters.walletId);
    }
    if (filters?.name) {
      query += " AND name LIKE ?";
      params.push(`%${filters.name}%`);
    }
    if (filters?.minAmount) {
      query += " AND targetAmount >= ?";
      params.push(filters.minAmount);
    }
    if (filters?.maxAmount) {
      query += " AND targetAmount <= ?";
      params.push(filters.maxAmount);
    }

    if (filters?.status === "completed") {
      query += " AND isCompleted = 1";
    } else if (filters?.status === "in_progress") {
      query += " AND isCompleted = 0 AND endingDate >= date('now')";
    } else if (filters?.status === "expired") {
      query += " AND isCompleted = 0 AND endingDate < date('now')";
    }

    const sort = filters?.sort || "desc";
    query += ` ORDER BY createdAt ${sort}`;

    const goals = db.getAllSync(query, params) as any[];

    return {
      values: goals.map((g) => ({
        ...g,
        isCompleted: g.isCompleted === 1,
        isArchived: g.isArchived === 1,
      })),
    };
  },

  createGoal(
    accountId: string,
    walletId: string,
    payload: GoalPayload,
  ): GoalItem {
    const id = Crypto.randomUUID();

    db.runSync(
      `INSERT INTO goals (id, name, targetAmount, currentAmount, startingDate, endingDate,
       color, iconRef, walletId, accountId)
       VALUES (?, ?, ?, 0, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        payload.name,
        payload.targetAmount,
        payload.startingDate,
        payload.endingDate,
        payload.color,
        payload.iconRef,
        walletId,
        accountId,
      ],
    );

    return db.getFirstSync("SELECT * FROM goals WHERE id = ?", [
      id,
    ]) as GoalItem;
  },

  updateGoal(
    accountId: string,
    walletId: string,
    goalId: string,
    payload: GoalPayload,
  ): GoalItem {
    db.runSync(
      `UPDATE goals SET name = ?, targetAmount = ?, startingDate = ?, endingDate = ?,
       color = ?, iconRef = ? WHERE id = ? AND accountId = ?`,
      [
        payload.name,
        payload.targetAmount,
        payload.startingDate,
        payload.endingDate,
        payload.color,
        payload.iconRef,
        goalId,
        accountId,
      ],
    );

    return db.getFirstSync("SELECT * FROM goals WHERE id = ?", [
      goalId,
    ]) as GoalItem;
  },

  archiveGoal(accountId: string, walletId: string, goalId: string): void {
    db.runSync(
      "UPDATE goals SET isArchived = 1 WHERE id = ? AND accountId = ?",
      [goalId, accountId],
    );
  },

  deleteGoal(accountId: string, walletId: string, goalId: string): void {
    db.runSync("DELETE FROM goals WHERE id = ? AND accountId = ?", [
      goalId,
      accountId,
    ]);
  },
};
