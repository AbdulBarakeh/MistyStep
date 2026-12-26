import { useMemo } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import {
  ActionButton,
  Card,
  EmptyState,
  PageHeading,
  PageScroll,
  Screen,
  useSharedStyles,
} from "@/components/ui";
import { getPalette } from "@/constants/app-theme";
import { useAppData } from "@/state/app-context";
import type { WorkoutRecord } from "@/types";
import { formatRecordSet } from "@/utilities/util";

export default function RecordsScreen() {
  const { programId } = useLocalSearchParams<{ programId?: string }>();
  const { exercises, programs, records, language, t, theme } = useAppData();
  const styles = useMemo(() => createStyles(getPalette(theme)), [theme]);
  const sharedStyles = useSharedStyles();
  const program = programs.find((item) => item.id === programId);
  const workouts = useMemo(() => {
    const grouped = new Map<string, WorkoutRecord[]>();
    for (const record of records) {
      if (programId && record.exerciseProgramId !== programId) continue;
      const key = `${record.exerciseProgramId}:${record.recordSet}`;
      grouped.set(key, [...(grouped.get(key) ?? []), record]);
    }
    return [...grouped.entries()]
      .map(([key, items]) => ({
        key,
        records: items,
        recordSet: items[0].recordSet,
        programId: items[0].exerciseProgramId,
      }))
      .sort((a, b) => b.recordSet.localeCompare(a.recordSet));
  }, [programId, records]);

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backLabel}>‹ {t("Back")}</Text>
        </Pressable>
      </View>
      <PageScroll>
        <PageHeading
          title={program?.name ?? t(programId ? "Workout records" : "Workout history")}
          subtitle={t("A record of every completed session.")}
        />
        {programId && !program ? (
          <EmptyState
            title={t("Workout not found")}
            detail={t("This program is no longer available.")}
          />
        ) : workouts.length === 0 ? (
          <EmptyState
            title={t("No workout records")}
            detail={t("Completed workouts will appear here.")}
          />
        ) : workouts.map(({ key, records: sessionRecords, recordSet, programId: sessionProgramId }) => {
          const sessionProgram = programs.find((item) => item.id === sessionProgramId);
          const points = sessionRecords.reduce((sum, record) => {
            const exercise = exercises.find((item) => item.id === record.exerciseId);
            return sum + record.reps * (exercise?.pointsPerRep ?? 0);
          }, 0);
          return (
            <Card key={key}>
              <Text style={sharedStyles.cardTitle}>{sessionProgram?.name ?? t("Deleted program")}</Text>
              <Text style={sharedStyles.muted}>{formatRecordSet(recordSet, language)}</Text>
              <Text style={styles.points}>
                {t("{0} exercises · {1} points", sessionRecords.length, points.toFixed(2))}
              </Text>
              <View style={styles.details}>
                <ActionButton
                  kind="secondary"
                  label={t("View details")}
                  onPress={() => router.push({
                    pathname: "/record-details",
                    params: { programId: sessionProgramId, recordSet },
                  })}
                />
              </View>
            </Card>
          );
        })}
      </PageScroll>
    </Screen>
  );
}

function createStyles(colors: ReturnType<typeof getPalette>) {
  return StyleSheet.create({
  header: { minHeight: 48, justifyContent: "center", paddingHorizontal: 18 },
  backButton: { minHeight: 42, justifyContent: "center", alignSelf: "flex-start" },
  backLabel: { color: colors.primary, fontSize: 15, fontWeight: "600" },
  points: { color: colors.primary, fontSize: 14, fontWeight: "700" },
  details: { marginTop: 4 },
  });
}
