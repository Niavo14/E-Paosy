import { Ionicons } from "@expo/vector-icons";
import {
  useFocusEffect,
  useLocalSearchParams,
  useRouter,
  Href,
} from "expo-router";
import React, { useCallback, useState } from "react";
import {
  BackHandler,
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
import { localAuthService } from "../../src/services/localAuthService";
import { useAuthStore } from "../../src/store/useAuthStore";
import { useIsDarkMode } from "../../src/store/useThemeStore";

export default function SetGooglePasswordScreen() {
  const router = useRouter();
  const { returnTo } = useLocalSearchParams<{ returnTo?: string }>();
  const isDarkMode = useIsDarkMode();
  const theme = isDarkMode ? Colors.dark : Colors.light;
  const {
    success: showSuccess,
    error: showError,
    warning: showWarning,
  } = useModernAlert();

  const accountId = useAuthStore((state) => state.accountId);
  const username = useAuthStore((state) => state.username);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Empêche tout retour arrière (matériel ou logiciel)
  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => true;
      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        onBackPress,
      );
      return () => subscription.remove();
    }, []),
  );

  const handleSetPassword = async () => {
    if (!password || !confirmPassword) {
      showWarning("Champs requis", "Veuillez remplir tous les champs.");
      return;
    }
    if (password.length < 6) {
      showWarning("Mot de passe trop court", "Au moins 6 caractères requis.");
      return;
    }
    if (password !== confirmPassword) {
      showError("Erreur", "Les mots de passe ne correspondent pas.");
      return;
    }

    setIsLoading(true);
    try {
      await (localAuthService as any).setGooglePassword(accountId!, password);
      // Met à jour le store pour indiquer que le mot de passe est défini
      useAuthStore.getState().setAuth(accountId!, username!);
      showSuccess(
        "Mot de passe créé",
        "Votre mot de passe a été défini avec succès.",
      );

      // Redirection : si un paramètre returnTo est fourni, on y va, sinon dashboard
      if (returnTo) {
        router.replace(returnTo as Href);
      } else {
        router.replace("/(tabs)/dashboard");
      }
    } catch (e: any) {
      showError(
        "Erreur",
        e?.message || "Impossible de définir le mot de passe.",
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
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <View
              style={[
                styles.iconContainer,
                { backgroundColor: theme.primary + "15" },
              ]}
            >
              <Ionicons
                name="lock-closed-outline"
                size={40}
                color={theme.primary}
              />
            </View>
            <Text style={[styles.title, { color: theme.text }]}>
              Définir un mot de passe
            </Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              Votre compte a été créé via Google. Veuillez définir un mot de
              passe pour pouvoir vous connecter également avec vos identifiants.
            </Text>
          </View>

          <View
            style={[
              styles.form,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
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
                placeholderTextColor={theme.textTertiary}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                editable={!isLoading}
              />
              <TouchableOpacity onPress={() => setShowPassword((p) => !p)}>
                <Ionicons
                  name={showPassword ? "eye-off-outline" : "eye-outline"}
                  size={20}
                  color={theme.textSecondary}
                />
              </TouchableOpacity>
            </View>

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
                placeholderTextColor={theme.textTertiary}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showConfirmPassword}
                editable={!isLoading}
              />
              <TouchableOpacity
                onPress={() => setShowConfirmPassword((p) => !p)}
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
              onPress={handleSetPassword}
              disabled={isLoading}
            >
              <Ionicons
                name="shield-checkmark-outline"
                size={20}
                color="#FFFFFF"
              />
              <Text style={styles.buttonText}>
                {isLoading ? "Définition..." : "Définir le mot de passe"}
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
  header: { alignItems: "center", marginBottom: 34 },
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  title: { fontSize: 26, fontWeight: "700", textAlign: "center" },
  subtitle: { fontSize: 14, marginTop: 8, textAlign: "center", lineHeight: 20 },
  form: { borderRadius: 20, borderWidth: 1, padding: 20, elevation: 3 },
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
    marginTop: 8,
    elevation: 4,
  },
  buttonText: { color: "#FFFFFF", fontSize: 17, fontWeight: "700" },
});
