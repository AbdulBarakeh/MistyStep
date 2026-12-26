import { useState } from "react";
import { Alert, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";

import { ActionButton, Card, PageHeading, PageScroll, Screen, sharedStyles } from "@/components/ui";
import { colors } from "@/constants/app-theme";
import { exportAllData, getPrograms, importData } from "@/database";
import { scheduleProgramReminders } from "@/reminders";
import { chooseJsonFile, shareJsonFile } from "@/utilities/file-transfer";
import { showError } from "@/utilities/util";
import { useAppData } from "@/state/app-context";

export default function SettingsScreen() {
  const { reload } = useAppData();
  const [busy, setBusy] = useState(false);

  const exportBackup = async () => {
    setBusy(true);
    try {
      const contents = await exportAllData();
      const stamp = new Date().toISOString().replace(/[:.]/g, "-");
      await shareJsonFile(contents, `MistyStep-backup-${stamp}.json`);
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
    }
  };

  const importBackup = async () => {
    setBusy(true);
    try {
      const contents = await chooseJsonFile();
      if (contents === null) return;
      await importData(contents);
      await reload();
      if (Platform.OS !== "web") {
        const programs = await getPrograms();
        await Promise.all(
          programs.filter((program) => program.reminderEnabled).map(scheduleProgramReminders),
        );
      }
      Alert.alert("Backup imported", "Your MistyStep data has been merged by ID.");
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backLabel}>‹ Back</Text>
        </Pressable>
      </View>
      <PageScroll>
        <PageHeading title="Settings" subtitle="Appearance and local data." />
        <Card>
          <Text style={sharedStyles.cardTitle}>Appearance</Text>
          <Text style={sharedStyles.muted}>
            The mobile app currently uses a light appearance and English interface.
          </Text>
        </Card>
        <Card>
          <Text style={sharedStyles.cardTitle}>Data backup</Text>
          <Text style={sharedStyles.muted}>
            Export exercises, programs, point tables, and workout records to one JSON file.
            Import it on another device to restore your data.
          </Text>
          <Text style={sharedStyles.muted}>
            Import merges by ID: matching items are updated and other items already on this device are kept.
          </Text>
          <View style={styles.actions}>
            <ActionButton
              disabled={busy}
              label={busy ? "Working..." : "Export all data"}
              onPress={() => void exportBackup()}
            />
            <ActionButton
              disabled={busy}
              kind="secondary"
              label="Import backup"
              onPress={() => void importBackup()}
            />
          </View>
        </Card>
      </PageScroll>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { minHeight: 48, justifyContent: "center", paddingHorizontal: 18 },
  backButton: { minHeight: 42, justifyContent: "center", alignSelf: "flex-start" },
  backLabel: { color: colors.primary, fontSize: 15, fontWeight: "600" },
  actions: { gap: 8, marginTop: 4 },
});
