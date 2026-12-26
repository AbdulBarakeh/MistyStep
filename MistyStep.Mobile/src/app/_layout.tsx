import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import { useMemo } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { ActionButton } from "@/components/ui";
import { getPalette } from "@/constants/app-theme";
import { AppDataProvider, useAppData } from "@/state/app-context";

export default function RootLayout() {
  return <AppDataProvider><AppNavigator /></AppDataProvider>;
}

function AppNavigator() {
  const { loading, startupError, retry, theme, t } = useAppData();
  const colors = getPalette(theme);
  const styles = useMemo(() => createStyles(getPalette(theme)), [theme]);

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.primary} size="large" />
        <Text style={styles.loadingText}>{t("Loading MistyStep...")}</Text>
      </View>
    );
  }

  if (startupError) {
    return (
      <View style={styles.error}>
        <Text style={styles.errorTitle}>{t("MistyStep could not start")}</Text>
        <Text style={styles.errorMessage}>{t(startupError)}</Text>
        <ActionButton label={t("Try again")} onPress={() => void retry()} />
      </View>
    );
  }

  return (
    <ThemeProvider value={theme === "dark" ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false, contentStyle: styles.content }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="workout" />
        <Stack.Screen name="workout-review" />
        <Stack.Screen name="results" />
        <Stack.Screen name="records" />
        <Stack.Screen name="record-details" />
        <Stack.Screen name="settings" />
      </Stack>
    </ThemeProvider>
  );
}

function createStyles(colors: ReturnType<typeof getPalette>) {
  return StyleSheet.create({
  content: { backgroundColor: colors.background },
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    backgroundColor: colors.background,
  },
  loadingText: { color: colors.muted, fontSize: 14 },
  error: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
    gap: 14,
    backgroundColor: colors.background,
  },
  errorTitle: { color: colors.text, fontSize: 21, fontWeight: "700" },
  errorMessage: { color: colors.muted, fontSize: 14, lineHeight: 21 },
  });
}
