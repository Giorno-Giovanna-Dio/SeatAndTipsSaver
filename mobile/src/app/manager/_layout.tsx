import { Tabs } from "expo-router/js-tabs";
import { useEffect } from "react";
import { tabIcon, useTabOptions } from "@/components/tabs";
import { useStore } from "@/lib/store";

export default function ManagerTabs() {
  const { setRole } = useStore();
  useEffect(() => setRole("manager"), [setRole]);
  return (
    <Tabs screenOptions={useTabOptions()}>
      <Tabs.Screen name="index" options={{ title: "Overview", tabBarIcon: tabIcon("grid") }} />
      <Tabs.Screen name="orders" options={{ title: "Orders", tabBarIcon: tabIcon("bag") }} />
      <Tabs.Screen name="tips" options={{ title: "Tips", tabBarIcon: tabIcon("tip") }} />
    </Tabs>
  );
}
