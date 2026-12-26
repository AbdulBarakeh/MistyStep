import { useMemo } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { ActionButton, Card, EmptyState, PageScroll, Screen, sharedStyles } from "@/components/ui";
import { colors } from "@/constants/app-theme";
import { useAppData } from "@/state/app-context";
import { formatRecordSet } from "@/utilities/util";

export default function ResultsScreen() {
  const { programId, recordSet } = useLocalSearchParams<{
    programId?: string;
    recordSet?: string;
  }>();
  const { exercises, programs, records } = useAppData();
  const program = programs.find((item) => item.id === programId);
  const workoutRecords = records.filter(
    (record) => record.exerciseProgramId === programId && record.recordSet === recordSet,
  );
  const rows = useMemo(() => workoutRecords
    .map((record) => {
      const exercise = exercises.find((item) => item.id === record.exerciseId);
      return exercise
        ? { record, exercise, points: record.reps * exercise.pointsPerRep }
        : null;
    })
    .filter((row) => row !== null)
    .sort((a, b) =>
      (program?.exerciseIds.indexOf(a.record.exerciseId) ?? 0) -
      (program?.exerciseIds.indexOf(b.record.exerciseId) ?? 0),
    ), [exercises, program?.exerciseIds, workoutRecords]);
  const totalPoints = rows.reduce((sum, row) => sum + row.points, 0);
  const category = program?.pointTable
    .slice()
    .sort((a, b) => a.minimumPoints - b.minimumPoints)
    .find((band) =>
      totalPoints >= band.minimumPoints &&
      (band.maximumPoints === null || totalPoints <= band.maximumPoints),
    );

  return (
    <Screen>
      <PageScroll>
        {rows.length === 0 ? (
          <>
            <EmptyState
              title="No completed exercises"
              detail="There are no saved workout results for this session."
            />
            <ActionButton label="Back to programs" onPress={() => router.replace("/(tabs)/programs")} />
          </>
        ) : (
          <>
            <Text style={styles.eyebrow}>WORKOUT COMPLETE</Text>
            <Text style={styles.title}>{program?.name ?? "Workout results"}</Text>
            {recordSet && <Text style={sharedStyles.muted}>{formatRecordSet(recordSet)}</Text>}
            <View style={styles.scoreCard}>
              <Text style={styles.scoreLabel}>TOTAL POINTS</Text>
              <Text style={styles.scoreValue}>{totalPoints.toFixed(2)}</Text>
              {program?.pointTable.length ? (
                <Text style={styles.category}>
                  {category?.category ?? "No category defined for this score"}
                </Text>
              ) : null}
            </View>
            {rows.map(({ record, exercise, points }) => (
              <Card key={record.id}>
                <View style={styles.recordRow}>
                  <Text style={sharedStyles.cardTitle}>{exercise.name}</Text>
                  <Text style={sharedStyles.muted}>{record.reps} reps</Text>
                </View>
                <Text style={styles.earnedPoints}>
                  {points.toFixed(2)} points · {exercise.pointsPerRep} points per rep
                </Text>
              </Card>
            ))}
            {program?.pointTable.length ? (
              <Card>
                <Text style={sharedStyles.cardTitle}>Point categories</Text>
                {program.pointTable
                  .slice()
                  .sort((a, b) => a.minimumPoints - b.minimumPoints)
                  .map((band, index) => (
                    <Text key={`${band.category}-${index}`} style={sharedStyles.muted}>
                      {band.category} · {band.minimumPoints}–{band.maximumPoints ?? "Above"}
                    </Text>
                  ))}
              </Card>
            ) : null}
            <ActionButton label="Back to programs" onPress={() => router.replace("/(tabs)/programs")} />
          </>
        )}
      </PageScroll>
    </Screen>
  );
}

const styles = StyleSheet.create({
  eyebrow: { color: colors.primary, fontSize: 12, fontWeight: "800", letterSpacing: 1.2 },
  title: { color: colors.text, fontSize: 25, fontWeight: "700" },
  scoreCard: {
    alignItems: "center",
    gap: 5,
    padding: 22,
    marginVertical: 6,
    borderRadius: 20,
    backgroundColor: colors.primarySoft,
  },
  scoreLabel: { color: colors.muted, fontSize: 12, fontWeight: "700" },
  scoreValue: { color: colors.primaryDark, fontSize: 43, fontWeight: "800" },
  category: { color: colors.text, fontSize: 16, fontWeight: "700" },
  recordRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  earnedPoints: { color: colors.primary, fontSize: 13, fontWeight: "700" },
});
