import * as express from "express";

import { GoalController } from "../controllers";

export const goalRouter = express.Router({ mergeParams: true });

goalRouter.post("/", GoalController.create);
goalRouter.put("/:goalId", GoalController.update);
goalRouter.get("/:goalId", GoalController.getOne);
goalRouter.post("/:goalId/archive", GoalController.archiveOne);
goalRouter.delete("/:goalId", GoalController.delete);

export const goalListRouter = express.Router({ mergeParams: true });
goalListRouter.get("/", GoalController.getAll);
