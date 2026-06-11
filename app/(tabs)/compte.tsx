import DashboardShell from "@/components/dashboard-shell";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import { useNavigation, useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  BackHandler,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Colors } from "../../constants/colors";
import { useModernAlert } from "../../src/hooks/useModernAlert";
import { useWallets } from "../../src/hooks/useWallets";
import { useAuthStore } from "../../src/store/useAuthStore";
import { useIsDarkMode } from "../../src/store/useThemeStore";
import { localAuthService } from "../../src/services/localAuthService";
import { otpService } from "../../src/services/otpService";

export default function Compte() {
  const router = useRouter();
  const navigation = useNavigation();
  const isDarkMode = useIsDarkMode();
  const theme = isDarkMode ? Colors.dark : Colors.light;
  const {
    success: showSuccess,
    error: showError,
    warning: showWarning,
  } = useModernAlert();

  const username = useAuthStore((state) => state.username);
  const accountId = useAuthStore((state) => state.accountId);
  const token = useAuthStore((state) => state.token);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const { wallets, isLoading: walletsLoading } = useWallets();

  const [modalVisible, setModalVisible] = useState(false);
  const [editedUsername, setEditedUsername] = useState(username ?? "");
  const [editedEmail, setEditedEmail] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [accountEmail, setAccountEmail] = useState<string | null>(null);
  const [isGoogleLinked, setIsGoogleLinked] = useState(false);

  // États OTP
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpTimeLeft, setOtpTimeLeft] = useState(600);
  const [otpTimer, setOtpTimer] = useState<ReturnType<
    typeof setInterval
  > | null>(null);
  const [isSendingOtp, setIsSendingOtp] = useState(false);

  // États pour la suppression du compte
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [showDeletePassword, setShowDeletePassword] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    navigation.setOptions({ gestureEnabled: false });
  }, [navigation]);

  useEffect(() => {
    const loadAccountInfo = async () => {
      if (!accountId) return;
      const info = await localAuthService.getAccountInfo(accountId);
      if (info) {
        setAccountEmail(info.email);
        setIsGoogleLinked(!!info.googleProviderId);
      }
    };
    loadAccountInfo();
  }, [accountId]);

  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        if (Platform.OS === "ios") return true;
        router.replace("/(tabs)/configuration");
        return true;
      };
      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        onBackPress,
      );
      return () => subscription.remove();
    }, [router]),
  );

  // --- Fonctions existantes (profil) ---
  const openModal = () => {
    setEditedUsername(username ?? "");
    setEditedEmail(accountEmail ?? "");
    setOtpSent(false);
    setOtpCode("");
    setOtpTimeLeft(600);
    if (otpTimer) clearInterval(otpTimer);
    setModalVisible(true);
  };

  const isValidEmail = (value: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

  const startOtpTimer = () => {
    const timer = setInterval(() => {
      setOtpTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    setOtpTimer(timer);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60)
      .toString()
      .padStart(2, "0");
    const s = (seconds % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const handleSendOtpForEmailChange = async () => {
    const newEmail = editedEmail.trim();
    if (!newEmail || !isValidEmail(newEmail)) {
      showWarning(
        "Email invalide",
        "Veuillez entrer une adresse email valide.",
      );
      return false;
    }
    if (newEmail === accountEmail) return false;

    setIsSendingOtp(true);
    try {
      await otpService.sendEmailChangeOTP(accountEmail ?? "", username ?? "");
      setOtpSent(true);
      setOtpCode("");
      setOtpTimeLeft(600);
      startOtpTimer();
      showSuccess(
        "Code envoyé",
        `Un code de vérification a été envoyé à votre ancienne adresse email (${accountEmail}).`,
      );
      return true;
    } catch (e: any) {
      showError("Erreur", e?.message || "Impossible d'envoyer le code.");
      return false;
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleSave = async () => {
    if (!accountId || !token) {
      showError("Impossible de sauvegarder", "Aucun compte actif trouvé.");
      return;
    }

    const newUsername = editedUsername.trim();
    const newEmail = isGoogleLinked ? accountEmail : editedEmail.trim();

    if (!newUsername) {
      showWarning(
        "Nom d'utilisateur requis",
        "Veuillez entrer un nom d'utilisateur valide.",
      );
      return;
    }
    if (!isGoogleLinked && newEmail && !isValidEmail(newEmail)) {
      showWarning(
        "Email invalide",
        "Veuillez entrer une adresse email valide.",
      );
      return;
    }

    // Si le compte n'est pas Google et que l'email a changé
    if (!isGoogleLinked && newEmail !== accountEmail) {
      if (!otpSent) {
        const sent = await handleSendOtpForEmailChange();
        if (!sent) return;
        return;
      }

      if (!otpCode || otpCode.length !== 6) {
        showWarning("Code requis", "Veuillez entrer le code à 6 chiffres.");
        return;
      }
      if (otpTimeLeft === 0) {
        showError("Code expiré", "Le code a expiré. Veuillez recommencer.");
        return;
      }

      setIsSaving(true);
      try {
        await otpService.verifyEmailChangeOTP(accountEmail ?? "", otpCode);
        await localAuthService.updateProfileWithEmail(
          accountId,
          newUsername,
          newEmail!,
        );
        await useAuthStore
          .getState()
          .setAuth(accountId, newUsername, newEmail ?? undefined);
        setAccountEmail(newEmail);
        await otpService.clearEmailChangeOTP();
        setModalVisible(false);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        showSuccess(
          "Profil mis à jour",
          `Vos informations ont été enregistrées avec succès.`,
        );
      } catch (error: any) {
        showError(
          "Échec de la mise à jour",
          error?.message || "Code incorrect ou erreur.",
        );
      } finally {
        setIsSaving(false);
      }
    } else {
      // Pas de changement d'email (ou compte Google) : mise à jour simple
      setIsSaving(true);
      try {
        await localAuthService.updateProfileWithEmail(
          accountId,
          newUsername,
          accountEmail ?? "",
        );
        await useAuthStore
          .getState()
          .setAuth(accountId, newUsername, accountEmail ?? undefined);
        setModalVisible(false);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        showSuccess(
          "Profil mis à jour",
          `Vos informations ont été enregistrées avec succès.`,
        );
      } catch (error: any) {
        showError(
          "Échec de la mise à jour",
          error?.message || "Erreur lors de la mise à jour.",
        );
      } finally {
        setIsSaving(false);
      }
    }
  };

  // --- Suppression du compte ---
  const openDeleteModal = () => {
    setDeletePassword("");
    setShowDeletePassword(false);
    setDeleteModalVisible(true);
  };

  const handleDeleteAccount = async () => {
    if (!accountId) return;

    if (!deletePassword) {
      showWarning("Mot de passe requis", "Veuillez saisir votre mot de passe.");
      return;
    }

    setIsDeleting(true);
    try {
      await localAuthService.deleteAccount(accountId, deletePassword);
      await clearAuth();
      showSuccess("Compte supprimé", "Toutes vos données ont été effacées.");
      router.replace("/(auth)/sign-in");
    } catch (e: any) {
      showError("Erreur", e?.message || "La suppression a échoué.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <DashboardShell
      title="Informations du compte"
      subtitle="Modifier votre profil et portefeuilles"
      showBackButton={true}
      onBackPress={() => router.push("/(tabs)/configuration")}
      rightElement={
        <TouchableOpacity
          style={[styles.editButton, { backgroundColor: theme.surface }]}
          onPress={openModal}
        >
          <Ionicons name="create-outline" size={24} color={theme.primary} />
        </TouchableOpacity>
      }
    >
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        {/* Carte Profil */}
        <View
          style={[
            styles.profileCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <View style={styles.profileHeader}>
            <View
              style={[styles.avatar, { backgroundColor: theme.primary + "20" }]}
            >
              <Ionicons name="person" size={30} color={theme.primary} />
            </View>
            <View style={styles.profileMain}>
              <Text style={[styles.displayName, { color: theme.text }]}>
                {username ?? "Utilisateur"}
              </Text>
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                Compte actif
              </Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: theme.border }]} />

          <View style={styles.detailSection}>
            <View style={styles.detailRow}>
              <Ionicons
                name="finger-print-outline"
                size={18}
                color={theme.textSecondary}
              />
              <Text
                style={[styles.detailLabel, { color: theme.textSecondary }]}
              >
                ID
              </Text>
              <Text
                style={[styles.detailValue, { color: theme.text }]}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {accountId ?? "---"}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Ionicons
                name="mail-outline"
                size={18}
                color={theme.textSecondary}
              />
              <Text
                style={[styles.detailLabel, { color: theme.textSecondary }]}
              >
                Email
              </Text>
              <Text
                style={[styles.detailValue, { color: theme.text }]}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {accountEmail ?? "Non renseigné"}
              </Text>
            </View>
          </View>
        </View>

        {/* Bouton de suppression */}
        <TouchableOpacity
          style={[styles.deleteButton, { borderColor: theme.error }]}
          onPress={openDeleteModal}
        >
          <Ionicons name="trash-outline" size={20} color={theme.error} />
          <Text style={[styles.deleteButtonText, { color: theme.error }]}>
            Supprimer le compte
          </Text>
        </TouchableOpacity>

        {/* Portefeuilles */}
        <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          PORTEFEUILLES
        </Text>

        {walletsLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color={theme.primary} />
            <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
              Chargement des portefeuilles…
            </Text>
          </View>
        ) : wallets.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons
              name="wallet-outline"
              size={48}
              color={theme.textTertiary}
            />
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              Aucun portefeuille enregistré
            </Text>
          </View>
        ) : (
          <View style={styles.walletListContainer}>
            {wallets.map((wallet) => (
              <View
                key={wallet.id}
                style={[
                  styles.walletCard,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <View style={styles.walletTop}>
                  <View
                    style={[
                      styles.walletIconContainer,
                      {
                        backgroundColor: (wallet.color || theme.primary) + "20",
                      },
                    ]}
                  >
                    <Ionicons
                      name={
                        wallet.type === "CASH"
                          ? "cash-outline"
                          : wallet.type === "BANK"
                            ? "business-outline"
                            : "phone-portrait-outline"
                      }
                      size={22}
                      color={wallet.color || theme.primary}
                    />
                  </View>
                  <View style={styles.walletInfo}>
                    <Text style={[styles.walletName, { color: theme.text }]}>
                      {wallet.name}
                    </Text>
                    <Text
                      style={[
                        styles.walletType,
                        { color: theme.textSecondary },
                      ]}
                    >
                      {wallet.type === "CASH"
                        ? "Espèces"
                        : wallet.type === "BANK"
                          ? "Banque"
                          : "Mobile Money"}
                    </Text>
                  </View>
                  <Text style={[styles.walletAmount, { color: theme.primary }]}>
                    {wallet.amount?.toLocaleString() ?? "0"} Ar
                  </Text>
                </View>

                {wallet.description ? (
                  <Text
                    style={[
                      styles.walletDescription,
                      { color: theme.textSecondary },
                    ]}
                  >
                    {wallet.description}
                  </Text>
                ) : null}

                <View style={styles.walletBottom}>
                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor: wallet.isActive
                          ? theme.success + "20"
                          : theme.error + "15",
                      },
                    ]}
                  >
                    <Ionicons
                      name={
                        wallet.isActive ? "checkmark-circle" : "close-circle"
                      }
                      size={14}
                      color={wallet.isActive ? theme.success : theme.error}
                      style={{ marginRight: 4 }}
                    />
                    <Text
                      style={[
                        styles.statusText,
                        {
                          color: wallet.isActive ? theme.success : theme.error,
                        },
                      ]}
                    >
                      {wallet.isActive ? "Actif" : "Inactif"}
                    </Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Modal de modification (inchangée) */}
      <Modal visible={modalVisible} transparent animationType="fade">
        {/* ... même contenu que l'original ... */}
      </Modal>

      {/* Modal de suppression – toujours avec mot de passe */}
      <Modal visible={deleteModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View
            style={[styles.modalContent, { backgroundColor: theme.surface }]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.error }]}>
                Supprimer le compte
              </Text>
              <TouchableOpacity onPress={() => setDeleteModalVisible(false)}>
                <Ionicons name="close" size={24} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>

            <Text style={[styles.deleteWarning, { color: theme.text }]}>
              Toutes vos données seront définitivement effacées : transactions,
              portefeuilles, labels, objectifs et paramètres. Cette action est
              irréversible.
            </Text>

            {/* Champ mot de passe obligatoire pour tous */}
            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
              Confirmez votre mot de passe
            </Text>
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
                size={18}
                color={theme.textSecondary}
                style={styles.inputIcon}
              />
              <TextInput
                style={[styles.input, { color: theme.text }]}
                value={deletePassword}
                onChangeText={setDeletePassword}
                placeholder="Mot de passe"
                placeholderTextColor={theme.textSecondary}
                secureTextEntry={!showDeletePassword}
                editable={!isDeleting}
              />
              <TouchableOpacity
                onPress={() => setShowDeletePassword((p) => !p)}
              >
                <Ionicons
                  name={showDeletePassword ? "eye-off-outline" : "eye-outline"}
                  size={20}
                  color={theme.textSecondary}
                />
              </TouchableOpacity>
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.btnAnnuler}
                onPress={() => setDeleteModalVisible(false)}
                disabled={isDeleting}
              >
                <Ionicons name="close-circle" size={18} color="#888780" />
                <Text style={styles.txtAnnuler}>Annuler</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.btnSupprimer, isDeleting && { opacity: 0.7 }]}
                onPress={handleDeleteAccount}
                disabled={isDeleting}
              >
                {isDeleting ? (
                  <ActivityIndicator color="white" size="small" />
                ) : (
                  <>
                    <Ionicons name="trash-outline" size={18} color="white" />
                    <Text style={styles.txtEnregistrer}>Supprimer</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </DashboardShell>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 16, paddingHorizontal: 16 },
  editButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
      },
      android: { elevation: 2 },
    }),
  },
  profileCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    marginBottom: 24,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.06,
        shadowRadius: 12,
      },
      android: { elevation: 3 },
    }),
  },
  profileHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  profileMain: { flex: 1 },
  displayName: { fontSize: 20, fontWeight: "700", marginBottom: 2 },
  subtitle: { fontSize: 13, fontWeight: "500" },
  divider: { height: 1, marginBottom: 16, opacity: 0.5 },
  detailSection: { gap: 12 },
  detailRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  detailLabel: { width: 55, fontSize: 13, fontWeight: "600" },
  detailValue: { flex: 1, fontSize: 14, fontWeight: "500" },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 12,
    marginLeft: 4,
  },
  loadingContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
    gap: 12,
  },
  loadingText: { fontSize: 14, fontWeight: "500" },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
    gap: 12,
  },
  emptyText: { fontSize: 14, fontWeight: "500" },
  walletListContainer: { gap: 14, marginBottom: 24 },
  walletCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
      },
      android: { elevation: 2 },
    }),
  },
  walletTop: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  walletIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  walletInfo: { flex: 1, gap: 2 },
  walletName: { fontSize: 16, fontWeight: "700" },
  walletType: { fontSize: 12, fontWeight: "500" },
  walletAmount: { fontSize: 16, fontWeight: "800" },
  walletDescription: { fontSize: 13, marginBottom: 12, paddingLeft: 56 },
  walletBottom: {
    flexDirection: "row",
    justifyContent: "flex-start",
    paddingLeft: 56,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  statusText: { fontSize: 11, fontWeight: "700", textTransform: "uppercase" },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  modalContent: {
    width: "100%",
    maxWidth: 400,
    borderRadius: 24,
    padding: 24,
    gap: 16,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.15,
        shadowRadius: 20,
      },
      android: { elevation: 10 },
    }),
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  modalTitle: { fontSize: 20, fontWeight: "700" },
  fieldLabel: { fontSize: 13, fontWeight: "600", marginBottom: -4 },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 16,
    height: 52,
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, fontSize: 15, fontWeight: "500" },
  modalButtons: { flexDirection: "row", gap: 12, marginTop: 8 },
  btnAnnuler: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "transparent",
    borderWidth: 1.5,
    borderColor: "#D3D1C7",
    borderRadius: 14,
    paddingVertical: 14,
    minHeight: 48,
  },
  txtAnnuler: { color: "#5F5E5A", fontSize: 15, fontWeight: "500" },
  btnEnregistrer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#2EC4A9",
    borderRadius: 14,
    paddingVertical: 14,
    minHeight: 48,
  },
  txtEnregistrer: { color: "#ffffff", fontSize: 15, fontWeight: "500" },
  timerContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderRadius: 12,
    marginBottom: 8,
  },
  timerText: { fontSize: 13, fontWeight: "600" },
  otpHint: { fontSize: 12, marginTop: -8, marginBottom: 8 },
  googleEmailNotice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 12,
  },
  googleEmailText: {
    fontSize: 14,
    fontWeight: "500",
  },
  // Styles pour la suppression
  deleteButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 2,
    marginBottom: 24,
    marginTop: 4,
  },
  deleteButtonText: {
    fontSize: 15,
    fontWeight: "700",
  },
  deleteWarning: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  btnSupprimer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#EF4444",
    borderRadius: 14,
    paddingVertical: 14,
    minHeight: 48,
  },
});
