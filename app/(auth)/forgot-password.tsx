import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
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
import { otpService } from "../../src/services/otpService";
import { useIsDarkMode } from "../../src/store/useThemeStore";

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const isDarkMode = useIsDarkMode();
  const theme = isDarkMode ? Colors.dark : Colors.light;
  const { error: showError, success: showSuccess, warning: showWarning } = useModernAlert();

  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [showAccounts, setShowAccounts] = useState(false);

  const handleFindAccounts = async () => {
    if (!email.trim()) {
      showWarning("Email requis", "Veuillez entrer votre adresse email.");
      return;
    }

    setIsLoading(true);
    try {
      const foundAccounts = await localAuthService.findAccountsByEmail(email.trim());
      if (foundAccounts.length === 0) {
        showError("Email introuvable", "Aucun compte n'est associé à cet email.");
        return;
      }

      if (foundAccounts.length === 1) {
        // Un seul compte : on vérifie qu'il n'est pas Google
        if (foundAccounts[0].isGoogle) {
          showError(
            "Compte Google",
            "Ce compte utilise la connexion Google. Pas de mot de passe à réinitialiser.",
          );
          return;
        }
        // Envoi direct du code
        await otpService.sendOTP(email.trim(), foundAccounts[0].username);
        showSuccess("Code envoyé", `Un code a été envoyé à ${email}`);
        router.push({
          pathname: "/(auth)/reset-password",
          params: { email: email.trim(), accountId: foundAccounts[0].id },
        });
      } else {
        // Plusieurs comptes : afficher la liste pour choisir
        setAccounts(foundAccounts);
        setShowAccounts(true);
      }
    } catch (e: any) {
      showError("Erreur", e?.message || "Impossible de vérifier l'email.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectAccount = async (account: any) => {
    if (account.isGoogle) {
      showError(
        "Compte Google",
        "Ce compte utilise Google. Impossible de réinitialiser le mot de passe.",
      );
      return;
    }

    setIsLoading(true);
    try {
      await otpService.sendOTP(email.trim(), account.username);
      showSuccess("Code envoyé", `Un code a été envoyé à ${email}`);
      router.push({
        pathname: "/(auth)/reset-password",
        params: { email: email.trim(), accountId: account.id },
      });
    } catch (e: any) {
      showError("Erreur", e?.message || "Impossible d'envoyer le code.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.content}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={theme.primary} />
          </TouchableOpacity>

          <View style={styles.header}>
            <View style={[styles.iconContainer, { backgroundColor: theme.primary + "15" }]}>
              <Ionicons name="lock-open-outline" size={40} color={theme.primary} />
            </View>
            <Text style={[styles.title, { color: theme.text }]}>Mot de passe oublié</Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              Entrez votre email pour retrouver vos comptes
            </Text>
          </View>

          <View style={[styles.form, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={[styles.inputContainer, { backgroundColor: theme.backgroundSecondary, borderColor: theme.border }]}>
              <Ionicons name="mail-outline" size={20} color={theme.textSecondary} style={styles.icon} />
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

            <TouchableOpacity
              style={[styles.button, { backgroundColor: theme.primary }, isLoading && { opacity: 0.7 }]}
              onPress={handleFindAccounts}
              disabled={isLoading}
            >
              <Ionicons name="search-outline" size={20} color="#FFFFFF" />
              <Text style={styles.buttonText}>
                {isLoading ? "Recherche..." : "Rechercher les comptes"}
              </Text>
            </TouchableOpacity>

            {showAccounts && (
              <View style={{ marginTop: 16 }}>
                <Text style={[styles.subtitle, { color: theme.text, marginBottom: 12 }]}>
                  Sélectionnez le compte à réinitialiser :
                </Text>
                {accounts.map((account) => (
                  <TouchableOpacity
                    key={account.id}
                    style={[
                      styles.accountItem,
                      { backgroundColor: theme.backgroundSecondary, borderColor: theme.border },
                      account.isGoogle && { opacity: 0.5 },
                    ]}
                    onPress={() => handleSelectAccount(account)}
                    disabled={account.isGoogle}
                  >
                    <Ionicons
                      name={account.isGoogle ? "logo-google" : "person-outline"}
                      size={20}
                      color={account.isGoogle ? "#4285F4" : theme.primary}
                    />
                    <Text style={[styles.accountUsername, { color: theme.text }]}>
                      {account.username}
                    </Text>
                    {account.isGoogle && (
                      <Text style={[styles.googleBadge, { color: theme.textSecondary }]}>
                        (Google)
                      </Text>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            )}

            <TouchableOpacity onPress={() => router.back()} style={styles.linkButton}>
              <Text style={[styles.linkText, { color: theme.textSecondary }]}>
                Retour à la{" "}
                <Text style={[styles.linkHighlight, { color: theme.primary }]}>connexion</Text>
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// Styles (ajouter aux styles existants)
const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, paddingHorizontal: 24 },
  scrollContent: { flexGrow: 1, justifyContent: "center", paddingBottom: 40 },
  backButton: { alignSelf: "flex-start", marginBottom: 16, paddingVertical: 8, paddingRight: 8 },
  header: { alignItems: "center", marginBottom: 34 },
  iconContainer: { width: 100, height: 100, borderRadius: 25, justifyContent: "center", alignItems: "center", marginBottom: 16 },
  title: { fontSize: 28, fontWeight: "700", textAlign: "center" },
  subtitle: { fontSize: 14, marginTop: 8, textAlign: "center", lineHeight: 20 },
  form: { width: "100%", borderRadius: 20, borderWidth: 1, padding: 20, elevation: 3 },
  inputContainer: { flexDirection: "row", alignItems: "center", borderRadius: 14, paddingHorizontal: 16, marginBottom: 16, borderWidth: 1, height: 56 },
  icon: { marginRight: 12 },
  input: { flex: 1, fontSize: 16 },
  button: { borderRadius: 14, height: 56, justifyContent: "center", alignItems: "center", flexDirection: "row", gap: 10, marginTop: 8, elevation: 4 },
  buttonText: { color: "#FFFFFF", fontSize: 17, fontWeight: "700" },
  linkButton: { marginTop: 24, alignItems: "center" },
  linkText: { fontSize: 14 },
  linkHighlight: { fontWeight: "700" },
  // Nouveaux styles
  accountItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  accountUsername: {
    fontSize: 16,
    fontWeight: "600",
    flex: 1,
  },
  googleBadge: {
    fontSize: 13,
    fontStyle: "italic",
  },
});