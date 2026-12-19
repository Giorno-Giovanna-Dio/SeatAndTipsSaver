import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { C, LEGEND, STATE_COLOR, STATE_LABEL, onState } from "@/lib/theme";
import type { Table } from "@/lib/types";
import { stateSub, stateWord } from "./ui";

// The room from above, coloured by what the camera sees.
export function FloorMap({ tables, onPress }: { tables: Table[]; onPress?: (t: Table) => void }) {
  return (
    <>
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
              disabled={!onPress}
              onPress={() => onPress?.(t)}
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
    </>
  );
}

const st = StyleSheet.create({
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
});
