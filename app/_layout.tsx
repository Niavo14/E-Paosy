import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";
import * as Notifications from "expo-notifications";
import "react-native-reanimated";

import { useColorScheme } from "@/hooks/use-color-scheme";
import { ModernAlertProvider } from "@/src/components/ModernAlert";
import { useInactivity } from "@/hooks/useInactivity";
import { useBackgroundSession } from "@/hooks/useBackgroundSession";
import { useGoalNotifications } from "@/src/hooks/useGoalNotifications";
import { useGoals } from "@/src/hooks/useGoals";
import { notificationService } from "@/src/services/notificationService";
import { GoalItem } from "@/src/types/goal";
import { useNotificationScheduler } from "@/src/hooks/useNotificationScheduler";
import { useAuthStore } from "@/src/store/useAuthStore";
import { initDatabase } from "@/src/database/db"; // 👈 ajoute ceci
import { useEffect } from "react";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 0,
    },
  },
});

export const unstable_settings = {
  anchor: "(tabs)",
};

function AppContent() {
  const { resetTimer } = useInactivity();
  const { resetBackgroundTimer } = useBackgroundSession();
  const { goals } = useGoals();
  const router = useRouter();

  useEffect(() => {
    // ✅ Initialise la base de données SQLite au démarrage
    try {
      initDatabase();
      console.log("[DB] Database initialized successfully");
    } catch (e) {
      console.error("[DB] Failed to initialize database:", e);
    }

    const checkSession = async () => {
      await useAuthStore.getState().loadStorage();
    };
    checkSession();
  }, []);

  useNotificationScheduler();

  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const notificationData = response.notification.request.content.data;
        if (notificationData && notificationData.type) {
          const notificationType = notificationData.type as string;
          if (
            notificationType === "completed" ||
            notificationType === "deadline" ||
            notificationType === "expired"
          ) {
            router.push("/(tabs)/objectif");
          }
        }
      },
    );
    return () => subscription.remove();
  }, [router]);

  useGoalNotifications(async (notification) => {
    const goal = goals.find((g: GoalItem) => g.id === notification.goalId);
    if (notification.type === "completed" && goal) {
      await notificationService.sendGoalCompletedNotification(
        notification.goalId,
        goal.name,
        goal.amount,
        goal.currentAmount || 0,
      );
    } else if (notification.type === "deadline" && goal) {
      const now = new Date();
      const endingDate = new Date(goal.endingDate);
      const daysRemaining = Math.ceil(
        (endingDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
      );
      await notificationService.sendGoalDeadlineNotification(
        notification.goalId,
        goal.name,
        daysRemaining,
        goal.amount,
      );
    } else if (notification.type === "expired" && goal) {
      await notificationService.sendGoalExpiredNotification(
        notification.goalId,
        goal.name,
      );
    }
  });

  return (
    <View
      style={{ flex: 1 }}
      onTouchStart={() => {
        resetTimer();
        resetBackgroundTimer();
      }}
    >
      <Stack screenOptions={{ headerShown: false, gestureEnabled: false }}>
        <Stack.Screen
          name="(tabs)"
          options={{ headerShown: false, gestureEnabled: false }}
        />
        <Stack.Screen
          name="(auth)"
          options={{ headerShown: false, gestureEnabled: false }}
        />
        <Stack.Screen
          name="modal"
          options={{
            presentation: "modal",
            title: "Modal",
            gestureEnabled: false,
          }}
        />
      </Stack>
    </View>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
        <ModernAlertProvider />
        <AppContent />
        <StatusBar style="auto" hidden={false} />
      </ThemeProvider>
    </QueryClientProvider>
  );
}
