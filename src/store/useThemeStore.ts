import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { useColorScheme } from "react-native";

export type ThemeMode = "light" | "dark" | "automatic";

interface ThemeState {
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}

// Returns the effective resolved theme ('light' or 'dark')
function getEffectiveTheme(
  themeMode: ThemeMode,
  systemScheme: "light" | "dark",
): "light" | "dark" {
  if (themeMode === "automatic") return systemScheme;
  return themeMode;
}

// Derived dark-mode boolean — kept for backward compatibility
function getIsDarkMode(
  themeMode: ThemeMode,
  systemScheme: "light" | "dark",
): boolean {
  return getEffectiveTheme(themeMode, systemScheme) === "dark";
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      themeMode: "automatic",
      setThemeMode: (mode: ThemeMode) => set({ themeMode: mode }),
      toggleTheme: () =>
        set((state) => {
          const modes: ThemeMode[] = ["light", "dark", "automatic"];
          const idx = modes.indexOf(state.themeMode);
          return { themeMode: modes[(idx + 1) % modes.length] };
        }),
    }),
    {
      name: "theme-storage",
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);

// Hook returning the effective resolved theme ('light' or 'dark')
export function useEffectiveTheme(): "light" | "dark" {
  const themeMode = useThemeStore((s) => s.themeMode);
  const systemScheme = useColorScheme() ?? "light";
  return getEffectiveTheme(themeMode, systemScheme);
}

// Backward-compatible hook returning a boolean (is dark mode active?)
export function useIsDarkMode(): boolean {
  const themeMode = useThemeStore((s) => s.themeMode);
  const systemScheme = useColorScheme() ?? "light";
  return getIsDarkMode(themeMode, systemScheme);
}
