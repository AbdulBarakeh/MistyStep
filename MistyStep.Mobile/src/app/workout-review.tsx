import { useEffect, useMemo, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, StyleSheet, Text, TextInput, View } from "react-native";

import { ActionButton, Card, PageHeading, PageScroll, Screen, useSharedStyles } from "@/components/ui";
import { getPalette } from "@/constants/app-theme";
import { getWorkoutRecordsForSession, updateWorkoutRecords } from "@/database";
import { useAppData } from "@/state/app-context";
import type { WorkoutRecord } from "@/types";
import { showError } from "@/utilities/util";

type EditableRecord = {
  record: WorkoutRecord;
  reps: string;
};

export default function WorkoutReviewScreen() {
  const { programId, recordSet } = useLocalSearchParams<{
    programId?: string;
    recordSet?: string;
  }>();
  const { exercises, programs, language, reload, t, theme } = useAppData();
  const colors = getPalette(theme);
  const styles = useMemo(() => createStyles(getPalette(theme)), [theme]);
  const sharedStyles = useSharedStyles();
  const [rows, setRows] = useState<EditableRecord[]>([]);
  const [queryLoading, setQueryLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const loading = queryLoading && Boolean(programId && recordSet);
  const program = programs.find((item) => item.id === programId);

  useEffect(() => {
    let active = true;
    if (!programId || !recordSet) return;

    void getWorkoutRecordsForSession(programId, recordSet)
      .then((records) => {
        if (active) {
          setRows(records.map((record) => ({ record, reps: String(record.reps) })));
        }
      })
      .catch((error) => showError(error, language))
      .finally(() => {
        if (active) setQueryLoading(false);
      });
    return () => {
      active = false;
    };
  }, [language, programId, recordSet]);

  const orderedRows = useMemo(() => rows.slice().sort((a, b) =>
    (program?.exerciseIds.indexOf(a.record.exerciseId) ?? 0) -
    (program?.exerciseIds.indexOf(b.record.exerciseId) ?? 0),
  ), [program?.exerciseIds, rows]);

  const save = async () => {
    if (!programId || !recordSet || saving) return;
    const invalid = rows.some(({ reps }) =>
      reps.trim() === "" || !Number.isFinite(Number(reps)) || Number(reps) < 0,
    );
    if (invalid) {
      showError(new Error(t("Enter a valid repetition count for every exercise.")), language);
      return;
    }

    setSaving(true);
    try {
      await updateWorkoutRecords(rows.map(({ record, reps }) => ({
        ...record,
        reps: Number(reps),
      })));
      await reload();
      router.replace({ pathname: "/results", params: { programId, recordSet } });
    } catch (error) {
      showError(error, language);
    } finally {
      setSaving(false);
    }
  };

  const updateReps = (id: string, reps: string) => {
    setRows((current) => current.map((row) =>
      row.record.id === id ? { ...row, reps } : row,
    ));
  };

  return (
    <Screen>
      <PageScroll>
        <PageHeading
          title={t("Review repetitions")}
          subtitle={t("Check or correct the repetition count for each exercise before viewing results.")}
        />
        {loading ? (
          <ActivityIndicator color={colors.primary} size="large" />
        ) : orderedRows.length === 0 ? (
          <Text style={sharedStyles.muted}>{t("There are no saved workout results for this session.")}</Text>
        ) : orderedRows.map(({ record, reps }) => {
          const exercise = exercises.find((item) => item.id === record.exerciseId);
          return (
            <Card key={record.id}>
              <Text style={sharedStyles.cardTitle}>{exercise?.name ?? t("Deleted exercise")}</Text>
              <Text style={sharedStyles.muted}>{t("Repetitions")}</Text>
              <TextInput
                accessibilityLabel={t("Repetitions for {0}", exercise?.name ?? t("Deleted exercise"))}
                keyboardType="decimal-pad"
                onChangeText={(value) => updateReps(record.id, value)}
                selectTextOnFocus
                style={styles.input}
                value={reps}
              />
            </Card>
          );
        })}
        <View style={styles.actions}>
          <ActionButton
            disabled={loading || saving || orderedRows.length === 0}
            label={saving ? t("Saving...") : t("Save and view results")}
            onPress={() => void save()}
          />
          <ActionButton
            disabled={loading || saving}
            kind="secondary"
            label={t("Continue to results")}
            onPress={() => {
              if (programId && recordSet) {
                router.replace({ pathname: "/results", params: { programId, recordSet } });
              }
            }}
          />
        </View>
      </PageScroll>
    </Screen>
  );
}

function createStyles(colors: ReturnType<typeof getPalette>) {
  return StyleSheet.create({
    input: {
      minHeight: 48,
      paddingHorizontal: 12,
      borderRadius: 11,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
      color: colors.text,
      fontSize: 17,
    },
    actions: { gap: 9, marginTop: 4, paddingBottom: 14 },
  });
}
