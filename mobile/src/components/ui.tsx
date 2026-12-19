import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator, Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps, type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SvgXml } from "react-native-svg";
import { ICON_PATHS, foodXml, tableXml, type IconName } from "@/lib/art";
import { DEMO_LOGIN, hhmm, useStore, type Role } from "@/lib/store";
import { C, STATE_COLOR, STATE_LABEL, onState, radius, shadow } from "@/lib/theme";
import type { Table } from "@/lib/types";

// ------------------------------------------------------------------ drawings
export function Icon({ name, size = 22, color = C.ink, fill = "none" }: { name: IconName; size?: number; color?: string; fill?: string }) {
  return <SvgXml width={size} height={size} xml={`<svg viewBox="0 0 24 24" fill="${fill}" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${ICON_PATHS[name]}</svg>`} />;
}
export function TableArt({ table, style }: { table: Pick<Table, "seats" | "features" | "state" | "objects">; style?: ViewStyle }) {
  return <View style={[{ overflow: "hidden", borderRadius: 18 }, style]}><SvgXml width="100%" height="100%" xml={tableXml(table)} /></View>;
}
export function FoodArt({ id, width = 84 }: { id: string; width?: number }) {
  return <SvgXml width={width} height={(width * 104) / 120} xml={foodXml(id)} />;
}
// A rounded box with a two-colour background, like the dark "My table" card on the website.
export function Gradient({ from, to, children, style }: { from: string; to: string; children: React.ReactNode; style?: ViewStyle }) {
  return (
    <View style={[{ borderRadius: 26, overflow: "hidden", backgroundColor: to }, style]}>
      <View style={StyleSheet.absoluteFill}>
        <SvgXml width="100%" height="100%" xml={`<svg viewBox="0 0 100 100" preserveAspectRatio="none"><defs><linearGradient id="g${from.slice(1)}" x1="0.2" y1="0" x2="0.8" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="100" height="100" fill="url(#g${from.slice(1)})"/></svg>`} />
      </View>
      <View style={{ padding: 20 }}>{children}</View>
    </View>
  );
}

// ------------------------------------------------------------------ words about a table
export function stateWord(t: Table): string {
  if (t.state === "abandoned" && t.objects) return "Items left";
  return (STATE_LABEL[t.state] || t.state) + (t.objects && t.state === "away" ? " · items" : "");
}
export function stateSub(t: Table): string {
  if (t.state === "reserved" && t.reserved_until) return `Held until ${hhmm(t.reserved_until)}`;
  if (t.state === "abandoned") return t.objects ? "Staff: clear items" : "Freeing now";
  if (t.state !== "free" && t.predicted_free_at) return `Free ~${hhmm(t.predicted_free_at)}`;
  return `${t.seats} seats`;
}
export const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
export const tableMeta = (t: Table) => [`${t.seats} seats`, ...(t.features || []).map(cap)].join(" · ");
export function StatePill({ t, style }: { t: Table; style?: ViewStyle }) {
  return (
    <View style={[s.state, { backgroundColor: STATE_COLOR[t.state] || C.muted }, style]}>
      <Text style={{ color: onState(t.state), fontSize: 13, fontWeight: "700" }}>{stateWord(t)}</Text>
    </View>
  );
}

// ------------------------------------------------------------------ page frame
export function Screen({ title, subtitle, children, back, footer, hideTitle }: {
  title: string; subtitle?: React.ReactNode; children: React.ReactNode; back?: boolean; footer?: React.ReactNode; hideTitle?: boolean;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: C.cream }}>
      <TopBar topInset={insets.top} />
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <View style={[s.page, { paddingBottom: footer ? 20 : 32 }]}>
          {back ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Back" style={s.round}
              onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}>
              <Icon name="left" />
            </Pressable>
          ) : null}
          {hideTitle ? null : (
            <View>
              <Text style={s.h1}>{title}</Text>
              {subtitle ? <Text style={s.sub}>{subtitle}</Text> : null}
            </View>
          )}
          <DemoBanner />
          {children}
        </View>
      </ScrollView>
      {footer ? <View style={[s.footer, back && { paddingBottom: 12 + insets.bottom }]}><View style={s.footerIn}>{footer}</View></View> : null}
    </View>
  );
}

