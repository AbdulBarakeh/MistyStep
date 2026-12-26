import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";

import { ActionButton, Screen, useSharedStyles } from "@/components/ui";
import { ModalSheet } from "@/components/modals/base";
import { getPalette } from "@/constants/app-theme";
import { saveWorkoutRecords } from "@/database";
import type { WorkoutRecord } from "@/types";
import { formatDuration, newId, showError } from "@/utilities/util";
import { useAppData } from "@/state/app-context";

export default function WorkoutScreen() {
  const { programId } = useLocalSearchParams<{ programId?: string }>();
  const { activeWorkout, records, setActiveWorkout, reload, language, t, theme } = useAppData();
  const styles = useMemo(() => createStyles(getPalette(theme)), [theme]);
  const sharedStyles = useSharedStyles();
  const advancing = useRef(false);
  const [completion, setCompletion] = useState<{ programId: string; recordSet: string } | null>(null);
  const workout = activeWorkout?.program.id === programId ? activeWorkout : null;

  const advance = useCallback(async () => {
    const current = activeWorkout;
    if (!current || current.program.id !== programId || advancing.current || completion) return;
    const reps = Number(current.reps);
    if (!Number.isFinite(reps) || reps < 0) {
      Alert.alert(
        t("Invalid repetitions"),
        t("Enter a valid number of repetitions before continuing."),
      );
      return;
    }

    advancing.current = true;
    try {
      const exercise = current.exercises[current.index];
      const record: WorkoutRecord = {
        id: newId(),
        recordSet: current.recordSet,
        exerciseId: exercise.id,
        exerciseProgramId: current.program.id,
        reps,
      };
      await saveWorkoutRecords([record]);

      if (current.index === current.exercises.length - 1) {
        setActiveWorkout({ ...current, deadlineAt: null, remainingSeconds: null });
        try {
          await reload();
        } catch (error) {
          showError(error, language);
        }
        setCompletion({ programId: current.program.id, recordSet: current.recordSet });
        return;
      }

      const duration = current.program.exerciseDurationInSeconds;
      setActiveWorkout({
        ...current,
        index: current.index + 1,
        reps: "0",
        phase: "exercise",
        deadlineAt: duration === null ? null : Date.now() + duration * 1000,
        remainingSeconds: duration,
      });

      try {
        await reload();
      } catch (error) {
        showError(error, language);
      }
    } catch (error) {
      showError(error, language);
    } finally {
      advancing.current = false;
    }
  }, [activeWorkout, completion, language, programId, reload, setActiveWorkout, t]);

  const deadlineAt = workout?.deadlineAt;
  const phase = workout?.phase;
  const remainingSeconds = workout?.remainingSeconds;
  const pauseDuration = workout?.program.pauseDurationInSeconds ?? 0;
  useEffect(() => {
    if (deadlineAt == null) return;
    const timerDeadlineAt = deadlineAt;
    const tick = () => {
      const nextRemainingSeconds = Math.max(0, Math.ceil((timerDeadlineAt - Date.now()) / 1000));
      setActiveWorkout((current) => {
        if (
          !current ||
          current.deadlineAt !== timerDeadlineAt ||
          current.remainingSeconds === nextRemainingSeconds
        ) {
          return current;
        }
        return { ...current, remainingSeconds: nextRemainingSeconds };
      });
    };
    tick();
    const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
  }, [deadlineAt, setActiveWorkout]);

  useEffect(() => () => setActiveWorkout(null), [setActiveWorkout]);

  useEffect(() => {
    if (remainingSeconds !== 0 || phase === undefined) return;
    if (phase === "exercise" && pauseDuration > 0) {
      setActiveWorkout((current) => {
        if (!current || current.deadlineAt !== deadlineAt) return current;
        return {
          ...current,
          phase: "pause",
          deadlineAt: Date.now() + pauseDuration * 1000,
          remainingSeconds: pauseDuration,
        };
      });
      return;
    }
    void Promise.resolve().then(advance);
  }, [advance, deadlineAt, pauseDuration, phase, remainingSeconds, setActiveWorkout]);

  const exitWorkout = () => {
    Alert.alert(
      t("Exit workout?"),
      t("The current exercise will not be recorded. Completed exercises will remain in your records."),
      [
        { text: t("Keep going"), style: "cancel" },
        {
          text: t("Exit"),
          style: "destructive",
          onPress: () => {
            setActiveWorkout(null);
            router.replace("/(tabs)/programs");
          },
        },
      ],
    );
  };

  if (!workout) {
    return (
      <Screen>
        <View style={styles.missing}>
          <Text style={styles.title}>{t("Workout not found")}</Text>
          <Text style={sharedStyles.muted}>
            {t("Start a program from the Programs tab to begin a workout.")}
          </Text>
          <ActionButton label={t("Back to programs")} onPress={() => router.replace("/(tabs)/programs")} />
        </View>
      </Screen>
    );
  }

  const exercise = workout.exercises[workout.index];
  const completedPoints = records
    .filter((record) => record.recordSet === workout.recordSet)
    .reduce((sum, record) => {
      const completedExercise = workout.exercises.find((item) => item.id === record.exerciseId);
      return sum + record.reps * (completedExercise?.pointsPerRep ?? 0);
    }, 0);
  const continueToResults = () => {
    if (!completion) return;
    setActiveWorkout(null);
    router.replace({
      pathname: "/results",
      params: completion,
    });
  };
  const reviewRepetitions = () => {
    if (!completion) return;
    router.replace({
      pathname: "/workout-review",
      params: completion,
    });
  };
  const adjustRepetitions = (amount: number) => {
    setActiveWorkout((current) => {
      if (!current) return current;
      const repetitions = Number(current.reps);
      const nextRepetitions = Math.max(
        0,
        (Number.isFinite(repetitions) ? repetitions : 0) + amount,
      );
      return { ...current, reps: String(nextRepetitions) };
    });
  };

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" onPress={exitWorkout} style={styles.backButton}>
          <Text style={styles.backLabel}>{t("Exit")}</Text>
        </Pressable>
        <Text style={styles.programName} numberOfLines={1}>{workout.program.name}</Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.content}>
        <Text style={styles.eyebrow}>
          {t("EXERCISE {0} OF {1}", workout.index + 1, workout.exercises.length)}
        </Text>
        {workout.index + 1 < workout.exercises.length && (
          <Text style={sharedStyles.muted}>
            {t("Up next · {0}", workout.exercises[workout.index + 1].name)}
          </Text>
        )}
        <View style={styles.exerciseCard}>
          <Text style={styles.phase}>
            {workout.phase === "pause" ? t("REST") : t("CURRENT EXERCISE")}
          </Text>
          <Text style={styles.exerciseName}>{exercise.name}</Text>
          <Text style={sharedStyles.muted}>
            {exercise.pointsPerRep} {t("points per rep")}
          </Text>
          <Text style={styles.repsLabel}>{t("Repetitions")}</Text>
          <View style={styles.repsControls}>
            <Pressable
              accessibilityLabel={t("Decrease repetitions")}
              accessibilityRole="button"
              onPress={() => adjustRepetitions(-1)}
              style={styles.repsAdjustButton}
            >
              <Text style={styles.repsAdjustSign}>-</Text>
            </Pressable>
            <TextInput
              accessibilityLabel={t("Repetitions")}
              keyboardType="decimal-pad"
              onChangeText={(reps) =>
                setActiveWorkout((current) => current ? { ...current, reps } : null)
              }
              selectTextOnFocus
              style={styles.repsInput}
              value={workout.reps}
            />
            <Pressable
              accessibilityLabel={t("Increase repetitions")}
              accessibilityRole="button"
              onPress={() => adjustRepetitions(1)}
              style={styles.repsAdjustButton}
            >
              <Text style={styles.repsAdjustSign}>+</Text>
            </Pressable>
          </View>
          {workout.remainingSeconds !== null && (
            <Text accessibilityLiveRegion="polite" style={styles.timer}>
              {formatDuration(workout.remainingSeconds)}
            </Text>
          )}
        </View>
        <Text style={sharedStyles.muted}>
          {t("Workout score so far: {0} points", completedPoints.toFixed(2))}
        </Text>
        <View style={styles.actions}>
          <ActionButton
            label={t(workout.phase === "pause"
              ? "Skip rest"
              : workout.index === workout.exercises.length - 1
                ? "Finish workout"
                : "Next exercise")}
            onPress={() => void advance()}
          />
          <ActionButton kind="secondary" label={t("Exit workout")} onPress={exitWorkout} />
        </View>
      </View>
      <ModalSheet
        onRequestClose={continueToResults}
        visible={completion !== null}
      >
        <View style={styles.completionPrompt}>
          <Text style={styles.promptTitle}>{t("Review repetitions")}</Text>
          <Text style={sharedStyles.muted}>{t("Would you like to review your repetitions?")}</Text>
          <ActionButton label={t("Yes, review")} onPress={reviewRepetitions} />
          <ActionButton
            kind="secondary"
            label={t("Continue to results")}
            onPress={continueToResults}
          />
        </View>
      </ModalSheet>
    </Screen>
  );
}

