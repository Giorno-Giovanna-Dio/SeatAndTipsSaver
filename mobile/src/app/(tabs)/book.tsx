import { router } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { Button, Card, Chip, H2, Muted, Pill, Row, Screen } from "@/components/ui";
import { hhmm, useStore } from "@/lib/store";
import { C } from "@/lib/theme";
import type { Availability } from "@/lib/types";

const WHEN = [
  { key: "now", label: "Now", mins: 0 },
  { key: "30", label: "In 30 min", mins: 30 },
  { key: "60", label: "In 1 hour", mins: 60 },
];

export default function Book() {
  const { backend, token, tables, me, refresh, showToast, mode } = useStore();
  const [party, setParty] = useState(2);
  const [when, setWhen] = useState("now");
  const [av, setAv] = useState<Availability | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const at = () => {
    const w = WHEN.find((x) => x.key === when)!;
    return w.mins ? new Date(Date.now() + w.mins * 60000).toISOString() : undefined;
  };

  const search = useCallback(async () => {
    setErr("");
    try {
      setAv(await backend.availability(party, at()));
    } catch (e: any) {
      setErr(e?.message || "Couldn't load tables.");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [backend, party, when]);

  useEffect(() => {
    if (mode !== "connecting") search();
  }, [search, mode]);

  const book = async (tableId: string) => {
    if (!token) return router.navigate("/mytable");
    const t = tables.find((x) => x.id === tableId);
    // "Now": hold a free table now, or from when a "free soon" table is predicted to be free (same as the web app).
    const start = at() || (t && t.state !== "free" && t.predicted_free_at ? t.predicted_free_at : new Date().toISOString());
    setBusy(tableId);
    try {
      const b = await backend.book(tableId, start, party);
      showToast(`Held: ${t ? t.name : tableId}`, `Check in by ${hhmm(b.hold_until)}`);
      await refresh();
      await search();
    } catch (e: any) {
      showToast("Couldn't book", e?.message);
    } finally {
      setBusy(null);
    }
  };

  const hold = me?.fair_share.hold_minutes ?? 10;
  const recs = (av?.recommended || []).slice(0, 3);

  return (
    <Screen title="Find a table" subtitle={`We hold it for ${hold} min. The camera confirms when you arrive.`}>
      <Card>
        <Text style={{ fontSize: 13, fontWeight: "700", color: C.ink }}>When</Text>
        <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
          {WHEN.map((w) => <Chip key={w.key} label={w.label} on={when === w.key} onPress={() => setWhen(w.key)} />)}
        </View>
        <Text style={{ fontSize: 13, fontWeight: "700", color: C.ink }}>People</Text>
        <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
          {[1, 2, 3, 4, 5, 6].map((n) => <Chip key={n} label={String(n)} on={party === n} onPress={() => setParty(n)} />)}
        </View>
      </Card>

      {err ? <Card><Text style={{ color: C.danger }}>{err}</Text></Card> : null}
      {!av && !err ? <ActivityIndicator color={C.copper} /> : null}

      {me?.bookings.length ? (
        <Card style={{ borderColor: C.reserved }}>
          <H2>Your hold</H2>
          {me.bookings.map((b) => (
            <Row key={b.id}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: "800", color: C.ink, fontSize: 16 }}>{b.table_name}</Text>
                <Muted>Check in by {hhmm(b.hold_until)} · {b.party_size} people</Muted>
              </View>
              <Pill label="Reserved" color={C.reserved} />
            </Row>
          ))}
        </Card>
      ) : null}

      {av ? (
        <>
          <H2>Recommended for you</H2>
          {recs.length ? recs.map((r) => (
            <Card key={r.id}>
              <Row>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: "800", color: C.ink, fontSize: 17 }}>{r.name}</Text>
                  <Muted>{r.reason}</Muted>
                </View>
                <View style={{ width: 120 }}>
                  <Button title={when === "now" ? "Hold it" : "Book"} testID={`hold-${r.id}`} busy={busy === r.id} onPress={() => book(r.id)} />
                </View>
              </Row>
            </Card>
          )) : <Card><Muted>No tables free {when === "now" ? "now or in the next 30 min" : "at that time"}. Try another time.</Muted></Card>}

          <H2>All tables</H2>
          <Card>
            {av.tables.map((t, i) => (
              <Row key={t.id} style={{ paddingVertical: 6, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
                <Text style={{ fontSize: 15, color: C.ink }}>
                  <Text style={{ fontWeight: "800" }}>{t.name}</Text> · {t.seats} seats
                </Text>
                <Pill label={t.label} color={t.available ? (t.reason_code === "free" || t.label.startsWith("Free now") ? C.free : C.away) : t.reason_code === "booked" ? C.reserved : C.muted} />
              </Row>
            ))}
          </Card>
          {!token ? <Muted>Log in (My table tab) to book and get recommendations from your past visits.</Muted> : null}
        </>
      ) : null}
    </Screen>
  );
}
