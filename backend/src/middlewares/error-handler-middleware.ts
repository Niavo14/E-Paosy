import { ErrorRequestHandler } from "express";

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  console.error("Error:", error);
  const statusCode = error?.status || (typeof error.getStatus === "function" ? error.getStatus() : 500);
  const message = error?.message || "Internal Server Error";
  res.status(statusCode).json({
    code: statusCode,
    message,
  });
};
