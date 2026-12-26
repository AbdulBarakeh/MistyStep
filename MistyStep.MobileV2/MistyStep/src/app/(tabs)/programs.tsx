import { useMemo, useState } from "react";
import { Alert, Platform, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";

import { ProgramForm } from "@/components/forms/program-form";
import { ModalSheet } from "@/components/modals/base";
import {
  ActionButton,
  AppHeader,
  Card,
  EmptyState,
  PageHeading,
  PageScroll,
  Screen,
  SmallButton,
  useSharedStyles,
} from "@/components/ui";
import { getPalette } from "@/constants/app-theme";
import {
  deleteProgram,
  exportProgram,
  getPrograms,
  importData,
  saveProgram,
} from "@/database";
import { reminderDescription, scheduleProgramReminders } from "@/reminders";
import type { ExerciseProgram } from "@/types";
import { chooseJsonFile, shareJsonFile } from "@/utilities/file-transfer";
import { showError } from "@/utilities/util";
import { useAppData } from "@/state/app-context";

export default function ProgramsScreen() {
  const { exercises, programs, reload, setActiveWorkout, language, t, theme } = useAppData();
  const styles = useMemo(() => createStyles(getPalette(theme)), [theme]);
  const sharedStyles = useSharedStyles();
  const [formVisible, setFormVisible] = useState(false);
  const [programToEdit, setProgramToEdit] = useState<ExerciseProgram | null>(null);

  const openForm = (program: ExerciseProgram | null) => {
    setProgramToEdit(program);
    setFormVisible(true);
  };

  const closeForm = () => {
    setFormVisible(false);
    setProgramToEdit(null);
  };

  const save = async (program: ExerciseProgram) => {
    await saveProgram(program);
    await reload();
    if (Platform.OS !== "web") await scheduleProgramReminders(program, language);
    closeForm();
  };

  const start = (program: ExerciseProgram) => {
    const selectedExercises = program.exerciseIds
      .map((id) => exercises.find((exercise) => exercise.id === id))
      .filter((exercise) => exercise !== undefined);
    if (selectedExercises.length === 0) {
      Alert.alert(t("No exercises"), t("Add at least one exercise to this program before starting."));
      return;
    }

    const duration = program.exerciseDurationInSeconds;
    setActiveWorkout({
      program,
      exercises: selectedExercises,
      index: 0,
      reps: "0",
      recordSet: new Date().toISOString(),
      phase: "exercise",
      deadlineAt: duration === null ? null : Date.now() + duration * 1000,
      remainingSeconds: duration,
    });
    router.push({ pathname: "/workout", params: { programId: program.id } });
  };

  const confirmDelete = (program: ExerciseProgram) => {
    Alert.alert(
      t("Delete program?"),
      t("{0} and all its workout records will be deleted.", program.name),
      [
        { text: t("Cancel"), style: "cancel" },
        {
          text: t("Delete"),
          style: "destructive",
          onPress: () => {
            void deleteProgram(program.id)
              .then(async () => {
                await reload();
                if (Platform.OS !== "web") {
                  await scheduleProgramReminders({ ...program, reminderEnabled: false }, language);
                }
              })
              .catch((error) => showError(error, language));
          },
        },
      ],
    );
  };

  const shareProgram = async (program: ExerciseProgram) => {
    try {
      const contents = await exportProgram(program.id);
      await shareJsonFile(contents, `mistystep-program-${safeName(program.name)}.json`);
    } catch (error) {
      showError(error, language);
    }
  };

  const importFile = async () => {
    try {
      const contents = await chooseJsonFile();
      if (contents === null) return;
      await importData(contents);
      await reload();
      if (Platform.OS !== "web") {
        const updatedPrograms = await getPrograms();
        await Promise.all(
          updatedPrograms
            .filter((program) => program.reminderEnabled)
            .map((program) => scheduleProgramReminders(program, language)),
        );
      }
      Alert.alert(t("Import complete"), t("The selected MistyStep data has been merged by ID."));
    } catch (error) {
      showError(error, language);
    }
  };

  return (
    <Screen>
      <AppHeader onSettings={() => router.push("/settings")} />
      <PageScroll>
        <PageHeading
          title={t("Your programs")}
          subtitle={t("Build a routine and keep your momentum.")}
        />
        {programs.length === 0 ? (
          <EmptyState
            title={t("No programs yet")}
            detail={t("Create a circuit from your exercise catalog.")}
          />
        ) : programs.map((program) => (
          <Card key={program.id}>
            <View style={styles.cardHeader}>
              <View style={styles.programSummary}>
                <Text style={sharedStyles.cardTitle}>{program.name}</Text>
                <Text style={sharedStyles.muted}>
                  {t(program.exerciseIds.length === 1 ? "{0} exercise" : "{0} exercises", program.exerciseIds.length)}
                </Text>
              </View>
              <View style={styles.actions}>
                <SmallButton label={t("Edit")} onPress={() => openForm(program)} />
                <SmallButton label={t("Export")} onPress={() => void shareProgram(program)} />
                <SmallButton destructive label={t("Delete")} onPress={() => confirmDelete(program)} />
              </View>
            </View>
            {program.reminderEnabled && (
              <Text style={styles.reminderText}>
                {t("Reminder")} · {reminderDescription(program, language)}
              </Text>
            )}
            <View style={styles.programActions}>
              <View style={styles.primaryAction}>
                <ActionButton label={t("Start workout")} onPress={() => start(program)} />
              </View>
              <View style={styles.secondaryAction}>
                <ActionButton
                  kind="secondary"
                  label={t("Records")}
                  onPress={() => router.push({ pathname: "/records", params: { programId: program.id } })}
                />
              </View>
            </View>
          </Card>
        ))}
        <ActionButton label={t("+ Create program")} onPress={() => openForm(null)} />
        <ActionButton kind="secondary" label={t("Import MistyStep file")} onPress={() => void importFile()} />
      </PageScroll>

      <ModalSheet onRequestClose={closeForm} visible={formVisible}>
        {formVisible && (
          <ProgramForm
            exercises={exercises}
            initial={programToEdit}
            onCancel={closeForm}
            onSave={save}
          />
        )}
      </ModalSheet>
    </Screen>
  );
}

function safeName(value: string): string {
  return value.trim().replace(/[^a-z0-9_-]+/gi, "-").replace(/^-+|-+$/g, "") || "program";
}

function createStyles(colors: ReturnType<typeof getPalette>) {
  return StyleSheet.create({
  cardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  programSummary: { flex: 1, gap: 4 },
  actions: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 4 },
  reminderText: { color: colors.primary, fontSize: 13, fontWeight: "600" },
  programActions: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 },
  primaryAction: { flex: 1 },
  secondaryAction: { width: 104 },
  });
}