export const ROLES: Record<Role, { label: string; sub: string; path: "/" | "/crew" | "/manager"; icon: number }> = {
  guest: { label: "Guest", sub: "Find a seat, check in, tip", path: "/", icon: require("../../assets/role-customer.png") },
  crew: { label: "Staff", sub: "Log service, see your tips", path: "/crew", icon: require("../../assets/role-crew.png") },
  manager: { label: "Admin", sub: "Tables, orders and tips", path: "/manager", icon: require("../../assets/role-manager.png") },
};

// Drawer from the bottom: pick which of the three apps to use.
function RoleSheet({ open, close }: { open: boolean; close: () => void }) {
  const { role, setRole } = useStore();
  const insets = useSafeAreaInsets();
  const go = (r: Role) => {
    close();
    if (r === role) return;
    setRole(r);
    if (router.canDismiss()) router.dismissAll();
    router.replace(ROLES[r].path);
  };
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={close}>
      <Pressable style={{ flex: 1 }} onPress={close} accessibilityLabel="Close" />
      <View style={[s.sheet, { paddingBottom: 20 + insets.bottom }]}>
        <View style={s.grab} />
        <Text style={[s.h2, { marginBottom: 2 }]}>Use SeatSaver as</Text>
        {(Object.keys(ROLES) as Role[]).map((r) => (
          <Pressable key={r} testID={`role-${r}`} accessibilityRole="button" accessibilityState={{ selected: r === role }} onPress={() => go(r)}
            style={[s.roleRow, r === role && { backgroundColor: C.tint, borderColor: C.copper }]}>
            <Image source={ROLES[r].icon} style={{ width: 48, height: 48, borderRadius: 14 }} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 17, fontWeight: "700", color: C.ink }}>{ROLES[r].label}</Text>
              <Text style={{ fontSize: 14, color: C.muted }}>{ROLES[r].sub}</Text>
            </View>
            {r === role ? <Icon name="check" color={C.copper} /> : null}
          </Pressable>
        ))}
      </View>
    </Modal>
  );
}

function TopBar({ topInset }: { topInset: number }) {
  const { role } = useStore();
  const [open, setOpen] = useState(false);
  return (
    <View style={[s.top, { paddingTop: topInset + 10 }]}>
      <View style={s.topIn}>
        <Pressable testID="role-switch" accessibilityRole="button" accessibilityLabel={`${ROLES[role].label}. Switch app`} onPress={() => setOpen(true)}
          style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44 }}>
          <Image source={ROLES[role].icon} style={{ width: 34, height: 34, borderRadius: 10 }} accessibilityIgnoresInvertColors />
          <View>
            <Text style={s.brand}>SeatSaver</Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
              <Text style={{ fontSize: 13, fontWeight: "600", color: C.copper, lineHeight: 17 }}>{ROLES[role].label}</Text>
              <View style={{ transform: [{ rotate: "90deg" }] }}><Icon name="right" size={14} color={C.copper} /></View>
            </View>
          </View>
        </Pressable>
        <RoleSheet open={open} close={() => setOpen(false)} />
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <StatusPill />
          <Pressable accessibilityRole="button" accessibilityLabel="Settings" onPress={() => router.push("/settings")} style={s.round}>
            <Icon name="gear" />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function StatusPill() {
  const { mode } = useStore();
  if (mode === "demo") return <Text style={s.statusDemo}>DEMO DATA</Text>;
  return (
    <View testID={mode === "live" ? "live" : undefined} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <View style={[s.dot, mode !== "live" && { backgroundColor: C.away }]} />
      <Text style={s.status}>{mode === "live" ? "Live" : "Connecting…"}</Text>
    </View>
  );
}

