import { Alert } from "react-native";

export function showError(error: unknown): void {
  Alert.alert(
    "Something went wrong",
    error instanceof Error ? error.message : "Please try again.",
  );
}

export function newId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function formatTime(value: string): string {
  const [hour, minute] = value.split(":").map(Number);
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

export function formatRecordSet(value: string): string {
  return new Date(value).toLocaleString();
}

