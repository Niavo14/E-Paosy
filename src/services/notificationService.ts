import * as Notifications from "expo-notifications";
import { useCurrencyStore } from "../store/useCurrencyStore";
import { NotificationConfig } from "../store/useNotificationStore";

import { endOfDay, startOfDay } from "date-fns";
import { Platform } from "react-native";
import { localTransactionService } from "./localTransactionService";

/**
 * Get the currency symbol from the currency code
 */
function getCurrencySymbol(currency: string): string {
  switch (currency) {
    case "USD":
      return "$";
    case "EURO":
      return "€";
    case "MGA":
    default:
      return "Ar";
  }
}

// Configure how notifications are handled when the app is in the foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export interface NotificationContent {
  title: string;
  body: string;
  data?: Record<string, unknown>;
}

export const notificationService = {
  /**
   * Request permissions to show notifications
   */
  async requestPermissions(): Promise<boolean> {
    const { status: existingStatus } =
      await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== "granted") {
      console.log("Failed to get notification permissions");
      return false;
    }

    // Set notification channel for Android
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("goal-notifications", {
        name: "Objectifs",
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#E6F4FE",
        sound: "default",
      });
    }

    return true;
  },

  /**
   * Send a local notification for goal completion
   */
  async sendGoalCompletedNotification(
    goalId: string,
    goalName: string,
    targetAmount: number,
    currentAmount: number,
  ): Promise<void> {
    const hasPermission = await this.requestPermissions();
    if (!hasPermission) return;

    const currency = useCurrencyStore.getState().currency;
    const symbol = getCurrencySymbol(currency);
    const title = `Objectif "${goalName}" atteint ! 🎉`;
    const body = `Félicitations ! Vous avez atteint votre objectif de ${targetAmount.toLocaleString()} ${symbol} avec ${currentAmount.toLocaleString()} ${symbol} d'épargne.`;

    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data: { goalId, type: "completed" },
        sound: "default",
      },
      trigger: null, // Send immediately
    });
  },

  /**
   * Send a local notification for goal deadline
   */
  async sendGoalDeadlineNotification(
    goalId: string,
    goalName: string,
    daysRemaining: number,
    targetAmount: number,
  ): Promise<void> {
    const hasPermission = await this.requestPermissions();
    if (!hasPermission) return;

    let title: string;
    let body: string;

    if (daysRemaining === 0) {
      const currency = useCurrencyStore.getState().currency;
      const symbol = getCurrencySymbol(currency);
      title = `Objectif "${goalName}" expire aujourd'hui ! ⚠️`;
      body = `Vous avez jusqu'à aujourd'hui pour atteindre votre objectif de ${targetAmount.toLocaleString()} ${symbol}.`;
    } else if (daysRemaining === 1) {
      title = `Objectif "${goalName}" expire demain ! ⏰`;
      body = `Plus que 1 jour pour atteindre votre objectif.`;
    } else {
      title = `Objectif "${goalName}" : ${daysRemaining} jours restants 📅`;
      body = `Il vous reste ${daysRemaining} jours pour atteindre votre objectif.`;
    }

    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data: { goalId, type: "deadline" },
        sound: "default",
      },
      trigger: null,
    });
  },

  /**
   * Send a local notification for expired goal
   */
  async sendGoalExpiredNotification(
    goalId: string,
    goalName: string,
  ): Promise<void> {
    const hasPermission = await this.requestPermissions();
    if (!hasPermission) return;

    const title = `Objectif "${goalName}" expiré ❌`;
    const body = `Le délai pour atteindre votre objectif est dépassé.`;

    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data: { goalId, type: "expired" },
        sound: "default",
      },
      trigger: null,
    });
  },

  /**
   * Send a generic notification
   */
  async sendNotification(content: NotificationContent): Promise<void> {
    const hasPermission = await this.requestPermissions();
    if (!hasPermission) return;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: content.title,
        body: content.body,
        data: content.data,
        sound: "default",
      },
      trigger: null,
    });
  },

  /**
   * Cancel all scheduled notifications
   */
  async cancelAllNotifications(): Promise<void> {
    await Notifications.cancelAllScheduledNotificationsAsync();
  },

  /**
   * Get the notification categories (for handling notification taps)
   */
  async setNotificationCategories(): Promise<void> {
    await Notifications.setNotificationCategoryAsync("goal", [
      {
        identifier: "view",
        buttonTitle: "Voir l'objectif",
        options: { opensAppToForeground: true },
      },
      {
        identifier: "dismiss",
        buttonTitle: "Fermer",
        options: { isDestructive: true },
      },
    ]);
  },

  /**
   * Request permissions and set up the daily expense notification channel
   */
  async setupDailyExpenseNotification(): Promise<boolean> {
    const hasPermission = await this.requestPermissions();
    if (!hasPermission) return false;

    // Set up a separate notification channel for daily expenses on Android
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("daily-expenses", {
        name: "Dépenses quotidiennes",
        importance: Notifications.AndroidImportance.DEFAULT,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#FFE4E1",
        sound: "default",
      });
    }

    return true;
  },

  /**
   * Schedule a daily notification at 19:00 to show the total daily expenses
   * @param accountId - The user's account ID
   */
  async scheduleDailyExpenseNotification(accountId: string): Promise<void> {
    const hasPermission = await this.setupDailyExpenseNotification();
    if (!hasPermission) return;

    try {
      // Get today's date range
      const today = new Date();
      const startOfToday = startOfDay(today);
      const endOfToday = endOfDay(today);

      // Fetch today's expenses (type OUT) from all wallets
      const result = await localTransactionService.getTransactions(accountId, {
        type: "OUT",
        startingDate: startOfToday.toISOString(),
        endingDate: endOfToday.toISOString(),
        pageSize: 1000, // Get all transactions for the day
      });

      // Calculate total expenses
      const totalExpenses = result.data.reduce(
        (sum, transaction) => sum + transaction.amount,
        0,
      );

      // Create the notification content
      const title = "Récapitulatif des dépenses 📊";
      const currency = useCurrencyStore.getState().currency;
      const symbol = getCurrencySymbol(currency);
      let body: string;

      if (totalExpenses === 0) {
        body = "Vous n'avez pas fait de dépenses aujourd'hui";
      } else {
        body = `Total des dépenses aujourd'hui: ${totalExpenses.toLocaleString()} ${symbol}`;
      }

      // Schedule the daily notification at 19:00
      const trigger: Notifications.DailyTriggerInput = {
        hour: 19,
        minute: 0,
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
      };

      await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          data: { type: "daily-expense", accountId },
          sound: "default",
        },
        trigger,
        identifier: "daily-expense-notification", // Fixed identifier to replace previous daily notification
      });

      console.log("Daily expense notification scheduled for 19:00");
    } catch (error) {
      console.error("Error scheduling daily expense notification:", error);
    }
  },

  /**
   * Cancel the daily expense notification
   */
  async cancelExpenseSummaryNotification(): Promise<void> {
    console.log("[NotificationService.cancel] Before cancel:");
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    console.log(
      "[NotificationService.cancel] Found",
      scheduled.length,
      "scheduled",
    );
    const expenseNotifs = scheduled.filter(
      (n) => n.content.data?.type === "expense_summary",
    );
    await Promise.all(
      expenseNotifs.map((n) =>
        Notifications.cancelScheduledNotificationAsync(n.identifier),
      ),
    );
  },

  /**
   * NEW: Schedule configurable expense summary notification
   */
  async scheduleExpenseSummaryNotification(
    accountId: string,
    config: NotificationConfig,
  ): Promise<string | null> {
    await this.cancelExpenseSummaryNotification();

    if (!config.isEnabled) return null;

    // Setup Android channel for expense notifications
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("expense-summary", {
        name: "Résumé des dépenses",
        importance: Notifications.AndroidImportance.DEFAULT,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#FFE4E1",
        sound: "default",
      });
    }

    const now = new Date();

    console.log("[NotificationService] Now:", now.toISOString());

    // DEBUG: Log config
    console.log("[NotificationService] Scheduling with config:", {
      hour: config.notificationHour,
      minute: config.notificationMinute,
      isEnabled: config.isEnabled,
      walletId: config.walletId,
    });

    // Calculate date range: from today 00:01 AM to the scheduled notification time today
    const todayStart = new Date(now);
    todayStart.setHours(0, 1, 0, 0); // Today at 00:01 AM

    const todayNotificationTime = new Date(now);
    todayNotificationTime.setHours(
      config.notificationHour,
      config.notificationMinute,
      0,
      0,
    );

    // Use today's notification time as the end of the range
    const endingDate = todayNotificationTime;

    console.log(
      "[NotificationService] Date range:",
      todayStart.toISOString(),
      "to",
      endingDate.toISOString(),
    );

    try {
      console.log(
        "[NotificationService] Fetching OUT transactions from",
        todayStart.toISOString(),
        "to",
        endingDate.toISOString(),
      );

      // FIXED: Aggregate ALL wallets (omit walletId filter)
      const transactions = await localTransactionService.getTransactions(
        accountId,
        {
          startingDate: todayStart.toISOString(),
          endingDate: endingDate.toISOString(),
          type: "OUT",
          pageSize: 9999, // DEBUG: Ensure all txns
          // NO walletId - sums across ALL wallets
        },
      );

      console.log(
        "[NotificationService] Fetched",
        transactions.data.length,
        "OUT transactions, total:",
        transactions.data.reduce((sum, t) => sum + Math.abs(t.amount), 0),
      );

      const totalExpenses = transactions.data.reduce(
        (sum, t) => sum + Math.abs(t.amount),
        0,
      );
      const formattedAmount = totalExpenses.toLocaleString("fr-FR");
      const trigger = this.buildTrigger(config);
      console.log(
        "[NotificationService] Schedule trigger:",
        JSON.stringify(trigger),
      );

      console.log(
        "[NotificationService] Notification body:",
        this.buildNotificationBody(totalExpenses, formattedAmount, config),
      );

      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: "💸 Résumé de vos dépenses",

          body: this.buildNotificationBody(
            totalExpenses,
            formattedAmount,
            config,
          ),
          data: {
            type: "expense_summary",
            totalExpenses,
            walletId: config.walletId,
          },
        },
        trigger,
      });

      console.log(
        `[Notification] Expense summary scheduled (id: ${notificationId}) - Total: ${formattedAmount} ${getCurrencySymbol(useCurrencyStore.getState().currency)}`,
      );

      // DEBUG: Verify all scheduled
      const allScheduled =
        await Notifications.getAllScheduledNotificationsAsync();
      console.log(
        "[NotificationService] All scheduled notifications after:",
        allScheduled.length,
        "items",
      );
      const expenseOnes = allScheduled.filter(
        (n) => n.content.data?.type === "expense_summary",
      );
      console.log(
        "[NotificationService] Expense summary scheduled:",
        expenseOnes.length > 0 ? expenseOnes[0].identifier : "none",
      );

      return notificationId;
    } catch (error) {
      console.error(
        "[NotificationService] scheduleExpenseSummaryNotification FAILED:",
        error,
      );
      return null;
    }
  },

  async requestNotificationPermission(): Promise<boolean> {
    const { status: existingStatus } =
      await Notifications.getPermissionsAsync();
    if (existingStatus === "granted") return true;
    const { status } = await Notifications.requestPermissionsAsync();
    return status === "granted";
  },

  // PRIVATE HELPERS

  buildTrigger(
    config: NotificationConfig,
  ): Notifications.NotificationTriggerInput {
    const { notificationHour, notificationMinute } = config;
    return {
      hour: notificationHour,
      minute: notificationMinute,
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
    };
  },

  buildNotificationBody(
    total: number,
    formattedAmount: string,
    config: NotificationConfig,
  ): string {
    const currency = useCurrencyStore.getState().currency;
    const symbol = getCurrencySymbol(currency);
    console.log(
      `[NotificationService] Building body - total: ${total} ${symbol}`,
    );

    if (total === 0) {
      return `Aucune dépense aujourd'hui. 🎉`;
    }

    return `Total des dépenses aujourd'hui: ${formattedAmount} ${symbol}`;
  },
};

export default notificationService;