export function DemoBanner() {
  const { mode, forceDemo, retry, serverUrl } = useStore();
  if (mode !== "demo") return null;
  return (
    <View style={s.demo}>
      <Icon name="alert" color={C.warn} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: "700", color: C.warn, fontSize: 14 }}>Demo mode · sample data, not live</Text>
        <Text style={{ color: C.warn, fontSize: 13, marginTop: 2 }}>
          {forceDemo ? "Turned on in Settings." : `Can't reach the server at ${serverUrl}.`}
        </Text>
      </View>
      {!forceDemo ? (
        <Pressable accessibilityRole="button" onPress={retry} style={s.demoBtn}><Text style={{ color: "#fff", fontWeight: "700", fontSize: 14 }}>Retry</Text></Pressable>
      ) : null}
    </View>
  );
}

export function ToastView() {
  const { toast } = useStore();
  const insets = useSafeAreaInsets();
  if (!toast) return null;
  return (
    <View pointerEvents="none" style={[s.toastWrap, { top: insets.top + 72 }]} testID="toast">
      <View style={s.toast}>
        <Text style={{ color: "#fff", fontWeight: "700", fontSize: 15 }}>{toast.title}</Text>
        {toast.body ? <Text style={{ color: "#fff", fontSize: 14, marginTop: 2 }}>{toast.body}</Text> : null}
      </View>
    </View>
  );
}

// ------------------------------------------------------------------ pieces
export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function H2({ children, first }: { children: React.ReactNode; first?: boolean }) {
  return <Text style={[s.h2, !first && { marginTop: 14 }]}>{children}</Text>;
}

export function Muted({ children, style }: { children: React.ReactNode; style?: object }) {
  return <Text style={[s.muted, style]}>{children}</Text>;
}

export function Label({ children }: { children: React.ReactNode }) {
  return <Text style={s.label}>{children}</Text>;
}

export function Notice({ children, kind }: { children: React.ReactNode; kind?: "bad" | "tint" }) {
  return (
    <View style={[s.notice, kind === "bad" && { backgroundColor: C.dangerBg }, kind === "tint" && { backgroundColor: C.tint }]}>
      <Text style={{ fontSize: 14, lineHeight: 20, color: kind === "bad" ? C.danger : C.ink }}>{children}</Text>
    </View>
  );
}

export function Button({ title, onPress, kind = "primary", disabled, busy, icon, testID, small }: {
  title: string; onPress: () => void; kind?: "primary" | "secondary" | "ghost"; disabled?: boolean; busy?: boolean;
  icon?: IconName; testID?: string; small?: boolean;
}) {
  const ink = disabled ? C.muted : kind === "primary" ? "#ffffff" : C.ink;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [
        s.btn,
        small && { minHeight: 46, paddingHorizontal: 18 },
        { backgroundColor: kind === "primary" ? C.copper : kind === "secondary" ? C.soft : "transparent" },
        disabled && { backgroundColor: C.soft2 },
        busy && { opacity: 0.6 },
        pressed && { transform: [{ scale: 0.975 }] },
      ]}
    >
      {busy ? <ActivityIndicator color={ink} /> : (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          {icon ? <Icon name={icon} size={20} color={ink} /> : null}
          <Text style={{ fontSize: small ? 16 : 17, fontWeight: "700", color: ink }}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!on }} onPress={onPress} style={[s.chip, on && { backgroundColor: C.ink }]}>
      <Text style={{ fontSize: 15, fontWeight: "600", color: on ? "#fff" : C.ink }}>{label}</Text>
    </Pressable>
  );
}

export function Chips({ children }: { children: React.ReactNode }) {
  return <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>{children}</View>;
}

