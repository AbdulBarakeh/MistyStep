import { useEffect, useMemo, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { ActionButton, Card, EmptyState, PageScroll, Screen, useSharedStyles } from "@/components/ui";
import { getPalette } from "@/constants/app-theme";
import { useAppData } from "@/state/app-context";
import { formatRecordSet, showError } from "@/utilities/util";

export default function ResultsScreen() {
  const { programId, recordSet } = useLocalSearchParams<{
    programId?: string;
    recordSet?: string;
  }>();
  const { exercises, programs, records, t, theme, language, reload } = useAppData();
  const styles = useMemo(() => createStyles(getPalette(theme)), [theme]);
  const sharedStyles = useSharedStyles();
  const [refreshing, setRefreshing] = useState(true);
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

  useEffect(() => {
    let active = true;
    void Promise.resolve()
      .then(reload)
      .catch((error) => showError(error, language))
      .finally(() => {
        if (active) setRefreshing(false);
      });
    return () => {
      active = false;
    };
  }, [language, reload]);

  if (refreshing) {
    return (
      <Screen>
        <ActivityIndicator color={getPalette(theme).primary} size="large" />
      </Screen>
    );
  }

  return (
    <Screen>
      <PageScroll>
        {rows.length === 0 ? (
          <>
            <EmptyState
              title={t("No completed exercises")}
              detail={t("There are no saved workout results for this session.")}
            />
            <ActionButton label={t("Back to programs")} onPress={() => router.replace("/(tabs)/programs")} />
          </>
        ) : (
          <>
            <Text style={styles.eyebrow}>{t("WORKOUT COMPLETE")}</Text>
            <Text style={styles.title}>{program?.name ?? t("Workout results")}</Text>
            {recordSet && <Text style={sharedStyles.muted}>{formatRecordSet(recordSet, language)}</Text>}
            <View style={styles.scoreCard}>
              <Text style={styles.scoreLabel}>{t("TOTAL POINTS")}</Text>
              <Text style={styles.scoreValue}>{totalPoints.toFixed(2)}</Text>
              {program?.pointTable.length ? (
                <Text style={styles.category}>
                  {category?.category ?? t("No category defined for this score")}
                </Text>
              ) : null}
            </View>
            {rows.map(({ record, exercise, points }) => (
              <Card key={record.id}>
                <View style={styles.recordRow}>
                  <Text style={sharedStyles.cardTitle}>{exercise.name}</Text>
                  <Text style={sharedStyles.muted}>{t("{0} reps", record.reps)}</Text>
                </View>
                <Text style={styles.earnedPoints}>
                  {t("{0} points · {1} points per rep", points.toFixed(2), exercise.pointsPerRep)}
                </Text>
              </Card>
            ))}
            {program?.pointTable.length ? (
              <Card>
                <Text style={sharedStyles.cardTitle}>{t("Point categories")}</Text>
                {program.pointTable
                  .slice()
                  .sort((a, b) => a.minimumPoints - b.minimumPoints)
                  .map((band, index) => (
                    <Text key={`${band.category}-${index}`} style={sharedStyles.muted}>
                      {band.category} · {band.minimumPoints}–{band.maximumPoints ?? t("Above")}
                    </Text>
                  ))}
              </Card>
            ) : null}
            <ActionButton label={t("Back to programs")} onPress={() => router.replace("/(tabs)/programs")} />
          </>
        )}
      </PageScroll>
    </Screen>
  );
}

function createStyles(colors: ReturnType<typeof getPalette>) {
  return StyleSheet.create({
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
}
