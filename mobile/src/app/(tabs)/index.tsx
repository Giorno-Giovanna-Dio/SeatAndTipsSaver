import { router } from "expo-router";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Button, Card, Muted, Row, Screen } from "@/components/ui";
import { hhmm, useStore } from "@/lib/store";
import { C, LEGEND, STATE_COLOR, STATE_LABEL, shadow } from "@/lib/theme";
import type { Table } from "@/lib/types";

function subLine(t: Table): string {
  if (t.state === "reserved" && t.reserved_until) return `Held until ${hhmm(t.reserved_until)}`;
  if (t.state === "abandoned") return t.objects ? "Staff: clear items" : "Freeing now";
  if (t.state !== "free" && t.predicted_free_at) return `Free ~${hhmm(t.predicted_free_at)}`;
  return `${t.seats} seats`;
}

function stateWord(t: Table): string {
  if (t.state === "abandoned" && t.objects) return "Items left";
  return (STATE_LABEL[t.state] || t.state) + (t.objects && t.state === "away" ? " · items" : "");
}

export default function Seats() {
  const { tables, mode, camera, setPendingTable } = useStore();
  const free = tables.filter((t) => t.state === "free").length;
  const open = (t: Table) => {
    setPendingTable(t.id);
    router.navigate("/mytable");
  };
  const subtitle = tables.length
    ? `${free} of ${tables.length} tables free · ${mode === "demo" ? "sample data" : "updates live from the café camera"}`
    : mode === "connecting" ? "Connecting to the café…" : "No tables yet";

  return (
    <Screen title="Seats right now" subtitle={subtitle}>
      {mode === "live" && camera && camera.known && !camera.online ? (
        <Card style={{ backgroundColor: "#FBE9E4" }}><Text style={{ color: C.danger }}>Camera offline — seat states may be out of date.</Text></Card>
      ) : null}
      {mode === "live" && camera?.fake ? <Muted>Seat changes come from the fake camera (no board connected).</Muted> : null}

      <View style={st.room} accessibilityLabel="Seat map">
        <View style={st.window}><Text style={st.roomLabel}>WINDOW</Text></View>
        <View style={st.door}><Text style={st.roomLabel}>DOOR</Text></View>
        {tables.map((t) => {
          const m = t.map || { x: 5, y: 5, w: 40, h: 30 };
          const color = STATE_COLOR[t.state] || C.muted;
          const mine = (t.session && t.session.mine) || t.reserved_mine;
          return (
            <Pressable
              key={t.id}
              testID={`table-${t.id}`}
              onPress={() => open(t)}
              style={({ pressed }) => [
                st.tbl,
                { left: `${m.x}%`, top: `${m.y}%`, width: `${m.w}%`, height: `${m.h}%`, backgroundColor: color },
                mine && st.mine,
                pressed && { opacity: 0.85 },
              ]}
            >
              <Row>
                <Text style={st.tName} numberOfLines={2}>{t.name}</Text>
                <Text style={st.tId}>{t.id}</Text>
              </Row>
              <View>
                <Text style={st.tState}>{stateWord(t)}</Text>
                <Text style={st.tSub}>{subLine(t)}</Text>
                {mine ? <Text style={st.tMine}>{t.session?.mine ? "YOUR TABLE" : "YOUR BOOKING"}</Text> : null}
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={st.legend}>
        {LEGEND.map((k) => (
          <View key={k} style={st.legendItem}>
            <View style={[st.legendDot, { backgroundColor: STATE_COLOR[k] }]} />
            <Text style={st.legendText}>{STATE_LABEL[k]}</Text>
          </View>
        ))}
      </View>

      <Card>
        <Muted>Tap a table to check in. The camera marks a seat Occupied after 5 s, Away after 30 s with nobody there, and Released after 5 min (10 min if a bag is left).</Muted>
      </Card>
      <Button title="Find or book a table" icon="search" onPress={() => router.navigate("/book")} />
    </Screen>
  );
}

const st = StyleSheet.create({
  room: {
    width: "100%", aspectRatio: 1 / 1.05, backgroundColor: "#EFE5D8", borderRadius: 20, borderWidth: 1,
    borderColor: C.line, overflow: "hidden", position: "relative",
  },
  window: { position: "absolute", top: 0, left: "10%", right: "10%", height: 18, backgroundColor: "#D8E6EE", alignItems: "center", justifyContent: "center", borderBottomLeftRadius: 8, borderBottomRightRadius: 8 },
  door: { position: "absolute", bottom: 0, left: "40%", width: "20%", height: 16, backgroundColor: "#D9C7B3", alignItems: "center", justifyContent: "center", borderTopLeftRadius: 8, borderTopRightRadius: 8 },
  roomLabel: { fontSize: 9, fontWeight: "800", letterSpacing: 1.5, color: "#6D5D50" },
  tbl: { position: "absolute", borderRadius: 16, padding: 12, justifyContent: "space-between", ...shadow },
  mine: { borderWidth: 3, borderColor: C.ink },
  tName: { color: "#fff", fontWeight: "800", fontSize: 14, flexShrink: 1 },
  tId: { color: "rgba(255,255,255,0.8)", fontWeight: "700", fontSize: 12 },
  tState: { color: "#fff", fontWeight: "800", fontSize: 18 },
  tSub: { color: "rgba(255,255,255,0.9)", fontSize: 13, marginTop: 2 },
  tMine: { color: "#fff", fontSize: 10, fontWeight: "900", letterSpacing: 1, marginTop: 4 },
  legend: { flexDirection: "row", flexWrap: "wrap", gap: 12, justifyContent: "center" },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendDot: { width: 12, height: 12, borderRadius: 4 },
  legendText: { fontSize: 13, color: C.ink, fontWeight: "600" },
});