// The rounded row with an icon that leads somewhere (current table, current booking).
export function LinkCard({ icon, title, body, onPress, dark }: { icon: IconName; title: string; body: string; onPress: () => void; dark?: boolean }) {
  const ink = dark ? "#fff" : C.ink;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.link, { backgroundColor: dark ? C.ink : C.tint }, pressed && { transform: [{ scale: 0.985 }] }]}>
      <View style={s.linkIcon}><Icon name={icon} size={24} color="#fff" /></View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: ink, fontWeight: "700", fontSize: 16 }}>{title}</Text>
        <Text style={{ color: ink, opacity: 0.78, fontSize: 13, marginTop: 1 }}>{body}</Text>
      </View>
      <Icon name="right" color={ink} />
    </Pressable>
  );
}

export function Fact({ icon, title, body }: { icon: IconName; title: string; body: string }) {
  return (
    <View style={{ flexDirection: "row", gap: 14, paddingVertical: 6 }}>
      <Icon name={icon} color={C.copper} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: "700", fontSize: 16, color: C.ink }}>{title}</Text>
        <Text style={{ fontSize: 13, color: C.muted, marginTop: 1 }}>{body}</Text>
      </View>
    </View>
  );
}

export function Pill({ label, kind = "plain" }: { label: string; kind?: "plain" | "good" | "warn" | "bad" }) {
  const [bg, ink] = { plain: [C.soft, C.ink], good: [C.goodBg, C.good], warn: [C.warnBg, C.warn], bad: [C.dangerBg, C.danger] }[kind];
  return <View style={[s.pill, { backgroundColor: bg }]}><Text style={{ fontSize: 12, fontWeight: "700", color: ink }}>{label}</Text></View>;
}

export function Field(props: TextInputProps & { label: string }) {
  const { label, ...rest } = props;
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Label>{label}</Label>
      <TextInput accessibilityLabel={label} placeholderTextColor="#8a7a6e" {...rest} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
        style={[s.input, focus && { borderColor: C.copper, backgroundColor: C.card }]} />
    </View>
  );
}

export function Row({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }, style]}>{children}</View>;
}

// Asks once more before doing something that can't be undone ("End" -> "Sure?").
export function ConfirmButton({ title, onPress }: { title: string; onPress: () => void }) {
  const [ask, setAsk] = useState(false);
  return <Button small kind={ask ? "primary" : "secondary"} title={ask ? "Sure?" : title} onPress={() => { if (ask) onPress(); setAsk(!ask); }} />;
}

export function Tiles({ items }: { items: [string | number, string, boolean?][] }) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
      {items.map(([v, l, hot]) => (
        <View key={l} style={{ width: "47%", flexGrow: 1, backgroundColor: hot ? C.warnBg : C.soft, borderRadius: 18, padding: 14 }}>
          <Text style={{ fontSize: 26, fontWeight: "800", letterSpacing: -0.6, color: hot ? C.warn : C.ink }}>{v}</Text>
          <Text style={{ fontSize: 14, color: hot ? C.warn : C.muted }}>{l}</Text>
        </View>
      ))}
    </View>
  );
}

// Login details for class demos, with a button that uses them right away.
export function DemoLogin({ role, names, onDone }: { role: Role; names: [string, string]; onDone?: () => void }) {
  const { demoSignIn } = useStore();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const d = DEMO_LOGIN[role];
  return (
    <View style={{ backgroundColor: C.tint, borderRadius: 18, padding: 16, gap: 10 }}>
      <Text style={{ fontSize: 17, fontWeight: "700", color: C.ink }}>Demo account</Text>
      {([[names[0], d.user], [names[1], d.secret]] as const).map(([k, v]) => (
        <Row key={k}><Text style={s.muted}>{k}</Text><Text selectable style={{ fontSize: 16, fontWeight: "600", color: C.ink }}>{v}</Text></Row>
      ))}
      {err ? <Text style={{ color: C.danger, fontSize: 14 }}>{err}</Text> : null}
      <Button title="Use demo account" testID="demo-login" busy={busy} onPress={async () => {
        setBusy(true); setErr("");
        try { await demoSignIn(role); onDone?.(); }
        catch (e: any) { setErr(e?.message || "Couldn't log in."); }
        finally { setBusy(false); }
      }} />
    </View>
  );
}

