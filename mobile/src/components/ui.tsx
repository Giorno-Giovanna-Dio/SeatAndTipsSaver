import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps, type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { C, radius, shadow } from "@/lib/theme";
import { useStore } from "@/lib/store";

export function Screen({ title, subtitle, children, scroll = true, back }: {
  title: string; subtitle?: string; children: React.ReactNode; scroll?: boolean; back?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const body = (
    <View style={{ padding: 16, paddingBottom: 32, gap: 12 }}>
      {back ? (
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} hitSlop={8}
          style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
          <Ionicons name="chevron-back" size={18} color={C.copper} />
          <Text style={{ color: C.copper, fontWeight: "700", fontSize: 15 }}>Back</Text>
        </Pressable>
      ) : null}
      <View>
        <Text style={s.h1}>{title}</Text>
        {subtitle ? <Text style={s.sub}>{subtitle}</Text> : null}
      </View>
      <DemoBanner />
      {children}
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: C.cream }}>
      <TopBar topInset={insets.top} />
      {scroll ? <ScrollView contentContainerStyle={{ flexGrow: 1 }}>{body}</ScrollView> : body}
    </View>
  );
}

function TopBar({ topInset }: { topInset: number }) {
  return (
    <View style={[s.top, { paddingTop: topInset + 10 }]}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <View style={s.logo}><Ionicons name="cafe" size={16} color={C.cream} /></View>
        <Text style={s.brand}>SeatSaver</Text>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <StatusPill />
        <Pressable accessibilityLabel="Settings" onPress={() => router.push("/settings")} hitSlop={10}>
          <Ionicons name="settings-outline" size={20} color={C.cream} />
        </Pressable>
      </View>
    </View>
  );
}

function StatusPill() {
  const { mode, updatedAt } = useStore();
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, []);
  if (mode === "connecting") return <Text style={[s.status, { color: "#E8D9C8" }]}>Connecting…</Text>;
  if (mode === "demo") return <Text style={[s.status, s.statusDemo]}>DEMO DATA</Text>;
  const ago = updatedAt ? Math.max(0, Math.round((Date.now() - updatedAt) / 1000)) : 0;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
      <View style={[s.dot, ago > 10 && { backgroundColor: C.away }]} />
      <Text style={[s.status, { color: "#BFE3C1" }]}>Live · {ago}s</Text>
    </View>
  );
}

export function DemoBanner() {
  const { mode, forceDemo, retry, serverUrl } = useStore();
  if (mode !== "demo") return null;
  return (
    <View style={s.demo}>
      <Ionicons name="flask-outline" size={18} color="#7A5410" />
      <View style={{ flex: 1 }}>
        <Text style={s.demoTitle}>Demo mode · sample data, not live</Text>
        <Text style={s.demoBody}>
          {forceDemo ? "Turned on in Settings." : `Can't reach the server at ${serverUrl}.`}
        </Text>
      </View>
      {!forceDemo ? (
        <Pressable onPress={retry} style={s.demoBtn}><Text style={s.demoBtnText}>Retry</Text></Pressable>
      ) : null}
    </View>
  );
}

export function ToastView() {
  const { toast } = useStore();
  if (!toast) return null;
  return (
    <View pointerEvents="none" style={s.toastWrap} testID="toast">
      <View style={s.toast}>
        <Text style={s.toastTitle}>{toast.title}</Text>
        {toast.body ? <Text style={s.toastBody}>{toast.body}</Text> : null}
      </View>
    </View>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function H2({ children }: { children: React.ReactNode }) {
  return <Text style={s.h2}>{children}</Text>;
}

export function Muted({ children, style }: { children: React.ReactNode; style?: object }) {
  return <Text style={[s.muted, style]}>{children}</Text>;
}

export function Button({ title, onPress, kind = "primary", disabled, busy, icon, testID }: {
  title: string; onPress: () => void; kind?: "primary" | "secondary" | "ghost"; disabled?: boolean; busy?: boolean;
  icon?: keyof typeof Ionicons.glyphMap; testID?: string;
}) {
  const primary = kind === "primary";
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [
        s.btn,
        primary ? s.btnPrimary : kind === "secondary" ? s.btnSecondary : s.btnGhost,
        (disabled || busy) && { opacity: 0.5 },
        pressed && { transform: [{ scale: 0.98 }] },
      ]}
    >
      {busy ? <ActivityIndicator color={primary ? C.cream : C.copper} /> : (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          {icon ? <Ionicons name={icon} size={18} color={primary ? C.cream : C.copper} /> : null}
          <Text style={[s.btnText, { color: primary ? C.cream : C.copper }]}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function Chip({ label, on, onPress, sub }: { label: string; on?: boolean; onPress: () => void; sub?: string }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[s.chip, on && s.chipOn]}>
      <Text style={[s.chipText, on && { color: C.cream }]}>{label}</Text>
      {sub ? <Text style={[s.chipSub, on && { color: "#F3E3D3" }]}>{sub}</Text> : null}
    </Pressable>
  );
}

export function Pill({ label, color }: { label: string; color: string }) {
  return (
    <View style={[s.pill, { backgroundColor: color + "1F", borderColor: color + "55" }]}>
      <View style={[s.pillDot, { backgroundColor: color }]} />
      <Text style={[s.pillText, { color }]}>{label}</Text>
    </View>
  );
}

export function Field(props: TextInputProps & { label: string }) {
  const { label, ...rest } = props;
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput placeholderTextColor="#B5A699" style={s.input} {...rest} />
    </View>
  );
}

export function Row({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }, style]}>{children}</View>;
}

