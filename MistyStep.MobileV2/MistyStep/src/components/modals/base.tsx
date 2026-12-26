import type { PropsWithChildren } from "react";
import { useMemo } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { getPalette } from "@/constants/app-theme";
import { useAppData } from "@/state/app-context";

export function ModalSheet({
  visible,
  onRequestClose,
  children,
}: PropsWithChildren<{
  visible: boolean;
  onRequestClose: () => void;
}>) {
  const { theme } = useAppData();
  const styles = useMemo(() => createStyles(getPalette(theme)), [theme]);
  return (
    <Modal
      animationType="slide"
      onRequestClose={onRequestClose}
      statusBarTranslucent
      transparent
      visible={visible}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.backdrop}
      >
        <SafeAreaView edges={["bottom"]} style={styles.sheet}>
          <View style={styles.handle} />
          {children}
        </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function createStyles(colors: ReturnType<typeof getPalette>) {
  return StyleSheet.create({
    backdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "#101a1480" },
    sheet: {
      maxHeight: "94%",
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 18,
      borderTopLeftRadius: 22,
      borderTopRightRadius: 22,
      backgroundColor: colors.surface,
    },
    handle: {
      width: 38,
      height: 4,
      alignSelf: "center",
      marginBottom: 12,
      borderRadius: 2,
      backgroundColor: colors.border,
    },
  });
}
