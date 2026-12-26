import { NativeTabs } from "expo-router/native-tabs";

import { useAppData } from "@/state/app-context";

export default function AppTabs() {
  const { t } = useAppData();
  return (
    <NativeTabs>
      <NativeTabs.Trigger name="exercises">
        <NativeTabs.Trigger.Icon sf="figure.run" md="fitness_center" />
        <NativeTabs.Trigger.Label>{t("Exercises")}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="programs">
        <NativeTabs.Trigger.Icon sf="list.bullet" md="list" />
        <NativeTabs.Trigger.Label>{t("Programs")}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
