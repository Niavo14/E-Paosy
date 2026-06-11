import {
  GoogleSignin,
  statusCodes,
} from "@react-native-google-signin/google-signin";
import { useState } from "react";

GoogleSignin.configure({
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  offlineAccess: false,
  scopes: ["profile", "email"],
});

console.log(
  "[GoogleSignin] webClientId:",
  process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
);

export function useGoogleAuth() {
  const [userInfo, setUserInfo] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const promptAsync = async () => {
    setLoading(true);
    try {
      // ✅ Déconnecte d'abord pour forcer le sélecteur de compte
      try {
        await GoogleSignin.signOut();
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
      } catch (e) {}

      await GoogleSignin.hasPlayServices();
      const result = await GoogleSignin.signIn();
      const idToken = result.data?.idToken;

      console.log("[useGoogleAuth] idToken present:", !!idToken);
      console.log("[useGoogleAuth] idToken (first 20):", idToken?.slice(0, 20));

      if (idToken) {
        setUserInfo({ id_token: idToken });
      } else {
        setError("Aucun token reçu de Google");
      }
    } catch (e: any) {
      if (e.code === statusCodes.SIGN_IN_CANCELLED) {
        console.log("[useGoogleAuth] Annulé");
      } else if (e.code === statusCodes.IN_PROGRESS) {
        console.log("[useGoogleAuth] Déjà en cours");
      } else if (e.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        setError("Google Play Services non disponible");
      } else {
        console.log("[useGoogleAuth] Erreur:", e?.message);
        setError(e?.message || "Erreur Google Sign-In");
      }
    } finally {
      setLoading(false);
    }
  };

  return { userInfo, loading, error, request: null, promptAsync };
}
