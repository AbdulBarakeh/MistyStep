import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { CheckRow, ActionButton, FormField, SmallButton, sharedStyles } from "@/components/ui";
import { colors } from "@/constants/app-theme";
import type { Exercise, ExerciseProgram, PointBand } from "@/types";
import { formatTime, newId } from "@/utilities/util";

const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function ProgramForm({
  exercises,
  initial,
  onCancel,
  onSave,
}: {
  exercises: Exercise[];
  initial: ExerciseProgram | null;
  onCancel: () => void;
  onSave: (program: ExerciseProgram) => Promise<void>;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [exerciseIds, setExerciseIds] = useState(initial?.exerciseIds ?? []);
  const [reminderEnabled, setReminderEnabled] = useState(initial?.reminderEnabled ?? false);
  const [reminderDays, setReminderDays] = useState(initial?.reminderDays ?? []);
  const [reminderTime, setReminderTime] = useState(initial?.reminderTime ?? "09:00");
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [duration, setDuration] = useState(initial?.exerciseDurationInSeconds?.toString() ?? "");
  const [pause, setPause] = useState(initial?.pauseDurationInSeconds?.toString() ?? "");
  const [pointTable, setPointTable] = useState<PointBand[]>(initial?.pointTable ?? []);
  const [saving, setSaving] = useState(false);

  const toggleExercise = (id: string) => {
    setExerciseIds((ids) => ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id]);
  };
  const toggleDay = (day: number) => {
    setReminderDays((selected) =>
      selected.includes(day)
        ? selected.filter((value) => value !== day)
        : [...selected, day].sort((a, b) => a - b),
    );
  };
  const handleTimeChange = (_event: DateTimePickerEvent, selected?: Date) => {
    if (selected) {
      setReminderTime(
        `${String(selected.getHours()).padStart(2, "0")}:${String(selected.getMinutes()).padStart(2, "0")}`,
      );
    }
    if (Platform.OS === "android") setShowTimePicker(false);
  };

  const pointTableIsValid = pointTable.every((band) =>
    band.category.trim().length > 0 &&
    Number.isFinite(band.minimumPoints) &&
    (band.maximumPoints === null ||
      (Number.isFinite(band.maximumPoints) && band.maximumPoints >= band.minimumPoints)),
  );
  const durationIsValid = (value: string) =>
    value.length === 0 || (Number.isInteger(Number(value)) && Number(value) > 0);
  const canEditReminders = Platform.OS !== "web";
  const valid =
    name.trim().length > 0 &&
    exerciseIds.length > 0 &&
    (!canEditReminders || !reminderEnabled || reminderDays.length > 0) &&
    durationIsValid(duration) &&
    durationIsValid(pause) &&
    pointTableIsValid;

  const pickerDate = new Date();
  const [hour, minute] = reminderTime.split(":").map(Number);
  pickerDate.setHours(hour, minute, 0, 0);

  const submit = async () => {
    if (!valid || saving) return;
    setSaving(true);
    try {
      await onSave({
        id: initial?.id ?? newId(),
        name: name.trim(),
        exerciseIds,
        reminderEnabled,
        reminderTime: reminderEnabled ? reminderTime : null,
        reminderDays: reminderEnabled ? reminderDays : [],
        exerciseDurationInSeconds: duration ? Number(duration) : null,
        pauseDurationInSeconds: pause ? Number(pause) : null,
        pointTable,
      });
    } catch (error) {
      Alert.alert("Could not save program", error instanceof Error ? error.message : "Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const updateBand = (index: number, patch: Partial<PointBand>) => {
    setPointTable((all) => all.map((band, position) =>
      position === index ? { ...band, ...patch } : band,
    ));
  };

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      nestedScrollEnabled
    >
      <Text style={styles.title}>{initial ? "Edit program" : "New program"}</Text>
      <FormField
        autoFocus
        label="Program name"
        onChangeText={setName}
        placeholder="e.g. Morning circuit"
        value={name}
      />

      <Text style={styles.label}>Exercises</Text>
      {exercises.length === 0 ? (
        <Text style={sharedStyles.muted}>Add exercises in the catalog before creating a program.</Text>
      ) : exercises.map((exercise) => (
        <CheckRow
          key={exercise.id}
          checked={exerciseIds.includes(exercise.id)}
          label={`${exercise.name} · ${exercise.pointsPerRep} pts/rep`}
          onPress={() => toggleExercise(exercise.id)}
        />
      ))}

      <View style={styles.inlineFields}>
        <FormField
          containerStyle={styles.inlineField}
          label="Exercise timer (sec)"
          keyboardType="number-pad"
          onChangeText={setDuration}
          placeholder="Optional"
          value={duration}
        />
        <FormField
          containerStyle={styles.inlineField}
          label="Rest timer (sec)"
          keyboardType="number-pad"
          onChangeText={setPause}
          placeholder="Optional"
          value={pause}
        />
      </View>

      <View style={sharedStyles.divider} />
      {canEditReminders ? (
        <>
          <CheckRow
            checked={reminderEnabled}
            label="Workout reminders"
            onPress={() => setReminderEnabled((enabled) => !enabled)}
          />
          {reminderEnabled && (
            <View style={styles.reminderSection}>
              <Text style={styles.label}>Repeat on</Text>
              <View style={styles.weekdays}>
                {weekdays.map((day, index) => {
                  const selected = reminderDays.includes(index);
                  return (
                    <Pressable
                      key={day}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: selected }}
                      onPress={() => toggleDay(index)}
                      style={[styles.dayChip, selected && styles.dayChipSelected]}
                    >
                      <Text style={[styles.dayLabel, selected && styles.dayLabelSelected]}>{day}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={styles.label}>Reminder time</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => setShowTimePicker(true)}
                style={styles.timeButton}
              >
                <Text style={styles.timeText}>{formatTime(reminderTime)}</Text>
                <Text style={sharedStyles.muted}>Change</Text>
              </Pressable>
              {showTimePicker && (
                <View>
                  <DateTimePicker
                    display={Platform.OS === "ios" ? "spinner" : "default"}
                    mode="time"
                    onChange={handleTimeChange}
                    value={pickerDate}
                  />
                  {Platform.OS === "ios" && (
                    <ActionButton label="Done" kind="secondary" onPress={() => setShowTimePicker(false)} />
                  )}
                </View>
              )}
              <Text style={styles.helperText}>A notification repeats on each selected day.</Text>
            </View>
          )}
        </>
      ) : (
        <Text style={sharedStyles.muted}>Scheduled reminders are available on iOS and Android.</Text>
      )}

      <View style={sharedStyles.divider} />
      <Text style={styles.label}>Point table (optional)</Text>
      {pointTable.map((band, index) => (
        <View key={`point-band-${index}`} style={styles.bandRow}>
          <TextInput
            accessibilityLabel="Category"
            onChangeText={(category) => updateBand(index, { category })}
            placeholder="Category"
            style={[styles.input, styles.bandCategory]}
            value={band.category}
          />
          <TextInput
            accessibilityLabel="Minimum points"
            keyboardType="decimal-pad"
            onChangeText={(value) => updateBand(index, {
              minimumPoints: value.trim() === "" ? 0 : Number(value),
            })}
            placeholder="From"
            style={[styles.input, styles.bandPoints]}
            value={String(band.minimumPoints)}
          />
          <TextInput
            accessibilityLabel="Maximum points"
            keyboardType="decimal-pad"
            onChangeText={(value) => updateBand(index, {
              maximumPoints: value.trim() === "" ? null : Number(value),
            })}
            placeholder="To"
            style={[styles.input, styles.bandPoints]}
            value={band.maximumPoints === null ? "" : String(band.maximumPoints)}
          />
          <Pressable
            accessibilityLabel="Remove point category"
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => setPointTable((all) => all.filter((_, position) => position !== index))}
          >
            <Text style={styles.deleteMark}>×</Text>
          </Pressable>
        </View>
      ))}
      <SmallButton
        label="+ Add point category"
        onPress={() => setPointTable((all) => [
          ...all,
          { category: "", minimumPoints: 0, maximumPoints: null },
        ])}
      />

      <View style={styles.actions}>
        <View style={styles.action}>
          <ActionButton label="Cancel" kind="secondary" onPress={onCancel} />
        </View>
        <View style={styles.action}>
          <ActionButton
            disabled={!valid || saving}
            label={saving ? "Saving..." : "Save program"}
            onPress={() => void submit()}
          />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: 8, paddingBottom: 8 },
  title: { color: colors.text, fontSize: 21, fontWeight: "700", marginBottom: 5 },
  label: { color: colors.text, fontSize: 13, fontWeight: "600" },
  inlineFields: { flexDirection: "row", gap: 8 },
  inlineField: { flex: 1 },
  reminderSection: { gap: 8, paddingHorizontal: 3, paddingBottom: 4 },
  weekdays: { flexDirection: "row", justifyContent: "space-between", gap: 4 },
  dayChip: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
  },
  dayChipSelected: { backgroundColor: colors.primary },
  dayLabel: { color: colors.muted, fontSize: 11, fontWeight: "700" },
  dayLabelSelected: { color: colors.surface },
  timeButton: {
    minHeight: 46,
    paddingHorizontal: 12,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  timeText: { color: colors.text, fontSize: 15, fontWeight: "600" },
  helperText: { color: colors.muted, fontSize: 12, lineHeight: 17 },
  bandRow: { flexDirection: "row", gap: 5, alignItems: "center" },
  input: {
    minHeight: 44,
    paddingHorizontal: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: 14,
  },
  bandCategory: { flex: 2 },
  bandPoints: { flex: 1 },
  deleteMark: { color: colors.danger, fontSize: 25, paddingHorizontal: 3 },
  actions: { flexDirection: "row", gap: 9, marginTop: 8 },
  action: { flex: 1 },
});