// Rows with a thin line between them.
export function Lines({ children }: { children: React.ReactNode }) {
  return (
    <View>
      {React.Children.toArray(children).map((c, i) => (
        <View key={i} style={{ paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>{c}</View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  sheet: { backgroundColor: C.card, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 20, paddingTop: 10, gap: 10, width: "100%", maxWidth: 640, alignSelf: "center", ...shadow, shadowOpacity: 0.28, shadowRadius: 40 },
  grab: { width: 40, height: 5, borderRadius: 3, backgroundColor: C.soft2, alignSelf: "center", marginBottom: 8 },
  roleRow: { flexDirection: "row", alignItems: "center", gap: 14, padding: 12, borderRadius: 18, borderWidth: 2, borderColor: "transparent", backgroundColor: C.soft },
  top: { backgroundColor: C.cream, paddingHorizontal: 16, paddingBottom: 10 },
  topIn: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", width: "100%", maxWidth: 608, alignSelf: "center" },
  page: { padding: 16, paddingTop: 8, gap: 12, width: "100%", maxWidth: 640, alignSelf: "center" },
  footer: { backgroundColor: C.cream, borderTopWidth: 1, borderTopColor: C.line, paddingHorizontal: 16, paddingVertical: 12 },
  footerIn: { width: "100%", maxWidth: 608, alignSelf: "center", gap: 8 },
  brand: { color: C.ink, fontSize: 17, fontWeight: "700", letterSpacing: -0.3, lineHeight: 20 },
  round: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: C.soft },
  status: { fontSize: 13, fontWeight: "600", color: C.ink },
  statusDemo: { fontSize: 12, fontWeight: "700", color: C.warn, backgroundColor: C.warnBg, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12, overflow: "hidden" },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#3fae5c" },
  h1: { fontSize: 30, lineHeight: 35, fontWeight: "800", color: C.ink, letterSpacing: -0.85 },
  h2: { fontSize: 21, lineHeight: 26, fontWeight: "800", color: C.ink, letterSpacing: -0.4 },
  sub: { fontSize: 15, lineHeight: 21, color: C.muted, marginTop: 4 },
  muted: { fontSize: 15, color: C.muted, lineHeight: 21 },
  card: { backgroundColor: C.card, borderRadius: radius, padding: 16, gap: 12, borderWidth: 1, borderColor: C.line },
  btn: { minHeight: 54, borderRadius: 27, alignItems: "center", justifyContent: "center", paddingHorizontal: 20 },
  chip: { paddingHorizontal: 16, minHeight: 44, minWidth: 46, borderRadius: 22, backgroundColor: C.soft, alignItems: "center", justifyContent: "center" },
  link: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 14, paddingHorizontal: 16, borderRadius: 20 },
  linkIcon: { width: 46, height: 46, borderRadius: 14, backgroundColor: C.copper, alignItems: "center", justifyContent: "center" },
  state: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 14, alignSelf: "flex-start" },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, alignSelf: "center" },
  label: { fontSize: 14, fontWeight: "700", color: C.ink },
  input: { borderWidth: 1.5, borderColor: "transparent", borderRadius: 12, paddingHorizontal: 14, minHeight: 50, fontSize: 16, color: C.ink, backgroundColor: C.soft, outlineWidth: 0 },
  notice: { backgroundColor: C.soft, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12 },
  demo: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: C.warnBg, borderRadius: 14, padding: 12 },
  demoBtn: { backgroundColor: C.warn, paddingHorizontal: 16, minHeight: 44, justifyContent: "center", borderRadius: 22 },
  toastWrap: { position: "absolute", left: 16, right: 16, alignItems: "center" },
  toast: { backgroundColor: C.ink, borderRadius: 16, paddingHorizontal: 18, paddingVertical: 13, maxWidth: 420, ...shadow },
});
