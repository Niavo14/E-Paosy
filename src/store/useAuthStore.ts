import AsyncStorage from "@react-native-async-storage/async-storage";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

interface AuthState {
  accountId: string | null;
  username: string | null;
  email: string | null; // ✅ ajouté
  token: string | null;
  isLoaded: boolean;
  setAuth: (
    accountId: string,
    username: string,
    email?: string,
  ) => Promise<void>;
  clearAuth: () => void;
  loadStorage: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accountId: null,
      username: null,
      email: null, // ✅ ajouté
      token: null,
      isLoaded: false,

      setAuth: async (accountId: string, username: string, email?: string) => {
        set({ accountId, username, email: email || null, token: accountId });
      },

      clearAuth: async () => {
        try {
          await GoogleSignin.signOut();
          console.log("[AuthStore] Google Sign-Out réussi");
        } catch (e) {
          console.log("[AuthStore] Google Sign-Out ignoré");
        }
        set({ accountId: null, username: null, email: null, token: null });
      },

      loadStorage: async () => {
        try {
          const stored = await AsyncStorage.getItem("auth-storage");
          if (stored) {
            const parsed = JSON.parse(stored);
            const state = parsed?.state;
            if (state?.accountId) {
              set({
                accountId: state.accountId,
                username: state.username,
                email: state.email || null,
                token: state.token,
              });
            }
          }
        } catch (e) {
          console.error("[AuthStore] loadStorage error:", e);
        } finally {
          set({ isLoaded: true });
        }
      },
    }),
    {
      name: "auth-storage",
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
