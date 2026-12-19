import { Tabs } from "expo-router/js-tabs";
import { useEffect } from "react";
import { tabIcon, useTabOptions } from "@/components/tabs";
import { useStore } from "@/lib/store";

export default function CrewTabs() {
  const { setRole } = useStore();
  useEffect(() => setRole("crew"), [setRole]);
  return (
    <Tabs screenOptions={useTabOptions()}>
      <Tabs.Screen name="index" options={{ title: "Log", tabBarIcon: tabIcon("pad") }} />
      <Tabs.Screen name="activity" options={{ title: "Activity", tabBarIcon: tabIcon("list") }} />
      <Tabs.Screen name="earnings" options={{ title: "Earnings", tabBarIcon: tabIcon("wallet") }} />
    </Tabs>
  );
}
