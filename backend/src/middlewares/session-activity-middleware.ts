import { RequestHandler } from "express";

import { getPrismaClient } from "../configs";

/**
 * Middleware that updates the lastActiveAt timestamp of the session
 * associated with the current device on every authenticated API call.
 * This allows the backend to track which sessions are still active
 * and clean up abandoned ones.
 */
export const sessionActivityMiddleware: RequestHandler = async (req, _res, next) => {
  try {
    const deviceId = req.headers["x-device-id"] as string | undefined;
    const account = (req as any).account;

    if (deviceId && account?.id) {
      const prisma = getPrismaClient();
      await prisma.session.updateMany({
        where: {
          accountId: account.id,
          deviceId,
        },
        data: {
          lastActiveAt: new Date(),
        },
      });
    }
  } catch (err) {
    console.error("[SessionActivity] Failed to update lastActiveAt:", err);
  }

  next();
};
