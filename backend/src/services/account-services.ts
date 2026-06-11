import { Account } from "@prisma/client";
import * as bcrypt from "bcryptjs";
import * as jwt from "jsonwebtoken";

import { getPrismaClient } from "../configs";
import { ApiError } from "../errors";
import { GooglelocalAuthService } from "./google-auth";

// Default labels to create when a new account is created
const DEFAULT_LABELS = [
  { name: "Frais", color: "#0D9488", iconRef: "bus" },
  { name: "Loyer", color: "#0EA5E9", iconRef: "home" },
  { name: "Nouriture", color: "#EF4444", iconRef: "restaurant" },
  { name: "Ecolage", color: "#F59E0B", iconRef: "school" },
  { name: "Electricité", color: "#8B5CF6", iconRef: "flash" },
];

function normalizeUsername(input: string) {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_\.\-]/g, "")
    .replace(/\.{2,}/g, ".")
    .slice(0, 32);
}

export class AccountServices {
  static async signUp(userId: string, account: Account) {
    const accountExistUsername = await getPrismaClient().account.findUnique({
      where: { username: account.username },
    });
    if (accountExistUsername) throw new ApiError("Username=" + account.username + " is already used", 400);

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(account.password, salt);
    const parsedAccount: Account = { ...account, id: userId, password: hashedPassword };

    const createdAccount = await getPrismaClient().account.create({
      data: { ...parsedAccount },
    });

    // Create default labels for the new account
    const prisma = getPrismaClient();
    await Promise.all(
      DEFAULT_LABELS.map((label) =>
        prisma.label.create({
          data: {
            id: crypto.randomUUID(),
            name: label.name,
            color: label.color,
            iconRef: label.iconRef,
            accountId: createdAccount.id,
          },
        }),
      ),
    );

    (createdAccount as any).password = undefined;
    return createdAccount;
  }

  static async signInWithGoogle(input: { googleIdToken: string }) {
    const payload = await GooglelocalAuthService.verifyToken(input.googleIdToken);

    if (!payload.sub) {
      throw new ApiError("Invalid Google token: missing sub", 400);
    }

    // 1) If user exists, just sign in
    const existing = await (getPrismaClient().account as any).findFirst({
      where: { googleProviderId: payload.sub as string },
    });

    if (existing) {
      const token = jwt.sign({ id: existing.id, username: existing.username }, process.env.JWT_SECRET as string, { expiresIn: "10h" });
      return { token, account: existing };
    }

    // 2) Create new account
    const email = payload.email || null;

    const baseUsername = normalizeUsername(payload.email?.split("@")[0] || "user");
    let username = baseUsername || "user";

    // Ensure username unique
    for (let i = 0; i < 10; i++) {
      const exists = await getPrismaClient().account.findUnique({
        where: { username },
      });
      if (!exists) break;
      username = `${baseUsername}${i + 1}`;
    }

    // Prisma requires password non-null; generate random placeholder
    const randomPassword = Buffer.from(crypto.randomUUID()).toString("hex");
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(randomPassword, salt);

    const created = await getPrismaClient().account.create({
      data: {
        username,
        password: hashedPassword,
        // Prisma types may be outdated vs prisma/schema.prisma during dev.
        // Using `as any` here prevents TS2353 while runtime still uses the correct columns.
        googleProviderId: payload.sub,
        googleEmail: email,
        id: crypto.randomUUID(),
      } as any,
    });

    const prisma = getPrismaClient();
    await Promise.all(
      DEFAULT_LABELS.map((label) =>
        prisma.label.create({
          data: {
            id: crypto.randomUUID(),
            name: label.name,
            color: label.color,
            iconRef: label.iconRef,
            accountId: created.id,
          },
        }),
      ),
    );

    (created as any).password = undefined;

    const token = jwt.sign({ id: created.id, username: created.username }, process.env.JWT_SECRET as string, { expiresIn: "10h" });

    return { token, account: created };
  }

