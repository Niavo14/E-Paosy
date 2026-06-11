import { RequestHandler } from "express";

import { GoalMapper } from "@/mappers";
import { localGoalServices } from "@/services";
import { GoalValidator } from "@/validator";

export class GoalController {
  static readonly create: RequestHandler = async (req, res, next) => {
    try {
      const { walletId } = req.params as Record<string, string>;
      const accountId = (req as any).account.id;

      console.log("[GoalController] Creating goal:", { accountId, walletId, body: req.body });

      await GoalValidator.create(accountId, walletId, req.body);
      const data = await localGoalServices.create(accountId, walletId, GoalMapper.create(accountId, { ...req.body }));

      console.log("[GoalController] Goal created successfully:", data.id);
      res.json(GoalMapper.toRest(data));
    } catch (error) {
      console.error("[GoalController] Error creating goal:", error.message);
      next(error);
    }
  };

  static readonly update: RequestHandler = async (req, res, next) => {
    try {
      const goal = req.body;
      const accountId = (req as any).account.id;
      const { goalId, walletId } = req.params as Record<string, string>;

      GoalValidator.update(accountId, goal);

      const data = await localGoalServices.update(accountId, walletId, { ...goal, id: goalId });
      res.json(GoalMapper.toRest(data));
    } catch (error) {
      console.error("[GoalController] Error updating goal:", error.message);
      next(error);
    }
  };

  static readonly getOne: RequestHandler = async (req, res, next) => {
    try {
      const { goalId } = req.params;
      const accountId = (req as any).account.id;
      const data = await localGoalServices.getOneById(accountId, goalId as string);
      res.json(GoalMapper.toRest(data));
    } catch (error) {
      console.error("[GoalController] Error getting goal:", error.message);
      next(error);
    }
  };

  static readonly archiveOne: RequestHandler = async (req, res, next) => {
    try {
      const { goalId } = req.params;
      const accountId = (req as any).account.id;
      const data = await localGoalServices.archiveOneById(accountId, goalId as string);
      res.json(GoalMapper.toRest(data));
    } catch (error) {
      console.error("[GoalController] Error archiving goal:", error.message);
      next(error);
    }
  };

  static readonly delete: RequestHandler = async (req, res, next) => {
    try {
      const { goalId } = req.params;
      const accountId = (req as any).account.id;
      await localGoalServices.deleteOneById(accountId, goalId as string);
      res.json({ success: true });
    } catch (error) {
      console.error("[GoalController] Error deleting goal:", error.message);
      next(error);
    }
  };

  static readonly getAll: RequestHandler = async (req, res, next) => {
    try {
      const accountId = (req as any).account.id;
      GoalValidator.filters(req.query as any);
      const data = await localGoalServices.getAll(accountId, req.query as any);
      res.json(data);
    } catch (error) {
      console.error("[GoalController] Error getting all goals:", error.message);
      next(error);
    }
  };
}
