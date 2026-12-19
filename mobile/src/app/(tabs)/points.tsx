import { router } from "expo-router";
import React from "react";
import { Text, View } from "react-native";
import { LoginCard } from "@/components/LoginCard";
import { Button, Card, Gradient, H2, Lines, Muted, Row, Screen } from "@/components/ui";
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
    <Screen title={`Hi, ${me.customer.name}`}>
      {me.tip_pending ? (
        <Card>
          <Text style={{ fontSize: 16, lineHeight: 22, color: C.ink }}>
            How was your visit at <Text style={{ fontWeight: "700" }}>{me.tip_pending.table_id}</Text>? Leave a tip and a review.
          </Text>
          <Button small title="Tip and review" testID="tip-pending" onPress={() => router.push(`/checkout?session=${me.tip_pending!.id}`)} />
        </Card>
      ) : null}

      <Gradient from="#b65c32" to="#6d3219" style={{ borderRadius: 24 }}>
        <Text style={{ color: "#fff", opacity: 0.85, fontSize: 15 }}>Seat points</Text>
        <Text testID="points" style={{ color: "#fff", fontSize: 52, lineHeight: 60, fontWeight: "800", letterSpacing: -2 }}>{me.points}</Text>
        {nxt ? (
          <View style={{ gap: 8 }}>
            <View style={{ height: 10, borderRadius: 5, backgroundColor: "rgba(255,255,255,0.2)", overflow: "hidden" }}>
              <View style={{ width: `${pct}%`, height: "100%", backgroundColor: "#ffd2a8", borderRadius: 5 }} />
            </View>
            <Text style={{ color: "#fff", opacity: 0.85, fontSize: 15 }}>{nxt.points - me.points} more for {nxt.name}</Text>
          </View>
        ) : <Text style={{ color: "#fff" }}>You can redeem any reward at the counter.</Text>}
      </Gradient>

      <Card>
        <H2 first>Fair-share</H2>
        <Lines>
          {[
            ["On-time streak", String(fs.streak)],
            ["Book ahead up to", `${fs.booking_days_ahead} days${fs.streak >= 5 ? "" : " (7 at streak 5)"}`],
            ["Table hold when booking", `${fs.hold_minutes} min`],
          ].map(([k, v], i) => (
            <Row key={k}>
              <Text style={{ color: C.ink, fontSize: 16, flexShrink: 1 }}>{k}</Text>
              <Text testID={i === 0 ? "streak" : undefined} style={{ color: C.ink, fontWeight: "700", fontSize: 16, flexShrink: 1, textAlign: "right" }}>{v}</Text>
            </Row>
          ))}
        </Lines>
        <Muted>+10 for leaving on time, +5 more after a reminder. No fines. Ignoring reminders just means no points.</Muted>
      </Card>

      {me.bookings.length ? (
        <Card>
          <H2 first>Your bookings</H2>
          {me.bookings.map((b) => (
            <Row key={b.id}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: "700", fontSize: 16, color: C.ink }}>{b.table_name}</Text>
                <Muted>Check in by {hhmm(b.hold_until)} · {b.party_size} people</Muted>
              </View>
              <Button small title="Cancel" kind="secondary" onPress={async () => {
                try { await backend.cancelBooking(b.id); await refresh(); showToast("Booking cancelled"); }
                catch (e: any) { showToast("Couldn't cancel", e?.message); }
              }} />
            </Row>
          ))}
        </Card>
      ) : null}

      <Card>
        <H2 first>Recent points</H2>
        {me.recent_points.length ? (
          <Lines>
            {me.recent_points.map((x, i) => (
              <Row key={i}>
                <Text style={{ color: C.ink, fontSize: 16, flex: 1 }}>{x.reason}</Text>
                <Text style={{ color: C.good, fontWeight: "700", fontSize: 16 }}>+{x.delta}</Text>
              </Row>
            ))}
          </Lines>
        ) : <Muted>Leave a table on time to earn your first points.</Muted>}
      </Card>

      <Muted style={{ textAlign: "center", fontSize: 13 }}>{me.customer.contact}</Muted>
      <Button title="Log out" kind="ghost" onPress={signOut} />
    </Screen>
  );
}
