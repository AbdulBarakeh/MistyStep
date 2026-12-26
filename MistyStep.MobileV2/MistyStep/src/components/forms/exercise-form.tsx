import { useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";

import { colors } from "@/constants/app-theme";
import { ActionButton, FormField, sharedStyles } from "@/components/ui";
import type { Exercise } from "@/types";
import { newId } from "@/utilities/util";

export function ExerciseForm({
  initial,
  onCancel,
  onSave,
}: {
  initial: Exercise | null;
  onCancel: () => void;
  onSave: (exercise: Exercise) => Promise<void>;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [points, setPoints] = useState(String(initial?.pointsPerRep ?? 1));
  const [saving, setSaving] = useState(false);
  const pointsValue = Number(points);
  const valid = name.trim().length > 0 && Number.isFinite(pointsValue) && pointsValue >= 0;

  const submit = async () => {
    if (!valid || saving) return;
    setSaving(true);
    try {
      await onSave({
        id: initial?.id ?? newId(),
        name: name.trim(),
        pointsPerRep: pointsValue,
      });
    } catch (error) {
      Alert.alert("Could not save exercise", error instanceof Error ? error.message : "Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.content}>
      <Text style={styles.title}>{initial ? "Edit exercise" : "New exercise"}</Text>
      <FormField
        autoFocus
        label="Exercise name"
        onChangeText={setName}
        placeholder="e.g. Pushups"
        returnKeyType="next"
        value={name}
      />
      <FormField
        label="Points per rep"
        keyboardType="decimal-pad"
        onChangeText={setPoints}
        value={points}
      />
      <View style={sharedStyles.row}>
        <View style={styles.action}>
          <ActionButton label="Cancel" kind="secondary" onPress={onCancel} />
        </View>
        <View style={styles.action}>
          <ActionButton disabled={!valid || saving} label={saving ? "Saving…" : "Save exercise"} onPress={() => void submit()} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: 6, paddingBottom: 8 },
  title: { color: colors.text, fontSize: 21, fontWeight: "700", marginBottom: 8 },
  action: { flex: 1 },
});
