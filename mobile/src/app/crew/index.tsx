import React, { useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { LogList, StaffPage, useStaffData } from "@/components/staff";
import { Button, Card, H2, Muted, Notice } from "@/components/ui";
import { C, STATE_COLOR, STATE_LABEL } from "@/lib/theme";
import type { WaiterMe } from "@/lib/types";

const SHORT: Record<string, string> = {
  1: "Water", 2: "Order", 3: "Food / drinks", 4: "Refill", 5: "Clear plates", 6: "Clean table", 7: "Bill", 8: "Special request", 9: "Fix a problem",
};
const EXTRA = [4, 8, 9]; // these add 1% to the suggested tip

export default function Log() {
  const me = useStaffData<WaiterMe>("crew", "/api/waiter/me");
  const [table, setTable] = useState<string | null>(null);
  const [duties, setDuties] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const sendId = useRef(""); // the same id on a retry, so the server never saves one log twice
  const pickTable = (id: string) => { sendId.current = ""; setTable(id === table ? null : id); };
  const pickDuty = (n: number) => { sendId.current = ""; setDuties(duties.includes(n) ? duties.filter((x) => x !== n) : [...duties, n].sort()); };

  const save = async () => {
    setBusy(true);
    sendId.current ||= `${me.data!.waiter.id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const ok = await me.act("/api/waiter/logs", "Saved", {
      method: "POST", body: { table_id: table, duties, at: new Date().toISOString(), client_id: sendId.current },
    });
    if (ok) { setTable(null); setDuties([]); sendId.current = ""; }
    setBusy(false);
  };
  const sel = (on: boolean) => ({ borderWidth: 2, borderColor: on ? C.copper : "transparent", backgroundColor: on ? C.tint : C.soft, borderRadius: 18 });

  return (
    <StaffPage role="crew" title="Log service" state={me} subtitle={me.data ? `Hi, ${me.data.waiter.name}` : undefined} footer={(
      <>
        <Text style={{ textAlign: "center", fontSize: 14, color: C.muted }} numberOfLines={1}>
          {!table ? "Pick a table first" : duties.length ? `${table} · ${duties.map((n) => SHORT[n]).join(", ")}` : `${table} · now tap what you did`}
        </Text>
        <Button title="Save" testID="log-save" disabled={!table || !duties.length} busy={busy} onPress={save} />
      </>
    )}>
      {(d) => (
        <>
          {d.to_log.length ? <Notice kind="tint">Waiting for a log: {d.to_log.map((x) => `${x.table_id} (${x.minutes} min)`).join(", ")}</Notice> : null}
          <H2>1. Table</H2>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            {d.tables.map((t) => (
              <Pressable key={t.id} testID={`log-${t.id}`} accessibilityRole="button" accessibilityState={{ selected: table === t.id }} onPress={() => pickTable(t.id)}
                style={[{ width: "47%", flexGrow: 1, padding: 12 }, sel(table === t.id)]}>
                <Text style={{ fontSize: 17, fontWeight: "700", color: C.ink }}>{t.name}</Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 2 }}>
                  <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: STATE_COLOR[t.state] || C.muted }} />
                  <Text style={{ fontSize: 13, color: C.muted }}>{t.id} · {STATE_LABEL[t.state] || t.state}</Text>
                </View>
              </Pressable>
            ))}
          </View>
          <H2>2. What you did</H2>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            {Object.keys(d.duties).map(Number).map((n) => (
              <Pressable key={n} testID={`duty-${n}`} accessibilityRole="button" accessibilityState={{ selected: duties.includes(n) }} onPress={() => pickDuty(n)}
                style={[{ width: "30%", flexGrow: 1, minHeight: 84, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 }, sel(duties.includes(n))]}>
                {EXTRA.includes(n) ? <View style={{ position: "absolute", top: 10, right: 10, width: 9, height: 9, borderRadius: 5, backgroundColor: C.copper }} /> : null}
                <Text style={{ fontSize: 24, fontWeight: "800", color: C.ink }}>{n}</Text>
                <Text style={{ fontSize: 13, color: C.muted, textAlign: "center" }}>{SHORT[n]}</Text>
              </Pressable>
            ))}
          </View>
          <Muted style={{ fontSize: 13 }}>Orange dot: extra service, adds 1% to the suggested tip.</Muted>
          <H2>Last logs</H2>
          <Card><LogList logs={d.recent_logs.slice(0, 3)} /></Card>
          {d.camera.active ? null : <Muted style={{ fontSize: 13 }}>The camera check isn't running right now. Your logs are confirmed when it is.</Muted>}
        </>
      )}
    </StaffPage>
  );
}
