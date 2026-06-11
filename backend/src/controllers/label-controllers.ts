import { RequestHandler } from "express";
import { v4 } from "uuid";

import { LabelMapper } from "@/mappers";
import { localLabelServices } from "@/services";
import { LabelValidator } from "@/validator";

export class LabelController {
  static readonly create: RequestHandler = async (req, res, _next) => {
    try {
      const label = req.body;
      const accountId = (req as any).account.id;

      LabelValidator.create(label);

      const data = await localLabelServices.create(accountId, { id: v4(), ...label });
      res.json(LabelMapper.toRest(data));
    } catch (error) {
      res.json({ code: error.status, message: error.message });
    }
  };
  static readonly update: RequestHandler = async (req, res, _next) => {
    try {
      const label = req.body;
      const accountId = (req as any).account.id;
      const { labelId } = req.params;

      LabelValidator.update(accountId, label);

      const data = await localLabelServices.update(accountId, { ...label, id: labelId });
      res.json(LabelMapper.toRest(data));
    } catch (error) {
      res.json({ code: error.status, message: error.message });
    }
  };
  static readonly getOne: RequestHandler = async (req, res, _next) => {
    try {
      const { labelId } = req.params;
      const accountId = (req as any).account.id;
      const data = await localLabelServices.getOneById(accountId, labelId as string);
      res.json(LabelMapper.toRest(data));
    } catch (error) {
      res.json({ code: error.status, message: error.message });
    }
  };
  static readonly archiveOne: RequestHandler = async (req, res, _next) => {
    try {
      const { labelId } = req.params;
      const accountId = (req as any).account.id;
      const data = await localLabelServices.archiveOneById(accountId, labelId as string);
      res.json(LabelMapper.toRest(data));
    } catch (error) {
      res.json({ code: error.status, message: error.message });
    }
  };
  static readonly getAll: RequestHandler = async (req, res, _next) => {
    try {
      const { page, pageSize } = req as any;
      const accountId = (req as any).account.id;

      const data = await localLabelServices.getAll(accountId, { ...req.query, page, pageSize });
      res.json(LabelMapper.toListResponse(data.values, { page, pageSize, elementCount: data.count }));
    } catch (error) {
      res.json({ code: error.status, message: error.message });
    }
  };
}
