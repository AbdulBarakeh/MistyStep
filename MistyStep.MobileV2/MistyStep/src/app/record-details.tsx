import { useMemo } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Card, EmptyState, PageHeading, PageScroll, Screen, sharedStyles } from "@/components/ui";
import { colors } from "@/constants/app-theme";
import { useAppData } from "@/state/app-context";
import { formatRecordSet } from "@/utilities/util";

export default function RecordDetailsScreen() {
  const { programId, recordSet } = useLocalSearchParams<{
    programId?: string;
    recordSet?: string;
  }>();
  const { exercises, programs, records } = useAppData();
  const program = programs.find((item) => item.id === programId);
  const rows = useMemo(() => records
    .filter((record) =>
      record.exerciseProgramId === programId && record.recordSet === recordSet,
    )
    .map((record) => {
      const exercise = exercises.find((item) => item.id === record.exerciseId);
      return exercise
        ? {
          exercise,
          repetitions: record.reps,
          pointsEarned: record.reps * exercise.pointsPerRep,
        }
        : null;
    })
    .filter((row) => row !== null)
    .sort((a, b) =>
      (program?.exerciseIds.indexOf(a.exercise.id) ?? 0) -
      (program?.exerciseIds.indexOf(b.exercise.id) ?? 0),
    ), [exercises, program?.exerciseIds, programId, recordSet, records]);
  const total = rows.reduce((sum, row) => sum + row.pointsEarned, 0);

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backLabel}>‹ Back to records</Text>
        </Pressable>
      </View>
      <PageScroll>
        <PageHeading
          title="Workout details"
          subtitle={`${program?.name ?? "Workout"} · ${recordSet ? formatRecordSet(recordSet) : ""}`}
        />
        {rows.length === 0 ? (
          <EmptyState title="Workout not found" detail="This session has no saved exercise records." />
        ) : (
          <>
            <Card>
              <Text style={styles.totalLabel}>TOTAL POINTS</Text>
              <Text style={styles.total}>{total.toFixed(2)}</Text>
            </Card>
            {rows.map(({ exercise, repetitions, pointsEarned }) => (
              <Card key={exercise.id}>
                <View style={styles.row}>
                  <Text style={sharedStyles.cardTitle}>{exercise.name}</Text>
                  <Text style={sharedStyles.muted}>{repetitions} reps</Text>
                </View>
                <Text style={sharedStyles.muted}>
                  {exercise.pointsPerRep} points per rep · {pointsEarned.toFixed(2)} points earned
                </Text>
              </Card>
            ))}
          </>
        )}
      </PageScroll>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { minHeight: 48, justifyContent: "center", paddingHorizontal: 18 },
  backButton: { minHeight: 42, justifyContent: "center", alignSelf: "flex-start" },
  backLabel: { color: colors.primary, fontSize: 15, fontWeight: "600" },
  totalLabel: { color: colors.muted, fontSize: 12, fontWeight: "700" },
  total: { color: colors.primaryDark, fontSize: 34, fontWeight: "800" },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
});
