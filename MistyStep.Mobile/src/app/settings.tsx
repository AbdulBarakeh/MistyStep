import { useMemo, useState } from "react";
import { Alert, Platform, Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { router } from "expo-router";

import {
  ActionButton,
  Card,
  PageHeading,
  PageScroll,
  Screen,
  useSharedStyles,
} from "@/components/ui";
import { getPalette } from "@/constants/app-theme";
import { exportAllData, getPrograms, importData } from "@/database";
import { scheduleProgramReminders } from "@/reminders";
import { chooseJsonFile, shareJsonFile } from "@/utilities/file-transfer";
import { showError } from "@/utilities/util";
import { useAppData } from "@/state/app-context";

export default function SettingsScreen() {
  const { reload, theme, language, setTheme, setLanguage, t } = useAppData();
  const colors = getPalette(theme);
  const styles = useMemo(() => createStyles(getPalette(theme)), [theme]);
  const sharedStyles = useSharedStyles();
  const [busy, setBusy] = useState(false);

  const changeLanguage = async (nextLanguage: "en-GB" | "da-DK") => {
    try {
      await setLanguage(nextLanguage);
      if (Platform.OS !== "web") {
        const programs = await getPrograms();
        await Promise.all(
          programs
            .filter((program) => program.reminderEnabled)
            .map((program) => scheduleProgramReminders(program, nextLanguage)),
        );
      }
    } catch (error) {
      showError(error, language);
    }
  };

  const changeTheme = (isDark: boolean) => {
    void setTheme(isDark ? "dark" : "light").catch((error) => showError(error, language));
  };

  const exportBackup = async () => {
    setBusy(true);
    try {
      const contents = await exportAllData();
      const stamp = new Date().toISOString().replace(/[:.]/g, "-");
      await shareJsonFile(contents, `MistyStep-backup-${stamp}.json`);
    } catch (error) {
      showError(error, language);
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
          programs
            .filter((program) => program.reminderEnabled)
            .map((program) => scheduleProgramReminders(program, language)),
        );
      }
      Alert.alert(t("Backup imported"), t("Your MistyStep data has been merged by ID."));
    } catch (error) {
      showError(error, language);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backLabel}>‹ {t("Back")}</Text>
        </Pressable>
      </View>
      <PageScroll>
        <PageHeading title={t("Settings")} subtitle={t("Appearance and local data.")} />
        <Card>
          <View style={styles.settingRow}>
            <View style={styles.settingCopy}>
              <Text style={sharedStyles.cardTitle}>{t("Dark mode")}</Text>
              <Text style={sharedStyles.muted}>{t("Use a dark color scheme throughout MistyStep.")}</Text>
            </View>
            <Switch
              accessibilityLabel={t("Dark mode")}
              onValueChange={changeTheme}
              trackColor={{ false: colors.border, true: colors.primary }}
              value={theme === "dark"}
            />
          </View>
        </Card>
        <Card>
          <Text style={sharedStyles.cardTitle}>{t("Language")}</Text>
          <Text style={sharedStyles.muted}>{t("Choose your interface language.")}</Text>
          <View style={styles.languageOptions}>
            <View style={styles.languageOption}>
              <ActionButton
                kind={language === "en-GB" ? "primary" : "secondary"}
                label={t("English (UK)")}
                onPress={() => void changeLanguage("en-GB")}
              />
            </View>
            <View style={styles.languageOption}>
              <ActionButton
                kind={language === "da-DK" ? "primary" : "secondary"}
                label={t("Danish")}
                onPress={() => void changeLanguage("da-DK")}
              />
            </View>
          </View>
        </Card>
        <Card>
          <Text style={sharedStyles.cardTitle}>{t("Data backup")}</Text>
          <Text style={sharedStyles.muted}>
            {t("Export exercises, programs, point tables, and workout records to one JSON file. Import it on another device to restore your data.")}
          </Text>
          <Text style={sharedStyles.muted}>
            {t("Import merges by ID: matching items are updated and other items already on this device are kept.")}
          </Text>
          <View style={styles.actions}>
            <ActionButton
              disabled={busy}
              label={busy ? t("Working...") : t("Export all data")}
              onPress={() => void exportBackup()}
            />
            <ActionButton
              disabled={busy}
              kind="secondary"
              label={t("Import backup")}
              onPress={() => void importBackup()}
            />
          </View>
        </Card>
      </PageScroll>
    </Screen>
  );
}

function createStyles(colors: ReturnType<typeof getPalette>) {
  return StyleSheet.create({
    header: { minHeight: 48, justifyContent: "center", paddingHorizontal: 18 },
    backButton: { minHeight: 42, justifyContent: "center", alignSelf: "flex-start" },
    backLabel: { color: colors.primary, fontSize: 15, fontWeight: "600" },
    settingRow: { flexDirection: "row", alignItems: "center", gap: 12 },
    settingCopy: { flex: 1, gap: 4 },
    languageOptions: { flexDirection: "row", gap: 8, marginTop: 4 },
    languageOption: { flex: 1 },
    actions: { gap: 8, marginTop: 4 },
  });
}