function createStyles(colors: ReturnType<typeof getPalette>) {
  return StyleSheet.create({
  header: {
    minHeight: 54,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backButton: { minWidth: 54, minHeight: 42, justifyContent: "center" },
  backLabel: { color: colors.primary, fontSize: 15, fontWeight: "600" },
  programName: { flex: 1, color: colors.text, fontSize: 17, fontWeight: "700", textAlign: "center" },
  headerSpacer: { width: 54 },
  content: { flex: 1, padding: 20, gap: 12 },
  eyebrow: { color: colors.primary, fontSize: 12, fontWeight: "800", letterSpacing: 1.2 },
  exerciseCard: {
    marginTop: 8,
    padding: 22,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 9,
  },
  phase: { color: colors.primary, fontSize: 11, fontWeight: "800", letterSpacing: 1.1 },
  exerciseName: { color: colors.text, fontSize: 27, fontWeight: "700", marginVertical: 4 },
  repsLabel: { color: colors.text, fontSize: 13, fontWeight: "600", marginTop: 6 },
  repsControls: { flexDirection: "row", alignItems: "center", gap: 10 },
  repsAdjustButton: {
    width: 58,
    minHeight: 70,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  repsAdjustSign: { color: colors.primary, fontSize: 30, fontWeight: "700" },
  repsInput: {
    flex: 1,
    minHeight: 70,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    textAlign: "center",
    color: colors.text,
    fontSize: 32,
    fontWeight: "700",
    backgroundColor: colors.background,
  },
  timer: { color: colors.primary, textAlign: "center", fontSize: 39, fontWeight: "700", paddingVertical: 5 },
  actions: { gap: 9, marginTop: "auto", paddingBottom: 14 },
  missing: { flex: 1, justifyContent: "center", padding: 24, gap: 14 },
    title: { color: colors.text, fontSize: 21, fontWeight: "700" },
    completionPrompt: { gap: 12, paddingBottom: 8 },
    promptTitle: { color: colors.text, fontSize: 21, fontWeight: "700" },
  });
}
