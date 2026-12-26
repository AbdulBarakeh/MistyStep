import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { Platform } from "react-native";

import type { ExerciseProgram } from "./types";

const weekdayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export async function configureNotifications(): Promise<void> {
  if (Platform.OS === "web") return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
  await Notifications.setNotificationChannelAsync("workout-reminders", {
    name: "Workout reminders",
    importance: AndroidImportance.DEFAULT,
    sound: "default",
  });
}

export async function scheduleProgramReminders(program: ExerciseProgram): Promise<void> {
  if (Platform.OS === "web") {
    if (program.reminderEnabled) {
      throw new Error("Workout reminders are available on iOS and Android only.");
    }
    return;
  }

  if (program.reminderEnabled) {
    if (
      program.reminderDays.length === 0 ||
      program.reminderDays.some((day) => !Number.isInteger(day) || day < 0 || day > 6)
    ) {
      throw new Error("Choose at least one valid weekday for the workout reminder.");
    }

    const [hour, minute] = (program.reminderTime ?? "09:00").split(":").map(Number);
    if (
      !Number.isInteger(hour) ||
      !Number.isInteger(minute) ||
      hour < 0 ||
      hour > 23 ||
      minute < 0 ||
      minute > 59
    ) {
      throw new Error("Choose a valid reminder time.");
    }

    const permission = await Notifications.getPermissionsAsync();
    const granted = permission.granted || (await Notifications.requestPermissionsAsync()).granted;
    if (!granted) {
      throw new Error("Notification permission is required to schedule workout reminders.");
    }
  }

  const existing = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    existing
      .filter((notification) => notification.content.data?.programId === program.id)
      .map((notification) => Notifications.cancelScheduledNotificationAsync(notification.identifier)),
  );

  if (!program.reminderEnabled) return;

  const [hour, minute] = (program.reminderTime ?? "09:00").split(":").map(Number);
  for (const weekday of program.reminderDays) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Time for MistyStep",
        body: `Your ${program.name} workout is ready.`,
        data: { programId: program.id },
        sound: "default",
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday: weekday + 1,
        hour,
        minute,
        channelId: "workout-reminders",
      },
    });
  }
}

export function reminderDescription(program: ExerciseProgram): string {
  if (!program.reminderEnabled) return "";
  const days = program.reminderDays.map((day) => weekdayNames[day]).join(", ");
  return `${days} at ${formatTime(program.reminderTime ?? "09:00")}`;
}

function formatTime(value: string): string {
  const [hour, minute] = value.split(":").map(Number);
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}
