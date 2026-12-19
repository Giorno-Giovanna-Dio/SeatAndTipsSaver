import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { Platform, Text, View } from "react-native";
import { LoginCard } from "@/components/LoginCard";
import { QrScanner, tableFromCode } from "@/components/QrScanner";
import { Button, Card, Chip, Field, H2, Muted, Pill, Row, Screen } from "@/components/ui";
import { hhmm, minsUntil, useStore } from "@/lib/store";
import { C, STATE_COLOR, STATE_LABEL } from "@/lib/theme";

const ITEMS = [
  { id: "drink", label: "Drink", price: "NT$90" },
  { id: "pastry", label: "Pastry", price: "NT$80" },
  { id: "snack", label: "Snack", price: "NT$60" },
];

export default function MyTable() {
  const { token, me, tables, backend, refresh, showToast, pendingTable, setPendingTable } = useStore();
  const [code, setCode] = useState("");
  const [party, setParty] = useState(2);
  const [item, setItem] = useState("drink");
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [scan, setScan] = useState(false);
  const [, tick] = useState(0);

  useEffect(() => {
    if (pendingTable) {
      setCode(pendingTable);
      setPendingTable(null);
    }
  }, [pendingTable, setPendingTable]);
  useEffect(() => {
    const t = setInterval(() => tick((x) => x + 1), 15000);
    return () => clearInterval(t);
  }, []);

  if (!token) {
    return (
      <Screen title="My table" subtitle={code ? `Log in to check in at ${code}` : "Log in to check in"}>
        <LoginCard />
      </Screen>
    );
  }

  const s = me?.active_session;
  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy(key);
    setErr("");
    try {
      await fn();
    } catch (e: any) {
      setErr(e?.message || "Something went wrong.");
    } finally {
      await refresh();   // the server may have changed the session (e.g. ended it) either way
      setBusy(null);
    }
  };

  if (!s) {
    const id = tableFromCode(code) || "";
    const t = tables.find((x) => x.id === id);
    return (
      <Screen title="My table" subtitle="Scan the QR on your table, or type its code">
        <Card>
          <H2>Check in</H2>
          {Platform.OS !== "web" ? (
            <Button title="Scan table QR" icon="qr-code-outline" kind="secondary" onPress={() => setScan(true)} />
          ) : null}
          <Field label="Table code" value={code} onChangeText={(v) => setCode(v.toUpperCase())} placeholder="e.g. T1"
            autoCapitalize="characters" maxLength={40} testID="table-code" />
          {t ? (
            <Row>
              <Text style={{ fontSize: 15, color: C.ink, fontWeight: "700" }}>{t.name} · {t.seats} seats</Text>
              <Pill label={STATE_LABEL[t.state] || t.state} color={STATE_COLOR[t.state] || C.muted} />
            </Row>
          ) : id ? <Muted>Unknown table. Check the code on your table card.</Muted> : null}
          <Text style={{ fontSize: 13, fontWeight: "700", color: C.ink }}>How many people?</Text>
          <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
            {[1, 2, 3, 4].map((n) => <Chip key={n} label={String(n)} on={party === n} onPress={() => setParty(n)} />)}
          </View>
          <Muted>Your table is yours for 120 min. Buy something to extend +60 min, or leave on time to earn seat points.</Muted>
          {err ? <Text style={{ color: C.danger }}>{err}</Text> : null}
          <Button title="Start my session" testID="checkin" disabled={!t} busy={busy === "in"}
            onPress={() => run("in", async () => {
              await backend.checkin(id, party);
              showToast(`Checked in at ${t?.name || id}`, "120 minutes start now.");
            })} />
        </Card>
        {me?.tip_pending ? (
          <Card>
            <Text style={{ fontSize: 15, color: C.ink }}>How was your visit at <Text style={{ fontWeight: "800" }}>{me.tip_pending.table_id}</Text>?</Text>
            <Button title="Tip and review" kind="secondary" onPress={() => router.push(`/checkout?session=${me.tip_pending!.id}`)} />
          </Card>
        ) : null}
        <QrScanner visible={scan} onClose={() => setScan(false)} onTable={(tid) => { setScan(false); setCode(tid); }} />
      </Screen>
    );
  }

  const t = tables.find((x) => x.id === s.table_id);
  const left = minsUntil(s.ends_at);
  const total = Math.max(120, Math.round((new Date(s.ends_at).getTime() - new Date(s.started_at).getTime()) / 60000));
  const pct = Math.max(0, Math.min(1, left / total));

  return (
    <Screen title={t?.name || s.table_id} subtitle={`Table ${s.table_id} · ${s.party_size} ${s.party_size > 1 ? "people" : "person"}`}>
      <View style={{ backgroundColor: C.espresso, borderRadius: 20, padding: 20, gap: 8 }}>
        <Text style={{ color: "#CDB9A6", fontSize: 13, fontWeight: "700", letterSpacing: 1 }}>TIME LEFT</Text>
        <Text testID="time-left" style={{ color: C.cream, fontSize: 56, fontWeight: "800", letterSpacing: -1 }}>
          {left >= 0 ? `${left} min` : "Time's up"}
        </Text>
        <View style={{ height: 8, borderRadius: 4, backgroundColor: "#4A3529", overflow: "hidden" }}>
          <View style={{ width: `${pct * 100}%`, height: "100%", backgroundColor: C.copper }} />
        </View>
        <Text style={{ color: "#CDB9A6", fontSize: 14 }}>
          Until {hhmm(s.ends_at)} · checked in {hhmm(s.started_at)}{s.extended_count ? ` · extended ×${s.extended_count}` : ""}
        </Text>
        {t ? (
          <Row style={{ justifyContent: "flex-start" }}>
            <Text style={{ color: "#CDB9A6", fontSize: 14 }}>Camera sees your table as</Text>
            <View style={{ backgroundColor: STATE_COLOR[t.state], borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3 }}>
              <Text style={{ color: "#fff", fontWeight: "800", fontSize: 13 }}>{STATE_LABEL[t.state]}</Text>
            </View>
          </Row>
        ) : null}
      </View>

      <Card>
        <H2>Stay longer</H2>
        <Muted>Add 60 minutes with a purchase.</Muted>
        <View style={{ flexDirection: "row", gap: 8 }}>
          {ITEMS.map((x) => <Chip key={x.id} label={x.label} sub={x.price} on={item === x.id} onPress={() => setItem(x.id)} />)}
        </View>
        <Button title="Buy and extend +60 min" kind="secondary" icon="add-circle-outline" testID="extend" busy={busy === "ext"}
          onPress={() => run("ext", async () => {
            await backend.extend(s.id, item);
            showToast("Extended", "60 more minutes added.");
          })} />
      </Card>

      <Card>
        <H2>Leaving?</H2>
        <Muted>Release the table for the next guest and earn seat points (+10 on time, +5 more if you leave after a reminder).</Muted>
        {err ? <Text style={{ color: C.danger }}>{err}</Text> : null}
        <Button title="Check out: tip and review" icon="heart-outline" testID="go-checkout"
          onPress={() => router.push(`/checkout?session=${s.id}`)} />
        <Button title="Just leave and release table" kind="secondary" testID="leave" busy={busy === "leave"}
          onPress={() => run("leave", async () => {
            const r = await backend.leave(s.id);
            showToast(`Thanks! +${r.total} seat points`, r.earned.map((x) => x.reason).join(" · "));
            router.navigate("/points");
          })} />
      </Card>
    </Screen>
  );
}
