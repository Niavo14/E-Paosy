import { RequestHandler } from "express";
import { v4 } from "uuid";

import { AccountServices } from "../services";
import { AccountValidator, googleSignUpSchema } from "../validator";

export class AccountController {
  static readonly signInWithGoogle: RequestHandler = async (req, res, next) => {
    try {
      const { googleIdToken } = req.body;
      const parsed = googleSignUpSchema.safeParse({ googleIdToken });
      if (!parsed.success) {
        // match style of other validators (throw ApiError from validator)
        // but keep controller resilient: return 400
        return res.status(400).json({ error: parsed.error.message });
      }

      const data = await AccountServices.signInWithGoogle(parsed.data);
      res.json(data);
    } catch (err) {
      next(err);
    }
  };

  static readonly signIn: RequestHandler = async (req, res, next) => {
    try {
      const { username, password, deviceId, deviceName } = req.body;
      AccountValidator.create({ username, password });
      const data = await AccountServices.signIn(username, password, deviceId, deviceName);
      res.json(data);
    } catch (err) {
      next(err);
    }
  };
  static readonly signUp: RequestHandler = async (req, res, next) => {
    try {
      const account = req.body;
      AccountValidator.create(account);
      const createdUser = await AccountServices.signUp(v4(), account);
      res.json(createdUser);
    } catch (err) {
      next(err);
    }
  };
  static readonly changePassword: RequestHandler = async (req, res, next) => {
    try {
      const { accountId, oldPassword, newPassword } = req.body;
      if (!accountId || !oldPassword || !newPassword) {
        return res.status(400).json({ error: "Missing required fields" });
      }
      const result = await AccountServices.changePassword(accountId, oldPassword, newPassword);
      res.json(result);
    } catch (err) {
      next(err);
    }
  };

  static readonly signOut: RequestHandler = async (req, res, next) => {
    try {
      const { accountId, deviceId } = req.body;
      if (!accountId || !deviceId) {
        return res.status(400).json({ error: "Missing required fields" });
      }
      const result = await AccountServices.signOut(accountId, deviceId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  };

  static readonly updateProfile: RequestHandler = async (req, res, next) => {
    try {
      const { accountId, username } = req.body;
      if (!accountId || !username) {
        return res.status(400).json({ error: "Missing required fields" });
      }
      const result = await AccountServices.updateProfile(accountId, username);
      res.json(result);
    } catch (err) {
      next(err);
    }
  };

  static readonly validateSession: RequestHandler = async (req, res, next) => {
    try {
      const { accountId, deviceId } = req.body;
      if (!accountId || !deviceId) {
        return res.status(400).json({ valid: false, error: "Missing required fields" });
      }
      const valid = await AccountServices.validateSession(accountId, deviceId);
      res.json({ valid });
    } catch (err) {
      next(err);
    }
  };

  static readonly deleteAccount: RequestHandler = async (req, res, next) => {
    try {
      const { accountId, password } = req.body;
      if (!accountId || !password) {
        return res.status(400).json({ error: "Missing required fields" });
      }
      const result = await AccountServices.deleteAccount(accountId, password);
      res.json(result);
    } catch (err) {
      next(err);
    }
  };
}
