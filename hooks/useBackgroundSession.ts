import { useCallback, useEffect, useRef } from "react";
import { AppState, AppStateStatus } from "react-native";
import { useAuthStore } from "../src/store/useAuthStore";

const BACKGROUND_TIMEOUT = 3 * 60 * 1000; // 3 minutes

/**
 * Tracks how long the app has been in the background and logs out
 * the user if it exceeds the BACKGROUND_TIMEOUT (5 minutes).
 * Should be used in the root layout to cover the entire app.
 */
export function useBackgroundSession() {
  const backgroundTimestampRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isAuthenticated = useAuthStore((state: any) => state.isAuthenticated);
  const logout = useAuthStore((state: any) => state.logout);

  const clearBackgroundTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    backgroundTimestampRef.current = null;
  }, []);

  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (!isAuthenticated) return;

      if (nextAppState === "active") {
        // App has come to the foreground
        clearBackgroundTimer();
      } else if (nextAppState === "background" || nextAppState === "inactive") {
        // App has gone to the background — start the 5-minute timer
        clearBackgroundTimer();
        backgroundTimestampRef.current = Date.now();
        timerRef.current = setTimeout(() => {
          console.log(
            "[BackgroundSession] 3 minutes in background — logging out",
          );
          logout();
        }, BACKGROUND_TIMEOUT);
      }
    };

    const subscription = AppState.addEventListener(
      "change",
      handleAppStateChange,
    );

    return () => {
      clearBackgroundTimer();
      subscription.remove();
    };
  }, [isAuthenticated, logout, clearBackgroundTimer]);

  // Reset timer whenever user interacts while in foreground (optional refresh)
  const resetBackgroundTimer = useCallback(() => {
    if (AppState.currentState === "background" && isAuthenticated) {
      clearBackgroundTimer();
      backgroundTimestampRef.current = Date.now();
      timerRef.current = setTimeout(() => {
        console.log(
          "[BackgroundSession] 3 minutes in background — logging out",
        );
        logout();
      }, BACKGROUND_TIMEOUT);
    }
  }, [isAuthenticated, logout, clearBackgroundTimer]);

  return { resetBackgroundTimer };
}
