import { Colors } from "@/constants/colors";
import { useModernAlert } from "@/src/hooks/useModernAlert";
import { useAuthStore } from "@/src/store/useAuthStore";
import { useThemeStore } from "@/src/store/useThemeStore";
import { Ionicons } from "@expo/vector-icons";
import { usePathname, useRouter } from "expo-router";
import React, { ReactNode, useMemo, useState } from "react";
import {
  Animated,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useColorScheme,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const logoEpaosy = require("../assets/images/logo-e-paosy-removebg.png");

type MenuItem = {
  label: string;
  route: string;
  icon: keyof typeof Ionicons.glyphMap;
};

const MENU_ITEMS: MenuItem[] = [
  { label: "Dashboard", route: "/(tabs)/dashboard", icon: "bar-chart-outline" },
  { label: "Labels", route: "/(tabs)/label", icon: "pricetags-outline" },
  {
    label: "Portefeuille",
    route: "/(tabs)/portefeuille",
    icon: "wallet-outline",
  },
  {
    label: "Transactions",
    route: "/(tabs)/transaction",
    icon: "swap-vertical-outline",
  },
  { label: "Objectifs", route: "/(tabs)/objectif", icon: "trophy-outline" },
  {
    label: "Configuration",
    route: "/(tabs)/configuration",
    icon: "options-outline",
  },
];

interface DashboardShellProps {
  title: string;
  subtitle?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  onIconPress?: () => void;
  showBackButton?: boolean;
  onBackPress?: () => void;
  rightElement?: ReactNode;
  children: ReactNode;
}

export default function DashboardShell({
  title,
  subtitle,
  icon,
  onIconPress,
  showBackButton = false,
  onBackPress,
  rightElement,
  children,
}: DashboardShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const logout = useAuthStore((state) => state.clearAuth);
  const [menuOpen, setMenuOpen] = useState(false);
  const { show } = useModernAlert();
  const themeMode = useThemeStore((s) => s.themeMode);
  const systemScheme = useColorScheme() ?? "light";
  const isDarkMode =
    themeMode === "automatic" ? systemScheme === "dark" : themeMode === "dark";
  const theme = isDarkMode ? Colors.dark : Colors.light;
  const activeRoute = useMemo(
    () => pathname?.replace(/\/+$/, "") || "",
    [pathname],
  );

  const handleNavigate = (route: string) => {
    setMenuOpen(false);
    if (activeRoute === route) return;
    router.push(route as never);
  };

  const handleLogout = async () => {
    try {
      await (useAuthStore.getState() as any).deleteCompletedAndExpiredGoals?.();
    } catch (e) {
      console.log("Note: Suppression auto des objectifs non disponible");
    }
    await logout();
    setMenuOpen(false);
    router.replace("/(auth)/sign-in");
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      <View style={styles.headerRow}>
        {showBackButton ? (
          <TouchableOpacity
            onPress={onBackPress}
            style={[styles.menuButton, { backgroundColor: theme.surface }]}
          >
            <Ionicons name="arrow-back" size={24} color={theme.primary} />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            onPress={() => setMenuOpen(true)}
            style={[styles.menuButton, { backgroundColor: theme.surface }]}
          >
            <Ionicons name="menu-outline" size={24} color={theme.primary} />
          </TouchableOpacity>
        )}

        <View style={styles.headerTitleContainer}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>
            {title}
          </Text>
          {subtitle && (
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              {subtitle}
            </Text>
          )}
        </View>

        {/* ✅ Bouton droit : rightElement en premier, sinon icon, sinon espace vide */}
        {rightElement ? (
          <View style={styles.rightElementWrapper}>{rightElement}</View>
        ) : icon ? (
          <TouchableOpacity
            style={[styles.menuButton, { backgroundColor: theme.surface }]}
            onPress={onIconPress}
          >
            <Ionicons name={icon} size={24} color={theme.primary} />
          </TouchableOpacity>
        ) : (
          <View style={styles.menuButton} />
        )}
      </View>

      {children}

      {menuOpen && (
        <>
          <Pressable
            style={styles.overlay}
            onPress={() => setMenuOpen(false)}
          />
          <Animated.View
            style={[styles.drawer, { backgroundColor: theme.surface }]}
          >
            <View style={styles.drawerHeader}>
              <View style={styles.drawerTitleRow}>
                <Image
                  source={logoEpaosy}
                  style={styles.drawerLogo}
                  resizeMode="contain"
                />
                <Text style={[styles.drawerTitle, { color: theme.text }]}>
                  E-PAOSY
                </Text>
              </View>
              <TouchableOpacity onPress={() => setMenuOpen(false)}>
                <Ionicons
                  name="close-outline"
                  size={24}
                  color={theme.textSecondary}
                />
              </TouchableOpacity>
            </View>

            {MENU_ITEMS.map((item) => {
              const isActive = item.route === activeRoute;
              return (
                <TouchableOpacity
                  key={item.route}
                  style={[
                    styles.menuItem,
                    isActive && { backgroundColor: theme.primary + "15" },
                  ]}
                  onPress={() => handleNavigate(item.route)}
                >
                  <Ionicons
                    name={item.icon}
                    size={20}
                    color={isActive ? theme.primary : theme.textSecondary}
                  />
                  <Text
                    style={[
                      styles.menuText,
                      { color: isActive ? theme.primary : theme.text },
                      isActive && styles.menuTextActive,
                    ]}
                  >
                    {item.label}
                  </Text>
                  {isActive && (
                    <View
                      style={[
                        styles.activeIndicator,
                        { backgroundColor: theme.primary },
                      ]}
                    />
                  )}
                </TouchableOpacity>
              );
            })}

            <View
              style={[styles.menuDivider, { backgroundColor: theme.border }]}
            />

            <TouchableOpacity
              style={[styles.menuItem, styles.logoutItem]}
              onPress={() => {
                show({
                  title: "Déconnexion",
                  message: "Voulez-vous vous déconnecter ?",
                  type: "confirm",
                  buttons: [
                    { text: "Annuler", style: "cancel" },
                    {
                      text: "Oui",
                      style: "destructive",
                      onPress: handleLogout,
                    },
                  ],
                });
              }}
            >
              <Ionicons name="log-out-outline" size={20} color={theme.error} />
              <Text style={[styles.logoutText, { color: theme.error }]}>
                Se déconnecter
              </Text>
            </TouchableOpacity>

            <View style={styles.drawerFooter}>
              <Text style={[styles.footerText, { color: theme.textTertiary }]}>
                E-PAOSY v1.0.0
              </Text>
            </View>
          </Animated.View>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 20 },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
    paddingHorizontal: 16,
  },
  menuButton: {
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
  // ✅ Wrapper neutre pour rightElement (pas de fond, pas d'ombre)
  rightElementWrapper: {
    width: 40,
    height: 40,
    // Laisse le composant enfant gérer son propre style
  },
  headerTitleContainer: { flex: 1, alignItems: "center" },
  headerTitle: { fontSize: 22, fontWeight: "700" },
  subtitle: { fontSize: 13, marginTop: 2 },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(15, 23, 42, 0.5)",
    zIndex: 150,
  },
  drawer: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: 280,
    paddingTop: 60,
    paddingHorizontal: 16,
    zIndex: 200,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 4, height: 0 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
      },
      android: { elevation: 8 },
    }),
  },
  drawerHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
    paddingHorizontal: 4,
  },
  drawerTitleRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  drawerLogo: { width: 36, height: 36, borderRadius: 8 },
  drawerTitle: { fontSize: 20, fontWeight: "700" },
  menuDivider: { height: 1, marginVertical: 12 },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 4,
  },
  menuText: { fontSize: 15, fontWeight: "500", flex: 1 },
  menuTextActive: { fontWeight: "600" },
  activeIndicator: { width: 4, height: 20, borderRadius: 2 },
  logoutItem: { marginTop: 8 },
  logoutText: { fontSize: 15, fontWeight: "600" },
  drawerFooter: {
    position: "absolute",
    bottom: 30,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  footerText: { fontSize: 12 },
});