export const s = StyleSheet.create({
  top: {
    backgroundColor: C.espresso, paddingHorizontal: 16, paddingBottom: 12,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
  },
  logo: { width: 26, height: 26, borderRadius: 8, backgroundColor: C.copper, alignItems: "center", justifyContent: "center" },
  brand: { color: C.cream, fontSize: 18, fontWeight: "800", letterSpacing: 0.2 },
  status: { fontSize: 12, fontWeight: "700" },
  statusDemo: { color: C.espresso, backgroundColor: C.away, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99, overflow: "hidden" },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#6BCB70" },
  h1: { fontSize: 26, fontWeight: "800", color: C.ink, letterSpacing: -0.3 },
  h2: { fontSize: 17, fontWeight: "700", color: C.ink },
  sub: { fontSize: 14, color: C.muted, marginTop: 2 },
  muted: { fontSize: 14, color: C.muted, lineHeight: 20 },
  card: { backgroundColor: C.card, borderRadius: radius, padding: 16, gap: 10, borderWidth: 1, borderColor: C.line, ...shadow },
  btn: { minHeight: 50, borderRadius: 14, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 },
  btnPrimary: { backgroundColor: C.copper },
  btnSecondary: { backgroundColor: C.card, borderWidth: 1.5, borderColor: C.copper },
  btnGhost: { backgroundColor: "transparent" },
  btnText: { fontSize: 16, fontWeight: "700" },
  chip: {
    paddingHorizontal: 14, paddingVertical: 9, borderRadius: 12, borderWidth: 1.5, borderColor: C.line,
    backgroundColor: C.card, alignItems: "center", minWidth: 56,
  },
  chipOn: { backgroundColor: C.copper, borderColor: C.copper },
  chipText: { fontSize: 15, fontWeight: "700", color: C.ink },
  chipSub: { fontSize: 11, color: C.muted, marginTop: 2 },
  pill: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, borderWidth: 1, alignSelf: "flex-start" },
  pillDot: { width: 7, height: 7, borderRadius: 4 },
  pillText: { fontSize: 13, fontWeight: "700" },
  label: { fontSize: 13, fontWeight: "700", color: C.ink },
  input: {
    borderWidth: 1.5, borderColor: C.line, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 16, color: C.ink, backgroundColor: "#FFFDFB",
  },
  demo: {
    flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#FBEFD5", borderColor: "#E9C77E",
    borderWidth: 1, borderRadius: 14, padding: 12,
  },
  demoTitle: { fontWeight: "800", color: "#7A5410", fontSize: 14 },
  demoBody: { color: "#7A5410", fontSize: 12, marginTop: 2 },
  demoBtn: { backgroundColor: "#7A5410", paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10 },
  demoBtnText: { color: "#FBEFD5", fontWeight: "700", fontSize: 13 },
  toastWrap: { position: "absolute", left: 16, right: 16, bottom: 84, alignItems: "center" },
  toast: { backgroundColor: C.espresso, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 12, maxWidth: 420, width: "100%", ...shadow },
  toastTitle: { color: C.cream, fontWeight: "800", fontSize: 15 },
  toastBody: { color: "#D9C8B8", fontSize: 13, marginTop: 2 },
});
