import { RequestHandler } from "express";

import { ApiError } from "../errors";

export const paginationHandler: RequestHandler = (req, _res, _next) => {
  const { page = "1", pageSize = "10" } = req.query as Record<string, string>;

  const intPage = +page;
  const intPageSize = +pageSize;

  let message = "";

  if (isNaN(intPage)) message += "The page must be a valid number.";
  else if (intPage < 1) message += "Page must be >= 1.";

  if (isNaN(intPageSize)) message += "The pageSize must be a valid number.";
  else if (intPageSize < 1) message += "PageSize must be >= 1.";

  if (message.length > 0) return _next(new ApiError(message, 400));

  (req as any).page = intPage;
  (req as any).pageSize = intPageSize;

  _next();
};
