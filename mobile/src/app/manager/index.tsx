import React from "react";
import { Linking, Text, View } from "react-native";
import { FloorMap } from "@/components/FloorMap";
import { LogOut, StaffPage, useStaffData } from "@/components/staff";
import { Button, Card, ConfirmButton, H2, LinkCard, Lines, Muted, Notice, Row, Tiles } from "@/components/ui";
import { hhmm, useStore } from "@/lib/store";
import { C, STATE_LABEL } from "@/lib/theme";
import type { Summary } from "@/lib/types";

const label = (s: string | null) => (s ? STATE_LABEL[s] || s : "–");

export default function Overview() {
  const { mode, serverUrl } = useStore();
  const st = useStaffData<Summary>("manager", "/api/admin/summary");
  return (
    <StaffPage role="manager" title="Overview" state={st}>
      {(d) => {
        const needs = d.tables.filter((t) => t.state === "abandoned" || (t.state === "away" && t.objects));
        return (
          <>
            {d.camera?.known && !d.camera.online ? <Notice kind="bad">Camera offline. Seat states may be out of date.</Notice> : null}
            {mode === "live" && d.camera?.fake ? <Muted style={{ fontSize: 13 }}>Demo mode: seat changes come from the fake camera.</Muted> : null}
            <Tiles items={[[`${d.tables.filter((t) => t.state === "free").length}/${d.tables.length}`, "Tables free"], [d.active_sessions.length, "Guests checked in"],
              [needs.length, "Need attention", needs.length > 0], [d.camera?.online ? "On" : "Off", "Camera"]]} />
            <H2>Needs attention</H2>
            <Card>
              {needs.length ? <Lines>{needs.map((t) => (
                <Row key={t.id}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 16, fontWeight: "700", color: C.ink }}>{t.name}</Text>
                    <Muted style={{ fontSize: 14 }}>{label(t.state)}{t.objects ? " · items left" : ""}{t.state_since ? ` since ${hhmm(t.state_since)}` : ""}</Muted>
                  </View>
                  <Button small kind="secondary" title="Mark free" onPress={() => st.act(`/api/staff/tables/${t.id}/clear`, "Table marked free")} />
                </Row>
              ))}</Lines> : <Muted>All good. Tables with items left behind show up here.</Muted>}
            </Card>
            <H2>Floor map</H2>
            <FloorMap tables={d.tables} />
            <H2>Guests now</H2>
            <Card>
              {d.active_sessions.length ? <Lines>{d.active_sessions.map((x) => (
                <Row key={x.id}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 16, fontWeight: "700", color: C.ink }}>{x.table_id}</Text>
                    <Muted style={{ fontSize: 14 }}>{hhmm(x.started_at)} to {hhmm(x.ends_at)}{x.extended_count ? ` · extended ×${x.extended_count}` : ""}</Muted>
                  </View>
                  <ConfirmButton title="End" onPress={() => st.act(`/api/staff/sessions/${x.id}/end`, "Session ended")} />
                </Row>
              ))}</Lines> : <Muted>No one is checked in.</Muted>}
            </Card>
            <H2>Camera events</H2>
            <Card>
              {d.recent_events.length ? <Lines>{d.recent_events.slice(0, 6).map((e) => (
                <Row key={e.id}>
                  <Text style={{ fontSize: 15, color: C.ink }}><Text style={{ fontWeight: "700" }}>{e.table_id}</Text> · {label(e.prev_state)} → {label(e.state)}</Text>
                  <Muted style={{ fontSize: 14 }}>{hhmm(e.device_ts || e.received_at)}</Muted>
                </Row>
              ))}</Lines> : <Muted>Nothing yet.</Muted>}
            </Card>
            {mode === "live" ? <LinkCard icon="camera" title="Live camera and room setup" body="Opens the full admin website"
              onPress={() => Linking.openURL(`${serverUrl}/manager.html`)} /> : null}
            <LogOut role="manager" />
          </>
        );
      }}
    </StaffPage>
  );
}
