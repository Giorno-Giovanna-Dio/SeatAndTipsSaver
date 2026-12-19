import { router } from "expo-router";
import React from "react";
import { Text, View } from "react-native";
import { LoginCard } from "@/components/LoginCard";
import { Button, Card, H2, Muted, Row, Screen } from "@/components/ui";
import { hhmm, useStore } from "@/lib/store";
import { C } from "@/lib/theme";

export default function Points() {
  const { token, me, backend, refresh, signOut, showToast } = useStore();
  if (!token) {
    return <Screen title="Seat points" subtitle="Leave on time, earn points. No fines, ever."><LoginCard /></Screen>;
  }
  if (!me) return <Screen title="Seat points"><Muted>Loading…</Muted></Screen>;
  const nxt = me.next_reward;
  const pct = nxt ? Math.min(100, Math.round((me.points / nxt.points) * 100)) : 100;
  const fs = me.fair_share;

  return (
    <Screen title={`Hi, ${me.customer.name}`} subtitle="Seat points · leave on time, earn points">
      {me.tip_pending ? (
        <Card style={{ borderColor: C.copper }}>
          <Text style={{ fontSize: 15, color: C.ink }}>
            How was your visit at <Text style={{ fontWeight: "800" }}>{me.tip_pending.table_id}</Text>? Leave a tip and a review.
          </Text>
          <Button title="Tip and review" testID="tip-pending" onPress={() => router.push(`/checkout?session=${me.tip_pending!.id}`)} />
        </Card>
      ) : null}

      <View style={{ backgroundColor: C.espresso, borderRadius: 20, padding: 20, gap: 8 }}>
        <Text style={{ color: "#CDB9A6", fontSize: 13, fontWeight: "700", letterSpacing: 1 }}>SEAT POINTS</Text>
        <Text testID="points" style={{ color: C.cream, fontSize: 56, fontWeight: "800" }}>{me.points}</Text>
        {nxt ? (
          <>
            <View style={{ height: 8, borderRadius: 4, backgroundColor: "#4A3529", overflow: "hidden" }}>
              <View style={{ width: `${pct}%`, height: "100%", backgroundColor: C.copper }} />
            </View>
            <Text style={{ color: "#CDB9A6", fontSize: 14 }}>{nxt.points - me.points} more for {nxt.name}</Text>
          </>
        ) : <Text style={{ color: "#CDB9A6" }}>You can redeem any reward at the counter.</Text>}
      </View>

      <Card>
        <H2>Fair-share</H2>
        {[
          ["Streak of on-time releases", String(fs.streak)],
          ["Book ahead up to", `${fs.booking_days_ahead} days${fs.streak >= 5 ? " (unlocked)" : ""}`],
          ["Table hold when booking", `${fs.hold_minutes} min${fs.trusted ? " (trusted)" : ""}`],
        ].map(([k, v], i) => (
          <Row key={k} style={{ paddingVertical: 6, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
            <Text style={{ color: C.ink, fontSize: 15, flex: 1 }}>{k}</Text>
            <Text testID={i === 0 ? "streak" : undefined} style={{ color: C.ink, fontWeight: "800", fontSize: 15 }}>{v}</Text>
          </Row>
        ))}
        {fs.streak < 5 ? <Muted>A 5-streak unlocks booking 7 days ahead.</Muted> : null}
        <Muted>+10 for leaving on time, +5 more if you leave after a reminder. No fines — ignoring reminders just means no points.</Muted>
      </Card>

      {me.bookings.length ? (
        <Card>
          <H2>Your bookings</H2>
          {me.bookings.map((b) => (
            <Row key={b.id}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: "800", color: C.ink }}>{b.table_name}</Text>
                <Muted>Check in by {hhmm(b.hold_until)} · {b.party_size} people</Muted>
              </View>
              <View style={{ width: 100 }}>
                <Button title="Cancel" kind="secondary" onPress={async () => {
                  try { await backend.cancelBooking(b.id); await refresh(); showToast("Booking cancelled"); }
                  catch (e: any) { showToast("Couldn't cancel", e?.message); }
                }} />
              </View>
            </Row>
          ))}
        </Card>
      ) : null}

      <Card>
        <H2>Recent points</H2>
        {me.recent_points.length ? me.recent_points.map((x, i) => (
          <Row key={i} style={{ paddingVertical: 6, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
            <Text style={{ color: C.ink, fontSize: 15, flex: 1 }}>{x.reason}</Text>
            <Text style={{ color: C.free, fontWeight: "800", fontSize: 15 }}>+{x.delta}</Text>
          </Row>
        )) : <Muted>Leave a table on time to earn your first points.</Muted>}
      </Card>

      <Muted style={{ textAlign: "center" }}>{me.customer.contact}</Muted>
      <Button title="Log out" kind="ghost" onPress={signOut} />
    </Screen>
  );
}
