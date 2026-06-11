import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { useNavigation, useRouter } from "expo-router";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  BackHandler,
  Easing,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { jwtDecode } from "jwt-decode";
import AnimatedLogo from "../../components/AnimatedLogo";
import { Colors } from "../../constants/colors";
import { useGoogleAuth } from "../../hooks/useGoogleAuth";
import { useModernAlert } from "../../src/hooks/useModernAlert";
import { localAuthService } from "../../src/services/localAuthService";
import { useAuthStore } from "../../src/store/useAuthStore";
import { useIsDarkMode } from "../../src/store/useThemeStore";

export default function WelcomeScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const isDarkMode = useIsDarkMode();
  const logout = useAuthStore((state) => state.clearAuth);
  const setAuth = useAuthStore((state) => state.setAuth);
  const { show, success: showSuccess, error: showError } = useModernAlert();
  const { promptAsync, userInfo } = useGoogleAuth();

  useEffect(() => {
    navigation.setOptions({ gestureEnabled: false });
  }, [navigation]);

  React.useEffect(() => {
    if (!userInfo) return;
    const handleGoogle = async () => {
      try {
        const googleToken =
          (userInfo as any).id_token ?? (userInfo as any)._accessToken;
        if (!googleToken) {
          showError("Connexion Google", "Token Google introuvable");
          return;
        }
        const decoded: any = jwtDecode(googleToken);
        const account = await localAuthService.signInWithGoogle(
          decoded.sub,
          decoded.email || "",
          decoded.name || "",
        );
        // stocke l’identifiant et le nom dans le store
        await setAuth(account.id, account.username);

        // Vérifie si un mot de passe a déjà été défini
        if (!account.hasPassword) {
          // Premier passage Google → on impose la création d’un mot de passe
          router.replace("/(auth)/set-google-password");
        } else {
          showSuccess("Connexion réussie", `Bienvenue ${account.username} !`);
          router.replace("/(tabs)/dashboard");
        }
      } catch (e: any) {
        showError(
          "Connexion Google",
          e?.message || "Erreur lors de la connexion",
        );
      }
    };
    handleGoogle();
  }, [router, setAuth, showError, showSuccess, userInfo]);

  useFocusEffect(
    React.useCallback(() => {
      const onBackPress = () => {
        if (Platform.OS === "ios") return true;
        show({
          title: "Quitter l'application",
          message: "Est-ce que tu veux vraiment quitter ?",
          type: "confirm",
          buttons: [
            { text: "Annuler", onPress: () => {}, style: "cancel" },
            {
              text: "Quitter",
              onPress: () => {
                logout();
                BackHandler.exitApp();
              },
              style: "destructive",
            },
          ],
        });
        return true;
      };
      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        onBackPress,
      );
      return () => subscription.remove();
    }, [logout, show]),
  );

  const theme = isDarkMode ? Colors.dark : Colors.light;

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const buttonScaleAnim = useRef(new Animated.Value(1)).current;
  const footerFadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        delay: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        delay: 800,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(footerFadeAnim, {
        toValue: 1,
        duration: 500,
        delay: 1200,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, footerFadeAnim, slideAnim]);

  const handleButtonPress = (scale: Animated.Value) => {
    Animated.sequence([
      Animated.timing(scale, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      <Animated.View
        style={[
          styles.content,
          { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
        ]}
      >
        <View style={styles.logoSection}>
          <AnimatedLogo showText={true} size="large" />
        </View>

        <View
          style={[
            styles.featureCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <View style={styles.featureRow}>
            <View
              style={[
                styles.featureIcon,
                { backgroundColor: theme.primary + "15" },
              ]}
            >
              <Ionicons name="key-outline" size={20} color={theme.primary} />
            </View>
            <Text style={[styles.featureText, { color: theme.text }]}>
              Utilisation sécurisée
            </Text>
          </View>
          <View style={styles.featureRow}>
            <View
              style={[
                styles.featureIcon,
                { backgroundColor: theme.primary + "15" },
              ]}
            >
              <Ionicons name="flash-outline" size={20} color={theme.primary} />
            </View>
            <Text style={[styles.featureText, { color: theme.text }]}>
              Accès rapide au dashboard
            </Text>
          </View>
          <View style={styles.featureRow}>
            <View
              style={[
                styles.featureIcon,
                { backgroundColor: theme.primary + "15" },
              ]}
            >
              <Ionicons
                name="phone-portrait-outline"
                size={20}
                color={theme.primary}
              />
            </View>
            <Text style={[styles.featureText, { color: theme.text }]}>
              Expérience mobile fluide
            </Text>
          </View>
        </View>

        <View style={styles.actionSection}>
          <Animated.View style={{ transform: [{ scale: buttonScaleAnim }] }}>
            <TouchableOpacity
              style={[styles.primaryButton, { backgroundColor: theme.primary }]}
              onPress={() => {
                handleButtonPress(buttonScaleAnim);
                router.push("/(auth)/sign-up");
              }}
              activeOpacity={0.9}
            >
              <Text style={styles.primaryButtonText}>Créer un compte</Text>
              <Ionicons name="person-add-outline" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </Animated.View>

          <Animated.View style={{ transform: [{ scale: buttonScaleAnim }] }}>
            <TouchableOpacity
              style={[
                styles.secondaryButton,
                { backgroundColor: theme.surface, borderColor: theme.primary },
              ]}
              onPress={() => {
                handleButtonPress(buttonScaleAnim);
                router.push("/(auth)/sign-in");
              }}
              activeOpacity={0.9}
            >
              <Text
                style={[styles.secondaryButtonText, { color: theme.primary }]}
              >
                Se connecter
              </Text>
            </TouchableOpacity>
          </Animated.View>
        </View>

        {/* ✅ Bouton Google direct — plus de redirection */}
        <View style={styles.footerGoogleContainer}>
          <Animated.View style={{ transform: [{ scale: buttonScaleAnim }] }}>
            <TouchableOpacity
              style={[
                styles.googleFooterButton,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
              onPress={() => {
                handleButtonPress(buttonScaleAnim);
                promptAsync();
              }}
              activeOpacity={0.9}
            >
              <Ionicons name="logo-google" size={22} color="#4285F4" />
              <Text
                style={[styles.googleFooterButtonText, { color: theme.text }]}
              >
                Continuer avec Google
              </Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: "center",
    paddingVertical: 10,
  },
  logoSection: { alignItems: "center", marginTop: 20, marginBottom: 16 },
  featureCard: {
    borderRadius: 18,
    padding: 18,
    marginTop: 12,
    marginBottom: 12,
    borderWidth: 1,
    gap: 14,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
      },
      android: { elevation: 3 },
    }),
  },
  featureRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  featureIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  featureText: { fontSize: 15, fontWeight: "500" },
  actionSection: { gap: 14, marginTop: 8, marginBottom: 12 },
  footerGoogleContainer: { paddingHorizontal: 0, paddingBottom: 28 },
  googleFooterButton: {
    height: 56,
    borderRadius: 16,
    borderWidth: 1.5,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingHorizontal: 16,
  },
  googleFooterButtonText: { fontSize: 16, fontWeight: "700" },
  primaryButton: {
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 10,
    ...Platform.select({
      ios: {
        shadowColor: "#0D9488",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: { elevation: 4 },
    }),
  },
  primaryButtonText: { color: "#FFFFFF", fontSize: 18, fontWeight: "700" },
  secondaryButton: {
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: "center",
    borderWidth: 2,
  },
  secondaryButtonText: { fontSize: 18, fontWeight: "700" },
});
