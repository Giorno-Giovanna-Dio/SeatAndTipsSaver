import { Tabs } from "expo-router/js-tabs";
import { useEffect } from "react";
import { tabIcon, useTabOptions } from "@/components/tabs";
import { useStore } from "@/lib/store";

export default function GuestTabs() {
  const { setRole } = useStore();
  useEffect(() => setRole("guest"), [setRole]);
  return (
    <Tabs screenOptions={useTabOptions()}>
      <Tabs.Screen name="index" options={{ title: "Seats", tabBarIcon: tabIcon("seat") }} />
      <Tabs.Screen name="book" options={{ title: "Book", tabBarIcon: tabIcon("calendar") }} />
      <Tabs.Screen name="mytable" options={{ title: "My table", tabBarIcon: tabIcon("clock") }} />
      <Tabs.Screen name="points" options={{ title: "Points", tabBarIcon: tabIcon("star") }} />
    </Tabs>
  );
}
