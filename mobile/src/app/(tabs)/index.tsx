import { router } from "expo-router";
import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Chip, H2, Icon, LinkCard, Muted, Notice, Screen, StatePill, TableArt, cap, stateSub, stateWord, tableMeta } from "@/components/ui";
import { hhmm, minsUntil, useStore } from "@/lib/store";
import { C, LEGEND, STATE_COLOR, STATE_LABEL, onState, shadow } from "@/lib/theme";
import type { Table } from "@/lib/types";

export default function Seats() {
  const { tables, mode, camera, me, setPendingTable } = useStore();
  const [filter, setFilter] = useState("all");
  const free = tables.filter((t) => t.state === "free").length;
  const open = (t: Table) => {
    setPendingTable(t.id);
    router.navigate("/mytable");
  };
  const hr = new Date().getHours();
  const hello = hr < 5 || hr >= 18 ? "Good evening" : hr < 12 ? "Good morning" : "Good afternoon";
  const feats = [...new Set(tables.flatMap((t) => t.features || []))];
  const filters: [string, string][] = [["all", "All"], ["free", "Free now"], ...feats.map((f): [string, string] => ["f:" + f, cap(f)]),
    ...(tables.some((t) => t.seats >= 4) ? [["big", "4+ seats"] as [string, string]] : [])];
  const keep = (t: Table) => filter === "all" || (filter === "free" && t.state === "free") || (filter === "big" && t.seats >= 4) || (t.features || []).includes(filter.slice(2));
  const shown = tables.filter(keep).sort((a, b) => Number(b.state === "free") - Number(a.state === "free") || String(a.predicted_free_at || "").localeCompare(String(b.predicted_free_at || "")));
  const s = me?.active_session;
  const bk = !s ? me?.bookings[0] : undefined;

  return (
    <Screen
      title={hello + (me ? `, ${me.customer.name}` : "")}
      subtitle={tables.length ? (
        <><Text style={{ fontWeight: "700", color: free ? C.good : C.ink }}>{free} of {tables.length} tables free</Text> · {mode === "demo" ? "sample data" : "live from the café camera"}</>
      ) : mode === "connecting" ? "Connecting to the café…" : "No tables yet"}
    >
      {s ? <LinkCard dark icon="clock" title={tables.find((t) => t.id === s.table_id)?.name || s.table_id}
        body={`You're checked in · ${Math.max(0, minsUntil(s.ends_at))} min left`} onPress={() => router.navigate("/mytable")} /> : null}
      {bk ? <LinkCard dark icon="calendar" title={`${bk.table_name} is held for you`} body={`Check in by ${hhmm(bk.hold_until)}`} onPress={() => router.navigate("/book")} /> : null}

      <Pressable accessibilityRole="button" onPress={() => router.navigate("/book")} style={st.search}>
        <Icon name="search" /><Text style={{ fontWeight: "600", fontSize: 16, color: C.ink }}>Find or book a table</Text>
      </Pressable>

      {mode === "live" && camera?.known && !camera.online ? <Notice kind="bad">Camera offline. Seat states may be out of date.</Notice> : null}
      {mode === "live" && camera?.fake ? <Muted style={{ fontSize: 13 }}>Demo mode: seat changes come from the fake camera.</Muted> : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
        {filters.map(([k, v]) => <Chip key={k} label={v} on={k === filter} onPress={() => setFilter(k)} />)}
      </ScrollView>

      <H2>Floor map</H2>
      <View style={st.room} accessibilityLabel="Seat map">
        <View style={st.window}><Text style={[st.roomLabel, { color: "#2f566c" }]}>Window</Text></View>
        <View style={st.door}><Text style={st.roomLabel}>Door</Text></View>
        {tables.map((t) => {
          const m = t.map || { x: 5, y: 5, w: 40, h: 30 };
          const ink = { color: onState(t.state) };
          const mine = (t.session && t.session.mine) || t.reserved_mine;
          return (
            <Pressable
              key={t.id}
              testID={`table-${t.id}`}
              accessibilityRole="button"
              onPress={() => open(t)}
              style={({ pressed }) => [
                st.tbl,
                { left: `${m.x}%`, top: `${m.y}%`, width: `${m.w}%`, height: `${m.h}%`, backgroundColor: STATE_COLOR[t.state] || C.muted },
                mine && st.mine,
                pressed && { opacity: 0.85 },
              ]}
            >
              <Text style={[st.name, ink]} numberOfLines={1}>{t.name}</Text>
              <View>
                <Text style={[st.state, ink]} numberOfLines={1}>{stateWord(t)}</Text>
                <Text style={[st.sub, ink]} numberOfLines={1}>{stateSub(t)}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
      <View style={st.legend}>
        {LEGEND.map((k) => (
          <View key={k} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: STATE_COLOR[k] }} />
            <Text style={{ fontSize: 13, color: C.muted }}>{STATE_LABEL[k]}</Text>
          </View>
        ))}
      </View>

      <H2>{filter === "all" ? "All tables" : filters.find(([k]) => k === filter)?.[1]}</H2>
      {shown.length ? shown.map((t) => (
        <Pressable key={t.id} accessibilityRole="button" onPress={() => open(t)} style={({ pressed }) => [{ gap: 1, marginBottom: 10 }, pressed && { opacity: 0.85 }]}>
          <View style={{ marginBottom: 8 }}>
            <TableArt table={t} style={{ height: 158 }} />
            <StatePill t={t} style={{ position: "absolute", left: 12, bottom: 12 }} />
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ fontSize: 18, fontWeight: "700", letterSpacing: -0.2, color: C.ink }}>{t.name}</Text>
            <Text style={st.id}>{t.id}</Text>
          </View>
          <Muted>{tableMeta(t)}</Muted>
          <Text style={{ fontSize: 13, color: t.state === "free" ? C.good : C.muted, fontWeight: t.state === "free" ? "700" : "400" }}>{t.state === "free" ? "Ready now" : stateSub(t)}</Text>
        </Pressable>
      )) : <Muted>{tables.length ? "No table matches right now. Try another filter." : ""}</Muted>}
    </Screen>
  );
}

const st = StyleSheet.create({
  search: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 54, paddingHorizontal: 18, borderRadius: 27, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, ...shadow },
  room: { width: "100%", aspectRatio: 4 / 3, backgroundColor: C.soft, borderRadius: 20, overflow: "hidden" },
  window: { position: "absolute", top: 0, left: "8%", width: "84%", height: 15, backgroundColor: "#cfe5f1", alignItems: "center", justifyContent: "center", borderBottomLeftRadius: 8, borderBottomRightRadius: 8 },
  door: { position: "absolute", bottom: 0, left: "41%", width: "18%", height: 15, backgroundColor: C.soft2, alignItems: "center", justifyContent: "center", borderTopLeftRadius: 8, borderTopRightRadius: 8 },
  roomLabel: { fontSize: 10, lineHeight: 13, fontWeight: "700", color: C.muted },
  tbl: { position: "absolute", borderRadius: 16, paddingHorizontal: 12, paddingVertical: 10, justifyContent: "space-between", overflow: "hidden" },
  mine: { borderWidth: 3, borderColor: C.ink },
  name: { fontWeight: "700", fontSize: 15 },
  state: { fontWeight: "800", fontSize: 15 },
  sub: { fontSize: 12 },
  legend: { flexDirection: "row", flexWrap: "wrap", columnGap: 14, rowGap: 6 },
  id: { fontSize: 13, fontWeight: "700", color: C.ink, backgroundColor: C.soft, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4, overflow: "hidden" },
});
