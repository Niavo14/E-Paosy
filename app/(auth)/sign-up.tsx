import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  BackHandler,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Colors } from "../../constants/colors";
import { useModernAlert } from "../../src/hooks/useModernAlert";
import { fingerprintlocalAuthService } from "../../src/services/fingerprintAuthService";
import { localAuthService } from "../../src/services/localAuthService";
import { useAuthStore } from "../../src/store/useAuthStore";
import { useIsDarkMode } from "../../src/store/useThemeStore";

const logoEpaosy = require("../../assets/images/logo-e-paosy.png");

export default function SignUpScreen() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState(""); // 👈 nouveau
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);
  const isDarkMode = useIsDarkMode();
  const theme = isDarkMode ? Colors.dark : Colors.light;
  const {
    error: showError,
    success: showSuccess,
    warning: showWarning,
    show,
  } = useModernAlert();

  useFocusEffect(
    React.useCallback(() => {
      const onBackPress = () => {
        router.push("/(tabs)");
        return true;
      };
      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        onBackPress,
      );
      return () => subscription.remove();
    }, [router]),
  );

  const isValidEmail = (value: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

  const handleSignup = async () => {
    // ✅ Validations
    if (
      !username.trim() ||
      !email.trim() ||
      !password.trim() ||
      !confirmPassword.trim()
    ) {
      showWarning("Champs requis", "Veuillez remplir tous les champs.");
      return;
    }
    if (!isValidEmail(email)) {
      showError("Email invalide", "Veuillez entrer une adresse email valide.");
      return;
    }
    if (password !== confirmPassword) {
      showError(
        "Mot de passe invalide",
        "Les mots de passe ne correspondent pas.",
      );
      return;
    }

    setIsLoading(true);
    try {
      // ✅ Passe l'email à signUp
      await localAuthService.signUp(username, password, email);
      const account = await localAuthService.signIn(username, password);
      await setAuth(account.id, account.username);
      showSuccess("Bienvenue !", `Bienvenue ${account.username} !`);

      show({
        title: "Compte créé !",
        message:
          "Souhaitez-vous associer votre empreinte digitale à ce compte pour une connexion plus rapide ?",
        type: "confirm",
        buttons: [
          {
            text: "Non, merci",
            style: "cancel",
            onPress: () => router.replace("/(tabs)/dashboard"),
          },
          {
            text: "Oui",
            onPress: async () => {
              const result =
                await fingerprintlocalAuthService.enrollFingerprint({
                  username,
                  password,
                });
              if (result.success) {
                if (result.replaced) {
                  showSuccess(
                    "Empreinte remplacée",
                    "Votre empreinte a été associée à ce nouveau compte.",
                  );
                } else {
                  showSuccess(
                    "Empreinte associée",
                    "Votre empreinte a été associée à votre compte.",
                  );
                }
                router.replace("/(tabs)/dashboard");
              } else if (result.error?.includes("déjà associée")) {
                show({
                  title: "Empreinte déjà associée",
                  message:
                    result.error + " Voulez-vous remplacer cette association ?",
                  type: "confirm",
                  buttons: [
                    {
                      text: "Annuler",
                      style: "cancel",
                      onPress: () => router.replace("/(tabs)/dashboard"),
                    },
                    {
                      text: "Remplacer",
                      onPress: async () => {
                        const replaceResult =
                          await fingerprintlocalAuthService.enrollFingerprint(
                            { username, password },
                            true,
                          );
                        if (replaceResult.success) {
                          showSuccess(
                            "Empreinte remplacée",
                            "Votre empreinte a été associée à ce nouveau compte.",
                          );
                        } else {
                          showWarning(
                            "Échec",
                            replaceResult.error ||
                              "Impossible de remplacer l'empreinte.",
                          );
                        }
                        router.replace("/(tabs)/dashboard");
                      },
                    },
                  ],
                });
              } else {
                showWarning(
                  "Empreinte non associée",
                  result.error || "Impossible d'associer l'empreinte.",
                );
                router.replace("/(tabs)/dashboard");
              }
            },
          },
        ],
      });
    } catch (error: any) {
      showError(
        "Erreur d'inscription",
        error?.message ||
          "Une erreur est survenue lors de la création du compte.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.content}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color={theme.primary} />
          </TouchableOpacity>

          <View style={styles.header}>
            <View
              style={[
                styles.logoPlaceholder,
                { backgroundColor: theme.primary + "15" },
              ]}
            >
              <Image
                source={logoEpaosy}
                style={styles.logoImage}
                resizeMode="contain"
              />
            </View>
            <Text style={[styles.appName, { color: theme.primary }]}>
              E-PAOSY
            </Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              Gérez vos finances intelligemment
            </Text>
          </View>

          <View
            style={[
              styles.form,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.label, { color: theme.text }]}>
              Créer un compte
            </Text>

            {/* Nom d'utilisateur */}
            <View
              style={[
                styles.inputContainer,
                {
                  backgroundColor: theme.backgroundSecondary,
                  borderColor: theme.border,
                },
              ]}
            >
              <Ionicons
                name="person-outline"
                size={20}
                color={theme.textSecondary}
                style={styles.icon}
              />
              <TextInput
                placeholder="Nom d'utilisateur"
                style={[styles.input, { color: theme.text }]}
                placeholderTextColor={theme.textTertiary}
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                editable={!isLoading}
              />
            </View>

            {/* ✅ Email */}
            <View
              style={[
                styles.inputContainer,
                {
                  backgroundColor: theme.backgroundSecondary,
                  borderColor: theme.border,
                },
              ]}
            >
              <Ionicons
                name="mail-outline"
                size={20}
                color={theme.textSecondary}
                style={styles.icon}
              />
              <TextInput
                placeholder="Adresse email"
                style={[styles.input, { color: theme.text }]}
                placeholderTextColor={theme.textTertiary}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                editable={!isLoading}
              />
            </View>

            {/* Mot de passe */}
            <View
              style={[
                styles.inputContainer,
                {
                  backgroundColor: theme.backgroundSecondary,
                  borderColor: theme.border,
                },
              ]}
            >
              <Ionicons
                name="lock-closed-outline"
                size={20}
                color={theme.textSecondary}
                style={styles.icon}
              />
              <TextInput
                placeholder="Mot de passe"
                style={[styles.input, { color: theme.text }]}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                placeholderTextColor={theme.textTertiary}
                editable={!isLoading}
              />
              <TouchableOpacity
                onPress={() => setShowPassword((prev) => !prev)}
              >
                <Ionicons
                  name={showPassword ? "eye-off-outline" : "eye-outline"}
                  size={20}
                  color={theme.textSecondary}
                />
              </TouchableOpacity>
            </View>

            {/* Confirmer mot de passe */}
            <View
              style={[
                styles.inputContainer,
                {
                  backgroundColor: theme.backgroundSecondary,
                  borderColor: theme.border,
                },
              ]}
            >
              <Ionicons
                name="checkmark-circle-outline"
                size={20}
                color={theme.textSecondary}
                style={styles.icon}
              />
              <TextInput
                placeholder="Confirmer le mot de passe"
                style={[styles.input, { color: theme.text }]}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showConfirmPassword}
                placeholderTextColor={theme.textTertiary}
                editable={!isLoading}
              />
              <TouchableOpacity
                onPress={() => setShowConfirmPassword((prev) => !prev)}
              >
                <Ionicons
                  name={showConfirmPassword ? "eye-off-outline" : "eye-outline"}
                  size={20}
                  color={theme.textSecondary}
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[
                styles.button,
                { backgroundColor: theme.primary },
                isLoading && { opacity: 0.7 },
              ]}
              onPress={handleSignup}
              disabled={isLoading}
            >
              <Text style={styles.buttonText}>
                {isLoading ? "Chargement..." : "Commencer"}
              </Text>
              {!isLoading && (
                <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => router.push("/(auth)/sign-in")}
              style={styles.linkButton}
            >
              <Text style={[styles.linkText, { color: theme.textSecondary }]}>
                Déjà un compte ?{" "}
                <Text style={[styles.linkHighlight, { color: theme.primary }]}>
                  Se connecter
                </Text>
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, paddingHorizontal: 24 },
  scrollContent: { flexGrow: 1, justifyContent: "center", paddingBottom: 40 },
  backButton: {
    alignSelf: "flex-start",
    marginBottom: 16,
    paddingVertical: 8,
    paddingRight: 8,
  },
  header: { alignItems: "center", marginBottom: 34 },
  logoPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
    overflow: "hidden",
  },
  logoImage: { width: "80%", height: "80%", borderRadius: 25 },
  appName: { fontSize: 32, fontWeight: "700", letterSpacing: 2 },
  subtitle: { fontSize: 15, marginTop: 8 },
  form: {
    width: "100%",
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    elevation: 3,
  },
  label: { fontSize: 22, fontWeight: "600", marginBottom: 24 },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    paddingHorizontal: 16,
    marginBottom: 16,
    borderWidth: 1,
    height: 56,
  },
  icon: { marginRight: 12 },
  input: { flex: 1, fontSize: 16, marginRight: 8 },
  button: {
    borderRadius: 14,
    height: 56,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    marginTop: 16,
    elevation: 4,
  },
  buttonText: { color: "#FFFFFF", fontSize: 17, fontWeight: "700" },
  linkButton: { marginTop: 28, alignItems: "center" },
  linkText: { fontSize: 14 },
  linkHighlight: { fontWeight: "700" },
});
