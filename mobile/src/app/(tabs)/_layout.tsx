import { Tabs } from "expo-router/js-tabs";
import { Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "@/components/ui";
import type { IconName } from "@/lib/art";
import { C } from "@/lib/theme";

const icon = (name: IconName) => ({ color }: { color: unknown }) => <Icon name={name} color={String(color)} size={24} />;

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.copper,
        tabBarInactiveTintColor: C.muted,
        tabBarStyle: { backgroundColor: C.card, borderTopColor: C.line, height: 64 + insets.bottom, paddingTop: 4 },
        tabBarLabel: ({ color, children }: { color: unknown; children: string }) => (
          <Text style={{ color: String(color), fontSize: 12, fontWeight: "600", lineHeight: 16, marginBottom: 4 }}>{children}</Text>
        ),
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Seats", tabBarIcon: icon("seat") }} />
      <Tabs.Screen name="book" options={{ title: "Book", tabBarIcon: icon("calendar") }} />
      <Tabs.Screen name="mytable" options={{ title: "My table", tabBarIcon: icon("clock") }} />
      <Tabs.Screen name="points" options={{ title: "Points", tabBarIcon: icon("star") }} />
    </Tabs>
  );
}
