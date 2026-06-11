import { Ionicons } from "@expo/vector-icons";
import { zodResolver } from "@hookform/resolvers/zod";
import React, { useEffect, useState } from "react";
import { Controller, SubmitHandler, useForm } from "react-hook-form";
import {
  ActivityIndicator,
  BackHandler,
  KeyboardAvoidingView,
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
import { useGoals } from "../hooks/useGoals";
import { useLabels } from "../hooks/useLabels";
import { useModernAlert } from "../hooks/useModernAlert";
import { useTransactions } from "../hooks/useTransactions";
import { useWallets } from "../hooks/useWallets";
import { useIsDarkMode } from "../store/useThemeStore";
import { useCurrencyStore } from "../store/useCurrencyStore";
import { LabelItem } from "../types/label";
import { TransactionFormData, TransactionItem } from "../types/transaction";
import { transactionSchema } from "../utils/transactionSchema";

interface Props {
  visible: boolean;
  onClose: () => void;
  transaction: TransactionItem;
}

export default function EditTransactionModal({
  visible,
  onClose,
  transaction,
}: Props) {
  const { updateTransaction, isUpdating } = useTransactions();
  const { wallets } = useWallets();
  const { labels } = useLabels();
  const isDarkMode = useIsDarkMode();
  const theme = isDarkMode ? Colors.dark : Colors.light;
  const currency = useCurrencyStore((state) => state.currency);

  const [walletIdForGoals, setWalletIdForGoals] = useState<
    string | undefined
  >();
  const { goals: walletGoals, isLoading: isLoadingGoals } = useGoals({
    walletId: walletIdForGoals,
    status: "in_progress",
  });

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<TransactionFormData>({
    resolver: zodResolver(transactionSchema) as any,
  });

  // Handle hardware back button on Android
  useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        if (visible) {
          onClose();
          return true;
        }
        return false;
      },
    );
    return () => backHandler.remove();
  }, [visible, onClose]);

  // Reset form when modal opens with a new/updated transaction
  useEffect(() => {
    if (!visible || !transaction) return;

    const normalizedType = String(transaction.type || "")
      .trim()
      .toUpperCase();
    const initialLabelId =
      transaction.labels && transaction.labels.length > 0
        ? transaction.labels[0].id
        : "";

    reset({
      description: transaction.description,
      amount: transaction.amount,
      type: normalizedType === "IN" ? "IN" : "OUT",
      walletId: transaction.walletId,
      labels: initialLabelId,
      date: transaction.date,
      goalId: transaction.goalId || undefined,
    });

    // Force set labels after reset to ensure watch() picks up the change
    setValue("labels", initialLabelId);

    if (normalizedType === "IN") {
      setWalletIdForGoals(transaction.walletId);
    }
  }, [visible, transaction, reset, setValue]);

  const selectedType = watch("type");
  const selectedWalletId = watch("walletId");
  const selectedGoalId = watch("goalId");
  const selectedLabelId = watch("labels");

  useEffect(() => {
    if (selectedType === "IN" && selectedWalletId) {
      setWalletIdForGoals(selectedWalletId);
    } else {
      setWalletIdForGoals(undefined);
      // Ne pas réinitialiser goalId si on change simplement de type
      // L'utilisateur peut vouloir conserver son choix même en changeant de type
      // setValue('goalId', undefined);
    }
  }, [selectedType, selectedWalletId, setValue]);

  const { success: showSuccess, error: showError } = useModernAlert();

  const onSubmit: SubmitHandler<TransactionFormData> = (data) => {
    const normalizedType = String(data.type || "")
      .trim()
      .toUpperCase();
    const finalType = normalizedType === "IN" ? "IN" : "OUT";
    setValue("type", finalType);

    // Toujours prendre en compte l'ancien label avant modification
    const oldLabelId =
      transaction.labels && transaction.labels.length > 0
        ? transaction.labels[0].id
        : null;
    const trimmedLabel = data.labels ? data.labels.trim() : "";
    const finalLabels =
      trimmedLabel !== ""
        ? [{ id: trimmedLabel }]
        : oldLabelId
          ? [{ id: oldLabelId }]
          : [];

    updateTransaction(
      {
        transactionId: transaction.id,
        walletId: data.walletId,
        data: {
          ...data,
          type: finalType,
          labels: finalLabels,
          date: new Date(data.date).toISOString(),
          accountId: transaction.accountId,
        } as any,
      },
      {
        onSuccess: () => {
          showSuccess("Succès", "Transaction mise à jour");
          onClose();
        },
        onError: (err: any) => {
          showError(
            "Erreur",
            err.response?.data?.message || "Erreur lors de la modification",
          );
        },
      },
    );
  };

  const toggleLabel = (id: string) => {
    if (selectedLabelId === id) {
      setValue("labels", "");
    } else {
      setValue("labels", id);
    }
  };

  const toggleGoal = (id: string) => {
    if (selectedGoalId === id) {
      setValue("goalId", undefined);
    } else {
      setValue("goalId", id);
    }
  };

  const renderGoalOptions = () => {
    // Toujours afficher l'option "Aucun" en premier
    const goalOptions = [
      { id: "none", name: "Aucun", color: "#9CA3AF" },
      ...walletGoals,
    ];

    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.selectorScroll}
      >
        {goalOptions.map((g) => (
          <TouchableOpacity
            key={g.id}
            style={[
              styles.chip,
              {
                backgroundColor: theme.background,
                borderColor: g.color,
                borderWidth: 1.5,
              },
              selectedGoalId === g.id && { backgroundColor: g.color },
            ]}
            onPress={() => toggleGoal(g.id)}
          >
            <Ionicons
              name={g.id === "none" ? "close-circle-outline" : "golf-outline"}
              size={14}
              color={selectedGoalId === g.id ? "#fff" : g.color}
            />
            <Text
              style={{
                color: selectedGoalId === g.id ? "#fff" : theme.text,
                marginLeft: 6,
              }}
            >
              {g.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.overlay}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
      >
        <View style={[styles.content, { backgroundColor: theme.surface }]}>
          <View style={[styles.handleBar, { backgroundColor: theme.border }]} />

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollContent}
          >
            <View style={styles.header}>
              <View
                style={[
                  styles.titleIcon,
                  { backgroundColor: theme.secondary + "15" },
                ]}
              >
                <Ionicons name="create" size={24} color={theme.secondary} />
              </View>
              <View style={styles.titleContent}>
                <Text style={[styles.title, { color: theme.text }]}>
                  Modifier Transaction
                </Text>
                <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                  Mettez a jour les details
                </Text>
              </View>
              <TouchableOpacity onPress={onClose}>
                <Ionicons
                  name="close-circle"
                  size={28}
                  color={theme.textTertiary}
                />
              </TouchableOpacity>
            </View>

            {/* Type Selector */}
            <View style={styles.typeContainer}>
              <TouchableOpacity
                style={[
                  styles.typeBtn,
                  selectedType === "OUT" && { backgroundColor: theme.error },
                ]}
                onPress={() => setValue("type", "OUT")}
              >
                <Ionicons
                  name="arrow-up-circle"
                  size={24}
                  color={selectedType === "OUT" ? "#fff" : theme.textSecondary}
                />
                <Text
                  style={[
                    styles.typeText,
                    {
                      color:
                        selectedType === "OUT" ? "#fff" : theme.textSecondary,
                    },
                  ]}
                >
                  Depense
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.typeBtn,
                  selectedType === "IN" && { backgroundColor: theme.success },
                ]}
                onPress={() => setValue("type", "IN")}
              >
                <Ionicons
                  name="arrow-down-circle"
                  size={24}
                  color={selectedType === "IN" ? "#fff" : theme.textSecondary}
                />
                <Text
                  style={[
                    styles.typeText,
                    {
                      color:
                        selectedType === "IN" ? "#fff" : theme.textSecondary,
                    },
                  ]}
                >
                  Revenu
                </Text>
              </TouchableOpacity>
            </View>

            {/* Amount */}
            <Text style={[styles.label, { color: theme.textSecondary }]}>
              Montant ({currency})
            </Text>

            <Controller
              control={control}
              name="amount"
              render={({ field: { onChange, value } }) => (
                <View
                  style={[
                    styles.inputContainer,
                    { backgroundColor: theme.background },
                  ]}
                >
                  <Ionicons
                    name="cash-outline"
                    size={20}
                    color={theme.primary}
                  />
                  <TextInput
                    style={[styles.input, { color: theme.text }]}
                    keyboardType="numeric"
                    placeholderTextColor={theme.textTertiary}
                    onChangeText={(val) => onChange(val.replace(",", "."))}
                    value={value === 0 ? "" : value?.toString()}
                  />
                </View>
              )}
            />
            {errors.amount && (
              <Text style={[styles.errorText, { color: theme.error }]}>
                {errors.amount.message}
              </Text>
            )}

            {/* Wallet */}
            <Text style={[styles.label, { color: theme.textSecondary }]}>
              Portefeuille
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.selectorScroll}
            >
              {wallets.map((w) => {
                const isDisabled = w.isActive === false;
                return (
                  <TouchableOpacity
                    key={w.id}
                    style={[
                      styles.chip,
                      { backgroundColor: theme.background },
                      selectedWalletId === w.id && {
                        backgroundColor: theme.primary,
                      },
                      isDisabled && { backgroundColor: theme.border },
                    ]}
                    onPress={() => !isDisabled && setValue("walletId", w.id)}
                    disabled={isDisabled}
                  >
                    <Ionicons
                      name="wallet-outline"
                      size={14}
                      color={
                        selectedWalletId === w.id
                          ? "#fff"
                          : isDisabled
                            ? theme.textSecondary
                            : theme.textSecondary
                      }
                    />
                    <Text
                      style={{
                        color:
                          selectedWalletId === w.id
                            ? "#fff"
                            : isDisabled
                              ? theme.textSecondary
                              : theme.text,
                        marginLeft: 6,
                      }}
                    >
                      {w.name}
                      {isDisabled && " (Désactivé)"}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Goal Selector (Conditional) */}
            {selectedType === "IN" && selectedWalletId && (
              <>
                <Text style={[styles.label, { color: theme.textSecondary }]}>
                  Lier à un objectif (Optionnel)
                </Text>
                {isLoadingGoals ? (
                  <ActivityIndicator
                    color={theme.primary}
                    style={{ marginTop: 10 }}
                  />
                ) : (
                  renderGoalOptions()
                )}
              </>
            )}

            {/* Description */}
            <Text style={[styles.label, { color: theme.textSecondary }]}>
              Description
            </Text>
            <Controller
              control={control}
              name="description"
              render={({ field: { onChange, value } }) => (
                <View
                  style={[
                    styles.inputContainer,
                    { backgroundColor: theme.background },
                  ]}
                >
                  <Ionicons
                    name="document-text-outline"
                    size={20}
                    color={theme.primary}
                  />
                  <TextInput
                    style={[styles.input, { color: theme.text }]}
                    placeholder="Description..."
                    placeholderTextColor={theme.textTertiary}
                    onChangeText={onChange}
                    value={value}
                  />
                </View>
              )}
            />

            {/* Labels - Single Selection with None option */}
            <Text style={[styles.label, { color: theme.textSecondary }]}>
              Label (unique)
            </Text>
            <View style={styles.labelsGrid}>
              {labels?.map((l: LabelItem) => {
                const isSelected = selectedLabelId === l.id;
                return (
                  <TouchableOpacity
                    key={l.id}
                    style={[
                      styles.labelChip,
                      { borderColor: l.color },
                      isSelected && { backgroundColor: l.color },
                    ]}
                    onPress={() => toggleLabel(l.id)}
                  >
                    <Text
                      style={{
                        color: isSelected ? "#fff" : l.color,
                        fontWeight: "600",
                      }}
                    >
                      {l.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Action Buttons */}
            <View style={styles.buttonRow}>
              <TouchableOpacity style={styles.btnAnnuler} onPress={onClose}>
                <Ionicons name="close-circle" size={18} color="#888780" />
                <Text style={styles.txtAnnuler}>Annuler</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.btnEnregistrer, isUpdating && { opacity: 0.7 }]}
                onPress={handleSubmit(onSubmit)}
                disabled={isUpdating}
              >
                {isUpdating ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle" size={18} color="white" />
                    <Text style={styles.txtEnregistrer}>Confirmer</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  content: {
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    padding: 20,
    maxHeight: "90%",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
      },
      android: { elevation: 10 },
    }),
  },
  scrollContent: { flexGrow: 1, paddingBottom: 20 },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 24,
    gap: 12,
  },
  titleIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  titleContent: { flex: 1 },
  title: { fontSize: 22, fontWeight: "700" },
  subtitle: { fontSize: 14, marginTop: 2 },
  label: { fontSize: 14, fontWeight: "600", marginTop: 16, marginBottom: 8 },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 10,
  },
  input: { flex: 1, fontSize: 16 },
  errorText: { fontSize: 12, marginTop: 4 },
  typeContainer: { flexDirection: "row", gap: 12, marginBottom: 8 },
  typeBtn: {
    flex: 1,
    padding: 14,
    borderRadius: 14,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
  },
  typeText: { fontWeight: "700", fontSize: 15 },
  selectorScroll: { marginTop: 4 },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    marginRight: 10,
    flexDirection: "row",
    alignItems: "center",
  },
  labelsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  labelChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1.5,
  },
  goalsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  goalChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1.5,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    maxWidth: "45%",
  },
  goalChipContent: { flex: 1 },
  helperText: { fontSize: 12, marginTop: 8, fontStyle: "italic" },
  buttonRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 28,
  },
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
  submitBtn: {
    padding: 18,
    borderRadius: 14,
    marginTop: 28,
    alignItems: "center",
  },
  submitContent: { flexDirection: "row", alignItems: "center", gap: 8 },
  submitText: { color: "#fff", fontWeight: "700", fontSize: 17 },
});
