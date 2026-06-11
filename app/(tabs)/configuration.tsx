import DashboardShell from "@/components/dashboard-shell";
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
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
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useColorScheme,
} from "react-native";
import { Colors } from "../../constants/colors";

import { useModernAlert } from "../../src/hooks/useModernAlert";
import { useWallets } from "../../src/hooks/useWallets";
import { useAuthStore } from "../../src/store/useAuthStore";

import { useCurrencyStore } from "../../src/store/useCurrencyStore";
import { useNotificationStore } from "../../src/store/useNotificationStore";
import { ThemeMode, useThemeStore } from "../../src/store/useThemeStore";

type ModalType = "currency" | "hour" | "theme" | "account";

export default function ConfigurationScreen() {
  const router = useRouter();
  const navigation = useNavigation();

  useEffect(() => {
    navigation.setOptions({ gestureEnabled: false });
  }, [navigation]);

  const themeMode = useThemeStore((state) => state.themeMode);
  const setThemeMode = useThemeStore((state) => state.setThemeMode);
  const systemColorScheme = useColorScheme() ?? "light";
  const isDarkMode =
    themeMode === "automatic"
      ? systemColorScheme === "dark"
      : themeMode === "dark";
  const theme = isDarkMode ? Colors.dark : Colors.light;

  const notifConfig = useNotificationStore();
  const currency = useCurrencyStore((state) => state.currency);
  const setCurrency = useCurrencyStore((state) => state.setCurrency);
  const username = useAuthStore((state) => state.username);
  const token = useAuthStore((state) => state.token);
  const accountId = useAuthStore((state) => state.accountId);
  const { wallets, isLoading: walletsLoading } = useWallets();

  const [modalVisible, setModalVisible] = useState(false);
  const [modalType, setModalType] = useState<ModalType>("currency");
  const [showNotifications, setShowNotifications] = useState(false);
  const [editedUsername, setEditedUsername] = useState(username ?? "");
  const [, setFingerprintAvailable] = useState(false);
  const [fingerprintEnrolled, setFingerprintEnrolled] = useState(false);

  // Delete account modal states
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showDeleteForm, setShowDeleteForm] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteConfirmPassword, setDeleteConfirmPassword] = useState("");
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [showDeletePassword, setShowDeletePassword] = useState(false);
  const [showDeleteConfirmPassword, setShowDeleteConfirmPassword] =
    useState(false);

  // Custom input states
  // Clock states for hour modal
  const [clockTime, setClockTime] = useState(new Date());

  useEffect(() => {
    setEditedUsername(username ?? "");
  }, [username]);

  // Check fingerprint status
  useEffect(() => {
    const checkFingerprintStatus = async () => {
      const { fingerprintlocalAuthService } =
        await import("../../src/services/fingerprintAuthService");
      const available = await fingerprintlocalAuthService.isAvailable();
      const enrolled = await fingerprintlocalAuthService.hasStoredCredentials();
      setFingerprintAvailable(available);
      setFingerprintEnrolled(enrolled);
    };
    checkFingerprintStatus();
  }, []);

  // Load auth state on focus
  useFocusEffect(
    useCallback(() => {
      useAuthStore.getState().loadStorage();
    }, []),
  );

  // Navigation & biometric
  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        if (Platform.OS === "ios") {
          return true;
        }
        router.replace("/(tabs)/dashboard");
        return true;
      };
      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        onBackPress,
      );
      return () => subscription.remove();
    }, [router]),
  );

  // Display helpers
  const {
    success: showSuccess,
    error: showError,
    warning: showWarning,
  } = useModernAlert();

  const hourLabel = `${String(notifConfig.notificationHour).padStart(2, "0")}:${String(notifConfig.notificationMinute).padStart(2, "0")}`;

  // Modal controls
  const openModal = (type: ModalType) => {
    if (type === "hour") {
      const now = new Date();
      now.setHours(
        notifConfig.notificationHour,
        notifConfig.notificationMinute,
        0,
        0,
      );
      setClockTime(now);
    }
    setModalType(type);
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
  };

  const saveAccountInfo = async () => {
    if (!accountId || !token) {
      showError("Impossible de sauvegarder", "Aucun compte actif trouvé.");
      return;
    }

    const newUsername = editedUsername.trim();
    if (!newUsername) {
      showWarning(
        "Nom d'utilisateur requis",
        "Veuillez entrer un nom d'utilisateur valide.",
      );
      return;
    }

    try {
      const { localAuthService } =
        await import("../../src/services/localAuthService");
      await localAuthService.updateProfile(accountId, newUsername);

      // Update local store
      await useAuthStore.getState().setAuth(accountId, newUsername);

      // If fingerprint is associated, update saved biometric username too
      if (fingerprintEnrolled) {
        const { fingerprintlocalAuthService } =
          await import("../../src/services/fingerprintAuthService");
        await fingerprintlocalAuthService.updateSavedUsername(newUsername);
      }

      showSuccess(
        "Profil mis à jour",
        `Bonjour ${newUsername}, votre nom d'utilisateur a été enregistré avec succès.`,
      );
      closeModal();
    } catch (error: any) {
      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        "Erreur lors de la mise à jour du profil.";
      showError("Échec de la mise à jour", errorMessage);
      console.error("Failed to update profile:", error);
    }
  };

  // Delete account handlers
  const handleDeleteAccountPress = () => {
    setShowDeleteConfirm(true);
  };

  const handleCancelDelete = () => {
    setShowDeleteConfirm(false);
  };

  const handleConfirmDelete = () => {
    setShowDeleteConfirm(false);
    setShowDeleteForm(true);
  };

  const handleCancelDeleteForm = () => {
    setShowDeleteForm(false);
    setDeletePassword("");
    setDeleteConfirmPassword("");
  };

  const handleSubmitDelete = async () => {
    if (!accountId || !token) {
      showError("Erreur", "Aucun compte actif trouvé.");
      return;
    }

    if (!deletePassword) {
      showWarning("Mot de passe requis", "Veuillez entrer votre mot de passe.");
      return;
    }

    if (deletePassword !== deleteConfirmPassword) {
      showWarning(
        "Erreur de confirmation",
        "Les deux mots de passe ne correspondent pas.",
      );
      return;
    }

    setDeleteLoading(true);
    try {
      const { localAuthService } =
        await import("../../src/services/localAuthService");
      await localAuthService.deleteAccount(accountId, deletePassword);

      // Clear local storage and redirect to sign-in
      await useAuthStore.getState().clearAuth();
      setShowDeleteForm(false);
      setDeletePassword("");
      setDeleteConfirmPassword("");

      showSuccess(
        "Compte supprimé",
        "Votre compte a été supprimé avec succès. Vous êtes maintenant déconnecté.",
      );

      router.replace("/(auth)/sign-in");
    } catch (error: any) {
      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        "Erreur lors de la suppression du compte.";
      showError("Échec de la suppression", errorMessage);
      console.error("Failed to delete account:", error);
    } finally {
      setDeleteLoading(false);
    }
  };

  // Custom validations - customHour removed, clock only

  // Standard selection
  const handleModalSelect = (item: string) => {
    switch (modalType) {
      case "currency":
        setCurrency(item as "MGA" | "USD" | "EURO");
        break;
      case "hour":
        notifConfig.setConfig({
          notificationHour: parseInt(item),
          notificationMinute: 0,
        });
        break;
      case "theme":
        setThemeMode(item as ThemeMode);
        break;
    }
    closeModal();
  };

  const getStandardOptions = (): string[] => {
    if (modalType === "hour") return []; // No list for hour - clock only
    switch (modalType) {
      case "currency":
        return ["MGA", "USD", "EURO"];
      case "theme":
        return ["automatic", "light", "dark"];
      default:
        return [];
    }
  };

  const getOptionLabel = (item: string): string => {
    switch (modalType) {
      case "hour":
        return `${String(item).padStart(2, "0")}:00`;
      case "theme":
        return item === "automatic"
          ? "Automatique"
          : item === "dark"
            ? "Sombre"
            : "Clair";
      default:
        return item;
    }
  };

  const getModalTitle = (): string => {
    switch (modalType) {
      case "currency":
        return "Choisir la devise";
      case "hour":
        return "🕐 Heure de notification";
      case "theme":
        return "🎨 Thème de l'application";
      case "account":
        return "Informations du compte";
      default:
        return "";
    }
  };

  const handleClockChange = (event: any, selectedTime?: Date) => {
    if (event.type === "dismissed") {
      // User cancelled/closed the picker on Android
      return;
    }
    if (selectedTime) {
      setClockTime(selectedTime);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      // NOTE: We do NOT auto-save here anymore. User must tap "Confirmer" to save.
    }
  };

  const handleClockConfirm = () => {
    const newHour = clockTime.getHours();
    const newMinute = clockTime.getMinutes();
    notifConfig.setConfig({
      notificationHour: newHour,
      notificationMinute: newMinute,
    });
    console.log(
      `[CONFIG] Heure de notification mise à jour: ${String(newHour).padStart(2, "0")}:${String(newMinute).padStart(2, "0")}`,
    );
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    closeModal();
  };

  // Theme options
  const themeOptions = [
    {
      key: "automatic",
      label: "Automatique",
      subtitle: "Suivre le système",
      icon: "contrast-outline",
    },
    {
      key: "light",
      label: "Clair",
      subtitle: "Thème lumineux",
      icon: "sunny-outline",
    },
    {
      key: "dark",
      label: "Sombre",
      subtitle: "Thème sombre",
      icon: "moon-outline",
    },
  ];

  const SettingItem = ({
    icon,
    title,
    subtitle,
    onPress,
    rightElement,
  }: any) => (
    <TouchableOpacity
      style={[
        styles.settingItem,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View
        style={[styles.settingIcon, { backgroundColor: theme.primary + "15" }]}
      >
        <Ionicons name={icon} size={20} color={theme.primary} />
      </View>
      <View style={styles.settingContent}>
        <Text style={[styles.settingTitle, { color: theme.text }]}>
          {title}
        </Text>
        {subtitle && (
          <Text
            style={[styles.settingSubtitle, { color: theme.textSecondary }]}
          >
            {subtitle}
          </Text>
        )}
      </View>
      {rightElement || (
        <Ionicons name="chevron-forward" size={20} color={theme.textTertiary} />
      )}
    </TouchableOpacity>
  );

  return (
    <DashboardShell
      title="Configuration"
      subtitle="Paramètres de votre compte"
      icon="options-outline"
    >
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        {/* APPAREIL */}
        <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          PARAMETRES
        </Text>
        <View style={styles.settingsGroup}>
          <SettingItem
            icon="person-circle"
            title="Informations du compte"
            subtitle="Modifier votre profil et portefeuilles"
            onPress={() => router.push("/(tabs)/compte")}
          />
          <SettingItem
            icon="moon"
            title="Thème"
            subtitle={
              themeMode === "automatic"
                ? "Automatique"
                : themeMode === "dark"
                  ? "Sombre"
                  : "Clair"
            }
            onPress={() => openModal("theme")}
          />
          <TouchableOpacity
            style={[
              styles.settingItem,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
            onPress={() => setShowNotifications(!showNotifications)}
          >
            <View
              style={[
                styles.settingIcon,
                { backgroundColor: theme.primary + "15" },
              ]}
            >
              <Ionicons name="notifications" size={20} color={theme.primary} />
            </View>
            <View style={styles.settingContent}>
              <Text style={[styles.settingTitle, { color: theme.text }]}>
                Notifications
              </Text>
              <Text
                style={[styles.settingSubtitle, { color: theme.textSecondary }]}
              >
                Personnalisez vos notifications
              </Text>
            </View>
            <Ionicons
              name={showNotifications ? "chevron-down" : "chevron-forward"}
              size={20}
              color={theme.textTertiary}
            />
          </TouchableOpacity>
          {showNotifications && (
            <View
              style={[
                styles.nestedSettings,
                { backgroundColor: theme.surface + "10" },
              ]}
            >
              <SettingItem
                icon="notifications-outline"
                title="Status"
                subtitle={notifConfig.isEnabled ? "ON" : "OFF"}
                rightElement={
                  <Switch
                    value={notifConfig.isEnabled}
                    onValueChange={(val) =>
                      notifConfig.setConfig({ isEnabled: val })
                    }
                    trackColor={{
                      false: theme.border,
                      true: theme.primary + "50",
                    }}
                    thumbColor={
                      notifConfig.isEnabled ? theme.primary : "#f4f3f4"
                    }
                  />
                }
              />
              {notifConfig.isEnabled && (
                <>
                  <SettingItem
                    icon="alarm-outline"
                    title="Heure"
                    subtitle={hourLabel}
                    onPress={() => openModal("hour")}
                  />
                </>
              )}
              {notifConfig.isEnabled && (
                <Text style={[styles.summary, { color: theme.textTertiary }]}>
                  Dépenses du jour à {hourLabel}
                </Text>
              )}
            </View>
          )}
          <SettingItem
            icon="shield-checkmark"
            title="Sécurité"
            subtitle="Sécurisez votre compte"
            onPress={() => router.push("/(tabs)/empreinte")}
          />
          <SettingItem
            icon="cash"
            title="Devise utilisée"
            subtitle={currency}
            onPress={() => openModal("currency")}
          />
          <SettingItem
            icon="bulb"
            title="Aide"
            subtitle="Détail sur l'application"
            onPress={() => router.push("/(tabs)/aide")}
          />
        </View>

        {/* UNIVERSAL MODAL */}
        <Modal visible={modalVisible} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View
              style={[styles.modalContent, { backgroundColor: theme.surface }]}
            >
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                {getModalTitle()}
              </Text>
              {modalType === "currency" ? (
                <View style={styles.currencyContainer}>
                  {getStandardOptions().map((item) => {
                    const isSelected = currency === item;
                    return (
                      <TouchableOpacity
                        key={item}
                        style={[
                          styles.currencyOption,
                          {
                            borderColor: isSelected
                              ? theme.primary
                              : theme.border,
                            borderWidth: isSelected ? 2 : 1,
                            shadowColor: isSelected ? theme.primary : "#000",
                            shadowOpacity: isSelected ? 0.3 : 0.1,
                            shadowRadius: isSelected ? 10 : 4,
                            elevation: isSelected ? 6 : 2,
                          },
                        ]}
                        onPress={() => handleModalSelect(item)}
                        activeOpacity={0.8}
                      >
                        <View style={styles.currencyOptionContent}>
                          <View style={styles.currencyIcon}>
                            <Ionicons
                              name="cash-outline"
                              size={24}
                              color={theme.primary}
                            />
                          </View>
                          <Text
                            style={[
                              styles.currencyOptionTitle,
                              {
                                color: isSelected ? theme.primary : theme.text,
                                backgroundColor: "transparent",
                              },
                            ]}
                          >
                            {getOptionLabel(item)}
                          </Text>
                          {isSelected && (
                            <View style={styles.currencySelectedIndicator}>
                              <Ionicons
                                name="checkmark-circle"
                                size={24}
                                color={theme.primary}
                              />
                            </View>
                          )}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                  <TouchableOpacity
                    style={styles.btnAnnuler}
                    onPress={closeModal}
                  >
                    <Ionicons name="close-circle" size={18} color="#888780" />
                    <Text style={styles.txtAnnuler}>Annuler</Text>
                  </TouchableOpacity>
                </View>
              ) : modalType === "theme" ? (
                <View style={styles.themeOptionsContainer}>
                  {themeOptions.map((item) => {
                    const isSelected = themeMode === item.key;
                    return (
                      <TouchableOpacity
                        key={item.key}
                        style={[
                          styles.themeOption,
                          {
                            borderColor: isSelected
                              ? theme.primary
                              : theme.border,
                            borderWidth: 1,
                            backgroundColor: isSelected
                              ? theme.primary + "12"
                              : theme.surface,
                            shadowColor: "#000",
                            shadowOpacity: 0.08,
                            shadowRadius: 8,
                            elevation: 4,
                          },
                        ]}
                        onPress={() => handleModalSelect(item.key)}
                        activeOpacity={0.85}
                      >
                        <View style={styles.themeOptionHeader}>
                          <View
                            style={[
                              styles.themeOptionIcon,
                              {
                                backgroundColor: isSelected
                                  ? theme.primary + "22"
                                  : theme.primary + "10",
                              },
                            ]}
                          >
                            <Ionicons
                              name={item.icon as any}
                              size={20}
                              color={isSelected ? theme.primary : theme.primary}
                            />
                          </View>
                          <View style={styles.themeOptionTextGroup}>
                            <Text
                              style={[
                                styles.themeOptionTitle,
                                {
                                  color: isSelected
                                    ? theme.primary
                                    : theme.text,
                                },
                              ]}
                            >
                              {item.label}
                            </Text>
                            <Text
                              style={[
                                styles.themeOptionSubtitle,
                                { color: theme.textSecondary },
                              ]}
                            >
                              {item.subtitle}
                            </Text>
                          </View>
                          {isSelected && (
                            <Ionicons
                              name="checkmark-circle"
                              size={22}
                              color={theme.primary}
                            />
                          )}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                  <TouchableOpacity
                    style={styles.btnAnnuler}
                    onPress={closeModal}
                  >
                    <Ionicons name="close-circle" size={18} color="#888780" />
                    <Text style={styles.txtAnnuler}>Annuler</Text>
                  </TouchableOpacity>
                </View>
              ) : modalType === "account" ? (
                <View style={styles.accountInfoContainer}>
                  <View style={styles.accountHeader}>
                    <View
                      style={[
                        styles.accountBadge,
                        { backgroundColor: theme.primary + "15" },
                      ]}
                    >
                      <Ionicons
                        name="person-circle-outline"
                        size={22}
                        color={theme.primary}
                      />
                    </View>
                    <View style={styles.accountDetails}>
                      <Text
                        style={[styles.accountNameTitle, { color: theme.text }]}
                      >
                        Nom d&apos;utilisateur
                      </Text>
                      <View style={styles.inputContainer}>
                        <Ionicons
                          name="person-outline"
                          size={20}
                          color={theme.primary}
                          style={styles.inputIcon}
                        />
                        <TextInput
                          style={[
                            styles.usernameInput,
                            {
                              borderColor: theme.border,
                              backgroundColor: theme.surface,
                              color: theme.text,
                            },
                          ]}
                          value={editedUsername}
                          onChangeText={setEditedUsername}
                          placeholder="Entrez votre nom d'utilisateur"
                          placeholderTextColor={theme.textSecondary}
                          autoCapitalize="words"
                          autoCorrect={false}
                        />
                      </View>
                      <Text
                        style={[
                          styles.accountIdText,
                          { color: theme.textSecondary },
                        ]}
                      >
                        ID du compte : {accountId ?? "---"}
                      </Text>
                    </View>
                  </View>

                  <Text
                    style={[
                      styles.sectionSubtitle,
                      { color: theme.textSecondary },
                    ]}
                  >
                    Portefeuilles enregistrés
                  </Text>
                  {walletsLoading ? (
                    <View style={styles.loadingContainer}>
                      <ActivityIndicator size="small" color={theme.primary} />
                      <Text
                        style={[
                          styles.loadingText,
                          { color: theme.textSecondary },
                        ]}
                      >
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
                      <Text
                        style={[
                          styles.emptyText,
                          { color: theme.textSecondary },
                        ]}
                      >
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
                            {
                              backgroundColor: theme.surface,
                              borderColor: theme.border,
                              shadowColor: "#000",
                              shadowOffset: { width: 0, height: 2 },
                              shadowOpacity: 0.05,
                              shadowRadius: 8,
                              elevation: 3,
                            },
                          ]}
                        >
                          <View style={styles.walletHeader}>
                            <View style={styles.walletIconContainer}>
                              <Ionicons
                                name={
                                  wallet.type === "CASH"
                                    ? "cash-outline"
                                    : wallet.type === "BANK"
                                      ? "business-outline"
                                      : "phone-portrait-outline"
                                }
                                size={20}
                                color={wallet.color || theme.primary}
                              />
                            </View>
                            <View style={styles.walletInfo}>
                              <Text
                                style={[
                                  styles.walletName,
                                  { color: theme.text },
                                ]}
                              >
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
                              <Text
                                style={[
                                  styles.statusText,
                                  {
                                    color: wallet.isActive
                                      ? theme.success
                                      : theme.error,
                                  },
                                ]}
                              >
                                {wallet.isActive ? "Actif" : "Inactif"}
                              </Text>
                            </View>
                          </View>
                          {wallet.description && (
                            <Text
                              style={[
                                styles.walletDescription,
                                { color: theme.textSecondary },
                              ]}
                            >
                              {wallet.description}
                            </Text>
                          )}
                        </View>
                      ))}
                    </View>
                  )}

                  <TouchableOpacity
                    style={styles.btnEnregistrer}
                    onPress={saveAccountInfo}
                  >
                    <Ionicons name="checkmark-circle" size={18} color="white" />
                    <Text style={styles.txtEnregistrer}>Enregistrer</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.btnAnnuler}
                    onPress={closeModal}
                  >
                    <Ionicons name="close-circle" size={18} color="#888780" />
                    <Text style={styles.txtAnnuler}>Annuler</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.btnDangerOutline}
                    onPress={handleDeleteAccountPress}
                  >
                    <Ionicons name="trash-outline" size={18} color="#C62828" />
                    <Text style={styles.txtDangerOutline}>
                      Supprimer le compte
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                getStandardOptions().map((item) => {
                  const isSelected = (function () {
                    const currentType = modalType as ModalType;
                    switch (currentType) {
                      case "hour":
                        return (
                          notifConfig.notificationHour.toString() ===
                          (item as string)
                        );
                      case "theme":
                        return themeMode === item;
                      default:
                        return false;
                    }
                  })();
                  return (
                    <TouchableOpacity
                      key={item}
                      style={[
                        styles.modalOption,
                        {
                          borderBottomColor: theme.border,
                          backgroundColor: isSelected
                            ? theme.primary + "10"
                            : "transparent",
                          borderLeftWidth: isSelected ? 4 : 0,
                          borderLeftColor: theme.primary,
                          paddingLeft: isSelected ? 20 : 16,
                        },
                      ]}
                      onPress={() => handleModalSelect(item)}
                    >
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          justifyContent: "center",
                          flex: 1,
                        }}
                      >
                        <Text
                          style={[
                            styles.modalOptionText,
                            {
                              color: theme.text,
                              ...(isSelected && {
                                color: theme.primary,
                                fontWeight: "600",
                              }),
                            },
                          ]}
                        >
                          {getOptionLabel(item)}
                        </Text>
                        {isSelected && (
                          <Ionicons
                            name="checkmark-circle"
                            size={20}
                            color={theme.primary}
                            style={{ marginLeft: 8 }}
                          />
                        )}
                      </View>
                    </TouchableOpacity>
                  );
                })
              )}

              {modalType === "hour" && (
                <View
                  style={[
                    styles.clockContainer,
                    { backgroundColor: theme.surface + "44" },
                  ]}
                >
                  <DateTimePicker
                    testID="clockPicker"
                    value={clockTime}
                    mode="time"
                    is24Hour={true}
                    display={Platform.OS === "ios" ? "spinner" : "clock"}
                    onChange={handleClockChange}
                  />
                  <Text style={[styles.digitalPreview, { color: theme.text }]}>
                    {clockTime.toLocaleTimeString("fr-FR", {
                      hour: "2-digit",
                      minute: "2-digit",
                      hour12: false,
                    })}
                  </Text>
                  <View style={styles.clockButtons}>
                    <TouchableOpacity
                      style={styles.btnAnnuler}
                      onPress={closeModal}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="close-circle" size={18} color="#888780" />
                      <Text style={styles.txtAnnuler}>Annuler</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.btnEnregistrer}
                      onPress={handleClockConfirm}
                      activeOpacity={0.8}
                    >
                      <Ionicons
                        name="checkmark-circle"
                        size={18}
                        color="white"
                      />
                      <Text style={styles.txtEnregistrer}>Confirmer</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {/* Duplicate Annuelle removed */}

              {/* DELETE CONFIRMATION MODAL */}
              {showDeleteConfirm && (
                <View style={styles.deleteConfirmOverlay}>
                  <View
                    style={[
                      styles.deleteConfirmContent,
                      { backgroundColor: theme.surface },
                    ]}
                  >
                    <View
                      style={[
                        styles.deleteConfirmIcon,
                        { backgroundColor: theme.error + "15" },
                      ]}
                    >
                      <Ionicons name="warning" size={32} color={theme.error} />
                    </View>
                    <Text
                      style={[styles.deleteConfirmTitle, { color: theme.text }]}
                    >
                      Supprimer le compte ?
                    </Text>
                    <Text
                      style={[
                        styles.deleteConfirmMessage,
                        { color: theme.textSecondary },
                      ]}
                    >
                      Cette action est irréversible. Toutes vos données seront
                      définitivement supprimées.
                    </Text>
                    <View style={styles.deleteConfirmButtons}>
                      <TouchableOpacity
                        style={styles.btnAnnuler}
                        onPress={handleCancelDelete}
                      >
                        <Ionicons
                          name="close-circle"
                          size={18}
                          color="#888780"
                        />
                        <Text style={styles.txtAnnuler}>Annuler</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.btnDanger}
                        onPress={handleConfirmDelete}
                      >
                        <Ionicons name="trash" size={18} color="white" />
                        <Text style={styles.txtDanger}>Supprimer</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              )}

              {/* DELETE PASSWORD FORM MODAL */}
              {showDeleteForm && (
                <View style={styles.deleteFormOverlay}>
                  <View
                    style={[
                      styles.deleteFormContent,
                      { backgroundColor: theme.surface },
                    ]}
                  >
                    <View
                      style={[
                        styles.deleteFormIcon,
                        { backgroundColor: theme.error + "15" },
                      ]}
                    >
                      <Ionicons
                        name="lock-closed"
                        size={28}
                        color={theme.error}
                      />
                    </View>
                    <Text
                      style={[styles.deleteFormTitle, { color: theme.text }]}
                    >
                      Confirmer la suppression
                    </Text>
                    <Text
                      style={[
                        styles.deleteFormSubtitle,
                        { color: theme.textSecondary },
                      ]}
                    >
                      Entrez votre mot de passe pour supprimer définitivement
                      votre compte.
                    </Text>
                    <View style={styles.deleteFormInputs}>
                      <View style={styles.deleteFormInputContainer}>
                        <Ionicons
                          name="key-outline"
                          size={20}
                          color={theme.primary}
                          style={styles.deleteFormInputIcon}
                        />
                        <TextInput
                          style={[
                            styles.deleteFormInput,
                            {
                              borderColor: theme.border,
                              color: theme.text,
                              backgroundColor: theme.surface,
                            },
                          ]}
                          value={deletePassword}
                          onChangeText={setDeletePassword}
                          placeholder="Mot de passe"
                          placeholderTextColor={theme.textSecondary}
                          secureTextEntry={!showDeletePassword}
                          autoCapitalize="none"
                        />
                        <TouchableOpacity
                          onPress={() =>
                            setShowDeletePassword(!showDeletePassword)
                          }
                          style={styles.deleteFormPasswordToggle}
                        >
                          <Ionicons
                            name={
                              showDeletePassword
                                ? "eye-off-outline"
                                : "eye-outline"
                            }
                            size={20}
                            color={theme.textSecondary}
                          />
                        </TouchableOpacity>
                      </View>
                      <View style={styles.deleteFormInputContainer}>
                        <Ionicons
                          name="key-outline"
                          size={20}
                          color={theme.primary}
                          style={styles.deleteFormInputIcon}
                        />
                        <TextInput
                          style={[
                            styles.deleteFormInput,
                            {
                              borderColor: theme.border,
                              color: theme.text,
                              backgroundColor: theme.surface,
                            },
                          ]}
                          value={deleteConfirmPassword}
                          onChangeText={setDeleteConfirmPassword}
                          placeholder="Confirmer le mot de passe"
                          placeholderTextColor={theme.textSecondary}
                          secureTextEntry={!showDeleteConfirmPassword}
                          autoCapitalize="none"
                        />
                        <TouchableOpacity
                          onPress={() =>
                            setShowDeleteConfirmPassword(
                              !showDeleteConfirmPassword,
                            )
                          }
                          style={styles.deleteFormPasswordToggle}
                        >
                          <Ionicons
                            name={
                              showDeleteConfirmPassword
                                ? "eye-off-outline"
                                : "eye-outline"
                            }
                            size={20}
                            color={theme.textSecondary}
                          />
                        </TouchableOpacity>
                      </View>
                    </View>
                    <View style={styles.deleteFormButtons}>
                      <TouchableOpacity
                        style={styles.btnAnnuler}
                        onPress={handleCancelDeleteForm}
                        disabled={deleteLoading}
                      >
                        <Ionicons
                          name="close-circle"
                          size={18}
                          color="#888780"
                        />
                        <Text style={styles.txtAnnuler}>Annuler</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.btnDanger,
                          deleteLoading && { opacity: 0.7 },
                        ]}
                        onPress={handleSubmitDelete}
                        disabled={deleteLoading}
                      >
                        {deleteLoading ? (
                          <ActivityIndicator size="small" color="white" />
                        ) : (
                          <>
                            <Ionicons name="trash" size={18} color="white" />
                            <Text style={styles.txtDanger}>Supprimer</Text>
                          </>
                        )}
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              )}
            </View>
          </View>
        </Modal>
      </ScrollView>
    </DashboardShell>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 8,
    paddingHorizontal: 16,
  },
  clockContainer: {
    alignItems: "center",
    padding: 24,
    borderRadius: 24,
    margin: 16,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 12,
    },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 12,
    backdropFilter: "blur(20px)",
  },
  digitalPreview: {
    fontSize: 32,
    fontWeight: "800",
    marginVertical: 20,
    textAlign: "center",
    letterSpacing: 2,
  },
  clockButtons: {
    flexDirection: "row",
    gap: 12,
  },
  confirmBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  confirmBtnText: {
    color: "white",
    fontWeight: "700",
    fontSize: 16,
  },

  sectionTitle: {
    fontSize: 13,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginTop: 20,
    marginBottom: 10,
    marginLeft: 4,
  },
  settingsGroup: {
    gap: 10,
  },
  settingItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 14,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  settingContent: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: "600",
  },
  settingSubtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  nestedSettings: {
    paddingLeft: 16,
    gap: 8,
    marginBottom: 8,
  },
  summary: {
    fontSize: 12,
    padding: 12,
    backgroundColor: "rgba(99, 102, 241, 0.08)",
    borderRadius: 10,
    marginHorizontal: 8,
  },

  appInfo: {
    alignItems: "center",
    padding: 30,
    borderRadius: 20,
    marginTop: 30,
    marginBottom: 20,
    backgroundColor: "rgba(0,0,0,0.03)",
  },
  appInfoIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  appInfoTitle: {
    fontSize: 20,
    fontWeight: "700",
  },
  appInfoVersion: {
    fontSize: 14,
    marginTop: 4,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    width: "100%",
    maxWidth: 400,
    borderRadius: 20,
    padding: 24,
    gap: 4,
    maxHeight: "80%",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 16,
  },
  modalOption: {
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  modalOptionText: {
    fontSize: 16,
    textAlign: "center",
  },
  cancelBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "rgba(0,0,0,0.1)",
    backgroundColor: "transparent",
  },
  cancelBtnText: {
    fontWeight: "700",
    fontSize: 16,
  },
  customInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 12,
  },
  customInput: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    textAlign: "center",
  },
  customInputSmall: {
    width: 60,
    borderWidth: 1.5,
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    textAlign: "center",
  },
  timeColon: {
    fontSize: 24,
    fontWeight: "bold",
    width: 20,
    textAlign: "center",
  },
  applyBtn: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
  },
  applyBtnText: {
    color: "white",
    fontWeight: "600",
    fontSize: 14,
  },

  themeOption: {
    borderRadius: 18,
    padding: 16,
    marginHorizontal: 4,
  },
  themeOptionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  themeOptionIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  themeOptionTextGroup: {
    flex: 1,
  },
  themeOptionTitle: {
    fontSize: 17,
    fontWeight: "700",
  },
  themeOptionSubtitle: {
    fontSize: 13,
    marginTop: 4,
  },
  themeOptionsContainer: {
    gap: 12,
    marginBottom: 8,
  },
  accountInfoContainer: {
    gap: 16,
  },
  accountHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    marginBottom: 16,
  },
  accountBadge: {
    width: 52,
    height: 52,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  accountDetails: {
    flex: 1,
    gap: 10,
  },
  accountNameTitle: {
    fontSize: 14,
    fontWeight: "700",
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 56,
    backgroundColor: "transparent",
  },
  inputIcon: {
    marginRight: 12,
  },
  usernameInput: {
    flex: 1,
    fontSize: 16,
    fontWeight: "500",
  },
  accountIdText: {
    fontSize: 12,
    marginTop: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 10,
  },
  walletListContainer: {
    gap: 12,
    marginBottom: 16,
  },
  walletCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
  },
  walletRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  walletMeta: {
    flex: 1,
    gap: 4,
  },
  walletName: {
    fontSize: 16,
    fontWeight: "700",
  },
  walletDescription: {
    fontSize: 13,
  },
  statusBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  saveBtn: {
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtnText: {
    color: "white",
    fontWeight: "700",
    fontSize: 15,
  },

  // Currency styles
  currencyContainer: {
    gap: 12,
  },
  currencyOption: {
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  currencyOptionContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  currencyIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  currencyOptionTitle: {
    fontSize: 20,
    fontWeight: "700",
    marginLeft: 16,
    flex: 1,
  },
  currencySelectedIndicator: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },
  currencyConfirmBtn: {
    backgroundColor: "#10B981",
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
    shadowColor: "#10B981",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 10,
  },
  currencyConfirmBtnDisabled: {
    backgroundColor: "#D1D5DB",
    shadowOpacity: 0.1,
    elevation: 2,
  },
  currencyConfirmBtnText: {
    color: "white",
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  // Input styles (shared with sign-in)
  inputGroup: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 16,
    height: 56,
    marginTop: 12,
  },
  input: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
  },
  loadingContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 32,
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    fontWeight: "500",
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 32,
    gap: 12,
  },
  emptyText: {
    fontSize: 14,
    fontWeight: "500",
  },
  walletHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  walletIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(99, 102, 241, 0.1)",
  },
  walletInfo: {
    flex: 1,
    gap: 2,
  },
  walletType: {
    fontSize: 12,
    fontWeight: "500",
  },
  fingerprintStatus: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },

  // Delete account styles
  deleteBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 8,
    paddingVertical: 12,
    borderWidth: 1.5,
    borderRadius: 14,
    borderColor: "transparent",
  },
  deleteBtnText: {
    fontWeight: "600",
    fontSize: 15,
  },

  // Delete confirmation modal styles
  deleteConfirmOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
    borderRadius: 20,
    padding: 24,
  },
  deleteConfirmContent: {
    width: "100%",
    maxWidth: 320,
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    gap: 16,
  },
  deleteConfirmIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: "center",
    alignItems: "center",
  },
  deleteConfirmTitle: {
    fontSize: 20,
    fontWeight: "700",
    textAlign: "center",
  },
  deleteConfirmMessage: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
  },
  deleteConfirmButtons: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
    width: "100%",
  },
  deleteConfirmBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
  },
  deleteConfirmBtnText: {
    fontWeight: "600",
    fontSize: 15,
  },
  deleteConfirmBtnDanger: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  deleteConfirmBtnDangerText: {
    color: "white",
    fontWeight: "700",
    fontSize: 15,
  },

  // Delete password form modal styles
  deleteFormOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.8)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1001,
    borderRadius: 20,
    padding: 24,
  },
  deleteFormContent: {
    width: "100%",
    maxWidth: 340,
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    gap: 16,
  },
  deleteFormIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
  },
  deleteFormTitle: {
    fontSize: 20,
    fontWeight: "700",
    textAlign: "center",
  },
  deleteFormSubtitle: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
  },
  deleteFormInputs: {
    width: "100%",
    gap: 16,
  },
  deleteFormInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 16,
    height: 52,
  },
  deleteFormInputIcon: {
    marginRight: 12,
  },
  deleteFormInput: {
    flex: 1,
    fontSize: 15,
  },
  deleteFormPasswordToggle: {
    padding: 4,
  },
  deleteFormButtons: {
    flexDirection: "row",
    gap: 12,
    marginTop: 16,
    width: "100%",
  },
  deleteFormCancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
  },
  deleteFormCancelBtnText: {
    fontWeight: "600",
    fontSize: 15,
  },
  deleteFormConfirmBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  deleteFormConfirmBtnText: {
    color: "white",
    fontWeight: "700",
    fontSize: 15,
  },

  // New unified button styles
  btnAnnuler: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "transparent",
    borderWidth: 1.5,
    borderColor: "#D3D1C7",
    borderRadius: 10,
    paddingVertical: 13,
    paddingHorizontal: 16,
    minHeight: 48,
  },
  txtAnnuler: {
    color: "#5F5E5A",
    fontSize: 15,
    fontWeight: "500",
  },
  btnEnregistrer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#2EC4A9",
    borderRadius: 10,
    paddingVertical: 13,
    paddingHorizontal: 16,
    minHeight: 48,
  },
  txtEnregistrer: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "500",
  },
  btnDanger: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#C62828",
    borderRadius: 10,
    paddingVertical: 13,
    paddingHorizontal: 16,
    minHeight: 48,
  },
  txtDanger: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "500",
  },
  btnDangerOutline: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "transparent",
    borderWidth: 1.5,
    borderColor: "#C62828",
    borderRadius: 10,
    paddingVertical: 13,
    paddingHorizontal: 16,
    minHeight: 48,
  },
  txtDangerOutline: {
    color: "#C62828",
    fontSize: 15,
    fontWeight: "500",
  },
});
