import * as Application from "expo-application";
import * as SecureStore from "expo-secure-store";

const DEVICE_ID_KEY = "device_id";

function generateUUID(): string {
  // Use crypto.randomUUID if available (Web standard API, works in RN)
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  // Fallback for environments without crypto.randomUUID
  return `xxxxxxxx-xxxx-4xxx-yxxx-${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`.replace(
    /x/g,
    () => Math.floor(Math.random() * 16).toString(16),
  );
}

export const deviceService = {
  /**
   * Get or create a unique device ID for this installation.
   * Falls back gracefully if SecureStore is unavailable.
   */
  getDeviceId: async (): Promise<string> => {
    // Step 1: Try to get from SecureStore
    try {
      const stored = await SecureStore.getItemAsync(DEVICE_ID_KEY);
      if (stored) return stored;
    } catch {
      // SecureStore unavailable, that's ok
    }

    // Step 2: Try expo-application's Android ID
    let deviceId: string | null = null;
    try {
      if (typeof Application.getAndroidId === "function") {
        deviceId = await Application.getAndroidId();
      }
    } catch {
      // Not available on this platform
    }

    // Step 3: Fall back to generated UUID
    if (!deviceId) {
      deviceId = generateUUID();
    }

    // Step 4: Try to persist it
    try {
      await SecureStore.setItemAsync(DEVICE_ID_KEY, deviceId);
    } catch {
      // Could not persist, that's fine
    }

    return deviceId;
  },

  /**
   * Get a human-readable device name or version string.
   */
  getDeviceName: async (): Promise<string> => {
    try {
      if (
        typeof Application.nativeBuildVersion === "string" &&
        Application.nativeBuildVersion
      ) {
        return Application.nativeBuildVersion;
      }
      if (
        typeof Application.applicationName === "string" &&
        Application.applicationName
      ) {
        return Application.applicationName;
      }
    } catch {
      // Ignore errors
    }
    return "Unknown Device";
  },
};
