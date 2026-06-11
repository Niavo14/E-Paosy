import Constants from "expo-constants";
import DashboardShell from "@/components/dashboard-shell";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { useRouter, useNavigation } from "expo-router";
import React, { useCallback, useEffect } from "react";
import {
  BackHandler,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from "react-native";
import { Colors } from "../../constants/colors";
import { useThemeStore } from "../../src/store/useThemeStore";

export default function AideScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const themeMode = useThemeStore((state) => state.themeMode);
  const systemColorScheme = useColorScheme() ?? "light";
  const isDarkMode =
    themeMode === "automatic"
      ? systemColorScheme === "dark"
      : themeMode === "dark";
  const theme = isDarkMode ? Colors.dark : Colors.light;

  const appVersion = Constants.expoConfig?.version ?? "1.0.0";

  useEffect(() => {
    navigation.setOptions({ gestureEnabled: false });
  }, [navigation]);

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

  const Section = ({
    title,
    children,
  }: {
    title: string;
    children: React.ReactNode;
  }) => (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: theme.primary }]}>
        {title}
      </Text>
      {children}
    </View>
  );

  const FeatureItem = ({
    icon,
    title,
    description,
  }: {
    icon: string;
    title: string;
    description: string;
  }) => (
    <View
      style={[
        styles.featureItem,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}
    >
      <View
        style={[styles.featureIcon, { backgroundColor: theme.primary + "15" }]}
      >
        <Ionicons name={icon as any} size={24} color={theme.primary} />
      </View>
      <View style={styles.featureContent}>
        <Text style={[styles.featureTitle, { color: theme.text }]}>
          {title}
        </Text>
        <Text
          style={[styles.featureDescription, { color: theme.textSecondary }]}
        >
          {description}
        </Text>
      </View>
    </View>
  );

  const SettingItem = ({
    icon,
    title,
    description,
  }: {
    icon: string;
    title: string;
    description: string;
  }) => (
    <View
      style={[
        styles.settingItem,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}
    >
      <View
        style={[styles.settingIcon, { backgroundColor: theme.primary + "15" }]}
      >
        <Ionicons name={icon as any} size={20} color={theme.primary} />
      </View>
      <View style={styles.settingContent}>
        <Text style={[styles.settingTitle, { color: theme.text }]}>
          {title}
        </Text>
        <Text style={[styles.settingSubtitle, { color: theme.textSecondary }]}>
          {description}
        </Text>
      </View>
    </View>
  );

  return (
    <DashboardShell
      title="Aide & Documentation"
      subtitle="Guide d'utilisation de l'application"
      showBackButton={true}
      onBackPress={() => router.push("/(tabs)/configuration")}
    >
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        {/* Introduction */}
        <Section title="Bienvenue dans E-PAOSY">
          <Text style={[styles.introText, { color: theme.text }]}>
            E-PAOSY est une application de gestion de finances personnelles
            conçue pour vous aider à suivre vos dépenses, vos revenus et
            atteindre vos objectifs financiers. Elle offre des outils complets
            pour garder le contrôle de votre argent, avec des fonctionnalités
            telles que des statistiques détaillées, l&apos;export PDF de vos
            transactions et une sécurité renforcée.
          </Text>
        </Section>

        {/* Fonctionnalités principales */}
        <Section title="Fonctionnalités Principales">
          <FeatureItem
            icon="wallet-outline"
            title="Gestion des Portefeuilles"
            description="Créez et gérez plusieurs portefeuilles (espèces, banque, mobile money). Pour chaque portefeuille, vous pouvez modifier ses informations, consulter des statistiques avancées (solde, nombre de transactions, totaux des revenus et dépenses) et exporter un relevé PDF de vos transactions sur une période choisie."
          />

          <FeatureItem
            icon="receipt-outline"
            title="Gestion des Transactions"
            description="Enregistrez toutes vos entrées (revenus) et sorties (dépenses) d'argent. Les transactions peuvent être liées à un portefeuille, à un label (catégorie) et, pour les revenus, à un objectif d'épargne. Vous pouvez visualiser l'historique sous forme de liste ou de calendrier."
          />

          <FeatureItem
            icon="flag-outline"
            title="Objectifs Financiers"
            description="Définissez des objectifs d'épargne avec un montant cible et une date d'échéance. Associez vos revenus à ces objectifs pour suivre votre progression. L'application vous aide à rester motivé jusqu'à atteindre votre but."
          />

          <FeatureItem
            icon="calendar-outline"
            title="Calendrier des Transactions"
            description="Visualisez vos transactions (revenus et dépenses) sur un calendrier mensuel. Identifiez facilement les jours avec une activité financière et les tendances de vos dépenses."
          />

          <FeatureItem
            icon="document-outline"
            title="Export PDF des Relevés"
            description="Depuis les statistiques d'un portefeuille, exportez un relevé PDF contenant toutes vos transactions pour une plage de dates personnalisable. Le fichier peut être partagé ou sauvegardé."
          />
        </Section>

        {/* Interface utilisateur */}
        <Section title="Interface Utilisateur">
          <Text style={[styles.sectionText, { color: theme.text }]}>
            L&apos;application utilise une navigation par onglets pour accéder
            aux différentes sections :
          </Text>

          <View style={styles.tabsContainer}>
            <SettingItem
              icon="bar-chart-outline"
              title="Tableau de Bord"
              description="Vue d'ensemble de vos finances avec des indicateurs clés et des graphiques."
            />
            <SettingItem
              icon="calendar-outline"
              title="Calendrier"
              description="Consultez vos transactions jour par jour."
            />
            <SettingItem
              icon="wallet-outline"
              title="Portefeuille"
              description="Gérez vos portefeuilles, consultez leurs statistiques et exportez des relevés."
            />
            <SettingItem
              icon="flag-outline"
              title="Objectifs"
              description="Suivez et créez vos objectifs d'épargne."
            />
            <SettingItem
              icon="receipt-outline"
              title="Transactions"
              description="Liste complète de toutes vos transactions avec filtres."
            />
            <SettingItem
              icon="pricetag-outline"
              title="Libellés"
              description="Catégorisez vos transactions en créant des labels personnalisés."
            />
            <SettingItem
              icon="options-outline"
              title="Configuration"
              description="Paramètres du compte, thème, notifications, sécurité et suppression du compte."
            />
          </View>
        </Section>

        {/* Sécurité */}
        <Section title="Sécurité">
          <FeatureItem
            icon="key-outline"
            title="Authentification"
            description="Connectez-vous avec un nom d'utilisateur et un mot de passe, ou via votre compte Google. Pour les nouveaux comptes Google, vous devrez obligatoirement définir un mot de passe local pour renforcer la sécurité."
          />

          <FeatureItem
            icon="finger-print-outline"
            title="Empreinte Digitale"
            description="Activez la connexion par empreinte digitale pour un accès rapide et sécurisé (disponible sur les appareils compatibles)."
          />

          <FeatureItem
            icon="trash-outline"
            title="Suppression du Compte"
            description="Vous pouvez supprimer définitivement votre compte et toutes les données associées (portefeuilles, transactions, objectifs, labels). Cette action nécessite la confirmation de votre mot de passe et est irréversible."
          />

          <Text style={[styles.noteText, { color: theme.textSecondary }]}>
            Vos données sont stockées localement sur votre appareil. Elles ne
            sont pas transmises à des serveurs externes sans votre consentement.
          </Text>
        </Section>

        {/* Notifications */}
        <Section title="Notifications">
          <Text style={[styles.sectionText, { color: theme.text }]}>
            Configurez les notifications pour être alerté de vos finances :
          </Text>

          <View style={{ marginBottom: 8 }}>
            <SettingItem
              icon="notifications-outline"
              title="Activation"
              description="Activez ou désactivez complètement les notifications."
            />
          </View>

          <View style={{ marginBottom: 8 }}>
            <SettingItem
              icon="time-outline"
              title="Fréquence et Heure"
              description="Choisissez la fréquence (quotidienne, hebdomadaire, etc.) et l'heure de réception de vos rappels."
            />
          </View>
        </Section>

        {/* Support et Assistance */}
        <Section title="Support et Assistance">
          <Text style={[styles.sectionText, { color: theme.text }]}>
            Si vous rencontrez des problèmes ou avez des questions :
          </Text>

          <View style={styles.supportContainer}>
            <Text style={[styles.supportItem, { color: theme.text }]}>
              - Vérifiez que votre application est à jour
            </Text>
            <Text style={[styles.supportItem, { color: theme.text }]}>
              - Redémarrez l&apos;application si nécessaire
            </Text>
            <Text style={[styles.supportItem, { color: theme.text }]}>
              - Contactez le support technique pour toute assistance
              complémentaire
            </Text>
          </View>

          <Text style={[styles.versionText, { color: theme.textSecondary }]}>
            Version de l&apos;application : {appVersion}
          </Text>
        </Section>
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
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 12,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  introText: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: "justify",
  },
  sectionText: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 16,
  },
  featureItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  featureIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  featureContent: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  featureDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  tabsContainer: {
    gap: 8,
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
  noteText: {
    fontSize: 14,
    fontStyle: "italic",
    marginTop: 8,
    padding: 12,
    backgroundColor: "rgba(99, 102, 241, 0.1)",
    borderRadius: 8,
  },
  supportContainer: {
    backgroundColor: "rgba(59, 130, 246, 0.05)",
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  supportItem: {
    fontSize: 14,
    marginBottom: 4,
    lineHeight: 20,
  },
  versionText: {
    fontSize: 12,
    textAlign: "center",
    fontStyle: "italic",
    marginBottom: 30,
  },
});
