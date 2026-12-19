import { router } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { Button, Card, Chip, Chips, H2, Label, Lines, LinkCard, Muted, Notice, Pill, Row, Screen, TableArt } from "@/components/ui";
import { hhmm, useStore } from "@/lib/store";
import { C } from "@/lib/theme";
import type { Availability } from "@/lib/types";

const WHEN = [
  { key: "now", label: "Now", mins: 0 },
  { key: "30", label: "In 30 min", mins: 30 },
  { key: "60", label: "In 1 hour", mins: 60 },
];

export default function Book() {
  const { backend, token, tables, me, refresh, showToast, mode, setPendingTable } = useStore();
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
        <Label>When</Label>
        <Chips>{WHEN.map((w) => <Chip key={w.key} label={w.label} on={when === w.key} onPress={() => setWhen(w.key)} />)}</Chips>
        <Label>People</Label>
        <Chips>{[1, 2, 3, 4, 5, 6].map((n) => <Chip key={n} label={String(n)} on={party === n} onPress={() => setParty(n)} />)}</Chips>
      </Card>

      {err ? <Notice kind="bad">{err}</Notice> : null}
      {!av && !err ? <ActivityIndicator color={C.copper} /> : null}

      {me?.bookings.length ? (
        <>
          <H2>Your hold</H2>
          {me.bookings.map((b) => (
            <LinkCard key={b.id} dark icon="calendar" title={b.table_name} body={`Check in by ${hhmm(b.hold_until)} · ${b.party_size} people`}
              onPress={() => { setPendingTable(b.table_id); router.navigate("/mytable"); }} />
          ))}
        </>
      ) : null}

      {av ? (
        <>
          <H2>Recommended for you</H2>
          {recs.length ? recs.map((r) => {
            const t = av.tables.find((x) => x.id === r.id) || tables.find((x) => x.id === r.id);
            return (
              <View key={r.id} style={{ marginBottom: 6 }}>
                {t ? <TableArt table={t} style={{ height: 140, marginBottom: 10 }} /> : null}
                <Row>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: "700", color: C.ink, fontSize: 18, letterSpacing: -0.2 }}>{r.name}</Text>
                    <Muted>{r.reason}</Muted>
                  </View>
                  <Button small title={when === "now" ? "Hold it" : "Book"} testID={`hold-${r.id}`} busy={busy === r.id} onPress={() => book(r.id)} />
                </Row>
              </View>
            );
          }) : <Notice>No tables free {when === "now" ? "now or in the next 30 min" : "at that time"}. Try another time.</Notice>}

          <H2>All tables</H2>
          <Lines>
            {av.tables.map((t) => (
              <View key={t.id} style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
                <TableArt table={t} style={{ width: 92, height: 70, borderRadius: 14 }} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: "700", fontSize: 16, color: C.ink }}>{t.name}</Text>
                  <Muted style={{ fontSize: 13 }}>{t.seats} seats</Muted>
                </View>
                <Pill label={t.label} kind={t.available ? (t.reason_code === "free" || t.label.startsWith("Free now") ? "good" : "warn") : "plain"} />
              </View>
            ))}
          </Lines>
          {!token ? <Muted>Log in on the My table tab to book and get recommendations from your past visits.</Muted> : null}
        </>
      ) : null}
    </Screen>
  );
}
