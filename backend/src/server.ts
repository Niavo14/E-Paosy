import cors from "cors";
import express from "express";

import { errorHandler, securityHandler, sessionActivityMiddleware } from "./middlewares";
import { authRouter, goalListRouter, goalRouter, labelRouter, swaggerRouter, transactionListRouter, transactionRouter } from "./routes";
import { walletRouter } from "./routes/wallet-routes";

export const server = async () => {
  try {
    const PORT = process.env.PORT || 8080;

    const app = express();
    app.use(express.json());
    app.use(cors());

    app.use(errorHandler);

    app.use("/auth", authRouter);

    app.use("/account/:accountId/wallet/:walletId/transaction", securityHandler, sessionActivityMiddleware, transactionRouter);
    app.use("/account/:accountId/transaction", securityHandler, sessionActivityMiddleware, transactionListRouter);

    app.use("/account/:accountId/label", securityHandler, sessionActivityMiddleware, labelRouter);
    app.use("/account/:accountId/wallet", securityHandler, sessionActivityMiddleware, walletRouter);
    app.use("/account/:accountId/wallet/:walletId/goal", securityHandler, sessionActivityMiddleware, goalRouter);
    app.use("/account/:accountId/goal", securityHandler, sessionActivityMiddleware, goalListRouter);
    app.use("/", swaggerRouter);

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (err) {
    console.log(err);
  }
};
