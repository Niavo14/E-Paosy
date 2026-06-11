import {
  GoalFilters,
  GoalItem,
  GoalPayload,
  GoalResponse,
} from "../types/goal";
import api from "./api";

export const localGoalService = {
  getGoals: async (
    accountId: string,
    filters?: GoalFilters,
  ): Promise<GoalResponse> => {
    // Remove page and pageSize from filters
    const { page, pageSize, ...restFilters } = filters || {};
    const response = await api.get(`/account/${accountId}/goal`, {
      params: restFilters,
    });
    return response.data;
  },

  createGoal: async (
    accountId: string,
    walletId: string,
    payload: GoalPayload,
  ): Promise<GoalItem> => {
    const response = await api.post(
      `/account/${accountId}/wallet/${walletId}/goal`,
      payload,
    );
    return response.data;
  },

  updateGoal: async (
    accountId: string,
    walletId: string,
    goalId: string,
    payload: GoalPayload,
  ): Promise<GoalItem> => {
    const response = await api.put(
      `/account/${accountId}/wallet/${walletId}/goal/${goalId}`,
      payload,
    );
    return response.data;
  },

  archiveGoal: async (
    accountId: string,
    walletId: string,
    goalId: string,
  ): Promise<void> => {
    await api.post(
      `/account/${accountId}/wallet/${walletId}/goal/${goalId}/archive`,
    );
  },

  deleteGoal: async (
    accountId: string,
    walletId: string,
    goalId: string,
  ): Promise<void> => {
    await api.delete(`/account/${accountId}/wallet/${walletId}/goal/${goalId}`);
  },
};
