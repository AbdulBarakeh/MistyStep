import { useState } from "react";
import { Alert, Platform, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";

import { ExerciseForm } from "@/components/forms/exercise-form";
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
import { deleteExercise, exportExercise, getPrograms, importData, saveExercise } from "@/database";
import { scheduleProgramReminders } from "@/reminders";
import type { Exercise } from "@/types";
import { chooseJsonFile, shareJsonFile } from "@/utilities/file-transfer";
import { showError } from "@/utilities/util";
import { useAppData } from "@/state/app-context";

export default function ExercisesScreen() {
  const { exercises, reload, language, t } = useAppData();
  const sharedStyles = useSharedStyles();
  const [formVisible, setFormVisible] = useState(false);
  const [exerciseToEdit, setExerciseToEdit] = useState<Exercise | null>(null);

  const openForm = (exercise: Exercise | null) => {
    setExerciseToEdit(exercise);
    setFormVisible(true);
  };

  const closeForm = () => {
    setFormVisible(false);
    setExerciseToEdit(null);
  };

  const save = async (exercise: Exercise) => {
    await saveExercise(exercise);
    await reload();
    closeForm();
  };

  const confirmDelete = (exercise: Exercise) => {
    Alert.alert(
      t("Delete exercise?"),
      t("{0} will be removed from every program and its workout records will be deleted.", exercise.name),
      [
        { text: t("Cancel"), style: "cancel" },
        {
          text: t("Delete"),
          style: "destructive",
          onPress: () => {
            void deleteExercise(exercise.id).then(reload).catch((error) => showError(error, language));
          },
        },
      ],
    );
  };

  const shareExercise = async (exercise: Exercise) => {
    try {
      await shareJsonFile(await exportExercise(exercise), `mistystep-exercise-${safeName(exercise.name)}.json`);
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
          title={t("Exercise catalog")}
          subtitle={t("Exercises are reusable across your programs.")}
        />
        {exercises.length === 0 ? (
          <EmptyState title={t("No exercises yet")} detail={t("Add an exercise to get started.")} />
        ) : exercises.map((exercise) => (
          <Card key={exercise.id}>
            <View style={styles.cardHeader}>
              <View style={styles.exerciseSummary}>
                <Text style={sharedStyles.cardTitle}>{exercise.name}</Text>
                <Text style={sharedStyles.muted}>
                  {exercise.pointsPerRep} {t("points per rep")}
                </Text>
              </View>
              <View style={styles.actions}>
                <SmallButton label={t("Edit")} onPress={() => openForm(exercise)} />
                <SmallButton label={t("Export")} onPress={() => void shareExercise(exercise)} />
                <SmallButton destructive label={t("Delete")} onPress={() => confirmDelete(exercise)} />
              </View>
            </View>
          </Card>
        ))}
        <ActionButton label={t("+ Add exercise")} onPress={() => openForm(null)} />
        <ActionButton kind="secondary" label={t("Import MistyStep file")} onPress={() => void importFile()} />
      </PageScroll>

      <ModalSheet onRequestClose={closeForm} visible={formVisible}>
        {formVisible && (
          <ExerciseForm initial={exerciseToEdit} onCancel={closeForm} onSave={save} />
        )}
      </ModalSheet>
    </Screen>
  );
}

function safeName(value: string): string {
  return value.trim().replace(/[^a-z0-9_-]+/gi, "-").replace(/^-+|-+$/g, "") || "exercise";
}

const styles = StyleSheet.create({
  cardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  exerciseSummary: { flex: 1, gap: 4 },
  actions: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 5 },
});
