import { useMemo, type PropsWithChildren } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { getPalette } from "@/constants/app-theme";
import { useAppData } from "@/state/app-context";

export function Screen({ children }: PropsWithChildren) {
  const styles = useStyles();
  return <SafeAreaView edges={["top", "left", "right"]} style={styles.screen}>{children}</SafeAreaView>;
}

export function PageScroll({ children }: PropsWithChildren) {
  const styles = useStyles();
  return (
    <ScrollView
      contentContainerStyle={styles.pageContent}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

export function PageHeading({ title, subtitle }: { title: string; subtitle: string }) {
  const styles = useStyles();
  return (
    <View style={styles.heading}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
    </View>
  );
}

export function AppHeader({ onSettings }: { onSettings: () => void }) {
  const styles = useStyles();
  const { t } = useAppData();
  return (
    <View style={styles.appHeader}>
      <View>
        <Text style={styles.brand}>MistyStep</Text>
        <Text style={styles.subtitle}>{t("Circuit training")}</Text>
      </View>
      <Pressable
        accessibilityLabel={t("Settings")}
        accessibilityRole="button"
        onPress={onSettings}
        style={({ pressed }) => [styles.settingsButton, pressed && styles.pressed]}
      >
        <Text style={styles.settingsMark}>⚙</Text>
      </Pressable>
    </View>
  );
}

export function Card({ children, style }: PropsWithChildren<{ style?: ViewStyle }>) {
  const styles = useStyles();
  return <View style={[styles.card, style]}>{children}</View>;
}

export function EmptyState({ title, detail }: { title: string; detail: string }) {
  const styles = useStyles();
  const sharedStyles = useSharedStyles();
  return (
    <View style={styles.emptyState}>
      <Text style={styles.emptyMark}>◇</Text>
      <Text style={sharedStyles.cardTitle}>{title}</Text>
      <Text style={styles.subtitle}>{detail}</Text>
    </View>
  );
}

export function ActionButton({
  label,
  onPress,
  kind = "primary",
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  kind?: "primary" | "secondary" | "destructive";
  disabled?: boolean;
}) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        kind === "secondary" && styles.secondaryButton,
        kind === "destructive" && styles.destructiveButton,
        disabled && styles.disabledButton,
        pressed && !disabled && styles.pressed,
      ]}
    >
      <Text
        style={[
          styles.buttonText,
          kind !== "primary" && styles.secondaryButtonText,
          kind === "destructive" && styles.destructiveButtonText,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function SmallButton({
  label,
  onPress,
  destructive = false,
}: {
  label: string;
  onPress: () => void;
  destructive?: boolean;
}) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.smallButton, pressed && styles.pressed]}
    >
      <Text style={[styles.smallButtonText, destructive && styles.destructiveButtonText]}>{label}</Text>
    </Pressable>
  );
}

export function FormField({
  label,
  containerStyle,
  ...props
}: Omit<TextInputProps, "style"> & { label: string; containerStyle?: ViewStyle }) {
  const styles = useStyles();
  return (
    <View style={[styles.field, containerStyle]}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        {...props}
        accessibilityLabel={props.accessibilityLabel ?? label}
        style={styles.input}
      />
    </View>
  );
}

export function CheckRow({
  checked,
  label,
  onPress,
}: {
  checked: boolean;
  label: string;
  onPress: () => void;
}) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      onPress={onPress}
      style={({ pressed }) => [styles.checkRow, pressed && styles.pressed]}
    >
      <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
        {checked && <Text style={styles.checkmark}>✓</Text>}
      </View>
      <Text style={styles.checkLabel}>{label}</Text>
    </Pressable>
  );
}

export function useSharedStyles() {
  const { theme } = useAppData();
  return useMemo(() => createSharedStyles(getPalette(theme)), [theme]);
}

function useStyles() {
  const { theme } = useAppData();
  return useMemo(() => createStyles(getPalette(theme)), [theme]);
}

function createSharedStyles(colors: ReturnType<typeof getPalette>) {
  return StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 9 },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  muted: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  cardTitle: { color: colors.text, fontSize: 16, fontWeight: "700" },
  body: { color: colors.text, fontSize: 15, lineHeight: 22 },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 6 },
  });
}

function createStyles(colors: ReturnType<typeof getPalette>) {
  return StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  pageContent: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: 30, gap: 12 },
  heading: { marginVertical: 8, gap: 4 },
  title: { color: colors.text, fontSize: 25, fontWeight: "700", letterSpacing: -0.5 },
  subtitle: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  appHeader: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brand: { color: colors.text, fontSize: 22, fontWeight: "800", letterSpacing: -0.5 },
  settingsButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  settingsMark: { color: colors.primary, fontSize: 20 },
  card: {
    padding: 16,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  emptyState: {
    minHeight: 190,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 8,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#cbd8cf",
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  emptyMark: { color: colors.primary, fontSize: 30 },
  button: {
    minHeight: 46,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryButton: { backgroundColor: colors.primarySoft },
  destructiveButton: { backgroundColor: "#fae9e7" },
  buttonText: { color: colors.surface, fontSize: 14, fontWeight: "700" },
  secondaryButtonText: { color: colors.primaryDark },
  destructiveButtonText: { color: colors.danger },
  disabledButton: { opacity: 0.45 },
  smallButton: {
    minHeight: 38,
    justifyContent: "center",
    paddingHorizontal: 11,
    borderRadius: 10,
    backgroundColor: colors.background,
  },
  smallButtonText: { color: colors.primaryDark, fontSize: 13, fontWeight: "600" },
  pressed: { opacity: 0.72 },
  field: { gap: 6, marginBottom: 8 },
  fieldLabel: { color: colors.text, fontSize: 13, fontWeight: "600" },
  input: {
    minHeight: 46,
    paddingHorizontal: 12,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: 15,
  },
  checkRow: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 4 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: "#a9b7ad",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  checkboxChecked: { borderColor: colors.primary, backgroundColor: colors.primary },
  checkmark: { color: colors.surface, fontSize: 15, fontWeight: "800" },
  checkLabel: { color: colors.text, fontSize: 14, fontWeight: "600", flex: 1 },
  });
}
