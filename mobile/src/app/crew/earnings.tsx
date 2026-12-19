import { Text } from "react-native";
import { LogOut, StaffPage, useStaffData } from "@/components/staff";
import { Card, Gradient, H2, Lines, Muted, Row, Tiles } from "@/components/ui";
import { C } from "@/lib/theme";
import type { WaiterMe } from "@/lib/types";

export default function Earnings() {
  const me = useStaffData<WaiterMe>("crew", "/api/waiter/me");
  return (
    <StaffPage role="crew" title="Earnings" state={me}>
      {({ card: c, ...d }) => (
        <>
          <Gradient from="#b65c32" to="#6d3219" style={{ borderRadius: 24 }}>
            <Text style={{ color: "#fff", opacity: 0.85, fontSize: 15 }}>Your tips today</Text>
            <Text style={{ color: "#fff", fontSize: 46, lineHeight: 54, fontWeight: "800", letterSpacing: -1.5 }}>NT${c.tips_twd}</Text>
            <Text style={{ color: "#fff", opacity: 0.85, fontSize: 15 }}>{c.left_avg_pct != null ? `Average tip ${c.left_avg_pct}% · ` : ""}NT${d.tips_all_time_twd} all time</Text>
          </Gradient>
          <Tiles items={[[c.tables, "Tables served"], [c.confirmed_visits, "Camera-confirmed visits"],
            [c.first_visit_avg_min == null ? "–" : `${c.first_visit_avg_min} min`, "First visit, average"],
            [c.reviews ? `${c.stars_avg} / 5` : "–", c.reviews ? `From ${c.reviews} review${c.reviews === 1 ? "" : "s"}` : "No reviews yet"]]} />
          {d.tips_by_table.length ? (
            <Card><H2 first>By table</H2><Lines>{d.tips_by_table.map((x) => (
              <Row key={x.table_id}><Text style={{ fontSize: 16, color: C.ink }}>{x.table_id}</Text><Text style={{ fontSize: 16, fontWeight: "700", color: C.ink }}>NT${x.tip_twd}</Text></Row>
            ))}</Lines></Card>
          ) : null}
          {c.comments.length ? (
            <Card><H2 first>What guests said</H2><Lines>{c.comments.map((x, i) => (
              <Row key={i}><Text style={{ fontSize: 16, color: C.ink, flex: 1 }}>{[...x.tags, x.comment].filter(Boolean).join(" · ")}</Text>
                {x.stars ? <Text style={{ fontSize: 16, fontWeight: "700", color: C.ink }}>{x.stars}/5</Text> : null}</Row>
            ))}</Lines></Card>
          ) : null}
          <Muted style={{ fontSize: 13 }}>Team tips are added here when the admin assigns them to you.</Muted>
          <LogOut role="crew" />
        </>
      )}
    </StaffPage>
  );
}
