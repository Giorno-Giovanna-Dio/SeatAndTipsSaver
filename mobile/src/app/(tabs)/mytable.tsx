import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { LoginCard } from "@/components/LoginCard";
import { QrScanner, tableFromCode } from "@/components/QrScanner";
import {
  Button, Card, Chip, Chips, Fact, Field, FoodArt, Gradient, H2, Icon, Label, Muted, Notice, Row, Screen, StatePill, TableArt, stateSub, tableMeta,
} from "@/components/ui";
import type { IconName } from "@/lib/art";
import { hhmm, minsUntil, useStore } from "@/lib/store";
import { C } from "@/lib/theme";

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
    const taken = !!t?.session && !t.session.mine;
    const held = t?.state === "reserved" && !t.reserved_mine;
    const start = (
      <Button title="Start my session" testID="checkin" disabled={!t} busy={busy === "in"}
        onPress={() => run("in", async () => {
          await backend.checkin(id, Math.min(party, t?.seats || party));
          showToast(`Checked in at ${t?.name || id}`, "120 minutes start now.");
        })} />
    );
    return (
      <Screen title="My table" hideTitle={!!t} footer={t ? start : undefined}>
        {me?.tip_pending ? (
          <Card>
            <Text style={{ fontSize: 16, color: C.ink }}>How was your visit at <Text style={{ fontWeight: "700" }}>{me.tip_pending.table_id}</Text>?</Text>
            <Button small title="Tip and review" onPress={() => router.push(`/checkout?session=${me.tip_pending!.id}`)} />
          </Card>
        ) : null}
        {t ? (
          <View style={{ gap: 12 }}>
            <TableArt table={t} style={{ height: 190, borderRadius: 22 }} />
            <Row>
              <Text style={{ fontSize: 30, fontWeight: "800", letterSpacing: -0.85, color: C.ink, flexShrink: 1 }}>{t.name}</Text>
              <StatePill t={t} style={{ alignSelf: "center" }} />
            </Row>
            <Muted>{tableMeta(t)}{t.state !== "free" ? ` · ${stateSub(t)}` : ""}</Muted>
            {taken ? <Notice kind="bad">Someone is already checked in at this table.</Notice> : held ? <Notice kind="bad">This table is reserved until {hhmm(t.reserved_until)}.</Notice> : null}
          </View>
        ) : (
          <View style={{ alignItems: "center", gap: 8, paddingVertical: 32, paddingHorizontal: 20, backgroundColor: C.soft, borderRadius: 22 }}>
            <Icon name="seat" size={40} color={C.copper} />
            <Text style={{ fontSize: 19, fontWeight: "700", color: C.ink }}>You're not checked in</Text>
            <Muted style={{ textAlign: "center" }}>Scan the QR code on a table to start, or book one ahead.</Muted>
            {Platform.OS !== "web" ? <Button small title="Scan table QR" icon="search" onPress={() => setScan(true)} />
              : <Button small title="Find a table" onPress={() => router.navigate("/book")} />}
          </View>
        )}
        <Field label="Table code" value={code} onChangeText={(v) => setCode(v.toUpperCase())} placeholder="e.g. T1"
          autoCapitalize="characters" maxLength={40} testID="table-code" />
        {id && !t ? <Muted>Unknown table. Check the code on your table card.</Muted> : null}
        {t ? (
          <>
            <Label>How many people?</Label>
            <Chips>{Array.from({ length: t.seats }, (_, i) => i + 1).map((n) => <Chip key={n} label={String(n)} on={Math.min(party, t.seats) === n} onPress={() => setParty(n)} />)}</Chips>
            <Fact icon="clock" title="2 hours are yours" body="Add 60 minutes with a purchase." />
            <Fact icon="door" title="Short breaks are fine" body="Leave your things and the table stays yours for 10 minutes." />
            <Fact icon="star" title="Leave on time, earn points" body="+10 seat points. No fines, ever." />
          </>
        ) : null}
        {err ? <Notice kind="bad">{err}</Notice> : null}
        <QrScanner visible={scan} onClose={() => setScan(false)} onTable={(tid) => { setScan(false); setCode(tid); }} />
      </Screen>
    );
  }

  const t = tables.find((x) => x.id === s.table_id);
  const left = minsUntil(s.ends_at);
  const total = Math.max(1, (new Date(s.ends_at).getTime() - new Date(s.started_at).getTime()) / 60000);
  const pct = Math.max(0, Math.min(1, left / total));
  const R = 2 * Math.PI * 70;
  const steps: [IconName, string, boolean][] = [["check", "Checked in", true], ["plus", "Extended", s.extended_count > 0], ["bell", "Last 15 min", left <= 15], ["door", "Check out", false]];

  return (
    <Screen title="My table" hideTitle>
      <Gradient from="#3a2417" to="#21160f">
        <Row>
          <View>
            <Text style={{ color: "#fff8f2", opacity: 0.75, fontSize: 13 }}>My table</Text>
            <Text style={{ color: "#fff8f2", fontSize: 24, fontWeight: "700", letterSpacing: -0.5 }}>{t?.name || s.table_id}</Text>
          </View>
          {t ? <StatePill t={t} style={{ alignSelf: "center" }} /> : null}
        </Row>
        <View style={{ width: 196, height: 196, alignSelf: "center", marginTop: 12, marginBottom: 18, alignItems: "center", justifyContent: "center" }}>
          <Svg width={196} height={196} viewBox="0 0 160 160" style={{ position: "absolute" }}>
            <Circle cx={80} cy={80} r={70} fill="none" stroke="#fff" strokeOpacity={0.14} strokeWidth={11} />
            <Circle cx={80} cy={80} r={70} fill="none" stroke="#ffb37a" strokeWidth={11} strokeLinecap="round" transform="rotate(-90 80 80)"
              strokeDasharray={`${R} ${R}`} strokeDashoffset={R * (1 - pct)} />
          </Svg>
          <Text testID="time-left" style={{ color: "#fff8f2", fontSize: 36, fontWeight: "800", letterSpacing: -1, fontVariant: ["tabular-nums"] }}>
            {left >= 0 ? `${left} min` : "Time's up"}
          </Text>
          <Text style={{ color: "#fff8f2", opacity: 0.75, fontSize: 13 }}>left, until {hhmm(s.ends_at)}</Text>
        </View>
        <View style={{ flexDirection: "row" }}>
          {steps.map(([ic, label, done], i) => (
            <View key={label} style={{ flex: 1, alignItems: "center" }}>
              {i ? <View style={{ position: "absolute", top: 16, left: "-50%", right: "50%", marginHorizontal: 17, height: 3, backgroundColor: done && steps[i - 1][2] ? "#ffb37a" : "#54392a" }} /> : null}
              <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center", backgroundColor: done ? "#ffb37a" : "#54392a", marginBottom: 6 }}>
                <Icon name={ic} size={18} color={done ? "#2b1a10" : "#d9c3b3"} />
              </View>
              <Text style={{ fontSize: 12, color: "#fff8f2", opacity: done ? 1 : 0.7, fontWeight: done ? "700" : "400" }}>{label}</Text>
            </View>
          ))}
        </View>
      </Gradient>

      <H2>Stay longer</H2>
      <Muted>Pick something and get 60 more minutes.</Muted>
      <View style={{ flexDirection: "row", gap: 10 }}>
        {ITEMS.map((x) => (
          <Pressable key={x.id} accessibilityRole="button" accessibilityState={{ selected: item === x.id }} onPress={() => setItem(x.id)}
            style={{ flex: 1, alignItems: "center", paddingTop: 8, paddingBottom: 12, borderRadius: 18, borderWidth: 2, borderColor: item === x.id ? C.copper : "transparent", backgroundColor: item === x.id ? C.tint : C.soft }}>
            <FoodArt id={x.id} width={92} />
            <Text style={{ fontWeight: "700", fontSize: 16, color: C.ink }}>{x.label}</Text>
            <Text style={{ fontSize: 13, color: C.muted }}>{x.price}</Text>
          </Pressable>
        ))}
      </View>
      <Button title="Buy and extend +60 min" kind="secondary" testID="extend" busy={busy === "ext"}
        onPress={() => run("ext", async () => {
          await backend.extend(s.id, item);
          showToast("Extended", "60 more minutes added.");
        })} />

      <H2>Leaving?</H2>
      <Muted>Free the table for the next guest: +10 points on time, +5 more if you leave after a reminder.</Muted>
      {err ? <Notice kind="bad">{err}</Notice> : null}
      <Button title="Check out: tip and review" testID="go-checkout" onPress={() => router.push(`/checkout?session=${s.id}`)} />
      <Button title="Just leave and release table" kind="ghost" testID="leave" busy={busy === "leave"}
        onPress={() => run("leave", async () => {
          const r = await backend.leave(s.id);
          showToast(`Thanks! +${r.total} seat points`, r.earned.map((x) => x.reason).join(" · "));
          router.navigate("/points");
        })} />
      <Muted style={{ textAlign: "center", fontSize: 13 }}>Checked in {hhmm(s.started_at)}{s.extended_count ? ` · extended ×${s.extended_count}` : ""}</Muted>
    </Screen>
  );
}
