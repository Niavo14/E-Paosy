/**
 * Guard for Google Sign-in via expo-auth-session.
 *
 * expo-auth-session works in Expo Go and in production builds
 * (no native module requirement unlike @react-native-google-signin/google-signin).
 *
 * We just check that the Google Client ID is configured.
 */
export function isGoogleSignInAvailable(): boolean {
  const googleClientId = (process.env as any).EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  return !!googleClientId && googleClientId.length > 0;
}

export async function ensureGoogleSignInAvailable(): Promise<void> {
  if (!isGoogleSignInAvailable()) {
    throw new Error(
      "La connexion Google n'est pas configurée. " +
        "Veuillez définir EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID dans le fichier .env",
    );
  }
}
