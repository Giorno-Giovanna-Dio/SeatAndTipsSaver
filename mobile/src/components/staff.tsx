import { useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import { ActivityIndicator, Image, Text, View } from "react-native";
import type { CallOpts } from "@/lib/api";
import { hhmm, useStore, type StaffRole } from "@/lib/store";
import { C } from "@/lib/theme";
import type { DutyLog } from "@/lib/types";
import { Button, Card, DemoLogin, Field, Lines, Muted, Notice, Pill, ROLES, Row, Screen } from "./ui";

// Loads one endpoint while the page is open and again every 4 s; `act` sends a change and reloads.
export function useStaffData<T>(role: StaffRole, path: string) {
  const { staffCall, staffToken, showToast } = useStore();
  const loggedIn = !!staffToken(role);
  const [data, setData] = useState<T | null>(null);
  const [err, setErr] = useState("");
  const load = useCallback(async () => {
    if (!loggedIn) return;
    try { setData(await staffCall<T>(role, path)); setErr(""); }
    catch (e: any) { setErr(e?.message || "Couldn't load."); }
  }, [loggedIn, path, role, staffCall]);
  useFocusEffect(useCallback(() => {
    load();
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [load]));
  const act = useCallback(async (p: string, ok: string, opts: CallOpts = { method: "POST" }) => {
    try { await staffCall(role, p, opts); showToast(ok); await load(); return true; }
    catch (e: any) { showToast("That didn't work", e?.message); return false; }
  }, [load, role, showToast, staffCall]);
  return { data, err, act, loggedIn };
}

// Page frame for staff and admin: shows the login first, then the page.
export function StaffPage<T>({ role, title, subtitle, state, footer, children }: {
  role: StaffRole; title: string; subtitle?: string; footer?: React.ReactNode;
  state: { data: T | null; err: string; loggedIn: boolean }; children: (d: T) => React.ReactNode;
}) {
  if (!state.loggedIn) return <StaffLogin role={role} />;
  return (
    <Screen title={title} subtitle={subtitle} footer={state.data ? footer : undefined}>
      {state.err ? <Notice kind="bad">{state.err}</Notice> : null}
      {state.data ? children(state.data) : state.err ? null : <ActivityIndicator color={C.copper} />}
    </Screen>
  );
}

function StaffLogin({ role }: { role: StaffRole }) {
  const { staffSignIn } = useStore();
  const crew = role === "crew";
  const [user, setUser] = useState("");
  const [secret, setSecret] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!user.trim() || !secret) return setMsg(crew ? "Enter your name and PIN." : "Enter your username and password.");
    setBusy(true); setMsg("");
    try { await staffSignIn(role, user.trim(), secret); }
    catch (e: any) { setMsg(e?.message || "Couldn't log in."); }
    finally { setBusy(false); }
  };
  return (
    <Screen title={crew ? "Start your shift" : "Admin login"} hideTitle>
      <View style={{ alignItems: "center", gap: 10, paddingVertical: 12 }}>
        <Image source={ROLES[role].icon} style={{ width: 76, height: 76, borderRadius: 20 }} />
        <Text style={{ fontSize: 28, fontWeight: "800", letterSpacing: -0.8, color: C.ink }}>{crew ? "Start your shift" : "Admin login"}</Text>
      </View>
      <DemoLogin role={role} names={crew ? ["Name", "PIN"] : ["Username", "Password"]} />
      <Card>
        <Field label={crew ? "Name" : "Username"} value={user} onChangeText={setUser} autoCapitalize={crew ? "words" : "none"} autoCorrect={false} testID="staff-user" />
        <Field label={crew ? "PIN" : "Password"} value={secret} onChangeText={setSecret} secureTextEntry
          keyboardType={crew ? "number-pad" : "default"} onSubmitEditing={submit} testID="staff-secret" />
        {msg ? <Text style={{ color: C.danger, fontSize: 14 }}>{msg}</Text> : null}
        <Button title="Log in" kind="secondary" busy={busy} onPress={submit} testID="staff-login" />
      </Card>
    </Screen>
  );
}

const LOG: Record<string, [string, "plain" | "good" | "bad"]> = {
  pending: ["Checking…", "plain"], confirmed: ["Camera confirmed", "good"], flagged: ["No camera visit", "bad"],
  counted: ["Counted by admin", "good"], dismissed: ["Dismissed", "bad"], revoked: ["Revoked by admin", "bad"],
};
export function LogList({ logs }: { logs: DutyLog[] }) {
  if (!logs.length) return <Muted>Nothing yet. Your saved duties show up here.</Muted>;
  return (
    <Lines>
      {logs.map((l) => (
        <Row key={l.id}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, color: C.ink }}><Text style={{ fontWeight: "700" }}>{l.table_id}</Text> · {hhmm(l.logged_at)}</Text>
            <Muted style={{ fontSize: 14 }}>{l.duty_names.join(", ")}</Muted>
          </View>
          <Pill label={(LOG[l.status] || [l.status])[0]} kind={(LOG[l.status] || ["", "plain"])[1]} />
        </Row>
      ))}
    </Lines>
  );
}

export function LogOut({ role }: { role: StaffRole }) {
  const { staffSignOut } = useStore();
  return <Button title="Log out" kind="ghost" onPress={() => staffSignOut(role)} />;
}
