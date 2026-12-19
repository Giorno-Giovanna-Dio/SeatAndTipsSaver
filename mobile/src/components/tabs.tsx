import { Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { IconName } from "@/lib/art";
import { C } from "@/lib/theme";
import { Icon } from "./ui";

export const tabIcon = (name: IconName) => ({ color }: { color: unknown }) => <Icon name={name} color={String(color)} size={24} />;

export function useTabOptions() {
  const insets = useSafeAreaInsets();
  return {
    headerShown: false,
    tabBarActiveTintColor: C.copper,
    tabBarInactiveTintColor: C.muted,
    tabBarStyle: { backgroundColor: C.card, borderTopColor: C.line, height: 64 + insets.bottom, paddingTop: 4 },
    tabBarLabel: ({ color, children }: { color: unknown; children: string }) => (
      <Text style={{ color: String(color), fontSize: 12, fontWeight: "600", lineHeight: 16, marginBottom: 4 }}>{children}</Text>
    ),
  } as const;
}
