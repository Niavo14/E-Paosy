import { RequestHandler } from "express";

import { ApiError } from "../errors";
import { WalletMapper } from "../mappers";
import { localWalletServices } from "../services";
import { getValuesFromQuery } from "../utilities";
import { WalletValidator } from "../validator";

export class WalletController {
  static readonly create: RequestHandler = async (req, res, next) => {
    try {
      const accountId = (req as any).account.id;
      WalletValidator.create(req.body);
      const data = await localWalletServices.create(accountId, req.body);
      res.json(WalletMapper.toRest(data));
    } catch (err) {
      next(err);
    }
  };
  static readonly update: RequestHandler = async (req, res, next) => {
    try {
      const wallet = req.body;
      const accountId = (req as any).account.id;
      const { walletId } = req.params;
      await WalletValidator.update(accountId, walletId as string, wallet);
      const data = await localWalletServices.update(accountId, { ...wallet, id: walletId });
      res.json(WalletMapper.toRest(data));
    } catch (err) {
      next(err);
    }
  };

  static readonly getOne: RequestHandler = async (req, res, next) => {
    try {
      const { walletId } = req.params;
      const accountId = (req as any).account.id;
      const data = await localWalletServices.getOneById(accountId, walletId as string);
      res.json(WalletMapper.toRest(data));
    } catch (err) {
      next(err);
    }
  };
  static readonly archiveOne: RequestHandler = async (req, res, next) => {
    try {
      const { walletId } = req.params;
      const accountId = (req as any).account.id;
      const data = await localWalletServices.getOneById(accountId, walletId as string);
      res.json(WalletMapper.toRest(data));
    } catch (err) {
      next(err);
    }
  };
  static readonly getAll: RequestHandler = async (req, res, next) => {
    try {
      const { page, pageSize } = req as any;
      const { isActive, name, walletType } = req.query as any;

      if (walletType && !["CASH", "MOBILE_MONEY", "BANK"].includes(walletType))
        throw new ApiError(`Expected "CASH", "MOBILE_MONEY", "BANK" for walletType but got ${walletType} instead`, 400);

      const accountId = (req as any).account.id;
      const data = await localWalletServices.getAll(accountId, { page, pageSize, isActive: getValuesFromQuery.boolean("isActive", isActive), name, walletType });
      res.json(WalletMapper.toListResponse(data.values, { page, pageSize, elementCount: data.count }));
    } catch (err) {
      next(err);
    }
  };

  static readonly delete: RequestHandler = async (req, res, next) => {
    try {
      const { walletId } = req.params;
      const accountId = (req as any).account.id;
      await localWalletServices.deleteOneById(accountId, walletId as string);
      res.json({ success: true });
    } catch (err) {
      next(err);
    }
  };

  static readonly getStatistics: RequestHandler = async (req, res, next) => {
    try {
      const { walletId } = req.params;
      const accountId = (req as any).account.id;
      const data = await localWalletServices.getStatistics(accountId, walletId as string);
      res.json(WalletMapper.statisticsToRest(data));
    } catch (err) {
      next(err);
    }
  };
}
