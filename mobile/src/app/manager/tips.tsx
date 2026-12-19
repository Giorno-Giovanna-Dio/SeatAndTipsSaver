import React from "react";
import { Text, View } from "react-native";
import { StaffPage, useStaffData } from "@/components/staff";
import { Button, Card, H2, Lines, Muted, Pill, Row } from "@/components/ui";
import { hhmm } from "@/lib/store";
import { C } from "@/lib/theme";
import type { TipsOverview } from "@/lib/types";

const bold = { fontSize: 16, fontWeight: "700", color: C.ink } as const;

export default function Tips() {
  const st = useStaffData<TipsOverview>("manager", "/api/staff/tips");
  return (
    <StaffPage role="manager" title="Tips" state={st}>
      {({ rules: r, ...d }) => (
        <>
          <Card>
            <H2 first>Tables now</H2>
            {d.tables.length ? <Lines>{d.tables.map((t) => (
              <View key={t.table_id} style={{ gap: 4 }}>
                <Row><Text style={bold}>{t.table_id}</Text><Pill label={t.served ? `Suggested ${t.suggested_pct}%` : `Nothing logged · team ${t.suggested_pct}%`} kind={t.served ? "good" : "warn"} /></Row>
                <Muted style={{ fontSize: 14 }}>{["Since " + hhmm(t.started_at), ...t.served_by.map((x) => x.name), ...(t.served ? t.reasons : [])].join(" · ")}</Muted>
              </View>
            ))}</Lines> : <Muted>No one is checked in.</Muted>}
          </Card>
          <Card>
            <H2 first>Waiters today</H2>
            {d.waiters.length ? <Lines>{d.waiters.map((w) => (
              <View key={w.id} style={{ gap: 4 }}>
                <Row><Text style={bold}>{w.name}</Text><Text style={bold}>NT${w.tips_twd}</Text></Row>
                <Muted style={{ fontSize: 14 }}>{w.tables} tables · {w.confirmed_visits} confirmed visits · {w.reviews ? `${w.stars_avg} / 5 stars` : "no reviews yet"}</Muted>
              </View>
            ))}</Lines> : <Muted>No waiters yet.</Muted>}
          </Card>
          <Card>
            <H2 first>Flagged logs</H2>
            {d.flagged.length ? <Lines>{d.flagged.map((f) => (
              <View key={f.id} style={{ gap: 10 }}>
                <View>
                  <Text style={bold}>{f.waiter_name} · {f.table_id} · {hhmm(f.logged_at)}</Text>
                  <Muted style={{ fontSize: 14 }}>{f.duty_names.join(", ")}. {f.reason === "camera_off" ? "The camera check wasn't running." : "The camera saw no visit."}</Muted>
                </View>
                <Row style={{ justifyContent: "flex-start" }}>
                  <Button small title="Count it" onPress={() => st.act(`/api/staff/tips/logs/${f.id}/count`, "Counted")} />
                  <Button small kind="secondary" title="Dismiss" onPress={() => st.act(`/api/staff/tips/logs/${f.id}/dismiss`, "Dismissed")} />
                </Row>
              </View>
            ))}</Lines> : <Muted>None. Logs with no matching camera visit show up here.</Muted>}
          </Card>
          <Card>
            <H2 first>Recent checkouts</H2>
            {d.recent_checkouts.length ? <Lines>{d.recent_checkouts.slice(0, 8).map((c) => (
              <Row key={c.id}>
                <View style={{ flex: 1 }}>
                  <Text style={bold}>{c.table_id} · {c.served_by}</Text>
                  <Muted style={{ fontSize: 14 }}>{hhmm(c.created_at)}{c.suggested_pct != null ? ` · suggested ${c.suggested_pct}%` : ""}{c.stars ? ` · ${c.stars}/5` : ""}</Muted>
                </View>
                <Text style={bold}>{c.tip_twd ? `NT$${c.tip_twd}` : "No tip"}</Text>
              </Row>
            ))}</Lines> : <Muted>None yet.</Muted>}
          </Card>
          <Card>
            <H2 first>How tips are suggested</H2>
            <Muted>Base {r.base}%. +{r.per_extra}% for each confirmed refill, special request or fixed problem (max +{r.max_extra}%). +{r.quick}% if the first visit is within {r.quick_min} min, {r.slow}% if over {r.slow_min} min. Always {r.min} to {r.max}%.</Muted>
          </Card>
        </>
      )}
    </StaffPage>
  );
}
