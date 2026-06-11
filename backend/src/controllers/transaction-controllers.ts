import { RequestHandler } from "express";

import { BadRequestError } from "@/errors";
import { TransactionMapper } from "@/mappers";
import { localTransactionServices } from "@/services";
import { TransactionValidator } from "@/validator";

export class TransactionController {
  static readonly create: RequestHandler = async (req, res, _next) => {
    try {
      const { walletId, accountId } = req.params as Record<string, string>;

      TransactionValidator.create(req.body);
      const mappedCreateTransaction = TransactionMapper.create(accountId, walletId, req.body);
      const labels = req.body.labels;

      if (!labels || labels.length === 0) throw new BadRequestError("One label is expected at least");

      const data = await localTransactionServices.create(accountId, walletId, mappedCreateTransaction, req.body.labels);
      res.json(TransactionMapper.toRest(data));
    } catch (error) {
      res.json({ code: error.status, message: error.message });
    }
  };
  static readonly update: RequestHandler = async (req, res, _next) => {
    try {
      const label = req.body;
      const accountId = (req as any).account.id;
      const { walletId, transactionId } = req.params as Record<string, string>;

      TransactionValidator.update(accountId, label);
      const mappedUpdateTransaction = TransactionMapper.update(accountId, walletId as string, req.body);
      const labels = req.body.labels;
      if (!labels || labels.length === 0) throw new BadRequestError("One label is expected at least");

      const data = await localTransactionServices.update(accountId, walletId, transactionId, mappedUpdateTransaction, labels);
      res.json(TransactionMapper.toRest(data));
    } catch (error) {
      res.json({ code: error.status, message: error.message });
    }
  };
  static readonly getOne: RequestHandler = async (req, res, _next) => {
    try {
      const { walletId, accountId, transactionId } = req.params as Record<string, string>;
      const data = await localTransactionServices.getOneById(accountId, walletId, transactionId);
      res.json(TransactionMapper.toRest(data));
    } catch (error) {
      res.json({ code: error.status, message: error.message });
    }
  };
  static readonly deleteOne: RequestHandler = async (req, res, _next) => {
    try {
      const { walletId, accountId, transactionId } = req.params as Record<string, string>;
      const data = await localTransactionServices.deleteOneById(accountId, walletId, transactionId);
      res.json(TransactionMapper.toRest(data));
    } catch (error) {
      res.json({ code: error.status, message: error.message });
    }
  };
  static readonly getAll: RequestHandler = async (req, res, _next) => {
    try {
      // Use req.page and req.pageSize set by middleware (as integers), not req.query (strings)
      // Note: paginationHandler middleware sets req.page and req.pageSize
      const page = (req as any).page;
      const pageSize = (req as any).pageSize;
      const { accountId } = req.params as Record<string, string>;

      // Extract page and pageSize from query to exclude them from the spread
      const { page: _p, pageSize: _ps, ...otherFilters } = req.query as Record<string, any>;

      TransactionValidator.filters(otherFilters as any);
      const result = await localTransactionServices.getAll(accountId, { page, pageSize, ...otherFilters });
      res.json({
        data: result.data.map(TransactionMapper.toRest),
        total: result.total,
      });
    } catch (error) {
      res.json({ code: error.status, message: error.message });
    }
  };
}
