import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import { ActivityIndicator, StyleSheet, Text, View, useColorScheme } from "react-native";

import { ActionButton } from "@/components/ui";
import { colors } from "@/constants/app-theme";
import { AppDataProvider, useAppData } from "@/state/app-context";

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <AppDataProvider>
        <AppNavigator />
      </AppDataProvider>
    </ThemeProvider>
  );
}

function AppNavigator() {
  const { loading, startupError, retry } = useAppData();

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.primary} size="large" />
        <Text style={styles.loadingText}>Loading MistyStep...</Text>
      </View>
    );
  }

  if (startupError) {
    return (
      <View style={styles.error}>
        <Text style={styles.errorTitle}>MistyStep could not start</Text>
        <Text style={styles.errorMessage}>{startupError}</Text>
        <ActionButton label="Try again" onPress={() => void retry()} />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: styles.content }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="workout" />
      <Stack.Screen name="results" />
      <Stack.Screen name="records" />
      <Stack.Screen name="record-details" />
      <Stack.Screen name="settings" />
    </Stack>
  );
}

const styles = StyleSheet.create({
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
