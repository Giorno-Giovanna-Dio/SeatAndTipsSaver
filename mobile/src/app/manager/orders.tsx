import React, { useState } from "react";
import { Text, View } from "react-native";
import { StaffPage, useStaffData } from "@/components/staff";
import { Button, Card, Chip, Chips, ConfirmButton, Icon, Muted, Pill, Row, cap } from "@/components/ui";
import { hhmm } from "@/lib/store";
import { C } from "@/lib/theme";
import type { Order } from "@/lib/types";

const NEXT: Record<string, [string, string]> = {
  placed: ["accepted", "Accept"], accepted: ["preparing", "Start making"], preparing: ["ready", "Mark ready"], ready: ["served", "Mark served"],
};

export default function Orders() {
  const st = useStaffData<{ orders: Order[] }>("manager", "/api/staff/orders");
  const [open, setOpen] = useState(true);
  const set = (id: number, status: string) => st.act(`/api/staff/orders/${id}/status`, `Order ${status}`, { method: "PATCH", body: { status } });
  return (
    <StaffPage role="manager" title="Orders" state={st}>
      {({ orders }) => {
        const isOpen = (o: Order) => !!NEXT[o.status];
        const list = orders.filter((o) => isOpen(o) === open);
        return (
          <>
            <Chips>
              <Chip label={`Open · ${orders.filter(isOpen).length}`} on={open} onPress={() => setOpen(true)} />
              <Chip label={`Finished · ${orders.filter((o) => !isOpen(o)).length}`} on={!open} onPress={() => setOpen(false)} />
            </Chips>
            {list.map((o) => (
              <Card key={o.id}>
                <Row>
                  <Text style={{ fontSize: 18, fontWeight: "700", color: C.ink }}>{o.table_id}</Text>
                  <Pill label={cap(o.status)} kind={o.status === "cancelled" ? "bad" : ["ready", "served"].includes(o.status) ? "good" : "warn"} />
                </Row>
                <Muted style={{ fontSize: 14 }}>{hhmm(o.created_at)} · order {o.id} · NT${o.total_twd}</Muted>
                <View>{o.items.map((x, i) => <Text key={i} style={{ fontSize: 16, lineHeight: 24, color: C.ink }}>{x.quantity} × {x.name}</Text>)}</View>
                {NEXT[o.status] ? (
                  <Row style={{ justifyContent: "flex-end" }}>
                    <ConfirmButton title="Cancel" onPress={() => set(o.id, "cancelled")} />
                    <Button small title={NEXT[o.status][1]} testID={`order-${o.id}`} onPress={() => set(o.id, NEXT[o.status][0])} />
                  </Row>
                ) : null}
              </Card>
            ))}
            {list.length ? null : (
              <View style={{ alignItems: "center", gap: 8, paddingVertical: 40 }}>
                <Icon name="bag" size={40} color={C.muted} />
                <Text style={{ fontSize: 17, fontWeight: "700", color: C.ink }}>{open ? "No open orders" : "No finished orders yet"}</Text>
                <Muted style={{ textAlign: "center" }}>Orders that guests place on the website appear here.</Muted>
              </View>
            )}
          </>
        );
      }}
    </StaffPage>
  );
}
