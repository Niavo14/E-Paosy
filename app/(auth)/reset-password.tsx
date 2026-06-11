import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  KeyboardAvoidingView, Platform, ScrollView,
  StyleSheet, Text, TextInput, TouchableOpacity, View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "../../constants/colors";
import { useModernAlert } from "../../src/hooks/useModernAlert";
import { localAuthService } from "../../src/services/localAuthService";
import { otpService } from "../../src/services/otpService";
import { useIsDarkMode } from "../../src/store/useThemeStore";

export default function ResetPasswordScreen() {
  const router = useRouter();
  const { email, accountId } = useLocalSearchParams<{ email: string; accountId: string }>();
  const isDarkMode = useIsDarkMode();
  const theme = isDarkMode ? Colors.dark : Colors.light;
  const { error: showError, success: showSuccess, warning: showWarning } = useModernAlert();

  const [step, setStep] = useState<"otp" | "password">("otp");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [timeLeft, setTimeLeft] = useState(600);

  // Compte à rebours
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) { clearInterval(timer); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, "0");
    const s = (seconds % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const handleVerifyOTP = async () => {
    if (!otp.trim() || otp.length !== 6) {
      showWarning("Code invalide", "Veuillez entrer le code à 6 chiffres.");
      return;
    }
    if (timeLeft === 0) {
      showError("Code expiré", "Le code a expiré. Veuillez recommencer.");
      return;
    }

    setIsLoading(true);
    try {
      await otpService.verifyOTP(email, otp);
      setStep("password");
    } catch (e: any) {
      showError("Erreur", e?.message || "Code incorrect.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!newPassword.trim() || !confirmPassword.trim()) {
      showWarning("Champs requis", "Veuillez remplir tous les champs.");
      return;
    }
    if (newPassword !== confirmPassword) {
      showError("Erreur", "Les mots de passe ne correspondent pas.");
      return;
    }
    if (newPassword.length < 6) {
      showWarning("Mot de passe trop court", "Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }

    setIsLoading(true);
    try {
      // Utilisation de la nouvelle méthode avec accountId
      await localAuthService.resetPasswordForAccount(accountId, newPassword);
      await otpService.clearOTP();

      showSuccess("Mot de passe réinitialisé", "Vous pouvez maintenant vous connecter avec votre nouveau mot de passe.");
      router.replace("/(auth)/sign-in");
    } catch (e: any) {
      showError("Erreur", e?.message || "Impossible de réinitialiser le mot de passe.");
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
              <Ionicons
                name={step === "otp" ? "keypad-outline" : "shield-checkmark-outline"}
                size={40}
                color={theme.primary}
              />
            </View>
            <Text style={[styles.title, { color: theme.text }]}>
              {step === "otp" ? "Vérification" : "Nouveau mot de passe"}
            </Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              {step === "otp"
                ? `Code envoyé à ${email}`
                : "Choisissez un nouveau mot de passe sécurisé"
              }
            </Text>
          </View>

          <View style={[styles.form, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            {step === "otp" ? (
              <>
                {/* Timer */}
                <View style={[styles.timerContainer, { backgroundColor: timeLeft < 60 ? "#FEE2E2" : theme.primary + "15" }]}>
                  <Ionicons name="time-outline" size={18} color={timeLeft < 60 ? "#EF4444" : theme.primary} />
                  <Text style={[styles.timerText, { color: timeLeft < 60 ? "#EF4444" : theme.primary }]}>
                    Expire dans {formatTime(timeLeft)}
                  </Text>
                </View>

                {/* Input OTP */}
                <View style={[styles.inputContainer, { backgroundColor: theme.backgroundSecondary, borderColor: theme.border }]}>
                  <Ionicons name="keypad-outline" size={20} color={theme.textSecondary} style={styles.icon} />
                  <TextInput
                    placeholder="Code à 6 chiffres"
                    style={[styles.input, { color: theme.text }]}
                    placeholderTextColor={theme.textTertiary}
                    value={otp}
                    onChangeText={setOtp}
                    keyboardType="number-pad"
                    maxLength={6}
                    editable={!isLoading}
                  />
                </View>

                <TouchableOpacity
                  style={[styles.button, { backgroundColor: theme.primary }, isLoading && { opacity: 0.7 }]}
                  onPress={handleVerifyOTP}
                  disabled={isLoading}
                >
                  <Ionicons name="checkmark-circle-outline" size={20} color="#FFFFFF" />
                  <Text style={styles.buttonText}>
                    {isLoading ? "Vérification..." : "Vérifier le code"}
                  </Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                {/* Nouveau mot de passe */}
                <View style={[styles.inputContainer, { backgroundColor: theme.backgroundSecondary, borderColor: theme.border }]}>
                  <Ionicons name="lock-closed-outline" size={20} color={theme.textSecondary} style={styles.icon} />
                  <TextInput
                    placeholder="Nouveau mot de passe"
                    style={[styles.input, { color: theme.text }]}
                    placeholderTextColor={theme.textTertiary}
                    value={newPassword}
                    onChangeText={setNewPassword}
                    secureTextEntry={!showPassword}
                    editable={!isLoading}
                  />
                  <TouchableOpacity onPress={() => setShowPassword((p) => !p)}>
                    <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={20} color={theme.textSecondary} />
                  </TouchableOpacity>
                </View>

                {/* Confirmer mot de passe */}
                <View style={[styles.inputContainer, { backgroundColor: theme.backgroundSecondary, borderColor: theme.border }]}>
                  <Ionicons name="checkmark-circle-outline" size={20} color={theme.textSecondary} style={styles.icon} />
                  <TextInput
                    placeholder="Confirmer le mot de passe"
                    style={[styles.input, { color: theme.text }]}
                    placeholderTextColor={theme.textTertiary}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    secureTextEntry={!showConfirmPassword}
                    editable={!isLoading}
                  />
                  <TouchableOpacity onPress={() => setShowConfirmPassword((p) => !p)}>
                    <Ionicons name={showConfirmPassword ? "eye-off-outline" : "eye-outline"} size={20} color={theme.textSecondary} />
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={[styles.button, { backgroundColor: theme.primary }, isLoading && { opacity: 0.7 }]}
                  onPress={handleResetPassword}
                  disabled={isLoading}
                >
                  <Ionicons name="shield-checkmark-outline" size={20} color="#FFFFFF" />
                  <Text style={styles.buttonText}>
                    {isLoading ? "Réinitialisation..." : "Réinitialiser"}
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// Styles identiques à l'ancienne version (à conserver)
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
  timerContainer: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 12, marginBottom: 16 },
  timerText: { fontSize: 14, fontWeight: "600" },
  inputContainer: { flexDirection: "row", alignItems: "center", borderRadius: 14, paddingHorizontal: 16, marginBottom: 16, borderWidth: 1, height: 56 },
  icon: { marginRight: 12 },
  input: { flex: 1, fontSize: 16, marginRight: 8 },
  button: { borderRadius: 14, height: 56, justifyContent: "center", alignItems: "center", flexDirection: "row", gap: 10, marginTop: 8, elevation: 4 },
  buttonText: { color: "#FFFFFF", fontSize: 17, fontWeight: "700" },
  linkButton: { marginTop: 24, alignItems: "center" },
  linkText: { fontSize: 14 },
  linkHighlight: { fontWeight: "700" },
});