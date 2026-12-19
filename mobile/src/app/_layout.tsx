import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ToastView } from "@/components/ui";
import { StoreProvider } from "@/lib/store";
import { C } from "@/lib/theme";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.cream } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="crew" />
          <Stack.Screen name="manager" />
          <Stack.Screen name="checkout" />
          <Stack.Screen name="settings" />
          <Stack.Screen name="table/[id]" />
        </Stack>
        <ToastView />
      </StoreProvider>
    </SafeAreaProvider>
  );
}