  static async signIn(username: string, password: string, deviceId?: string, deviceName?: string) {
    const prisma = getPrismaClient();
    const account = await prisma.account.findUnique({ where: { username } });

    if (!account) throw new ApiError(`Account with username=${username} not found`, 404);

    const validPassword = await bcrypt.compare(password, account.password);
    if (!validPassword) throw new ApiError(`Bad password`, 400);

    // If deviceId is provided, check for existing session
    if (deviceId) {
      // Clean up sessions from devices that haven't been active in 10+ minutes
      const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
      await prisma.session.deleteMany({
        where: {
          accountId: account.id,
          lastActiveAt: { lt: tenMinutesAgo },
        },
      });

      // Check if this account still has an active session on a DIFFERENT device
      const existingSessions = await prisma.session.findMany({
        where: { accountId: account.id },
      });

      const sessionOnAnotherDevice = existingSessions.find((s) => s.deviceId !== deviceId);

      if (sessionOnAnotherDevice) {
        throw new ApiError("CONNECTION_FROM_ANOTHER_DEVICE", 409);
      }

      // Create or update session for this device
      await prisma.session.upsert({
        where: {
          accountId_deviceId: {
            accountId: account.id,
            deviceId,
          },
        },
        create: {
          id: crypto.randomUUID(),
          accountId: account.id,
          deviceId,
          deviceName: deviceName || null,
        },
        update: {
          deviceName: deviceName || existingSessions[0]?.deviceName || null,
          lastActiveAt: new Date(),
        },
      });
    }

    const token = jwt.sign({ id: account.id, username: account.username }, process.env.JWT_SECRET as string, { expiresIn: "10h" });

    (account as any).password = undefined;
    return { token, account };
  }

  static async getOneById(accountId: string) {
    return await getPrismaClient().account.findUnique({ where: { id: accountId } });
  }

  static async changePassword(accountId: string, oldPassword: string, newPassword: string) {
    const account = await getPrismaClient().account.findUnique({ where: { id: accountId } });

    if (!account) {
      throw new ApiError(`Account not found`, 404);
    }

    // Verify old password
    const validPassword = await bcrypt.compare(oldPassword, account.password);
    if (!validPassword) {
      throw new ApiError(`Ancien mot de passe incorrect`, 400);
    }

    // Hash new password and update
    const salt = await bcrypt.genSalt(10);
    const hashedNewPassword = await bcrypt.hash(newPassword, salt);

    await getPrismaClient().account.update({
      where: { id: accountId },
      data: { password: hashedNewPassword },
    });

    return { success: true, message: "Mot de passe modifié avec succès" };
  }

  static async signOut(accountId: string, deviceId: string) {
    const prisma = getPrismaClient();
    await prisma.session.deleteMany({
      where: {
        accountId,
        deviceId,
      },
    });
    return { success: true, message: "Déconnexion réussie" };
  }

  static async validateSession(accountId: string, deviceId: string) {
    const prisma = getPrismaClient();
    const session = await prisma.session.findUnique({
      where: {
        accountId_deviceId: {
          accountId,
          deviceId,
        },
      },
    });

    if (!session) {
      return false;
    }

    // Session inactive depuis plus de 10 min → invalide
    const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
    if ((session as any).lastActiveAt < tenMinutesAgo) {
      return false;
    }

    return true;
  }

  static async updateProfile(accountId: string, username: string) {
    const prisma = getPrismaClient();

    // Check if username is already taken by another account
    const existingAccount = await prisma.account.findFirst({
      where: {
        username,
        id: { not: accountId },
      },
    });

    if (existingAccount) {
      throw new ApiError(`Le nom d'utilisateur "${username}" est déjà utilisé`, 400);
    }

    const updatedAccount = await prisma.account.update({
      where: { id: accountId },
      data: { username },
      select: { id: true, username: true },
    });

    return { success: true, message: "Profil mis à jour avec succès", account: updatedAccount };
  }

  static async deleteAccount(accountId: string, password: string) {
    const prisma = getPrismaClient();

    const account = await prisma.account.findUnique({ where: { id: accountId } });
    if (!account) {
      throw new ApiError("Compte non trouvé", 404);
    }

    // Verify password
    const validPassword = await bcrypt.compare(password, account.password);
    if (!validPassword) {
      throw new ApiError("Mot de passe incorrect", 400);
    }

    // Delete all related data in correct order (respecting foreign key constraints)
    await prisma.session.deleteMany({ where: { accountId } });
    await prisma.transaction.deleteMany({ where: { accountId } });
    await prisma.label.deleteMany({ where: { accountId } });
    await prisma.goal.deleteMany({ where: { accountId } });
    await prisma.wallet.deleteMany({ where: { accountId } });
    await prisma.account.delete({ where: { id: accountId } });

    return { success: true, message: "Compte supprimé avec succès" };
  }
}
