import * as Crypto from "expo-crypto";
import { db } from "../database/db";
import { LabelItem, LabelPayload, LabelResponse } from "../types/label";

export const localLabelService = {
  getLabels(accountId: string, page = 1, pageSize = 100): LabelResponse {
    const labels = db.getAllSync(
      `SELECT * FROM labels WHERE accountId = ? AND isArchived = 0
       ORDER BY createdAt DESC`,
      [accountId],
    ) as LabelItem[];

    return {
      pagination: { totalPage: 1, page: 1, hasNext: false, hasPrev: false },
      values: labels,
    };
  },

  createLabel(accountId: string, payload: LabelPayload): LabelItem {
    const id = Crypto.randomUUID();
    const now = new Date().toISOString();

    db.runSync(
      "INSERT INTO labels (id, name, color, iconRef, accountId, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [
        id,
        payload.name,
        payload.color,
        payload.iconRef || null,
        accountId,
        now,
        now,
      ],
    );

    return db.getFirstSync("SELECT * FROM labels WHERE id = ?", [
      id,
    ]) as LabelItem;
  },

  updateLabel(
    accountId: string,
    labelId: string,
    payload: LabelPayload,
  ): LabelItem {
    const now = new Date().toISOString();
    db.runSync(
      "UPDATE labels SET name = ?, color = ?, iconRef = ?, updatedAt = ? WHERE id = ? AND accountId = ?",
      [
        payload.name,
        payload.color,
        payload.iconRef || null,
        now,
        labelId,
        accountId,
      ],
    );

    return db.getFirstSync("SELECT * FROM labels WHERE id = ?", [
      labelId,
    ]) as LabelItem;
  },

  archiveLabel(accountId: string, labelId: string): void {
    db.runSync(
      "UPDATE labels SET isArchived = 1 WHERE id = ? AND accountId = ?",
      [labelId, accountId],
    );
  },
};
