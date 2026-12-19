import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router/js-tabs";
import { Text } from "react-native";
import { C } from "@/lib/theme";

const icon = (name: keyof typeof Ionicons.glyphMap) =>
  ({ color, size }: { color: unknown; size: number }) => <Ionicons name={name} color={String(color)} size={size} />;

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.copper,
        tabBarInactiveTintColor: "#9C8B7E",
        tabBarStyle: { backgroundColor: "#FFFDFB", borderTopColor: C.line, height: 62 },
        tabBarLabel: ({ color, children }: { color: unknown; children: string }) => (
          <Text style={{ color: String(color), fontSize: 12, fontWeight: "700", lineHeight: 16, marginBottom: 4 }}>{children}</Text>
        ),
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Seats", tabBarIcon: icon("grid-outline") }} />
      <Tabs.Screen name="mytable" options={{ title: "My table", tabBarIcon: icon("cafe-outline") }} />
      <Tabs.Screen name="book" options={{ title: "Book", tabBarIcon: icon("calendar-outline") }} />
      <Tabs.Screen name="points" options={{ title: "Points", tabBarIcon: icon("star-outline") }} />
    </Tabs>
  );
}
