import { useMemo } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Card, EmptyState, PageHeading, PageScroll, Screen, useSharedStyles } from "@/components/ui";
import { getPalette } from "@/constants/app-theme";
import { useAppData } from "@/state/app-context";
import { formatRecordSet } from "@/utilities/util";

export default function RecordDetailsScreen() {
  const { programId, recordSet } = useLocalSearchParams<{
    programId?: string;
    recordSet?: string;
  }>();
  const { exercises, programs, records, language, t, theme } = useAppData();
  const styles = useMemo(() => createStyles(getPalette(theme)), [theme]);
  const sharedStyles = useSharedStyles();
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
          <Text style={styles.backLabel}>‹ {t("Back to records")}</Text>
        </Pressable>
      </View>
      <PageScroll>
        <PageHeading
          title={t("Workout details")}
          subtitle={`${program?.name ?? t("Workout")} · ${recordSet ? formatRecordSet(recordSet, language) : ""}`}
        />
        {rows.length === 0 ? (
          <EmptyState
            title={t("Workout not found")}
            detail={t("This session has no saved exercise records.")}
          />
        ) : (
          <>
            <Card>
              <Text style={styles.totalLabel}>{t("TOTAL POINTS")}</Text>
              <Text style={styles.total}>{total.toFixed(2)}</Text>
            </Card>
            {rows.map(({ exercise, repetitions, pointsEarned }) => (
              <Card key={exercise.id}>
                <View style={styles.row}>
                  <Text style={sharedStyles.cardTitle}>{exercise.name}</Text>
                  <Text style={sharedStyles.muted}>{t("{0} reps", repetitions)}</Text>
                </View>
                <Text style={sharedStyles.muted}>
                  {t("{0} points per rep · {1} points earned", exercise.pointsPerRep, pointsEarned.toFixed(2))}
                </Text>
              </Card>
            ))}
          </>
        )}
      </PageScroll>
    </Screen>
  );
}

function createStyles(colors: ReturnType<typeof getPalette>) {
  return StyleSheet.create({
  header: { minHeight: 48, justifyContent: "center", paddingHorizontal: 18 },
  backButton: { minHeight: 42, justifyContent: "center", alignSelf: "flex-start" },
  backLabel: { color: colors.primary, fontSize: 15, fontWeight: "600" },
  totalLabel: { color: colors.muted, fontSize: 12, fontWeight: "700" },
  total: { color: colors.primaryDark, fontSize: 34, fontWeight: "800" },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  });
}
