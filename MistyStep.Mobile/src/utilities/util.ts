import { Alert } from "react-native";

import { translate } from "@/localization";
import type { AppLanguage } from "@/types";

export function showError(error: unknown, language: AppLanguage = "en-GB"): void {
  Alert.alert(
    translate(language, "Something went wrong"),
    error instanceof Error
      ? translate(language, error.message)
      : translate(language, "Please try again."),
  );
}

export function newId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function formatTime(value: string, language: AppLanguage = "en-GB"): string {
  const [hour, minute] = value.split(":").map(Number);
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  return date.toLocaleTimeString(language, { hour: "numeric", minute: "2-digit" });
}

export function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

export function formatRecordSet(value: string, language: AppLanguage = "en-GB"): string {
  return new Date(value).toLocaleString(language);
}

