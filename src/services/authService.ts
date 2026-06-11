import { AuthFormData } from "../utils/authSchema";
import api from "./api";

export interface SignInResponse {
  account: {
    id: string;
    username: string;
  };
  token: string;
}

export interface SignInOptions {
  deviceId?: string;
  deviceName?: string;
}

export interface GoogleSignInResponse {
  account: {
    id: string;
    username: string;
  };
  token: string;
}

export const localAuthService = {
  // Inscription
  signUp: async (data: AuthFormData) => {
    try {
      console.log("Signing up with data:", data);
      const response = await api.post("/auth/sign-up", {
        username: data.username,
        password: data.password,
      });
      console.log("Sign up response:", response.data);
      return response.data;
    } catch (error) {
      console.error("Sign up error:", error);
      throw error;
    }
  },

  // Connexion
  signIn: async (
    data: AuthFormData,
    options?: SignInOptions,
  ): Promise<SignInResponse> => {
    try {
      console.log("Signing in with data:", data);
      const response = await api.post("/auth/sign-in", {
        username: data.username,
        password: data.password,
        deviceId: options?.deviceId,
        deviceName: options?.deviceName,
      });
      console.log("Sign in response:", response.data);
      return response.data;
    } catch (error) {
      console.error("Sign in error:", error);
      throw error;
    }
  },

  // Déconnexion
  signOut: async (accountId: string, deviceId: string) => {
    try {
      const response = await api.post("/auth/sign-out", {
        accountId,
        deviceId,
      });
      return response.data;
    } catch (error) {
      console.error("Sign out error:", error);
      throw error;
    }
  },

  // Vérifier si la session est encore valide sur le backend
  validateSession: async (
    accountId: string,
    deviceId: string,
  ): Promise<boolean> => {
    try {
      const response = await api.post("/auth/validate-session", {
        accountId,
        deviceId,
      });
      return response.data.valid === true;
    } catch (error) {
      console.error("Validate session error:", error);
      return false;
    }
  },

  // Changement de mot de passe
  changePassword: async (
    accountId: string,
    oldPassword: string,
    newPassword: string,
  ) => {
    try {
      const response = await api.post("/auth/change-password", {
        accountId,
        oldPassword,
        newPassword,
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Mise à jour du profil
  updateProfile: async (accountId: string, username: string) => {
    try {
      const response = await api.post("/auth/update-profile", {
        accountId,
        username,
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Suppression du compte
  deleteAccount: async (accountId: string, password: string) => {
    try {
      const response = await api.post("/auth/delete-account", {
        accountId,
        password,
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  signInWithGoogle: async (
    googleIdToken: string,
  ): Promise<GoogleSignInResponse> => {
    const response = await api.post("/auth/sign-up-google", { googleIdToken });
    return response.data;
  },
};
